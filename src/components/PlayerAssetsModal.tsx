import type { PublicPlayer } from "../models/playerModel";
import CardRenderer from "./CardRenderer";

type Props = { player: PublicPlayer; view: "bank" | "properties"; onClose: () => void };

const PlayerAssetsModal = ({ player, view, onClose }: Props) => {
  const bankTotal = player.bank.reduce((total, card) => total + card.value, 0);
  const propertyCount = player.properties.flat().filter((card) => card.type === "property").length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <section
        className="max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-4 text-gray-900 shadow-xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{player.name}'s {view === "bank" ? "bank" : "properties"}</h2>
            {view === "bank" && <p className="text-sm text-gray-600">Bank total: M{bankTotal}</p>}
          </div>
          <button className="rounded border px-3 py-2" onClick={onClose}>Close</button>
        </div>

        {view === "bank" ? (
          <>
            <h3 className="mb-2 font-semibold">Bank ({player.bank.length})</h3>
            {player.bank.length ? (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {player.bank.map((card) => <CardRenderer key={card.id} card={card} />)}
              </div>
            ) : <p className="text-sm text-gray-500">No bank cards.</p>}
          </>
        ) : (
          <>
            <h3 className="mb-2 font-semibold">Properties ({propertyCount})</h3>
            {player.properties.length ? (
              <div className="space-y-4">
                {player.properties.map((set, index) => (
                  <div key={index} className="overflow-x-auto rounded border border-gray-200 p-2">
                    <p className="mb-2 text-xs font-medium text-gray-600">Set {index + 1}</p>
                    <div className="flex gap-2">
                      {set.map((card) => <CardRenderer key={card.id} card={card} />)}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-gray-500">No properties yet.</p>}
          </>
        )}
      </section>
    </div>
  );
};

export default PlayerAssetsModal;
