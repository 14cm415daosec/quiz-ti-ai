"use client";

import { useEffect, useState } from "react";

type Participant = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

export function ParticipantsManager() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function loadParticipants() {
      try {
        const res = await fetch("/api/admin/participants");
        const data = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(data.participants)) {
          setParticipants(data.participants);
        }
      } finally {
        setFetching(false);
      }
    }
    loadParticipants();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menambahkan akun peserta.");
        setLoading(false);
        return;
      }

      if (data.participant) {
        setParticipants((prev) => [data.participant, ...prev]);
      }

      setName("");
      setEmail("");
      setPassword("");
      setSuccess("Akun peserta berhasil dibuat.");
    } catch {
      setError("Terjadi gangguan jaringan saat membuat akun.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(participant: Participant) {
    const confirmed = window.confirm(
      `Hapus akun peserta "${participant.name}" (${participant.email})?`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setDeletingId(participant.id);

    try {
      const res = await fetch(
        `/api/admin/participants?id=${encodeURIComponent(participant.id)}`,
        { method: "DELETE" }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menghapus akun peserta.");
        return;
      }

      setParticipants((prev) => prev.filter((p) => p.id !== participant.id));
      setSuccess(`Akun peserta "${participant.name}" berhasil dihapus.`);
    } catch {
      setError("Terjadi gangguan jaringan saat menghapus akun.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="mx-auto mt-8 max-w-5xl rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100">
      <div className="mb-4">
        <h2 className="text-base font-semibold">Kelola Akun Peserta</h2>
        <p className="text-xs text-slate-400">
          Akun yang dibuat di sini hanya bisa masuk lewat /login dan tidak bisa membuka halaman /admin.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        className="grid gap-3 sm:grid-cols-3"
      >
        <input
          type="text"
          name="participant-name"
          autoComplete="off"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama peserta"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-400"
        />
        <input
          type="email"
          name="participant-email"
          autoComplete="off"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email peserta"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-400"
        />
        <input
          type="password"
          name="participant-password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min. 8 karakter)"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-400"
        />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? "Menyimpan..." : "+ Tambah Akun Peserta"}
          </button>
          {error && <span className="text-xs text-red-400">{error}</span>}
          {success && <span className="text-xs text-emerald-400">{success}</span>}
        </div>
      </form>

      <div className="mt-6 border-t border-slate-800 pt-4">
        <h3 className="mb-3 text-xs font-medium text-slate-300">
          Daftar Peserta ({participants.length})
        </h3>

        {fetching ? (
          <p className="text-xs text-slate-400">Memuat daftar peserta...</p>
        ) : participants.length === 0 ? (
          <p className="text-xs text-slate-400">Belum ada akun peserta yang dibuat.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {participants.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-100">
                    {p.name}
                  </p>
                  <p className="truncate text-xs text-slate-400">{p.email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                    {p.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    disabled={deletingId === p.id}
                    className="rounded-md border border-red-500/40 bg-red-500/10 px-2 py-1 text-[11px] font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-60"
                  >
                    {deletingId === p.id ? "Menghapus..." : "Hapus"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}