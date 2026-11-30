import { useEffect, useState } from "react";
import GameContext from "./gameContext";
import type { Card } from "../../models/cardModel";
import { socket } from "../../socket";
import { useLobby } from "../lobbyContext/useLobby";
import { useSelectedCard } from "../selectedCard/useSelectedCard";

export const GameProvider = ({ children }: { children: React.ReactNode }) => {
  const [hand, setHand] = useState<Card[]>([]);
  const { lobby } = useLobby();
  const { selectedCard, handleSelectedCard, handleReplaceSelectedCard } = useSelectedCard();
  // User draw card

  const handlePlacingCard = (playerId: string, cardId: string, toWhere: string) => {
    // console.log("Player Card:", playerId, cardId);
    socket.emit(
      "place-card",
      {
        roomId: lobby.id,
        cardId,
        playerId,
        toWhere,
      },
      (response: { success: boolean; message: string }) => {
        if (!response.success) {
          throw new Error(response.message);
        }
      },
    );
    handleSelectedCard(null);
  };

  const handlePlacingExistProperty = (cardExistId: string, cardId: string, toWhere: string) => {
    if (toWhere === "existProperty") {
      socket.emit(
        "place-exist-property",
        { roomId: lobby.id, playerId: socket.id, cardExistId, cardId, toWhere },
        (response: { success: boolean; message?: string }) => {
          console.log(response);
          console.log("LobbyId:", lobby.id);
        },
      );
    }
  };

  const handleRotateProperty = (cardId: string) => {
    socket.emit("rotate-property", { roomId: lobby.id, playerId: socket.id, cardId });
  };

  const handleMoveWildcard = (cardId: string, targetSetIndex: number, onResult?: (result: { success: boolean; message?: string }) => void) => {
    socket.emit("move-wild-property", { roomId: lobby.id, playerId: socket.id, cardId, targetSetIndex }, onResult);
  };

  const handleRotateHandProperty = (cardId: string) => {
    const playerId = lobby.room.players.find((player) => player.id === socket.id)?.id;
    if (!playerId) return;

    const rotatedHand = hand.map((card) =>
      card.id === cardId && card.color && card.secondaryColor
        ? { ...card, color: card.secondaryColor, secondaryColor: card.color }
        : card,
    );
    setHand(rotatedHand);
    const rotatedCard = rotatedHand.find((card) => card.id === cardId);
    if (rotatedCard && selectedCard?.id === cardId) {
      handleReplaceSelectedCard(rotatedCard);
    }

    socket.emit(
      "rotate-hand-property",
      { roomId: lobby.id, playerId, cardId },
      (response: { success: boolean; message?: string }) => {
        if (!response.success) console.error(response.message ?? "Could not rotate property card.");
      },
    );
  };

  useEffect(() => {
    const handleHand = (cards: Card[]) => {
      setHand(cards);
      if (selectedCard) {
        handleReplaceSelectedCard(cards.find((card) => card.id === selectedCard.id) ?? null);
      }
      // console.log("Updated hand:", cards);
    };

    socket.on("your-hand", handleHand);

    return () => {
      socket.off("your-hand", handleHand);
    };
  }, [selectedCard, handleReplaceSelectedCard]);

  return (
    <GameContext.Provider
      value={{
        hand,
        handlePlacingCard,
        handlePlacingExistProperty,
        handleRotateProperty,
        handleMoveWildcard,
        handleRotateHandProperty,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};
