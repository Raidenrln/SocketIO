import { Card } from "./cardModel";
import { Player, PublicPlayer } from "./playerModel";

export interface PrivateRoom {
  hostId: string;
  name: string;
  players: Player[];
  maxPlayers: number;
  status: "waiting" | "playing" | "finished";
  deck: Card[];
  discardPile: Card[];
  gameLog: string[];
  currentPlayerIndex: number;
  turn: number;
  playsThisTurn: number;
  pendingAction?: PendingAction;
}

export interface PendingAction {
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
}

export interface PublicRoom {
  hostId: string;
  name: string;
  players: PublicPlayer[];
  maxPlayers: number;
  status: "waiting" | "playing" | "finished";
  deck: number;
  discardPile: Card[];
  gameLog: string[];
  currentPlayerIndex: number;
  turn: number;
  playsThisTurn: number;
  pendingAction?: PendingAction;
}
