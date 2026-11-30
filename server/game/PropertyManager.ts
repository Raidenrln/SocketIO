import { Server, Socket } from "socket.io";
import { room } from "../server";
import { toPublicRoom } from "../lobby/toPublicRoom";
import { propertyConfig } from "../../src/constants/propertyConfig";
import { addGameLog } from "./addGameLog";

type ExistPropertyModel = {
  roomId: string;
  playerId: string;
  cardExistId: string;
  cardId: string;
  toWhere: string;
};

export const PropertyManager = (io: Server, socket: Socket) => {
  socket.on("move-wild-property", ({ roomId, playerId, cardId, targetSetIndex }, callBack = () => {}) => {
    const targetRoom = room.get(roomId);
    const targetPlayer = targetRoom?.players.find((p) => p.id === playerId);
    if (!targetRoom || !targetPlayer) return callBack({ success: false, message: "Player or room not found." });
    if (socket.id !== targetPlayer.id) return callBack({ success: false, message: "You can only move your own properties." });
    if (targetRoom.players[targetRoom.currentPlayerIndex]?.id !== playerId || targetRoom.pendingAction) {
      return callBack({ success: false, message: "You can only rearrange properties during your turn." });
    }

    const sourceSetIndex = targetPlayer.properties.findIndex((set) => set.some((card) => card.id === cardId));
    const sourceSet = targetPlayer.properties[sourceSetIndex];
    const card = sourceSet?.find((item) => item.id === cardId);
    const destination = targetPlayer.properties[targetSetIndex];
    if (!card || card.type !== "property" || (!card.isWildcard && !card.secondaryColor)) {
      return callBack({ success: false, message: "Choose a wild property card already on your table." });
    }
    if (!destination || targetSetIndex === sourceSetIndex) {
      return callBack({ success: false, message: "Choose a different property set." });
    }

    const destinationColor = destination.find((item) => item.type === "property" && !item.isWildcard && item.color)?.color as
      | keyof typeof propertyConfig
      | undefined;
    if (!destinationColor) return callBack({ success: false, message: "A set needs a standard property card as its base." });
    const propertyCount = destination.filter((item) => item.type === "property").length;
    if (propertyCount >= propertyConfig[destinationColor].set) {
      return callBack({ success: false, message: "That property set is already full." });
    }
    if (sourceSet.filter((item) => item.type === "property").length === 1 && sourceSet.some((item) => item.type !== "property")) {
      return callBack({ success: false, message: "Move the House or Hotel before removing the last property." });
    }
    if (card.secondaryColor && !card.isWildcard && card.color !== destinationColor) {
      if (card.secondaryColor !== destinationColor) return callBack({ success: false, message: "This wild card cannot match that set." });
      [card.color, card.secondaryColor] = [card.secondaryColor, card.color];
    }

    sourceSet.splice(sourceSet.findIndex((item) => item.id === cardId), 1);
    if (sourceSet.length === 0) targetPlayer.properties.splice(sourceSetIndex, 1);
    destination.push(card);
    addGameLog(targetRoom, `${targetPlayer.name} moved ${card.name} to the ${destinationColor} set.`);
    io.to(roomId).emit("room-updated", { id: roomId, room: toPublicRoom(targetRoom), success: true });
    callBack({ success: true });
  });

  socket.on("place-exist-property", (data: ExistPropertyModel, callBack) => {
    const targetRoom = room.get(data.roomId);
    const targetPlayer = targetRoom?.players.find((p) => p.id === data.playerId);

    if (targetRoom && targetRoom.players[targetRoom.currentPlayerIndex]?.id !== data.playerId) {
      return callBack({ success: false, message: "It is not your turn." });
    }

    if (!targetRoom) {
      console.log(targetRoom);

      return callBack({
        success: false,
        message: "Room does not exist",
      });
    }

    if (!targetPlayer) {
      return callBack({
        success: false,
        message: "This player doesn't exist",
      });
    }
    if (socket.id !== targetPlayer.id) return callBack({ success: false, message: "You can only play cards from your own hand." });

    const cardIndex = targetPlayer.hand.findIndex((c) => c.id === data.cardId);

    if (cardIndex === -1) {
      return callBack({
        success: false,
        message: "This card not exist on your hand.",
      });
    }

    const targetPlayerProperties = targetPlayer.properties.findIndex((p) =>
      p.some((c) => c.id === data.cardExistId),
    );

    if (targetPlayerProperties === -1) {
      return callBack({
        success: false,
        message: "This card not exist on your properties.",
      });
    }

    const card = targetPlayer.hand[cardIndex];
    const propertySet = targetPlayer.properties[targetPlayerProperties];
    const setColor = propertySet.find((c) => c.color)?.color as
      | keyof typeof propertyConfig
      | undefined;
    const cap = setColor ? propertyConfig[setColor].set : Infinity;
    const matchesSet = card.isWildcard || card.color === setColor;
    if (card.type !== "property" || !matchesSet || propertySet.length >= cap) {
      return callBack({ success: false, message: "This property set cannot accept that card." });
    }
    if (targetRoom.playsThisTurn >= 3) {
      return callBack({ success: false, message: "You have played three cards this turn." });
    }
    propertySet.push(card);
    targetPlayer.hand.splice(cardIndex, 1);
    targetRoom.playsThisTurn += 1;
    addGameLog(targetRoom, `${targetPlayer.name} added ${card.name} to a property set.`);

    io.to(targetPlayer.id).emit("your-hand", targetPlayer.hand);
    io.to(data.roomId).emit("room-updated", {
      id: data.roomId,
      room: toPublicRoom(targetRoom),
      success: true,
    });
    callBack({ success: true });
  });

  socket.on("rotate-property", ({ roomId, playerId, cardId }, callBack = () => {}) => {
    const targetRoom = room.get(roomId);
    const targetPlayer = targetRoom?.players.find((p) => p.id === playerId);
    const card = targetPlayer?.properties.flat().find((c) => c.id === cardId);
    if (!targetRoom || !targetPlayer || !card || !card.color || !card.secondaryColor) {
      return callBack({ success: false, message: "Rotatable property not found." });
    }
    [card.color, card.secondaryColor] = [card.secondaryColor, card.color];
    addGameLog(targetRoom, `${targetPlayer.name} rotated ${card.name} to ${card.color}.`);
    io.to(roomId).emit("room-updated", {
      id: roomId,
      room: toPublicRoom(targetRoom),
      success: true,
    });
    callBack({ success: true });
  });

  socket.on("rotate-hand-property", ({ roomId, playerId, cardId }, callBack = () => {}) => {
    const targetRoom = room.get(roomId);
    const targetPlayer = targetRoom?.players.find((p) => p.id === playerId);
    const card = targetPlayer?.hand.find((c) => c.id === cardId);
    if (
      !targetRoom ||
      !targetPlayer ||
      !card ||
      card.type !== "property" ||
      !card.color ||
      !card.secondaryColor
    ) {
      return callBack({ success: false, message: "Rotatable hand property not found." });
    }
    [card.color, card.secondaryColor] = [card.secondaryColor, card.color];
    addGameLog(targetRoom, `${targetPlayer.name} rotated ${card.name} in hand to ${card.color}.`);
    io.to(targetPlayer.id).emit("your-hand", targetPlayer.hand);
    callBack({ success: true });
  });
};
