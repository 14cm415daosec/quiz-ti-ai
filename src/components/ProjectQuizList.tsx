"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteQuizAction } from "@/app/actions";
import { CopyQuizLink } from "@/components/CopyQuizLink";

type QuizItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  _count: {
    questions: number;
    submissions: number;
  };
};

export function ProjectQuizList({
  initialQuizzes,
}: {
  initialQuizzes: QuizItem[];
}) {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<QuizItem[]>(initialQuizzes);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const keyword = search.trim().toLowerCase();
  const filteredQuizzes = quizzes.filter((q) => {
    if (!keyword) return true;
    const matchTitle = q.title.toLowerCase().includes(keyword);
    const matchDesc = (q.description ?? "").toLowerCase().includes(keyword);
    return matchTitle || matchDesc;
  });

  function handleDelete(quiz: QuizItem) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus kuis "${quiz.title}"?\nSemua soal dan jawaban di kuis ini akan ikut terhapus.`
    );
    if (!confirmed) return;

    setError(null);
    setDeletingId(quiz.id);

    startTransition(async () => {
      const res = await deleteQuizAction(quiz.id);
      setDeletingId(null);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      setQuizzes((prev) => prev.filter((item) => item.id !== quiz.id));
      router.refresh();
    });
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">
          Daftar Kuis di Project Ini ({filteredQuizzes.length}
          {keyword ? ` dari ${quizzes.length}` : ""})
        </h2>

        {/* Kolom Pencarian Kuis */}
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau deskripsi kuis..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-100 placeholder-slate-400 outline-none focus:border-indigo-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </p>
      )}

      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          Belum ada kuis di project ini. Silakan buat paket latihan pertama di atas.
        </div>
      ) : filteredQuizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          Tidak ada kuis yang cocok dengan pencarian &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredQuizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-white">{quiz.title}</h3>
                  <button
                    type="button"
                    disabled={deletingId === quiz.id}
                    onClick={() => handleDelete(quiz)}
                    className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-rose-400 transition hover:border-rose-500/60 hover:bg-rose-500/10 disabled:opacity-50"
                  >
                    {deletingId === quiz.id ? "Menghapus..." : "Hapus"}
                  </button>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                  {quiz.description || "Tanpa deskripsi"}
                </p>
                <p className="mt-3 text-xs text-slate-400">
                  {quiz._count.questions} soal • {quiz._count.submissions} jawaban masuk
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-800 pt-3">
                <CopyQuizLink slug={quiz.slug} />
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/quiz/${quiz.slug}`}
                    target="_blank"
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    Buka Kuis
                  </Link>
                  <Link
                    href={`/quiz/${quiz.slug}/edit`}
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    Edit Soal
                  </Link>
                  <Link
                    href={`/quiz/${quiz.slug}/submissions`}
                    className="rounded-lg bg-indigo-600/20 px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-600/30"
                  >
                    Lihat Nilai AI ({quiz._count.submissions})
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}