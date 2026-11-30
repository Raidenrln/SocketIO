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
  if (card.type !== "property") return;

  const isMatch = selectedCard?.isWildcard
    ? true
    : card.color === selectedCard?.color ||
      card.color === selectedCard?.secondaryColor ||
      (card.secondaryColor !== undefined && card.secondaryColor === selectedCard?.secondaryColor);

  return (
    <div
      className={`${(selectedCard && isMatch) || (selectedCard && selectedCard.type === "property" && card.isWildcard) ? "z-10 -translate-y-1 scale-105 " : ""}`}
      onClick={() => {
        console.log("color: ", isMatch);
        handlePlacingExistProperty(card.id, selectedCard!.id, "existProperty");
      }}
    >
      <CardRenderer card={card} />
    </div>
  );
};

export default PropertyCardTable;
