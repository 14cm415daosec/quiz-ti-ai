"use client";

import { useState } from "react";
import Link from "next/link";

export function AdminGate() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Password admin salah.");
        setLoading(false);
        return;
      }

      // Muat ulang /admin setelah kunci terbuka
      window.location.reload();
    } catch {
      setError("Terjadi gangguan jaringan.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <div className="mb-5">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
            Verifikasi Tambahan
          </p>
          <h1 className="mt-1 text-xl font-semibold text-white">
            Akses Panel Admin
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Masukkan password khusus admin untuk membuka pengelolaan akun anggota.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4">
          <div>
            <label
              htmlFor="admin-gate-password"
              className="mb-1 block text-xs text-slate-300"
            >
              Password Admin
            </label>
            <input
              id="admin-gate-password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password khusus admin"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-400"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? "Memverifikasi..." : "Buka Panel Admin"}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-800 pt-4 text-center">
          <Link href="/" className="text-xs text-slate-400 hover:text-slate-200">
            ← Kembali ke Daftar Project
          </Link>
        </div>
      </div>
    </main>
  );
}