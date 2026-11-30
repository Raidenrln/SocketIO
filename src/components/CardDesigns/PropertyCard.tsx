import type { CSSProperties } from "react";
import { propertyConfig } from "../../constants/propertyConfig";
import type { Card } from "../../models/cardModel";
import { ArrowLeftRight, RefreshCcwDot } from "lucide-react";

type PropertyCardModel = {
  card: Card;
  onRotate?: (cardId: string) => void;
  onMove?: (cardId: string) => void;
};

const PropertyCard = ({ card, onRotate, onMove }: PropertyCardModel) => {
  if (card.type !== "property") return;
  const primaryColor = card.color;
  const secondaryColor = card.secondaryColor;

  const primaryHex = primaryColor ? propertyConfig[primaryColor].hex : "#ffffff";

  const secondaryHex = secondaryColor ? propertyConfig[secondaryColor].hex : "#ffffff";

  const primaryRent = primaryColor ? propertyConfig[primaryColor].rentPrice : [];
  const darkTitleColors = new Set(["light_blue", "light_green", "yellow", "orange", "green"]);
  const titleTextColor = primaryColor && darkTitleColors.has(primaryColor) ? "#1a1a1a" : "#ffffff";

  const backgroundColor: CSSProperties = card.isWildcard
    ? {
        background: `linear-gradient(135deg, #FF0000 ,#FF7F00 ,#FFFF00 ,#00FF00 ,#0000FF ,#4B0082 ,#9400D3)`,
      }
    : card.secondaryColor
      ? { background: `linear-gradient(150deg, ${primaryHex} 49.5%, ${secondaryHex} 50.5%)` }
      : {
          backgroundColor: primaryHex,
        };

  return (
    <div key={card.id} className="game-card bg-white rounded-sm text-gray-900">
      <div className="h-full p-1">
        <div className="relative h-full border p-1">
          <div className="flex bg-white h-5 w-5 rounded-full items-center justify-center absolute border left-0.5 top-0.5">
            <span className="text-[10px] font-semibold">{card.value}M</span>
          </div>
          <div className="bg-white border" style={backgroundColor}>
            <p
              className="whitespace-normal wrap-break-word p-1 text-center text-[11px] leading-tight font-semibold"
              style={{ color: titleTextColor }}
            >
              {card.name}
            </p>
          </div>
          <div className="relative flex flex-col gap-0 px-1 text-gray-900">
            <div className="flex justify-between">
              <span className="text-[9px] leading-none">No.</span>
              <span className="text-[9px] leading-none">Rent</span>
            </div>
            <div className="flex">
              <div className="flex w-full flex-col gap-1">
                {primaryRent.map((price, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex gap-0.5">
                      {Array.from({ length: i + 1 }, (_, j) => (
                        <div
                          key={j}
                          className="h-3 w-2 rounded-xs"
                          style={{ backgroundColor: primaryHex }}
                        />
                      ))}
                    </div>
                    <div className="flex w-10 shrink-0 items-center justify-end">
                      <span className="whitespace-nowrap text-right text-[9px] leading-none font-semibold">
                        ₱{price}M
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {secondaryColor && onRotate && (
              <button
                type="button"
                aria-label={`Rotate ${card.name} color`}
                className="absolute z-20 left-1/2 -translate-x-1/2 cursor-pointer transition-transform duration-200 hover:scale-110"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onRotate(card.id);
                }}
              >
                <RefreshCcwDot size={16} />
              </button>
            )}
            {(card.isWildcard || secondaryColor) && onMove && (
              <button
                type="button"
                aria-label={`Move ${card.name} to another property set`}
                title="Move to another property set"
                className="absolute bottom-0 right-0 z-20 rounded bg-white/90 p-0.5 text-gray-900 hover:bg-white"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onMove(card.id);
                }}
              >
                <ArrowLeftRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
