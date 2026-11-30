import { useSelectedCard } from "../context/selectedCard/useSelectedCard";
import type { Card } from "../models/cardModel";
import CardRenderer from "./CardRenderer";
import PropertyCard from "./CardDesigns/PropertyCard";
import { useGame } from "../context/gameContext/useGame";

interface HandCardModel {
  card: Card;
}
const HandCard = ({ card }: HandCardModel) => {
  const { selectedCard, handleSelectedCard } = useSelectedCard();
  const { handleRotateHandProperty } = useGame();

  return (
    <div
      onClick={() => handleSelectedCard(card)}
      className={`transition-all duration-200 ease-out ${
        card.id === selectedCard?.id
          ? "-translate-y-3 scale-105 relative border-2 border-amber-300 rounded-md shadow-md"
          : "hover:-translate-y-1 relative"
      }`}
    >
      {card.type === "property" ? (
        <PropertyCard card={card} onRotate={handleRotateHandProperty} />
      ) : <CardRenderer card={card} />}
    </div>
  );
};

export default HandCard;
