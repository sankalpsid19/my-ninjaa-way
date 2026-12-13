"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Plus, Save, Trash2 } from "lucide-react";
import { deleteHockeyTactic, saveHockeyTactic } from "@/lib/actions/hockey-coach-actions";
import HockeyField from "./HockeyField";
import type { HockeyBoardState, HockeyPlayerRecord, HockeyTacticRecord } from "@/lib/hockey/types";

const emptyBoard: HockeyBoardState = { markers: [], arrows: [] };
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

function tacticBoard(tactic?: HockeyTacticRecord): HockeyBoardState {
  return tactic ? structuredClone(tactic.board) : structuredClone(emptyBoard);
}

export default function HockeyStrategyDashboard({
  initialPlayers,
  initialSelectedPlayerId,
}: {
  initialPlayers: HockeyPlayerRecord[];
  initialSelectedPlayerId: string | null;
}) {
  const [players, setPlayers] = useState(initialPlayers);
  const initialPlayer = initialPlayers.find((player) => player.id === initialSelectedPlayerId) ?? initialPlayers[0];
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(initialPlayer?.id ?? null);
  const [selectedTacticId, setSelectedTacticId] = useState<string | null>(null);
  const [strategyTitle, setStrategyTitle] = useState("");
  const [strategyDescription, setStrategyDescription] = useState("");
  const [board, setBoard] = useState<HockeyBoardState>(emptyBoard);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedPlayer = players.find((player) => player.id === selectedPlayerId) ?? null;
  const selectedTactic = selectedPlayer?.tactics.find((tactic) => tactic.id === selectedTacticId) ?? null;

  function resetStrategy(tactic?: HockeyTacticRecord) {
    setSelectedTacticId(tactic?.id ?? null);
    setStrategyTitle(tactic?.title ?? "");
    setStrategyDescription(tactic?.description ?? "");
    setBoard(tacticBoard(tactic));
    setError("");
    setNotice("");
  }

  function choosePlayer(playerId: string) {
    setSelectedPlayerId(playerId);
    resetStrategy();
  }

  function startNewStrategy() {
    resetStrategy();
    setStrategyTitle("");
  }

  async function saveStrategy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPlayer) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await saveHockeyTactic({
        id: selectedTacticId ?? undefined,
        playerId: selectedPlayer.id,
        title: strategyTitle,
        description: strategyDescription,
        board,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      const savedTactic = result.tactic;
      setPlayers((current) =>
        current.map((player) => player.id !== selectedPlayer.id ? player : {
          ...player,
          tactics: [savedTactic, ...player.tactics.filter((tactic) => tactic.id !== savedTactic.id)],
        }),
      );
      setSelectedTacticId(savedTactic.id);
      setNotice("Strategy saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save strategy.");
    } finally {
      setBusy(false);
    }
  }

  async function removeStrategy(tactic: HockeyTacticRecord) {
    if (!selectedPlayer || !window.confirm(`Delete the strategy “${tactic.title}”?`)) return;
    setBusy(true);
    setError("");
    try {
      const result = await deleteHockeyTactic(tactic.id, selectedPlayer.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setPlayers((current) =>
        current.map((player) => player.id !== selectedPlayer.id ? player : {
          ...player,
          tactics: player.tactics.filter((entry) => entry.id !== tactic.id),
        }),
      );
      if (selectedTacticId === tactic.id) resetStrategy();
      setNotice("Strategy deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete strategy.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-black sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
              Coach workspace
            </p>
            <h1 className="text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
              Strategy section
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Build field hockey plays by positioning your roster and drawing player movements.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/hockey-coach"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Player records
            </Link>
            <Link href="/hockey-coach/players/new" className={buttonClass}>
              <Plus size={16} /> Add player
            </Link>
          </div>
        </header>

        {(error || notice) && (
          <div
            role={error ? "alert" : "status"}
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
              error
                ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
            }`}
          >
            {error || notice}
          </div>
        )}

        {!selectedPlayer ? (
          <section className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Add a player to plan a strategy</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
              Strategies are saved with a player record. Add a player first, then return here to plan their plays.
            </p>
            <Link href="/hockey-coach/players/new" className={`${buttonClass} mt-5`}>
              <Plus size={16} /> Add player
            </Link>
          </section>
        ) : (
          <div className="space-y-5">
            <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Strategy for player</p>
                <p className="mt-1 text-lg font-bold text-zinc-950 dark:text-zinc-50">{selectedPlayer.name}</p>
                <p className="mt-1 text-sm text-zinc-500">
                  {[selectedPlayer.jerseyNumber ? `#${selectedPlayer.jerseyNumber}` : null, selectedPlayer.position, selectedPlayer.team]
                    .filter(Boolean)
                    .join(" · ") || "No jersey, position, or team set"}
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-zinc-500">
                  Choose player
                  <select
                    className="min-w-48 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    value={selectedPlayer.id}
                    onChange={(event) => choosePlayer(event.target.value)}
                  >
                    {players.map((player) => (
                      <option key={player.id} value={player.id}>
                        {player.jerseyNumber ? `#${player.jerseyNumber} · ` : ""}{player.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className={buttonClass} onClick={startNewStrategy}>
                  <Plus size={16} /> New strategy
                </button>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
                <h2 className="font-bold text-zinc-900 dark:text-zinc-100">Tactical board</h2>
                <p className="mt-0.5 text-xs text-zinc-500">Drag roster players and draw movement arrows.</p>
              </div>
              <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_250px]">
                <form className="space-y-4 p-4 sm:p-5" onSubmit={saveStrategy}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                      Strategy name *
                      <input className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100" required maxLength={100} placeholder="e.g. Left-side attack" value={strategyTitle} onChange={(event) => setStrategyTitle(event.target.value)} />
                    </label>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                      Coaching notes
                      <input className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100" maxLength={2000} placeholder="What should the team focus on?" value={strategyDescription} onChange={(event) => setStrategyDescription(event.target.value)} />
                    </label>
                  </div>
                  <HockeyField board={board} players={players} onChange={setBoard} />
                  <div className="flex justify-end">
                    <button className={buttonClass} disabled={busy}>
                      <Save size={16} /> {busy ? "Saving…" : selectedTactic ? "Save changes" : "Save strategy"}
                    </button>
                  </div>
                </form>

                <aside className="border-t border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/40 xl:border-l xl:border-t-0">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Saved strategies</h3>
                    <span className="text-xs text-zinc-500">{selectedPlayer.tactics.length}</span>
                  </div>
                  {selectedPlayer.tactics.length ? (
                    <ul className="space-y-2">
                      {selectedPlayer.tactics.map((tactic) => (
                        <li key={tactic.id}>
                          <div className={`flex items-start gap-1 rounded-xl border p-2 ${
                            selectedTacticId === tactic.id
                              ? "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30"
                              : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                          }`}>
                            <button type="button" onClick={() => resetStrategy(tactic)} className="min-w-0 flex-1 px-1 py-1 text-left">
                              <span className="block truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">{tactic.title}</span>
                              {tactic.description && <span className="mt-1 block line-clamp-2 text-[11px] text-zinc-500">{tactic.description}</span>}
                              <span className="mt-1 block text-[10px] text-zinc-400">{tactic.board.markers.length} markers · {tactic.board.arrows.length} arrows</span>
                            </button>
                            <button type="button" aria-label={`Delete ${tactic.title}`} disabled={busy} onClick={() => removeStrategy(tactic)} className="rounded-md p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-xl border border-dashed border-zinc-300 px-3 py-5 text-center text-xs text-zinc-500 dark:border-zinc-700">
                      Saved plays for this player will appear here.
                    </p>
                  )}
                </aside>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
