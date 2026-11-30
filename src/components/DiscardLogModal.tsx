import type { Card } from "../models/cardModel";
import CardRenderer from "./CardRenderer";

type Props = { discardPile?: Card[]; gameLog?: string[]; onClose: () => void };

const DiscardLogModal = ({ discardPile, gameLog, onClose }: Props) => {
  const cards = discardPile ?? [];
  const entries = gameLog ?? [];
  const lastCard = cards[cards.length - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <section className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-4 text-gray-900 shadow-xl sm:p-6" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Discard pile</h2>
            <p className="text-sm text-gray-600">{cards.length} discarded cards</p>
          </div>
          <button className="rounded border px-3 py-2" onClick={onClose}>Close</button>
        </div>

        <div className="mb-6">
          <h3 className="mb-2 font-semibold">Last discarded card</h3>
          {lastCard ? <CardRenderer card={lastCard} /> : <p className="text-sm text-gray-500">Nothing has been discarded yet.</p>}
        </div>
        <div>
          <h3 className="mb-2 font-semibold">Game log</h3>
          {entries.length ? (
            <ol className="max-h-56 space-y-2 overflow-y-auto rounded border border-gray-200 p-3">
              {[...entries].reverse().map((entry, index) => (
                <li key={`${index}-${entry}`} className="border-b border-gray-100 pb-2 text-sm last:border-0">{entry}</li>
              ))}
            </ol>
          ) : <p className="text-sm text-gray-500">No game events yet.</p>}
        </div>
      </section>
    </div>
  );
};

export default DiscardLogModal;
