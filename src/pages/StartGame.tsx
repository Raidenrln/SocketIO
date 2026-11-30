import { useLobby } from "../context/lobbyContext/useLobby";
import { useGame } from "../context/gameContext/useGame";
import { useState } from "react";
import { socket } from "../socket";
import BankCards from "../components/BankCards";
import HandCard from "../components/HandCard";
import PropertyCardTable from "../components/PropertyCardTable";
import { useSelectedCard } from "../context/selectedCard/useSelectedCard";
import ActionPlayModal from "../components/ActionPlayModal";
import CardRenderer from "../components/CardRenderer";
import ActionResponseModal from "../components/ActionResponseModal";
import PlayerAssetsModal from "../components/PlayerAssetsModal";
import DiscardLogModal from "../components/DiscardLogModal";

const StartGame = () => {
  const { lobby } = useLobby();
  const { hand, handlePlacingCard, handleMoveWildcard } = useGame();
  const { selectedCard } = useSelectedCard();
  const [activeOpponentId, setActiveOpponentId] = useState("");
  const [showActionModal, setShowActionModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [discardCardIds, setDiscardCardIds] = useState<string[]>([]);
  const [turnError, setTurnError] = useState("");
  const [assetsSelection, setAssetsSelection] = useState<{
    playerId: string;
    view: "bank" | "properties";
  } | null>(null);
  const [showDiscardLog, setShowDiscardLog] = useState(false);
  const [movingWildcardId, setMovingWildcardId] = useState("");
  const room = lobby.room;

  const players = room?.players ?? [];

  const localPlayer = players.find((p) => p.id === socket.id);
  const localPlayerProperties = localPlayer?.properties;
  const movingWildcardSourceIndex = localPlayerProperties?.findIndex((set) => set.some((card) => card.id === movingWildcardId)) ?? -1;
  const localPlayerBank = localPlayer?.bank;
  const opponents = players.filter((p) => p.id !== socket.id);

  const opponentProperty =
    opponents.find((player) => player.id === activeOpponentId) ?? opponents[0];
  const opponentBank = opponentProperty?.bank ?? [];
  const opponentBankTotal = opponentBank.reduce((total, card) => total + card.value, 0);
  const localBankTotal = (localPlayerBank ?? []).reduce((total, card) => total + card.value, 0);
  const assetsPlayer = players.find((player) => player.id === assetsSelection?.playerId);
  const openAssets = (playerId: string, view: "bank" | "properties") => {
    setAssetsSelection({ playerId, view });
  };
  const currentPlayer = players[room?.currentPlayerIndex ?? 0];
  const isLocalTurn = currentPlayer?.id === localPlayer?.id;
  const pending = room?.pendingAction;
  const pendingTargetId = pending?.targetIds[pending.currentTargetIndex];
  const responseTargetId = pending?.responsePlayerId ?? pendingTargetId;
  const isJustSayNoCounter = Boolean((pending?.justSayNoCount ?? 0) > 0);
  const responseActorId =
    isJustSayNoCounter && responseTargetId === pending?.actorId
      ? pendingTargetId
      : pending?.actorId;

  const handleEndTurn = (roomId: string, playerId: string, discardIds: string[] = []) => {
    socket.emit(
      "end-turn",
      { roomId, playerId, discardCardIds: discardIds },
      (response: { message: string; success?: boolean }) => {
        if (!response.success) {
          setTurnError(response.message);
          return;
        }
        setTurnError("");
        setShowDiscardModal(false);
        setDiscardCardIds([]);
      },
    );
  };
  if (!room) {
    return <div>Loading game...</div>;
  }

  return (
    <div className="game-screen fixed inset-0 overflow-hidden bg-(--bg-color)">
      <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden p-2 sm:p-4">
        {/* Opponent hand */}
        <div className="w-full">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {opponents.map((opponent) => (
              <button
                key={opponent.id}
                onClick={() => setActiveOpponentId(opponent.id)}
                className={`shrink-0 rounded-lg border px-3 py-2 text-white ${opponentProperty?.id === opponent.id ? "border-amber-300 bg-white/15" : "border-white/30"}`}
              >
                {opponent.name}{" "}
                <span className="ml-1 text-xs opacity-80">{opponent.handCount} cards</span>
              </button>
            ))}
          </div>
          <div
            className="flex max-h-20 justify-center gap-1 overflow-x-auto py-1"
            aria-label="Opponent hand count"
          >
            {Array.from({ length: opponentProperty?.handCount ?? 0 }).map((_, index) => (
              <div
                key={index}
                className="opponent-card-back shrink-0 rounded-lg border-3 border-white bg-(--back-card-color)"
              />
            ))}
          </div>
        </div>

        {/* Opponent properties */}
        <div className="flex w-full items-center">
          <div className="game-table-lane flex min-h-0 min-w-0 flex-1 gap-2 overflow-x-auto overflow-y-hidden border border-white/60 p-2">
            {opponentProperty ? (
              <div className="flex h-full min-w-max gap-2 px-2 py-0">
                {opponentProperty.properties?.map((propertySet, setIndex) => (
                  <div key={setIndex} className="relative flex flex-col">
                    {propertySet.map((card, cardIndex) => {
                      return (
                        <div
                          key={card.id}
                          className="relative"
                          style={{
                            marginTop: cardIndex === 0 ? 0 : "calc(clamp(9rem, 17vh, 10.5rem) * -0.8)",
                            zIndex: cardIndex,
                          }}
                        >
                          {card.type === "property" ? (
                            <PropertyCardTable card={card} />
                          ) : (
                            <CardRenderer card={card} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
                <button
                  type="button"
                  className="h-fit shrink-0 rounded border border-white/60 px-2 py-1 text-xs text-white"
                  onClick={() => openAssets(opponentProperty.id, "properties")}
                >
                  View properties
                </button>
              </div>
            ) : (
              <div className="text-white text-center">Waiting for opponent...</div>
            )}
          </div>
          <div className="flex w-32 shrink-0 items-center justify-center p-2 sm:w-41.25">
            {opponentProperty && (
              <button
                type="button"
                className="flex flex-col items-center rounded p-1 text-white hover:bg-white/10"
                onClick={() => openAssets(opponentProperty.id, "bank")}
                aria-label={`View ${opponentProperty.name}'s bank`}
              >
                {opponentBank.length ? (
                  <BankCards card={opponentBank[opponentBank.length - 1]} />
                ) : (
                  <span className="game-card flex items-center justify-center rounded border border-white/50">
                    Empty bank
                  </span>
                )}
                <span className="mt-1 text-center text-xs">
                  {opponentProperty.name}'s bank · M{opponentBankTotal}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Remaining deck */}
        <div className="flex items-center justify-center gap-8">
          <div className="flex flex-col items-center justify-center">
            <div className="game-pile-card shrink-0 rounded-lg border-3 border-white bg-(--back-card-color)" />
            <p className="text-caption text-white">Draw pile - {room.deck}</p>
          </div>
          {/* Discard pile */}
          <div className="flex flex-col items-center justify-center">
            <button
              type="button"
              className="game-pile-card overflow-hidden rounded-lg border-3 border-white bg-(--back-card-color)"
              onClick={() => setShowDiscardLog(true)}
              aria-label="Open discard pile and game log"
            >
              {room.discardPile.length ? (
                <div className="origin-top-left scale-[0.65]">
                  <CardRenderer card={room.discardPile[room.discardPile.length - 1]} />
                </div>
              ) : null}
            </button>
            <p className="text-caption text-white">Discard pile - {room.discardPile.length}</p>
          </div>
        </div>

        {/* Local player properties and Banks */}
        <div className="flex w-full items-center gap-2 overflow-x-auto">
          {/* Local Player Properties */}
          <div className="game-table-lane relative flex min-h-0 min-w-0 flex-1 items-center gap-2 overflow-x-auto overflow-y-hidden border border-white/60 p-2">
            <div className="flex h-full min-w-max gap-2 px-2 py-0">
              {localPlayerProperties?.map((propertySet, setIndex) => (
                <div key={setIndex} className={`relative flex flex-col ${movingWildcardId && setIndex !== movingWildcardSourceIndex ? "ring-1 ring-amber-300" : ""}`}>
                  {movingWildcardId && isLocalTurn && !pending && setIndex !== movingWildcardSourceIndex && (
                    <button
                      type="button"
                      className="absolute right-1 top-1 z-30 rounded bg-amber-300 px-2 py-1 text-xs font-semibold text-gray-900 shadow"
                      onClick={() => handleMoveWildcard(movingWildcardId, setIndex, (result) => {
                        if (result.success) {
                          setMovingWildcardId("");
                          setTurnError("");
                        }
                        else setTurnError(result.message ?? "Could not move that property.");
                      })}
                    >
                      Move here
                    </button>
                  )}
                  {propertySet.map((card, cardIndex) => {
                    return (
                      <div
                        key={card.id}
                        className="relative"
                        style={{
                          marginTop: cardIndex === 0 ? 0 : "calc(clamp(9rem, 17vh, 10.5rem) * -0.8)",
                          zIndex: cardIndex,
                        }}
                      >
                        {card.type === "property" ? (
                          <PropertyCardTable card={card} onMove={isLocalTurn && !pending ? setMovingWildcardId : undefined} />
                        ) : (
                          <CardRenderer card={card} />
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            {movingWildcardId && (
              <button type="button" className="shrink-0 rounded border border-amber-200 px-2 py-1 text-xs text-white" onClick={() => setMovingWildcardId("")}>Cancel move</button>
            )}
            {localPlayer && (
              <button
                className="shrink-0 rounded border border-white/60 px-2 py-1 text-xs text-white"
                onClick={() => openAssets(localPlayer.id, "properties")}
              >
                View properties
              </button>
            )}
            <button
              className="bg-(--btn-bg-color) px-3 py-1 h-fit rounded-sm text-white disabled:opacity-50"
              disabled={!localPlayer || selectedCard?.type !== "property"}
              onClick={(event) => {
                event.stopPropagation();
                if (!localPlayer || selectedCard?.type !== "property") return;
                handlePlacingCard(localPlayer.id, selectedCard.id, "property");
              }}
            >
              <span className="text-white text-caption">New set</span>
            </button>
          </div>

          {/* Local Player Bank */}
          <div className="flex h-full w-32 shrink-0 flex-col items-center justify-center gap-1 sm:w-41.25">
            {localPlayer && (
              <button
                className="flex flex-col items-center rounded p-1 hover:bg-white/10"
                onClick={() => openAssets(localPlayer.id, "bank")}
                aria-label="View your bank"
              >
                {localPlayerBank?.length ? (
                  <BankCards card={localPlayerBank[localPlayerBank.length - 1]} />
                ) : (
                  <span className="game-card flex items-center justify-center rounded border border-white/50 text-white">
                    Empty bank
                  </span>
                )}
                <span className="text-center text-xs text-white">My bank · M{localBankTotal}</span>
              </button>
            )}
            {selectedCard && selectedCard.type !== "property" && (
              <button
                className="rounded bg-(--btn-bg-color) px-2 py-1 text-xs text-white disabled:opacity-50"
                disabled={!isLocalTurn || Boolean(pending)}
                onClick={() => {
                  if (localPlayer) handlePlacingCard(localPlayer.id, selectedCard.id, "bank");
                }}
              >
                Bank selected
              </button>
            )}
          </div>
        </div>

        {/* Local Player hand */}
        <div className="game-hand-row flex min-h-0 flex-1 items-center justify-center gap-2 overflow-x-auto overflow-y-hidden pb-10">
          {hand.map((c) => (
            <HandCard key={c.id} card={c} />
          ))}
        </div>
      </div>

      {/* End turn button */}
      <div className="absolute bottom-2 right-2 z-30 flex justify-end gap-2 rounded-button bg-(--bg-color)/90 p-2 backdrop-blur sm:bottom-5 sm:right-5 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        {selectedCard && (selectedCard.type === "action" || selectedCard.type === "rent") && (
          <button
            className="rounded-button bg-emerald-700 px-4 py-2 text-white disabled:opacity-50"
            disabled={!isLocalTurn || room.playsThisTurn >= 3 || Boolean(pending)}
            onClick={() => setShowActionModal(true)}
          >
            Play action
          </button>
        )}
        <button
          className={`px-4 py-2 text-white transition-colors ${isLocalTurn ? "bg-(--btn-bg-color) shadow-md hover:brightness-110" : "cursor-not-allowed bg-gray-500 opacity-70"}`}
          disabled={!isLocalTurn || Boolean(pending)}
          onClick={() => {
            if (!localPlayer) return;
            if (hand.length > 7) setShowDiscardModal(true);
            else handleEndTurn(lobby.id, localPlayer.id);
          }}
        >
          <span>
            {isLocalTurn
              ? `End turn · ${Math.max(0, 3 - room.playsThisTurn)} plays`
              : `Waiting for ${currentPlayer?.name ?? "player"}`}
          </span>
        </button>
      </div>
      {showActionModal && selectedCard && localPlayer && (
        <ActionPlayModal
          card={selectedCard}
          roomId={lobby.id}
          player={localPlayer}
          hand={hand}
          opponents={opponents}
          onClose={() => setShowActionModal(false)}
        />
      )}
      {assetsPlayer && (
        <PlayerAssetsModal
          player={assetsPlayer}
          view={assetsSelection?.view ?? "bank"}
          onClose={() => setAssetsSelection(null)}
        />
      )}
      {showDiscardLog && (
        <DiscardLogModal
          discardPile={room.discardPile ?? []}
          gameLog={room.gameLog ?? []}
          onClose={() => setShowDiscardLog(false)}
        />
      )}
      {turnError && (
        <p className="fixed bottom-20 right-3 z-40 rounded bg-red-800 px-3 py-2 text-sm text-white">
          {turnError}
        </p>
      )}
      {showDiscardModal && localPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3">
          <section className="w-full max-w-md rounded-xl bg-white p-5 text-gray-900">
            <h2 className="text-lg font-bold">Discard {hand.length - 7} card(s)</h2>
            <p className="my-2 text-sm">Choose which cards to discard so you finish with seven.</p>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {hand.map((card) => (
                <label
                  key={card.id}
                  className="flex cursor-pointer items-center gap-2 rounded border p-2"
                >
                  <input
                    type="checkbox"
                    checked={discardCardIds.includes(card.id)}
                    onChange={() =>
                      setDiscardCardIds((current) =>
                        current.includes(card.id)
                          ? current.filter((id) => id !== card.id)
                          : current.length < hand.length - 7
                            ? [...current, card.id]
                            : current,
                      )
                    }
                  />
                  <span>{card.name}</span>
                  <span className="ml-auto text-sm">M{card.value}</span>
                </label>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                className="rounded border px-4 py-2"
                onClick={() => {
                  setShowDiscardModal(false);
                  setDiscardCardIds([]);
                }}
              >
                Cancel
              </button>
              <button
                className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50"
                disabled={discardCardIds.length !== hand.length - 7}
                onClick={() => handleEndTurn(lobby.id, localPlayer.id, discardCardIds)}
              >
                End turn
              </button>
            </div>
          </section>
        </div>
      )}
      {pending && localPlayer && responseTargetId === localPlayer.id && (
        <ActionResponseModal
          key={`${pending.cardId}-${responseTargetId}`}
          roomId={lobby.id}
          playerId={localPlayer.id}
          actorName={
            players.find((player) => player.id === responseActorId)?.name ?? "Another player"
          }
          cardName={isJustSayNoCounter ? "Just Say No" : pending.cardName}
          rentAmount={pending.rentAmount}
          hand={hand}
          bank={localPlayerBank ?? []}
          properties={localPlayerProperties ?? []}
          isCounter={isJustSayNoCounter}
        />
      )}
    </div>
  );
};

export default StartGame;
