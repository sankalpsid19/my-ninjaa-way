"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ClipboardList, Plus, Save, Trash2, Users } from "lucide-react";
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
  initialStrategies,
}: {
  initialPlayers: HockeyPlayerRecord[];
  initialStrategies: HockeyTacticRecord[];
}) {
  const players = initialPlayers;
  const [strategies, setStrategies] = useState(initialStrategies);
  const [selectedTacticId, setSelectedTacticId] = useState<string | null>(null);
  const [strategyTitle, setStrategyTitle] = useState("");
  const [strategyDescription, setStrategyDescription] = useState("");
  const [board, setBoard] = useState<HockeyBoardState>(emptyBoard);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedTactic = strategies.find((tactic) => tactic.id === selectedTacticId) ?? null;
  const totalStrategies = strategies.length;

  function resetStrategy(tactic?: HockeyTacticRecord) {
    setSelectedTacticId(tactic?.id ?? null);
    setStrategyTitle(tactic?.title ?? "");
    setStrategyDescription(tactic?.description ?? "");
    setBoard(tacticBoard(tactic));
    setError("");
    setNotice("");
  }

  function startNewStrategy() {
    resetStrategy();
    setStrategyTitle("");
  }

  function openSavedStrategy(tactic: HockeyTacticRecord) {
    resetStrategy(tactic);
  }

  async function saveStrategy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await saveHockeyTactic({
        id: selectedTacticId ?? undefined,
        title: strategyTitle,
        description: strategyDescription,
        board,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      const savedTactic = result.tactic;
      setStrategies((current) => [savedTactic, ...current.filter((tactic) => tactic.id !== savedTactic.id)]);
      setSelectedTacticId(savedTactic.id);
      setNotice("Strategy saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save strategy.");
    } finally {
      setBusy(false);
    }
  }

  async function removeStrategy(tactic: HockeyTacticRecord) {
    if (!window.confirm(`Delete the strategy “${tactic.title}”?`)) return;
    setBusy(true);
    setError("");
    try {
      const result = await deleteHockeyTactic(tactic.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setStrategies((current) => current.filter((entry) => entry.id !== tactic.id));
      if (selectedTacticId === tactic.id) resetStrategy();
      setNotice("Strategy deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete strategy.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-zinc-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-emerald-950 px-6 py-7 text-white shadow-xl sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[32px] border-white/5" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                FIELD HOCKEY · COACH WORKSPACE
              </p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Strategy workspace</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80 sm:text-base">
                Create team-wide plays, position roster players, and map movement across the pitch.
              </p>
            </div>
            <Link
              href="/hockey-coach"
              className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 sm:self-auto"
            >
              <Users size={16} /> Player roster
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

        <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Strategies belong to your coach workspace, not to an individual player.
              </p>
              <button type="button" className={`${buttonClass} min-h-11`} onClick={startNewStrategy}>
                <Plus size={16} /> New strategy
              </button>
            </div>

            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
              <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800 sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      <ClipboardList size={19} />
                    </span>
                    <div>
                      <h2 className="font-bold text-zinc-900 dark:text-zinc-100">Tactical board</h2>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {selectedTactic ? `Editing: ${selectedTactic.title}` : "New strategy"}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {board.markers.length}/24 markers · {board.arrows.length}/40 arrows
                  </span>
                </div>

                <form className="space-y-5 p-4 sm:p-6" onSubmit={saveStrategy}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      Strategy name <span className="text-red-500">*</span>
                      <input
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                        required
                        maxLength={100}
                        placeholder="e.g. Left-side attack"
                        value={strategyTitle}
                        onChange={(event) => setStrategyTitle(event.target.value)}
                      />
                    </label>
                    <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      Coaching notes
                      <textarea
                        className="mt-1.5 w-full resize-y rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                        rows={2}
                        maxLength={2000}
                        placeholder="What should the team focus on?"
                        value={strategyDescription}
                        onChange={(event) => setStrategyDescription(event.target.value)}
                      />
                    </label>
                  </div>
                  <HockeyField board={board} players={players} onChange={setBoard} />
                  <div className="flex flex-col gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {selectedTactic
                        ? "Save changes to update this strategy."
                        : "Save this play to your coach workspace."}
                    </p>
                    <button className={`${buttonClass} min-h-11 w-full sm:w-auto`} disabled={busy}>
                      <Save size={16} /> {busy ? "Saving…" : selectedTactic ? "Save changes" : "Save strategy"}
                    </button>
                  </div>
                </form>
              </section>

              <aside className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
                  <div>
                    <h2 className="font-bold text-zinc-900 dark:text-zinc-100">All strategies</h2>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Your team playbook</p>
                  </div>
                  <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-blue-50 px-2 text-xs font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    {totalStrategies}
                  </span>
                </div>
                {strategies.length > 0 ? (
                  <ul className="space-y-2 p-3">
                    {strategies.map((tactic) => {
                      const isSelected = selectedTacticId === tactic.id;
                      return (
                        <li key={tactic.id}>
                          <div className={`flex items-start gap-1 rounded-xl border p-2 transition ${
                            isSelected
                              ? "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30"
                              : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                          }`}>
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => openSavedStrategy(tactic)}
                              className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
                            >
                              <span className="block truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">{tactic.title}</span>
                              {tactic.description && (
                                <span className="mt-1 block line-clamp-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                                  {tactic.description}
                                </span>
                              )}
                              <span className="mt-2 block text-[11px] text-zinc-400">
                                {tactic.board.markers.length} markers · {tactic.board.arrows.length} arrows
                              </span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${tactic.title}`}
                              title="Delete strategy"
                              disabled={busy}
                              onClick={() => removeStrategy(tactic)}
                              className="rounded-lg p-2 text-zinc-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="px-5 py-9 text-center">
                    <ClipboardList size={20} className="mx-auto text-zinc-400" />
                    <p className="mt-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200">Your playbook is empty</p>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">
                      Create and save a strategy to add it here.
                    </p>
                    <button
                      type="button"
                      onClick={startNewStrategy}
                      className="mt-4 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Start a new strategy
                    </button>
                  </div>
                )}
              </aside>
            </div>
        </div>
      </div>
    </div>
  );
}
