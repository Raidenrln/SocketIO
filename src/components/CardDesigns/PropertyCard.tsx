import { useState, type CSSProperties } from "react";
import { propertyConfig } from "../../constants/propertyConfig";
import type { Card } from "../../models/cardModel";
import { RefreshCcwDot } from "lucide-react";

type PropertyCardModel = {
  card: Card;
};

const PropertyCard = ({ card }: PropertyCardModel) => {
  const [showSecondary, setShowSecondary] = useState(false);

  if (card.type !== "property") return;
  const primaryColor = card.color;
  const secondaryColor = card.secondaryColor;

  const primaryHex = primaryColor ? propertyConfig[primaryColor].hex : "#ffffff";

  const secondaryHex = secondaryColor ? propertyConfig[secondaryColor].hex : "#ffffff";

  const primaryRent = primaryColor ? propertyConfig[primaryColor].rentPrice : [];

  const secondaryRent = secondaryColor ? propertyConfig[secondaryColor].rentPrice : [];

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
    <div key={card.id} className={`w-full min-w-32 max-w-32 h-45 bg-white rounded-sm`}>
      <div className="p-2 h-full">
        <div className="p-2 relative border h-full">
          <div className="flex bg-white h-5 w-5 rounded-full items-center justify-center absolute border left-0.5 top-0.5">
            <span className="text-[10px] font-semibold">{card.value}M</span>
          </div>
          <div className="bg-white border" style={backgroundColor}>
            <p className="text-caption whitespace-normal wrap-break-word text-center p-2 font-semibold">
              {card.name}
            </p>
          </div>
          <div className="flex flex-col gap-1 px-2 relative">
            <div className="flex justify-between">
              <span className="text-[10px]">No.</span>
              <span className="text-[10px]">Rent</span>
            </div>
            <div className="flex">
              <div className="w-full flex flex-col gap-1">
                {showSecondary
                  ? secondaryRent.map((price, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="flex gap-0.5">
                          {Array.from({ length: i + 1 }, (_, j) => (
                            <div
                              key={j}
                              className="w-2 h-3 rounded-xs"
                              style={{ backgroundColor: secondaryHex }}
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between w-5">
                          <span className="text-[10px] text-center font-semibold">₱{price}M</span>
                        </div>
                      </div>
                    ))
                  : primaryRent.map((price, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="flex gap-0.5">
                          {Array.from({ length: i + 1 }, (_, j) => (
                            <div
                              key={j}
                              className="w-2 h-3 rounded-xs"
                              style={{ backgroundColor: primaryHex }}
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between w-5">
                          <span className="text-[10px] text-center font-semibold">₱{price}M</span>
                        </div>
                      </div>
                    ))}
              </div>
            </div>
            {secondaryColor && (
              <div
                className="absolute left-1/2 -translate-x-1/2 cursor-pointer transition-transform duration-200 hover:scale-110"
                onClick={() => setShowSecondary((prev) => !prev)}
              >
                <RefreshCcwDot size={16} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
