import type { Server, Socket } from "socket.io";
import { propertyConfig } from "../../src/constants/propertyConfig";
import { room } from "../server";
import { toPublicRoom } from "../lobby/toPublicRoom";
import type { Card } from "../types/cardModel";
import type { PendingAction, PrivateRoom } from "../types/lobbyModel";
import type { Player } from "../types/playerModel";
import { drawCards } from "./drawCards";
import { addGameLog } from "./addGameLog";

type PlayActionRequest = {
  roomId: string;
  playerId: string;
  cardId: string;
  targetId?: string;
  targetPropertyCardId?: string;
  actorPropertyCardId?: string;
  targetSetIndex?: number;
  color?: string;
  doubleRentCardId?: string;
};

const getSetColor = (set: Card[]) => set.find((card) => card.color)?.color;

const isCompleteSet = (set: Card[]) => {
  const color = getSetColor(set) as keyof typeof propertyConfig | undefined;
  const propertyCount = set.filter((card) => card.type === "property").length;
  return Boolean(color && propertyConfig[color] && propertyCount >= propertyConfig[color].set);
};

const emitRoom = (io: Server, roomId: string, targetRoom: PrivateRoom) => {
  io.to(roomId).emit("room-updated", {
    id: roomId,
    room: toPublicRoom(targetRoom),
    success: true,
  });
};

const transferSelectedPayment = (
  payer: Player,
  payee: Player,
  amount: number,
  cardIds: string[],
) => {
  const assets = [
    ...payer.bank,
    ...payer.properties.flat().filter((card) => card.type === "property"),
  ];
  const selectedCards = cardIds.map((id) => assets.find((card) => card.id === id));
  if (selectedCards.some((card) => !card) || new Set(cardIds).size !== cardIds.length) {
    return { success: false, message: "Choose cards from your bank or properties." };
  }
  const selectedValue = selectedCards.reduce((total, card) => total + (card?.value ?? 0), 0);
  const availableValue = assets.reduce((total, card) => total + card.value, 0);
  if (selectedValue < Math.min(amount, availableValue)) {
    return { success: false, message: "Choose enough cards to cover the amount you can pay." };
  }

  for (const id of cardIds) {
    const bankIndex = payer.bank.findIndex((card) => card.id === id);
    if (bankIndex >= 0) {
      payee.bank.push(payer.bank.splice(bankIndex, 1)[0]);
      continue;
    }
    for (let setIndex = 0; setIndex < payer.properties.length; setIndex += 1) {
      const cardIndex = payer.properties[setIndex].findIndex(
        (card) => card.id === id && card.type === "property",
      );
      if (cardIndex < 0) continue;
      const card = payer.properties[setIndex].splice(cardIndex, 1)[0];
      if (!payer.properties[setIndex].some((setCard) => setCard.type === "property")) {
        const remainingSetCards = payer.properties.splice(setIndex, 1)[0];
        payee.properties.push([card, ...remainingSetCards]);
      } else {
        payee.properties.push([card]);
      }
      break;
    }
  }
  return { success: true };
};

const moveProperty = (from: Player, to: Player, cardId: string) => {
  for (let setIndex = 0; setIndex < from.properties.length; setIndex += 1) {
    const cardIndex = from.properties[setIndex].findIndex((card) => card.id === cardId);
    if (cardIndex === -1) continue;
    const [card] = from.properties[setIndex].splice(cardIndex, 1);
    if (from.properties[setIndex].length === 0) from.properties.splice(setIndex, 1);
    to.properties.push([card]);
    return true;
  }
  return false;
};

