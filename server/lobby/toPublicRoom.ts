import { PrivateRoom, PublicRoom } from "../types/lobbyModel";

export const toPublicRoom = (privateRoom: PrivateRoom): PublicRoom => {
  return {
    hostId: privateRoom.hostId,
    name: privateRoom.name,
    maxPlayers: privateRoom.maxPlayers,
    status: privateRoom.status,
    deck: privateRoom.deck.length,
    discardPile: privateRoom.discardPile,
    gameLog: privateRoom.gameLog ?? [],
    currentPlayerIndex: privateRoom.currentPlayerIndex,
    turn: privateRoom.turn,
    playsThisTurn: privateRoom.playsThisTurn,
    pendingAction: privateRoom.pendingAction,
    players: privateRoom.players.map((player) => ({
      id: player.id,
      name: player.name,
      handCount: player.hand.length,
      bank: player.bank,
      properties: player.properties,
    })),
  };
};
