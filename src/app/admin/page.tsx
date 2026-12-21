import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ParticipantsManager } from "@/components/ParticipantsManager";
import { AdminGate } from "@/components/AdminGate";

export const instant = false;

export default async function AdminPage() {
  const session = await getSession();

  if (!session?.adminId) {
    redirect("/login");
  }

  if (session.role !== "ADMIN") {
    redirect("/");
  }

  const cookieStore = await cookies();
  const isUnlocked = cookieStore.get("admin_gate_unlocked")?.value === "1";

  if (!isUnlocked) {
    return <AdminGate />;
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
              Panel Admin
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-white">
              Kelola Akun Peserta
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Login sebagai {session.email}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
            >
              ← Beranda Project
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
              >
                Logout
              </button>
            </form>
          </div>
        </header>

        <ParticipantsManager />
      </div>
    </main>
  );
}