const resolveTarget = (
  targetRoom: PrivateRoom,
  pending: PendingAction,
  targetId: string,
  canceled: boolean,
) => {
  const actor = targetRoom.players.find((player) => player.id === pending.actorId);
  const target = targetRoom.players.find((player) => player.id === targetId);
  if (!actor || !target || canceled) return;

  if (pending.cardName === "Sly Deal" && pending.targetPropertyCardId) {
    moveProperty(target, actor, pending.targetPropertyCardId);
  } else if (pending.cardName === "Deal Breaker" && pending.targetSetIndex !== undefined) {
    const [set] = target.properties.splice(pending.targetSetIndex, 1);
    if (set) actor.properties.push(set);
  } else if (
    pending.cardName === "Force Deal" &&
    pending.targetPropertyCardId &&
    pending.actorPropertyCardId
  ) {
    const targetCard = target.properties
      .flat()
      .find((card) => card.id === pending.targetPropertyCardId);
    const actorCard = actor.properties
      .flat()
      .find((card) => card.id === pending.actorPropertyCardId);
    if (targetCard && actorCard) {
      moveProperty(target, actor, targetCard.id);
      moveProperty(actor, target, actorCard.id);
    }
  }
};

const advancePending = (io: Server, roomId: string, targetRoom: PrivateRoom, canceled: boolean) => {
  const pending = targetRoom.pendingAction;
  if (!pending) return;
  const targetId = pending.targetIds[pending.currentTargetIndex];
  const target = targetRoom.players.find((player) => player.id === targetId);
  const actor = targetRoom.players.find((player) => player.id === pending.actorId);
  resolveTarget(targetRoom, pending, targetId, canceled);
  if (actor && target) {
    addGameLog(
      targetRoom,
      canceled
        ? `${target.name} blocked ${actor.name}'s ${pending.cardName}.`
        : `${actor.name}'s ${pending.cardName} resolved against ${target.name}.`,
    );
  }
  pending.currentTargetIndex += 1;
  if (pending.currentTargetIndex >= pending.targetIds.length) {
    targetRoom.pendingAction = undefined;
  }
  emitRoom(io, roomId, targetRoom);
};

