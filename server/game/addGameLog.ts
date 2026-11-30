import type { PrivateRoom } from "../types/lobbyModel";

export const addGameLog = (targetRoom: PrivateRoom, message: string) => {
  targetRoom.gameLog ??= [];
  targetRoom.gameLog.push(`Turn ${targetRoom.turn}: ${message}`);
  if (targetRoom.gameLog.length > 100) targetRoom.gameLog.shift();
};
