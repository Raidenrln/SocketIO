import { useGame } from "../context/gameContext/useGame";
import { useSelectedCard } from "../context/selectedCard/useSelectedCard";
import type { Card } from "../models/cardModel";
import CardRenderer from "./CardRenderer";

interface PropertyCardTable {
  card: Card;
}

const PropertyCardTable = ({ card }: PropertyCardTable) => {
  const { selectedCard } = useSelectedCard();
  const { handlePlacingExistProperty } = useGame();

  if (card.type !== "property") return null;

  const isSelectedWildcard = selectedCard?.isWildcard === true;

  const isPrimaryColorMatch = card.color === selectedCard?.color;

  const isSecondaryColorMatch = card.color === selectedCard?.secondaryColor;

  const isSelectedSecondaryMatch =
    card.secondaryColor !== undefined && card.secondaryColor === selectedCard?.color;

  const isSelectedSecondaryColorMatch =
    card.secondaryColor !== undefined && card.secondaryColor === selectedCard?.secondaryColor;

  const isMatch =
    isSelectedWildcard ||
    isPrimaryColorMatch ||
    isSecondaryColorMatch ||
    isSelectedSecondaryMatch ||
    isSelectedSecondaryColorMatch;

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
      <CardRenderer card={card} />
    </div>
  );
};

export default PropertyCardTable;
