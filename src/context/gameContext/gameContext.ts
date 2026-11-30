import { createContext } from "react";
import type { Card } from "../../models/cardModel";

interface GameContextType {
  hand: Card[];
  handlePlacingCard: (cardId: string, playerId: string, toWhere: string) => void;
  handlePlacingExistProperty: (cardExistId: string, cardId: string, toWhere: string) => void;
  handleRotateProperty: (cardId: string) => void;
  handleMoveWildcard: (cardId: string, targetSetIndex: number, onResult?: (result: { success: boolean; message?: string }) => void) => void;
  handleRotateHandProperty: (cardId: string) => void;
}

const GameContext = createContext<GameContextType | null>(null);

export default GameContext;
