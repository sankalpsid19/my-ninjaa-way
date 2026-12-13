import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { checkUserModuleAccess } from "@/lib/actions/auth-actions";
import { getHockeyPlayers } from "@/lib/actions/hockey-coach-actions";
import HockeyStrategyDashboard from "@/components/hockey-coach/HockeyStrategyDashboard";
import type { HockeyPlayerRecord } from "@/lib/hockey/types";

export const dynamic = "force-dynamic";

export default async function HockeyStrategyPage({
  searchParams,
}: {
  searchParams?: Promise<{ playerId?: string | string[] }>;
}) {
  const access = await checkUserModuleAccess("hockey-coach");
  if (!access.authorized) {
    if (access.reason === "unauthenticated") redirect("/login");
    redirect("/");
  }

  const params = await searchParams;
  const requestedPlayerId = typeof params?.playerId === "string" ? params.playerId : null;

  let players: HockeyPlayerRecord[];
  try {
    players = await getHockeyPlayers();
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P1001") {
      throw error;
    }

    console.error("Hockey Coaching could not connect to its database:", error);
    return (
      <main className="min-h-screen bg-zinc-50 px-4 py-16 dark:bg-black">
        <section className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm dark:border-amber-900 dark:bg-zinc-900">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Strategy section is temporarily unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            The app can&apos;t reach its database right now, so it hasn&apos;t loaded or saved any records. Check that your Neon database is active and that <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">DATABASE_URL</code> points to the correct endpoint, then try again.
          </p>
          <a
            href="/hockey-coach/strategy"
            className="mt-6 inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Try again
          </a>
        </section>
      </main>
    );
  }

  const selectedPlayerId = players.some((player) => player.id === requestedPlayerId)
    ? requestedPlayerId
    : null;

  return (
    <HockeyStrategyDashboard
      initialPlayers={players}
      initialSelectedPlayerId={selectedPlayerId}
    />
  );
}
