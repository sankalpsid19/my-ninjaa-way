"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Plus, Trash2, UserRound, X } from "lucide-react";
import { deleteHockeyPlayer, updateHockeyPlayer } from "@/lib/actions/hockey-coach-actions";
import type { HockeyPlayerRecord } from "@/lib/hockey/types";
import HockeyPlayerForm from "@/components/hockey-coach/HockeyPlayerForm";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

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

export default function HockeyCoachDashboard({ initialPlayers }: { initialPlayers: HockeyPlayerRecord[] }) {
  const [players, setPlayers] = useState(initialPlayers);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(initialPlayers[0]?.id ?? null);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [playerForm, setPlayerForm] = useState<PlayerFormValues>(emptyPlayerForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const selectedPlayer = players.find((player) => player.id === selectedPlayerId) ?? null;

  function choosePlayer(playerId: string) {
    setSelectedPlayerId(playerId);
    setEditingPlayerId(null);
    setError("");
    setNotice("");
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
    setError("");
  }

  function handlePlayerCreated(player: HockeyPlayerRecord) {
    setPlayers((current) => [player, ...current]);
    setSelectedPlayerId(player.id);
    setEditingPlayerId(null);
    setShowAddForm(false);
    setNotice("Player added to your roster.");
  }

  async function submitPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingPlayerId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await updateHockeyPlayer(editingPlayerId, playerForm);
      if (!result.success) {
        setError(result.error);
        return;
      }

      const updatedPlayer = result.player;
      setPlayers((current) => current.map((player) => player.id === updatedPlayer.id ? updatedPlayer : player));
      setSelectedPlayerId(updatedPlayer.id);
      setEditingPlayerId(null);
      setPlayerForm(emptyPlayerForm);
      setNotice("Player record updated.");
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
    setNotice("");
    try {
      const result = await deleteHockeyPlayer(player.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      const remaining = players.filter((entry) => entry.id !== player.id);
      setPlayers(remaining);
      if (selectedPlayerId === player.id) setSelectedPlayerId(remaining[0]?.id ?? null);
      setEditingPlayerId(null);
      setNotice("Player record and strategies deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete player.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-black sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
              Coach workspace
            </p>
            <h1 className="text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
              Player records
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Manage the profiles and coaching notes for players you teach. Records are private to your account.
            </p>
          </div>
          <button type="button" onClick={() => setShowAddForm(true)} className={buttonClass}>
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

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">All players</h2>
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {players.length}
              </span>
            </div>
            {players.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
                No players yet. Add your first player to get started.
              </p>
            ) : (
              <ul className="space-y-2">
                {players.map((player) => (
                  <li key={player.id}>
                    <button
                      type="button"
                      aria-pressed={selectedPlayerId === player.id}
                      onClick={() => choosePlayer(player.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                        selectedPlayerId === player.id
                          ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                          : "border-transparent hover:border-zinc-200 hover:bg-zinc-50 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-sm font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {player.jerseyNumber || <UserRound size={17} />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-zinc-900 dark:text-zinc-100">{player.name}</span>
                        <span className="mt-1 block truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {[player.position, player.team].filter(Boolean).join(" · ") || "Position and team not set"}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!selectedPlayer ? (
            <section className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <UserRound className="mx-auto mb-3 text-zinc-400" size={34} />
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Select a player</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                Choose a player from your roster to view their profile and coaching details.
              </p>
              {players.length === 0 && (
                <button type="button" onClick={() => setShowAddForm(true)} className={`${buttonClass} mt-5`}>
                  <Plus size={16} /> Add player
                </button>
              )}
            </section>
          ) : (
            <div className="space-y-5">
            <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-xl font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {selectedPlayer.jerseyNumber || <UserRound size={22} />}
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Player profile</p>
                    <h2 className="mt-1 text-xl font-bold text-zinc-950 dark:text-zinc-50">{selectedPlayer.name}</h2>
                    <p className="mt-1 text-sm text-zinc-500">
                      {[selectedPlayer.position, selectedPlayer.team].filter(Boolean).join(" · ") || "Position and team not set"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <button
                    type="button"
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-blue-500 dark:border-zinc-700 dark:text-zinc-300"
                    onClick={() => openEditPlayer(selectedPlayer)}
                  >
                    Edit player
                  </button>
                  <button
                    type="button"
                    aria-label="Delete player"
                    disabled={busy}
                    className="rounded-lg border border-red-200 px-3 py-2 text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:hover:bg-red-950/40"
                    onClick={() => removePlayer(selectedPlayer)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {editingPlayerId === selectedPlayer.id && (
                <div className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-bold text-zinc-900 dark:text-zinc-100">Edit player</h3>
                    <button
                      type="button"
                      aria-label="Close form"
                      onClick={() => setEditingPlayerId(null)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <X size={17} />
                    </button>
                  </div>
                  <form className="space-y-3" onSubmit={submitPlayer}>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                      Player name *
                      <input className={`${inputClass} mt-1`} required maxLength={100} value={playerForm.name} onChange={(event) => setPlayerForm({ ...playerForm, name: event.target.value })} />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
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
                    <div className="flex justify-end gap-2 pt-1">
                      <button type="button" className="rounded-xl border border-zinc-300 px-3 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-300" onClick={() => setEditingPlayerId(null)}>
                        Cancel
                      </button>
                      <button className={buttonClass} disabled={busy}>
                        {busy ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Jersey number</p>
                  <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{selectedPlayer.jerseyNumber || "Not set"}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Position</p>
                  <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{selectedPlayer.position || "Not set"}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Team</p>
                  <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{selectedPlayer.team || "Not set"}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Last updated</p>
                  <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{new Date(selectedPlayer.updatedAt).toISOString().slice(0, 10)}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800/60 sm:col-span-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Coach notes</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                    {selectedPlayer.notes || "No coach notes added."}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {selectedPlayer.tactics.length} saved {selectedPlayer.tactics.length === 1 ? "strategy" : "strategies"}
                </p>
                <h2 className="mt-1 text-lg font-bold text-zinc-900 dark:text-zinc-100">Strategy section</h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Open the field workspace to position players and map their movements.
                </p>
              </div>
              {selectedPlayer.tactics.length > 0 && (
                <ul className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
                  {selectedPlayer.tactics.map((tactic) => (
                    <li key={tactic.id} className="px-4 py-3">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">{tactic.title}</p>
                      {tactic.description && (
                        <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-500 dark:text-zinc-400">{tactic.description}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href={`/hockey-coach/strategy?playerId=${encodeURIComponent(selectedPlayer.id)}`}
                className={`${buttonClass} mt-4`}
              >
                Open strategy section
              </Link>
            </section>
          </div>
        )}
        </div>

        {showAddForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-player-title"
              className="my-auto w-full max-w-2xl rounded-2xl bg-zinc-50 p-5 shadow-2xl dark:bg-zinc-900 sm:p-7"
            >
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <h2 id="add-player-title" className="text-xl font-bold text-zinc-950 dark:text-zinc-50">Add a player</h2>
                  <p className="mt-1 text-sm text-zinc-500">Create a profile for your roster.</p>
                </div>
                <button
                  type="button"
                  aria-label="Close add player form"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                >
                  <X size={18} />
                </button>
              </div>
              <HockeyPlayerForm
                onCancel={() => setShowAddForm(false)}
                onPlayerCreated={handlePlayerCreated}
              />
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
