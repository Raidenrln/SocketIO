import type { Server, Socket } from "socket.io";
import { room } from "../server";
import { toPublicRoom } from "../lobby/toPublicRoom";
import { addGameLog } from "./addGameLog";

export const cardManager = (io: Server, socket: Socket) => {
  socket.on("place-card", ({ roomId, cardId, playerId, toWhere }, callBack) => {
    const targetRoom = room.get(roomId);

    if (!targetRoom) {
      return callBack({
        success: false,
        message: "Room does not exist",
      });
    }

    const targetPlayer = targetRoom?.players.find((p) => p.id === playerId);

    if (!targetPlayer) {
      return callBack({
        success: false,
        message: "Player does not exist",
      });
    }
    if (socket.id !== targetPlayer.id) return callBack({ success: false, message: "You can only play cards from your own hand." });

    if (targetRoom.players[targetRoom.currentPlayerIndex].id !== targetPlayer.id) {
      return callBack({
        success: false,
        message: `Its ${targetRoom.players[targetRoom.currentPlayerIndex].name} turn.`,
      });
    }

    if (targetRoom.pendingAction) return callBack({ success: false, message: "Resolve the pending action first." });
    if (targetRoom.playsThisTurn >= 3) return callBack({ success: false, message: "You have played three cards this turn." });

    const cardIndex = targetPlayer.hand.findIndex((c) => c.id === cardId);

    if (cardIndex === -1) {
      return callBack({
        success: false,
        message: "This card does not exist",
      });
    }

    const targetPlayerCard = targetPlayer.hand[cardIndex];

    if (toWhere === "property") {
      if (targetPlayerCard.type !== "property") {
        return callBack({
          success: false,
          message: "You can't put that card here.",
        });
      }

      targetPlayer.hand.splice(cardIndex, 1);
      targetPlayer.properties.push([targetPlayerCard]);
      targetRoom.playsThisTurn += 1;
      addGameLog(targetRoom, `${targetPlayer.name} placed ${targetPlayerCard.name} as a new property set.`);
    } else if (toWhere === "bank") {
      if (targetPlayerCard.type === "property" || targetPlayerCard.value === 0) {
        return callBack({
          success: false,
          message: "You can't put that card here.",
        });
      }

      targetPlayer.hand.splice(cardIndex, 1);
      targetPlayer.bank.push(targetPlayerCard);
      targetRoom.playsThisTurn += 1;
      addGameLog(targetRoom, `${targetPlayer.name} banked ${targetPlayerCard.name} (M${targetPlayerCard.value}).`);
    }

    io.to(targetPlayer.id).emit("your-hand", targetPlayer.hand);
    io.to(roomId).emit("room-updated", {
      id: roomId,
      room: toPublicRoom(targetRoom),
      success: true,
    });

    callBack({ success: true });
  });
};
