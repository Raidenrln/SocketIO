import { useMemo, useState } from "react";
import type { Card } from "../models/cardModel";
import { socket } from "../socket";

type Props = {
  roomId: string;
  playerId: string;
  actorName: string;
  cardName: string;
  rentAmount?: number;
  hand: Card[];
  bank: Card[];
  properties: Card[][];
  isCounter: boolean;
};

const ActionResponseModal = ({ roomId, playerId, actorName, cardName, rentAmount, hand, bank, properties, isCounter }: Props) => {
  const assets = useMemo(
    () => [...bank, ...properties.flat().filter((card) => card.type === "property")],
    [bank, properties],
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const selectedValue = assets.filter((card) => selectedIds.includes(card.id)).reduce((total, card) => total + card.value, 0);
  const availableValue = assets.reduce((total, card) => total + card.value, 0);
  const minimumPayment = Math.min(rentAmount ?? 0, availableValue);
  const toggleCard = (cardId: string) => setSelectedIds((current) => current.includes(cardId) ? current.filter((id) => id !== cardId) : [...current, cardId]);

  const respond = (justSayNo: boolean) => {
    setError("");
    socket.emit(
      "respond-action",
      { roomId, playerId, justSayNo, paymentCardIds: justSayNo ? [] : selectedIds },
      (response: { success: boolean; message?: string }) => {
        if (!response.success) setError(response.message ?? "Could not respond to this action.");
      },
    );
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3">
      <section className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white p-5 text-gray-900 shadow-xl">
        <h2 className="text-lg font-bold">{actorName} played {cardName}</h2>
        {isCounter ? (
          <p className="my-3">A Just Say No was played. You may counter it with your own Just Say No.</p>
        ) : rentAmount !== undefined ? (
          <>
            <p className="my-2">You owe M{rentAmount}. Choose payment from your bank or properties.</p>
            <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {assets.map((asset) => (
                <button key={asset.id} type="button" onClick={() => toggleCard(asset.id)} className={`rounded border p-2 text-left ${selectedIds.includes(asset.id) ? "border-blue-700 bg-blue-50" : "border-gray-300"}`}>
                  <span className="block text-sm font-semibold">{asset.name}</span>
                  <span className="text-xs">{asset.type === "property" ? "Property" : "Bank"} · M{asset.value}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-600">Selected: M{selectedValue} · Minimum: M{minimumPayment}</p>
          </>
        ) : <p className="my-3">This action affects your properties. Allow it or use Just Say No.</p>}
        {error && <p className="my-2 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button className="rounded border px-4 py-2 disabled:opacity-50" disabled={!isCounter && rentAmount !== undefined && selectedValue < minimumPayment} onClick={() => respond(false)}>
            {isCounter ? "Allow" : rentAmount !== undefined ? "Pay selected" : "Allow"}
          </button>
          {hand.some((card) => card.name === "Just Say No") && <button className="rounded bg-red-700 px-4 py-2 text-white" onClick={() => respond(true)}>Just Say No</button>}
        </div>
      </section>
    </div>
  );
};

export default ActionResponseModal;
