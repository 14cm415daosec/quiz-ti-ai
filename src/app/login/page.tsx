"use client";

import { useState } from "react";

const ADMIN_WHATSAPP_URL =
  "https://wa.me/6283169356855?text=Halo%20admin%2C%20saya%20ingin%20meminta%20akun%20untuk%20masuk%20ke%20Quiz%20TI%20AI.";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Email atau password salah.");
        setLoading(false);
        return;
      }

      // Semua user setelah login diarahkan ke halaman utama (/)
      window.location.href = "/";
    } catch {
      setError("Terjadi gangguan jaringan saat login.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <img
          src="/logo-quiz.png"
          alt="Logo Quiz TI AI"
          className="h-11 w-11 rounded-xl bg-white object-contain p-0.5 shadow"
          />
          <div>
            <h1 className="text-lg font-semibold">Login Quiz TI AI</h1>
            <p className="text-xs text-slate-400">
              Masuk dengan akun yang diberikan admin
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-xs text-slate-300">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-400"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-xs text-slate-300"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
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
            {loading ? "Memverifikasi..." : "Masuk"}
          </button>
        </form>

        <p className="mt-5 border-t border-slate-800 pt-4 text-center text-xs text-slate-400">
          Belum punya akun?{" "}
          <a
            href={ADMIN_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-indigo-400 underline underline-offset-2 hover:text-indigo-300"
          >
            Hubungi admin
          </a>{" "}
          untuk dibuatkan akun.
        </p>
      </div>
    </main>
  );
}