export const ActionManager = (io: Server, socket: Socket) => {
  socket.on("play-action", (data: PlayActionRequest, callback) => {
    const targetRoom = room.get(data.roomId);
    const player = targetRoom?.players.find((candidate) => candidate.id === data.playerId);
    const fail = (message: string) => callback({ success: false, message });
    if (!targetRoom || !player) return fail("Player or room not found.");
    if (socket.id !== player.id) return fail("You can only play cards from your own hand.");
    if (targetRoom.players[targetRoom.currentPlayerIndex]?.id !== player.id)
      return fail("It is not your turn.");
    if (targetRoom.pendingAction) return fail("Resolve the pending action first.");
    if (targetRoom.playsThisTurn >= 3)
      return fail("You have played the maximum of three cards this turn.");

    const handIndex = player.hand.findIndex((card) => card.id === data.cardId);
    const card = player.hand[handIndex];
    if (!card || (card.type !== "action" && card.type !== "rent"))
      return fail("Select an action or rent card.");
    const name = card.name;
    const opponents = targetRoom.players.filter((candidate) => candidate.id !== player.id);
    const target = targetRoom.players.find((candidate) => candidate.id === data.targetId);
    const pending: PendingAction = {
      cardId: card.id,
      cardName: name,
      actorId: player.id,
      targetIds: [],
      currentTargetIndex: 0,
    };

    let extraCard: Card | undefined;
    const cardsToConsume = [card];
    if (name.toLowerCase() === "double rent") {
      const extraIndex = player.hand.findIndex(
        (candidate) => candidate.id === data.doubleRentCardId && candidate.type === "rent",
      );
      extraCard = player.hand[extraIndex];
      if (!extraCard || extraIndex === handIndex)
        return fail("Choose a rent card to play with Double Rent.");
      cardsToConsume.push(extraCard);
      pending.cardName = extraCard.name;
      if (targetRoom.playsThisTurn > 1)
        return fail("Double Rent and its Rent card must fit within your three-card turn limit.");
    }

    if (
      name === "Rent" ||
      name === "Wild Rent" ||
      (extraCard && (extraCard.name === "Rent" || extraCard.name === "Wild Rent"))
    ) {
      const rentCard = extraCard ?? card;
      const color = data.color as keyof typeof propertyConfig | undefined;
      if (!color || !propertyConfig[color]) return fail("Choose a property color for rent.");
      if (!rentCard.isWildcard && color !== rentCard.color && color !== rentCard.secondaryColor)
        return fail("That color is not on the rent card.");
      const setIndex = player.properties.findIndex((set) => getSetColor(set) === color);
      if (setIndex < 0) return fail("You do not own properties in that color.");
      const set = player.properties[setIndex];
      const propertyCount = set.filter((setCard) => setCard.type === "property").length;
      pending.rentAmount =
        propertyConfig[color].rentPrice[
          Math.min(propertyCount - 1, propertyConfig[color].rentPrice.length - 1)
        ];
      if (set.some((setCard) => setCard.name === "House")) pending.rentAmount += 3;
      if (set.some((setCard) => setCard.name === "Hotel")) pending.rentAmount += 4;
      if (extraCard) pending.rentAmount *= 2;
      pending.targetIds =
        rentCard.name === "Wild Rent"
          ? target
            ? [target.id]
            : []
          : opponents.map((opponent) => opponent.id);
      if (rentCard.name === "Wild Rent" && !target) return fail("Choose a player to charge.");
    } else if (name === "It's My Birthday") {
      pending.rentAmount = 2;
      pending.targetIds = opponents.map((opponent) => opponent.id);
    } else if (name === "Debt Collector") {
      if (!target) return fail("Choose a player to collect from.");
      pending.rentAmount = 5;
      pending.targetIds = [target.id];
    } else if (name === "Sly Deal") {
      if (!target || !data.targetPropertyCardId)
        return fail("Choose a player and an uncompleted property.");
      const set = target.properties.find((candidate) =>
        candidate.some((property) => property.id === data.targetPropertyCardId),
      );
      if (!set || isCompleteSet(set))
        return fail("Sly Deal cannot take a property from a complete set.");
      pending.targetIds = [target.id];
      pending.targetPropertyCardId = data.targetPropertyCardId;
    } else if (name === "Force Deal") {
      if (!target || !data.targetPropertyCardId || !data.actorPropertyCardId)
        return fail("Choose one property from each player.");
      const targetSet = target.properties.find((set) =>
        set.some((property) => property.id === data.targetPropertyCardId),
      );
      const ownSet = player.properties.find((set) =>
        set.some((property) => property.id === data.actorPropertyCardId),
      );
      if (!targetSet || !ownSet || isCompleteSet(targetSet) || isCompleteSet(ownSet))
        return fail("Force Deal cannot swap properties in complete sets.");
      pending.targetIds = [target.id];
      pending.targetPropertyCardId = data.targetPropertyCardId;
      pending.actorPropertyCardId = data.actorPropertyCardId;
    } else if (name === "Deal Breaker") {
      if (!target || data.targetSetIndex === undefined)
        return fail("Choose a complete set to steal.");
      const set = target.properties[data.targetSetIndex];
      if (!set || !isCompleteSet(set)) return fail("Deal Breaker can only steal a complete set.");
      pending.targetIds = [target.id];
      pending.targetSetIndex = data.targetSetIndex;
    } else if (name === "Pass Go") {
      player.hand.splice(handIndex, 1);
      targetRoom.discardPile.push(card);
      targetRoom.playsThisTurn += 1;
      drawCards(targetRoom, player, 2);
      addGameLog(targetRoom, `${player.name} played Pass Go and drew 2 cards.`);
      io.to(player.id).emit("your-hand", player.hand);
      emitRoom(io, data.roomId, targetRoom);
      return callback({ success: true });
    } else if (name === "House" || name === "Hotel") {
      const setIndex = data.targetSetIndex;
      const set = setIndex === undefined ? undefined : player.properties[setIndex];
      if (!set || !isCompleteSet(set))
        return fail(`${name} can only go on a complete property set.`);
      if (name === "Hotel" && !set.some((setCard) => setCard.name === "House"))
        return fail("A Hotel requires a House on that set.");
      if (set.some((setCard) => setCard.name === name))
        return fail(`That set already has a ${name}.`);
      player.hand.splice(handIndex, 1);
      set.push(card);
      targetRoom.playsThisTurn += 1;
      addGameLog(targetRoom, `${player.name} added a ${name} to a property set.`);
      io.to(player.id).emit("your-hand", player.hand);
      emitRoom(io, data.roomId, targetRoom);
      return callback({ success: true });
    } else {
      return fail("That action card is not implemented yet.");
    }

    const indexes = cardsToConsume
      .map((consumed) => player.hand.findIndex((candidate) => candidate.id === consumed.id))
      .sort((a, b) => b - a);
    for (const index of indexes) {
      targetRoom.discardPile.push(player.hand.splice(index, 1)[0]);
    }
    targetRoom.playsThisTurn += cardsToConsume.length;
    addGameLog(
      targetRoom,
      `${player.name} played ${cardsToConsume.map((played) => played.name).join(" + ")}.`,
    );
    if (pending.targetIds.length) targetRoom.pendingAction = pending;
    else targetRoom.pendingAction = undefined;
    io.to(player.id).emit("your-hand", player.hand);
    emitRoom(io, data.roomId, targetRoom);
    callback({ success: true });
  });

  socket.on(
    "respond-action",
    (
      data: { roomId: string; playerId: string; justSayNo: boolean; paymentCardIds?: string[] },
      callback,
    ) => {
      const targetRoom = room.get(data.roomId);
      const pending = targetRoom?.pendingAction;
      const targetId = pending?.targetIds[pending.currentTargetIndex];
      const responsePlayerId = pending?.responsePlayerId ?? targetId;
      const responsePlayer = targetRoom?.players.find((player) => player.id === data.playerId);
      if (
        !targetRoom ||
        !pending ||
        responsePlayerId !== data.playerId ||
        !responsePlayer ||
        socket.id !== data.playerId
      ) {
        return callback({ success: false, message: "There is no action waiting for you." });
      }
      if (data.justSayNo) {
        const noIndex = responsePlayer.hand.findIndex((card) => card.name === "Just Say No");
        if (noIndex < 0)
          return callback({ success: false, message: "You do not have a Just Say No card." });
        targetRoom.discardPile.push(responsePlayer.hand.splice(noIndex, 1)[0]);
        addGameLog(targetRoom, `${responsePlayer.name} played Just Say No.`);
        io.to(responsePlayer.id).emit("your-hand", responsePlayer.hand);
        const previousCount = pending.justSayNoCount ?? 0;
        pending.justSayNoCount = previousCount + 1;
        pending.responsePlayerId = previousCount % 2 === 0 ? pending.actorId : targetId;
        emitRoom(io, data.roomId, targetRoom);
        callback({ success: true });
        return;
      }

      if ((pending.justSayNoCount ?? 0) > 0) {
        const canceled = pending.justSayNoCount! % 2 === 1;
        pending.justSayNoCount = 0;
        pending.responsePlayerId = undefined;
        advancePending(io, data.roomId, targetRoom, canceled);
        callback({ success: true });
        return;
      }

      if (pending.rentAmount !== undefined) {
        const actor = targetRoom.players.find((player) => player.id === pending.actorId);
        if (!actor)
          return callback({ success: false, message: "The action player no longer exists." });
        const paidTotal = (data.paymentCardIds ?? []).reduce((total, id) => {
          const asset = [...responsePlayer.bank, ...responsePlayer.properties.flat()].find(
            (card) => card.id === id,
          );
          return total + (asset?.value ?? 0);
        }, 0);
        const payment = transferSelectedPayment(
          responsePlayer,
          actor,
          pending.rentAmount,
          data.paymentCardIds ?? [],
        );
        if (!payment.success) return callback(payment);
        addGameLog(
          targetRoom,
          `${responsePlayer.name} paid M${paidTotal} to ${actor.name} for ${pending.cardName}.`,
        );
        io.to(responsePlayer.id).emit("your-hand", responsePlayer.hand);
      }
      advancePending(io, data.roomId, targetRoom, data.justSayNo);
      callback({ success: true });
    },
  );
};
