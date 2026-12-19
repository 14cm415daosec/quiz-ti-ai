import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { AdminLogoutButton } from "@/components/AdminLogoutButton";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div>
            <p className="text-xs text-indigo-400">Area Terproteksi</p>
            <h1 className="text-xl font-semibold">Dashboard Admin Quiz TI AI</h1>
            <p className="text-xs text-slate-400">Login sebagai {session.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
            >
              Lihat Halaman Kuis
            </Link>
            <AdminLogoutButton />
          </div>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-300">
          Autentikasi admin aktif. Di sini kamu bisa menyambungkan ringkasan kuis, tautan peserta, dan daftar submission.
        </section>
      </div>
    </main>
  );
}