"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type ProjectItem = {
  id: string;
  title: string;
  description: string | null;
  updatedAt: string;
  _count: { quizzes: number };
};

export function AdminProjectsDashboard({
  userEmail,
  initialProjects,
  isAdmin = false,
}: {
  userEmail: string;
  initialProjects: ProjectItem[];
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), description: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal membuat project.");
        return;
      }

      const created: ProjectItem = {
        ...data.project,
        _count: { quizzes: 0 },
      };
      setProjects((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
    } catch {
      setError("Terjadi kesalahan jaringan saat membuat project.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenProject(projectId: string) {
    setOpeningId(projectId);
    setError(null);
    try {
      const res = await fetch("/api/projects/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) {
        setError("Gagal membuka project.");
        return;
      }
      router.push(`/?project=${encodeURIComponent(projectId)}`);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat mengalihkan ke builder.");
    } finally {
      setOpeningId(null);
    }
  }

  async function handleDeleteProject(projectId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Gagal menghapus project.");
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch {
      setError("Terjadi kesalahan saat menghapus project.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-indigo-400">
              Beranda Project Admin
            </p>
            <h1 className="text-2xl font-semibold">Quiz TI AI Workspace</h1>
            <p className="text-sm text-slate-400">Login sebagai {userEmail}</p>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
              >
                Panel Admin
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-900"
            >
              Logout
            </button>
          </div>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="mb-3 text-sm font-medium text-slate-200">
            Buat Project Baru
          </h2>
          <form onSubmit={handleCreateProject} className="grid gap-3 md:grid-cols-3">
            <input
              type="text"
              placeholder="Nama project (mis. Project1)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              required
            />
            <input
              type="text"
              placeholder="Deskripsi singkat (opsional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "+ Buat Project"}
            </button>
          </form>
          {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}
        </section>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
            <p className="text-base font-medium text-slate-200">
              Belum ada project di akun ini
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Buat project pertama (misalnya <strong>Project1</strong>) untuk mulai
              menyusun soal baru.
            </p>
          </div>
        ) : (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:border-indigo-500/60"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold text-white">
                      {project.title}
                    </h3>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {project._count.quizzes} kuis
                    </span>
                  </div>
                  <p className="text-sm text-slate-400">
                    {project.description || "Tanpa deskripsi"}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-2 pt-4 border-t border-slate-800">
                  <button
                    onClick={() => handleOpenProject(project.id)}
                    disabled={openingId === project.id}
                    className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {openingId === project.id ? "Membuka..." : "Buka Builder"}
                  </button>
                  <button
                    onClick={() => handleDeleteProject(project.id)}
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-rose-500 hover:text-rose-300"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}