import type { PrivateRoom } from "../types/lobbyModel";
import type { Player } from "../types/playerModel";

export const drawCards = (room: PrivateRoom, player: Player, count: number) => {
  for (let i = 0; i < count; i += 1) {
    if (room.deck.length === 0 && room.discardPile.length > 0) {
      room.deck = [...room.discardPile];
      for (let j = room.deck.length - 1; j > 0; j -= 1) {
        const k = Math.floor(Math.random() * (j + 1));
        [room.deck[j], room.deck[k]] = [room.deck[k], room.deck[j]];
      }
      room.discardPile = [];
    }
    const card = room.deck.pop();
    if (!card) break;
    player.hand.push(card);
  }
};
