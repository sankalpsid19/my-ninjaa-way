"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createHockeyPlayer } from "@/lib/actions/hockey-coach-actions";
import type { HockeyPlayerRecord } from "@/lib/hockey/types";

const inputClass =
  "mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

export default function HockeyPlayerForm({
  onCancel,
  onPlayerCreated,
}: {
  onCancel: () => void;
  onPlayerCreated: (player: HockeyPlayerRecord) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("");
  const [position, setPosition] = useState("");
  const [team, setTeam] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submitPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await createHockeyPlayer({ name, jerseyNumber, position, team, notes });
      onPlayerCreated(result.player);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save player record.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submitPlayer}
      className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-7"
    >
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </p>
      )}

      <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
        Player name *
        <input
          className={inputClass}
          required
          maxLength={100}
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
          Jersey number
          <input
            className={inputClass}
            maxLength={8}
            value={jerseyNumber}
            onChange={(event) => setJerseyNumber(event.target.value)}
          />
        </label>
        <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
          Position
          <input
            className={inputClass}
            maxLength={50}
            placeholder="Forward, midfielder, defender…"
            value={position}
            onChange={(event) => setPosition(event.target.value)}
          />
        </label>
      </div>

      <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
        Team
        <input
          className={inputClass}
          maxLength={100}
          value={team}
          onChange={(event) => setTeam(event.target.value)}
        />
      </label>

      <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
        Coach notes
        <textarea
          className={`${inputClass} min-h-32 resize-y`}
          maxLength={4000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>

      <div className="flex flex-wrap justify-end gap-3 border-t border-zinc-100 pt-5 dark:border-zinc-800">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Saving player…" : "Save player"}
        </button>
      </div>
    </form>
  );
}
