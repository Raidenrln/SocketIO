import { useGame } from "../context/gameContext/useGame";
import { useSelectedCard } from "../context/selectedCard/useSelectedCard";
import type { Card } from "../models/cardModel";
import PropertyCard from "./CardDesigns/PropertyCard";

interface PropertyCardTable {
  card: Card;
  onMove?: (cardId: string) => void;
}

const PropertyCardTable = ({ card, onMove }: PropertyCardTable) => {
  const { selectedCard } = useSelectedCard();
  const { handlePlacingExistProperty, handleRotateProperty } = useGame();

  if (card.type !== "property") return null;

  const isSelectedWildcard = selectedCard?.isWildcard === true;

  const isMatch = isSelectedWildcard || card.color === selectedCard?.color;

  const canPlace =
    selectedCard !== null &&
    selectedCard !== undefined &&
    (isMatch || (selectedCard.type === "property" && card.isWildcard));

  return (
    <div
      className={`
        transition-all duration-200
        ${canPlace ? "z-10 -translate-y-1 scale-105 cursor-pointer" : ""}
      `}
      onClick={() => {
        if (!canPlace || !selectedCard) return;

        handlePlacingExistProperty(card.id, selectedCard.id, "existProperty");
      }}
    >
      <PropertyCard card={card} onRotate={handleRotateProperty} onMove={onMove} />
    </div>
  );
};

export default PropertyCardTable;
