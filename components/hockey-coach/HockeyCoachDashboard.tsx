"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CalendarDays, ClipboardList, Plus, Search, Trash2, UserRound, Users, X } from "lucide-react";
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
  const [searchQuery, setSearchQuery] = useState("");
  const detailsRef = useRef<HTMLDivElement>(null);

  const selectedPlayer = players.find((player) => player.id === selectedPlayerId) ?? null;
  const visiblePlayers = players.filter((player) =>
    [player.name, player.jerseyNumber, player.position, player.team]
      .some((value) => value?.toLowerCase().includes(searchQuery.trim().toLowerCase())),
  );

  function choosePlayer(playerId: string) {
    setSelectedPlayerId(playerId);
    setEditingPlayerId(null);
    setError("");
    setNotice("");
    if (window.matchMedia("(max-width: 1023px)").matches) {
      detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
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
    setSearchQuery("");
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
    if (!window.confirm(`Delete ${player.name} from your roster?`)) return;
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
      setSearchQuery("");
      setEditingPlayerId(null);
      setNotice("Player record deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete player.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-zinc-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-emerald-950 px-6 py-7 text-white shadow-xl sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[32px] border-white/5" />
          <div className="relative flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                FIELD HOCKEY · COACH WORKSPACE
              </p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Your player roster</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80 sm:text-base">
                Manage your player profiles and coaching notes. Team strategies are managed separately.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/hockey-coach/strategy"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <ClipboardList size={17} /> Strategy workspace
              </Link>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Plus size={18} /> Add player
              </button>
            </div>
          </div>
          <div className="relative mt-7 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:flex sm:gap-8">
            <div>
              <p className="text-2xl font-bold">{players.length}</p>
              <p className="mt-0.5 text-xs font-medium text-blue-100/70">Players on roster</p>
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide">PRIVATE TO YOU</p>
              <p className="mt-0.5 text-xs font-medium text-blue-100/70">Your roster is visible only to your account</p>
            </div>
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

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.5fr)]">
          <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:sticky lg:top-6">
            <div className="border-b border-zinc-100 p-5 dark:border-zinc-800">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Roster</h2>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {players.length} {players.length === 1 ? "player" : "players"}
                  </p>
                </div>
                <Users size={19} className="text-zinc-400" aria-hidden="true" />
              </div>
              {players.length > 0 && (
                <label className="relative mt-4 block">
                  <span className="sr-only">Search players</span>
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search name, position, team…"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-950"
                  />
                </label>
              )}
            </div>
            {players.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
                  <Users size={22} />
                </span>
                <h3 className="mt-4 font-semibold text-zinc-900 dark:text-zinc-100">Your roster starts here</h3>
                <p className="mx-auto mt-1 max-w-xs text-sm leading-5 text-zinc-500">
                  Add your first player to keep their profile and coaching notes handy.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className={`${buttonClass} mt-5`}
                >
                  <Plus size={16} /> Add your first player
                </button>
              </div>
            ) : visiblePlayers.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Search size={22} className="mx-auto text-zinc-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">No players match “{searchQuery}”</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-2 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <ul className="max-h-[min(60vh,38rem)] space-y-1 overflow-y-auto p-2">
                {visiblePlayers.map((player) => (
                  <li key={player.id}>
                    <button
                      type="button"
                      aria-pressed={selectedPlayerId === player.id}
                      onClick={() => choosePlayer(player.id)}
                      className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
                        selectedPlayerId === player.id
                          ? "border-blue-200 bg-blue-50 shadow-sm dark:border-blue-900 dark:bg-blue-950/40"
                          : "border-transparent hover:border-zinc-200 hover:bg-zinc-50 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                        selectedPlayerId === player.id
                          ? "bg-blue-600 text-white"
                          : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      }`}>
                        {player.jerseyNumber || <UserRound size={17} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">{player.name}</span>
                        <span className="mt-1 block truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {[player.position, player.team].filter(Boolean).join(" · ") || "No position or team"}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!selectedPlayer ? (
            <section className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                <UserRound size={25} />
              </span>
              <h2 className="mt-4 text-lg font-bold text-zinc-900 dark:text-zinc-100">Select a player</h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                Choose someone from your roster to see their profile and coaching notes.
              </p>
            </section>
          ) : (
            <div ref={detailsRef} className="space-y-5 scroll-mt-6">
              <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="border-b border-zinc-100 bg-gradient-to-r from-white to-blue-50/70 p-5 dark:border-zinc-800 dark:from-zinc-900 dark:to-blue-950/20 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 text-xl font-black text-white shadow-md shadow-blue-900/15">
                        {selectedPlayer.jerseyNumber || <UserRound size={25} />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">Player profile</p>
                        <h2 className="mt-1 truncate text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{selectedPlayer.name}</h2>
                        <p className="mt-1 truncate text-sm text-zinc-600 dark:text-zinc-400">
                          {[selectedPlayer.position, selectedPlayer.team].filter(Boolean).join(" · ") || "Position and team not set"}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm font-semibold text-zinc-700 transition hover:border-blue-300 hover:bg-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-blue-800 dark:hover:bg-blue-950/30"
                        onClick={() => openEditPlayer(selectedPlayer)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${selectedPlayer.name}`}
                        title="Delete player"
                        disabled={busy}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:bg-zinc-900 dark:hover:bg-red-950/40"
                        onClick={() => removePlayer(selectedPlayer)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>

              {editingPlayerId === selectedPlayer.id && (
                <div className="border-b border-zinc-100 p-5 dark:border-zinc-800 sm:p-6">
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

                <div className="p-5 sm:p-6">
                  <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Jersey number</dt>
                      <dd className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {selectedPlayer.jerseyNumber || "Not set"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Position</dt>
                      <dd className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {selectedPlayer.position || "Not set"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Team</dt>
                      <dd className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {selectedPlayer.team || "Not set"}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        <CalendarDays size={13} aria-hidden="true" /> Last updated
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {new Date(selectedPlayer.updatedAt).toISOString().slice(0, 10)}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-5 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/60">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Coach notes</h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                      {selectedPlayer.notes || "No coach notes added yet."}
                    </p>
                  </div>
                </div>
              </section>

            </div>
          )}
        </div>

        {showAddForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-player-title"
              className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl bg-zinc-50 p-5 shadow-2xl dark:bg-zinc-900 sm:p-7"
              onKeyDown={(event) => {
                if (event.key === "Escape") setShowAddForm(false);
              }}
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
