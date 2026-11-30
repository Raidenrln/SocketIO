import type { Card } from "./cardModel";
import type { PublicPlayer } from "./playerModel";

export type RoomModel = {
  name: string;
  hostId: string;
  players: PublicPlayer[];
  maxPlayers: number;
  status: "waiting" | "playing";
  deck: number;
  discardPile: Card[];
  gameLog: string[];
  currentPlayerIndex: number;
  turn: number;
  playsThisTurn: number;
  pendingAction?: {
    cardId: string;
    cardName: string;
    actorId: string;
    targetIds: string[];
    currentTargetIndex: number;
    targetPropertyCardId?: string;
    actorPropertyCardId?: string;
    targetSetIndex?: number;
    rentAmount?: number;
    responsePlayerId?: string;
    justSayNoCount?: number;
  };
};

export type LobbyResponseModel = {
  id: string;
  room: RoomModel;
  success: boolean;
};
