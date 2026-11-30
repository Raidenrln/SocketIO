import { useMemo, useState } from "react";
import type { Card } from "../models/cardModel";
import type { PublicPlayer } from "../models/playerModel";
import { propertyConfig } from "../constants/propertyConfig";
import { socket } from "../socket";
import { useSelectedCard } from "../context/selectedCard/useSelectedCard";
import PropertyCard from "./CardDesigns/PropertyCard";

type Props = {
  card: Card;
  roomId: string;
  player: PublicPlayer;
  hand: Card[];
  opponents: PublicPlayer[];
  onClose: () => void;
};

const ActionPlayModal = ({ card, roomId, player, hand, opponents, onClose }: Props) => {
  const [targetId, setTargetId] = useState(opponents[0]?.id ?? "");
  const [color, setColor] = useState("");
  const [targetPropertyId, setTargetPropertyId] = useState("");
  const [ownPropertyId, setOwnPropertyId] = useState("");
  const [targetSetIndex, setTargetSetIndex] = useState("");
  const [doubleRentCardId, setDoubleRentCardId] = useState("");
  const [error, setError] = useState("");
  const { handleSelectedCard } = useSelectedCard();
  const target = opponents.find((opponent) => opponent.id === targetId);
  const ownColors = useMemo(
    () => player.properties.map((set) => set.find((property) => property.color)?.color).filter(Boolean) as string[],
    [player.properties],
  );
  const isDoubleRent = card.name.toLowerCase() === "double rent";
  const selectedRentCard = isDoubleRent ? hand.find((candidate) => candidate.id === doubleRentCardId && candidate.type === "rent") : card;
  const rentColors = selectedRentCard?.isWildcard
    ? ownColors
    : [selectedRentCard?.color, selectedRentCard?.secondaryColor].filter((candidate): candidate is string => Boolean(candidate && ownColors.includes(candidate)));
  const targetProperties = target?.properties.flatMap((set) => set).filter((property) => property.type === "property") ?? [];
  const ownProperties = player.properties.flatMap((set) => set).filter((property) => property.type === "property");
  const targetSets = target?.properties ?? [];

  const sendAction = () => {
    setError("");
    socket.emit(
      "play-action",
      {
        roomId,
        playerId: player.id,
        cardId: card.id,
        targetId: selectedRentCard?.name === "Wild Rent" || ["Debt Collector", "Sly Deal", "Force Deal", "Deal Breaker"].includes(card.name) ? targetId : undefined,
        color: color || undefined,
        doubleRentCardId: doubleRentCardId || undefined,
        targetPropertyCardId: targetPropertyId || undefined,
        actorPropertyCardId: ownPropertyId || undefined,
        targetSetIndex: targetSetIndex === "" ? undefined : Number(targetSetIndex),
      },
      (response: { success: boolean; message?: string }) => {
        if (!response.success) {
          setError(response.message ?? "Could not play this card.");
          return;
        }
        handleSelectedCard(null);
        onClose();
      },
    );
  };

  const isRentPlay = card.type === "rent" || isDoubleRent;
  const needsTarget = ["Wild Rent", "Debt Collector", "Sly Deal", "Force Deal", "Deal Breaker"].includes(isDoubleRent ? selectedRentCard?.name ?? "" : card.name);
  const needsProperty = ["Sly Deal", "Force Deal"].includes(card.name);
  const needsOwnProperty = card.name === "Force Deal";
  const needsSet = ["Deal Breaker", "House", "Hotel"].includes(card.name);
  const supported = needsTarget || ["Rent", "It's My Birthday", "Pass Go", "House", "Hotel"].includes(card.name) || isDoubleRent;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <section className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Play {card.name}</h2>
            <p className="text-sm text-gray-600">Choose what this action affects.</p>
          </div>
          <button className="rounded border px-3 py-1" onClick={onClose}>Close</button>
        </div>

        {!supported && <p className="rounded bg-amber-50 p-3 text-sm">This action is not supported yet. You can bank it instead.</p>}
        {isDoubleRent && (
          <label className="mb-3 block text-sm font-medium">
            Rent card to double
            <select className="mt-1 w-full rounded border p-2" value={doubleRentCardId} onChange={(event) => { setDoubleRentCardId(event.target.value); setColor(""); }}>
              <option value="">Choose a rent card</option>
              {hand.filter((candidate) => candidate.type === "rent").map((rentCard) => <option key={rentCard.id} value={rentCard.id}>{rentCard.name}</option>)}
            </select>
          </label>
        )}
        {needsTarget && (
          <label className="mb-3 block text-sm font-medium">
            Player
            <select className="mt-1 w-full rounded border p-2" value={targetId} onChange={(event) => { setTargetId(event.target.value); setTargetPropertyId(""); setTargetSetIndex(""); }}>
              {opponents.map((opponent) => <option key={opponent.id} value={opponent.id}>{opponent.name}</option>)}
            </select>
          </label>
        )}
        {isRentPlay && (
          <label className="mb-3 block text-sm font-medium">
            Property color to charge
          <select className="mt-1 w-full rounded border p-2" value={color} onChange={(event) => setColor(event.target.value)}>
              <option value="">Choose a color</option>
              {[...new Set(rentColors)].map((candidate) => <option key={candidate} value={candidate}>{candidate.replace("_", " ")}</option>)}
            </select>
            {rentColors.length === 0 && <span className="mt-1 block text-xs text-red-700">You need a matching property set before playing this rent card.</span>}
          </label>
        )}
        {needsProperty && (
          <div className="mb-3">
            <p className="mb-2 text-sm font-medium">Choose an opponent property</p>
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {targetProperties.map((property) => (
                <button key={property.id} type="button" className={`rounded border-2 p-1 ${targetPropertyId === property.id ? "border-blue-700 bg-blue-50" : "border-gray-200"}`} onClick={() => setTargetPropertyId(property.id)}>
                  <PropertyCard card={property} />
                </button>
              ))}
            </div>
            {targetProperties.length === 0 && <p className="text-sm text-gray-600">This player has no properties to choose.</p>}
          </div>
        )}
        {needsOwnProperty && (
          <label className="mb-3 block text-sm font-medium">
            Your property to swap
            <select className="mt-1 w-full rounded border p-2" value={ownPropertyId} onChange={(event) => setOwnPropertyId(event.target.value)}>
              <option value="">Choose one of your properties</option>
              {ownProperties.map((property) => <option key={property.id} value={property.id}>{property.name} ({property.color ?? "wild"})</option>)}
            </select>
          </label>
        )}
        {needsSet && (
          <label className="mb-3 block text-sm font-medium">
            {card.name === "Deal Breaker" ? "Complete set to steal" : "Complete set to build on"}
            <select className="mt-1 w-full rounded border p-2" value={targetSetIndex} onChange={(event) => setTargetSetIndex(event.target.value)}>
              <option value="">Choose a complete set</option>
              {(card.name === "Deal Breaker" ? targetSets : player.properties).map((set, index) => {
                const setColor = set.find((property) => property.color)?.color as keyof typeof propertyConfig | undefined;
                const complete = Boolean(setColor && propertyConfig[setColor] && set.length >= propertyConfig[setColor].set);
                const hasHouse = set.some((setCard) => setCard.name === "House");
                return complete && (card.name !== "Hotel" || hasHouse) ? <option key={index} value={index}>{setColor} set ({set.length} cards)</option> : null;
              })}
            </select>
          </label>
        )}
        {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button className="rounded border px-4 py-2" onClick={onClose}>Cancel</button>
          <button
            className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-40"
            disabled={!supported || (isDoubleRent && !doubleRentCardId) || (needsTarget && !targetId) || (isRentPlay && (!color || !rentColors.includes(color))) || (needsProperty && !targetPropertyId) || (needsOwnProperty && !ownPropertyId) || (needsSet && targetSetIndex === "")}
            onClick={sendAction}
          >
            Play card
          </button>
        </div>
      </section>
    </div>
  );
};

export default ActionPlayModal;
