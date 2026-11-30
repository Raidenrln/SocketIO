import { Server, Socket } from "socket.io";
import { room } from "../server";
import { toPublicRoom } from "../lobby/toPublicRoom";
import { drawCards } from "./drawCards";
import { addGameLog } from "./addGameLog";

interface TurnManagerModel {
  roomId: string;
  playerId: string;
  discardCardIds?: string[];
}

export const turnManager = (io: Server, socket: Socket) => {
  socket.on("end-turn", (data: TurnManagerModel, callback) => {
    const roomx = room.get(data.roomId);
    const targetPlayer = roomx?.players.find((p) => p.id === data.playerId);

    if (!roomx) {
      return callback({
        message: "The room doesn't exist.",
        success: false,
      });
    }

    if (!targetPlayer) {
      return callback({
        message: "The player doesn't exist",
        success: false,
      });
    }
    if (socket.id !== targetPlayer.id) return callback({ success: false, message: "You can only end your own turn." });

    if (roomx.players[roomx.currentPlayerIndex].id !== targetPlayer.id) {
      return callback({
        message: "Is not your turn.",
        success: false,
      });
    }

    if (roomx.pendingAction) {
      return callback({ success: false, message: "Resolve the pending action before ending the turn." });
    }

    const discardIds = data.discardCardIds ?? [];
    const requiredDiscardCount = Math.max(0, targetPlayer.hand.length - 7);
    if (discardIds.length !== requiredDiscardCount || new Set(discardIds).size !== discardIds.length) {
      return callback({ success: false, message: `Choose exactly ${requiredDiscardCount} card(s) to discard.` });
    }
    const discardCards = discardIds.map((id) => targetPlayer.hand.find((card) => card.id === id));
    if (discardCards.some((card) => !card)) return callback({ success: false, message: "One or more selected cards are no longer in your hand." });
    for (const card of discardCards) {
      if (card) roomx.discardPile.push(card);
    }
    targetPlayer.hand = targetPlayer.hand.filter((card) => !discardIds.includes(card.id));
    if (discardIds.length) io.to(targetPlayer.id).emit("your-hand", targetPlayer.hand);
    if (discardIds.length) addGameLog(roomx, `${targetPlayer.name} discarded ${discardIds.length} card(s) at end of turn.`);

    roomx.currentPlayerIndex = (roomx.currentPlayerIndex + 1) % roomx.players.length;
    roomx.playsThisTurn = 0;
    const nextPlayer = roomx.players[roomx.currentPlayerIndex];
    addGameLog(roomx, `${targetPlayer.name} ended their turn. ${nextPlayer.name}'s turn started.`);
    drawCards(roomx, nextPlayer, nextPlayer.hand.length === 0 ? 5 : 2);
    io.to(nextPlayer.id).emit("your-hand", nextPlayer.hand);
    roomx.turn += 1;

    io.to(data.roomId).emit("room-updated", {
      id: data.roomId,
      room: toPublicRoom(roomx),
      success: true,
    });
    callback({ success: true, message: "Turn ended." });
  });
};
