"use client";

import { useState, type FormEvent } from "react";
import { Plus, Save, Trash2, UserRound, X } from "lucide-react";
import {
  createHockeyPlayer,
  deleteHockeyPlayer,
  deleteHockeyTactic,
  saveHockeyTactic,
  updateHockeyPlayer,
} from "@/lib/actions/hockey-coach-actions";
import HockeyField from "./HockeyField";
import type { HockeyBoardState, HockeyPlayerRecord, HockeyTacticRecord } from "@/lib/hockey/types";

const emptyBoard: HockeyBoardState = { markers: [], arrows: [] };
const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

interface PlayerFormValues {
  name: string;
  jerseyNumber: string;
  position: string;
  team: string;
  notes: string;
}

const emptyPlayerForm: PlayerFormValues = {
  name: "",
  jerseyNumber: "",
  position: "",
  team: "",
  notes: "",
};

function tacticBoard(tactic?: HockeyTacticRecord): HockeyBoardState {
  return tactic ? structuredClone(tactic.board) : structuredClone(emptyBoard);
}

export default function HockeyCoachDashboard({ initialPlayers }: { initialPlayers: HockeyPlayerRecord[] }) {
  const [players, setPlayers] = useState(initialPlayers);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(initialPlayers[0]?.id ?? null);
  const [isPlayerFormOpen, setIsPlayerFormOpen] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [playerForm, setPlayerForm] = useState<PlayerFormValues>(emptyPlayerForm);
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
    setIsPlayerFormOpen(false);
    setEditingPlayerId(null);
    resetStrategy();
  }

  function openCreatePlayer() {
    setEditingPlayerId(null);
    setPlayerForm(emptyPlayerForm);
    setIsPlayerFormOpen(true);
    setError("");
  }

  function openEditPlayer(player: HockeyPlayerRecord) {
    setEditingPlayerId(player.id);
    setPlayerForm({
      name: player.name,
      jerseyNumber: player.jerseyNumber ?? "",
      position: player.position ?? "",
      team: player.team ?? "",
      notes: player.notes,
    });
    setIsPlayerFormOpen(true);
    setError("");
  }

  async function submitPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = editingPlayerId
        ? await updateHockeyPlayer(editingPlayerId, playerForm)
        : await createHockeyPlayer(playerForm);
      if (!result.success) {
        setError(result.error);
        return;
      }

      const updatedPlayer = result.player;
      setPlayers((current) => {
        const exists = current.some((player) => player.id === updatedPlayer.id);
        return exists
          ? current.map((player) => player.id === updatedPlayer.id ? updatedPlayer : player)
          : [updatedPlayer, ...current];
      });
      setSelectedPlayerId(updatedPlayer.id);
      setIsPlayerFormOpen(false);
      setEditingPlayerId(null);
      setPlayerForm(emptyPlayerForm);
      setNotice(editingPlayerId ? "Player record updated." : "Player added to your records.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save player record.");
    } finally {
      setBusy(false);
    }
  }

  async function removePlayer(player: HockeyPlayerRecord) {
    if (!window.confirm(`Delete ${player.name} and all of their saved strategies?`)) return;
    setBusy(true);
    setError("");
    try {
      const result = await deleteHockeyPlayer(player.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      const remaining = players.filter((entry) => entry.id !== player.id);
      setPlayers(remaining);
      if (selectedPlayerId === player.id) {
        setSelectedPlayerId(remaining[0]?.id ?? null);
        resetStrategy();
      }
      setNotice("Player record and strategies deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete player.");
    } finally {
      setBusy(false);
    }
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
              Hockey Coaching
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Keep your players&apos; records and draw field hockey strategies. Your records are private to your account.
            </p>
          </div>
          <button type="button" className={buttonClass} onClick={openCreatePlayer}>
            <Plus size={17} /> Add player
          </button>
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

        <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
                <div>
                  <h2 className="font-bold text-zinc-900 dark:text-zinc-100">Player records</h2>
                  <p className="mt-0.5 text-xs text-zinc-500">{players.length} player{players.length === 1 ? "" : "s"}</p>
                </div>
                <button type="button" aria-label="Add player" onClick={openCreatePlayer} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40">
                  <Plus size={18} />
                </button>
              </div>
              {players.length ? (
                <ul className="max-h-[420px] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
                  {players.map((player) => (
                    <li key={player.id}>
                      <button
                        type="button"
                        onClick={() => choosePlayer(player.id)}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                          selectedPlayerId === player.id
                            ? "bg-blue-50 dark:bg-blue-950/30"
                            : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                        }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {player.jerseyNumber || <UserRound size={17} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">{player.name}</span>
                          <span className="block truncate text-xs text-zinc-500">
                            {[player.position, player.team].filter(Boolean).join(" · ") || "No position or team"}
                          </span>
                        </span>
                        <span className="text-[11px] text-zinc-400">{player.tactics.length} plays</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-5 py-8 text-center">
                  <UserRound className="mx-auto mb-2 text-zinc-400" size={24} />
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">No players yet</p>
                  <p className="mt-1 text-xs text-zinc-500">Add a player to create their record and strategies.</p>
                  <button type="button" className={`${buttonClass} mt-4`} onClick={openCreatePlayer}>
                    <Plus size={15} /> Add first player
                  </button>
                </div>
              )}
            </section>

            {isPlayerFormOpen && (
              <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-bold text-zinc-900 dark:text-zinc-100">{editingPlayerId ? "Edit player" : "New player"}</h2>
                  <button type="button" aria-label="Close form" onClick={() => setIsPlayerFormOpen(false)} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    <X size={17} />
                  </button>
                </div>
                <form className="space-y-3" onSubmit={submitPlayer}>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                    Player name *
                    <input className={`${inputClass} mt-1`} required maxLength={100} value={playerForm.name} onChange={(event) => setPlayerForm({ ...playerForm, name: event.target.value })} />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                      Jersey number
                      <input className={`${inputClass} mt-1`} maxLength={8} value={playerForm.jerseyNumber} onChange={(event) => setPlayerForm({ ...playerForm, jerseyNumber: event.target.value })} />
                    </label>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                      Position
                      <input className={`${inputClass} mt-1`} maxLength={50} placeholder="Forward" value={playerForm.position} onChange={(event) => setPlayerForm({ ...playerForm, position: event.target.value })} />
                    </label>
                  </div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                    Team
                    <input className={`${inputClass} mt-1`} maxLength={100} value={playerForm.team} onChange={(event) => setPlayerForm({ ...playerForm, team: event.target.value })} />
                  </label>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                    Coach notes
                    <textarea className={`${inputClass} mt-1 min-h-24 resize-y`} maxLength={4000} value={playerForm.notes} onChange={(event) => setPlayerForm({ ...playerForm, notes: event.target.value })} />
                  </label>
                  <div className="flex gap-2 pt-1">
                    <button className={`${buttonClass} flex-1`} disabled={busy}>
                      {busy ? "Saving…" : editingPlayerId ? "Save changes" : "Create player"}
                    </button>
                    <button type="button" className="rounded-xl border border-zinc-300 px-3 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-300" onClick={() => setIsPlayerFormOpen(false)}>
                      Cancel
                    </button>
                  </div>
                </form>
              </section>
            )}
          </aside>

          <section className="min-w-0 space-y-5">
            {!selectedPlayer ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
                <UserRound className="mx-auto mb-3 text-zinc-400" size={34} />
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Start your player records</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">Add a player to record their position, jersey number, coach notes, and saved field hockey strategies.</p>
                <button type="button" className={`${buttonClass} mt-5`} onClick={openCreatePlayer}>
                  <Plus size={16} /> Add player
                </button>
              </div>
            ) : (
              <>
                <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-xl font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {selectedPlayer.jerseyNumber || <UserRound size={22} />}
                      </span>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Player record</p>
                        <h2 className="mt-1 text-xl font-bold text-zinc-950 dark:text-zinc-50">{selectedPlayer.name}</h2>
                        <p className="mt-1 text-sm text-zinc-500">
                          {[selectedPlayer.position, selectedPlayer.team].filter(Boolean).join(" · ") || "Position and team not set"}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className="rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-blue-500 dark:border-zinc-700 dark:text-zinc-300" onClick={() => openEditPlayer(selectedPlayer)}>
                        Edit player
                      </button>
                      <button type="button" aria-label="Delete player" disabled={busy} className="rounded-lg border border-red-200 px-3 py-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:hover:bg-red-950/40" onClick={() => removePlayer(selectedPlayer)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {selectedPlayer.notes && (
                    <div className="mt-5 rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800/60">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Coach notes</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{selectedPlayer.notes}</p>
                    </div>
                  )}
                </section>

                <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
                    <div>
                      <h2 className="font-bold text-zinc-900 dark:text-zinc-100">Strategy board</h2>
                      <p className="mt-0.5 text-xs text-zinc-500">Drag player markers and draw movement arrows.</p>
                    </div>
                    <button type="button" className={buttonClass} onClick={startNewStrategy}>
                      <Plus size={16} /> New strategy
                    </button>
                  </div>
                  <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_250px]">
                    <form className="space-y-4 p-4 sm:p-5" onSubmit={saveStrategy}>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                          Strategy name *
                          <input className={`${inputClass} mt-1`} required maxLength={100} placeholder="e.g. Left-side attack" value={strategyTitle} onChange={(event) => setStrategyTitle(event.target.value)} />
                        </label>
                        <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                          Coaching notes
                          <input className={`${inputClass} mt-1`} maxLength={2000} placeholder="What should the team focus on?" value={strategyDescription} onChange={(event) => setStrategyDescription(event.target.value)} />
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
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
