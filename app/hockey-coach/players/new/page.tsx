import Link from "next/link";
import { redirect } from "next/navigation";
import { checkUserModuleAccess } from "@/lib/actions/auth-actions";
import HockeyPlayerForm from "@/components/hockey-coach/HockeyPlayerForm";

export const dynamic = "force-dynamic";

export default async function NewHockeyPlayerPage() {
  const access = await checkUserModuleAccess("hockey-coach");
  if (!access.authorized) {
    if (access.reason === "unauthenticated") redirect("/login");
    redirect("/");
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 font-sans dark:bg-black sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/hockey-coach"
          className="mb-6 inline-flex items-center text-sm font-medium text-zinc-500 transition hover:text-blue-600 dark:text-zinc-400 dark:hover:text-blue-400"
        >
          ← Back to Hockey Coaching
        </Link>
        <header className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
            Player records
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
            Add a player
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Create a player profile for your roster and use it in your field strategies.
          </p>
        </header>
        <HockeyPlayerForm />
      </div>
    </main>
  );
}
