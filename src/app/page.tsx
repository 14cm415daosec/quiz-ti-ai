import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { cleanupExpiredSubmissions } from "@/lib/cleanup-submissions";
import { QuizBuilder } from "@/components/QuizBuilder";
import { DeleteQuizButton } from "@/components/DeleteQuizButton";
import { CopyQuizLink } from "@/components/CopyQuizLink";

function EyeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

async function QuizList() {
  await cleanupExpiredSubmissions();

  const quizzes = await prisma.quiz.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          questions: true,
          submissions: true,
        },
      },
    },
  });

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">
        Daftar Kuis Tersedia ({quizzes.length})
      </h2>

      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
          Belum ada kuis. Mulai buat paket latihan pertama di sebelah kiri.
        </div>
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{quiz.title}</h3>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {quiz._count.questions} soal
                  </span>
                  <DeleteQuizButton quizId={quiz.id} quizTitle={quiz.title} />
                </div>
              </div>

              {quiz.description && (
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {quiz.description}
                </p>
              )}

              <div className="mt-2">
                <CopyQuizLink slug={quiz.slug} />
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <Link
                  href={`/quiz/${quiz.slug}/submissions`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-indigo-700"
                  title="Lihat daftar peserta dan skor nilai di tab baru"
                >
                  <EyeIcon />
                  <span>Peserta ({quiz._count.submissions})</span>
                </Link>

                <Link
                  href={`/quiz/${quiz.slug}/edit`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Edit Soal
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-2">
          <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            Mentor &amp; AI Feedback — Teknik Informatika
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Ruang Latihan &amp; Evaluasi Bertahap
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            Buat soal dari dasar hingga lanjut, bagikan tautan latihan ke
            temanmu, lalu biarkan Gemini AI menilai jawaban dan memberikan
            penjelasan yang mudah dipahami.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-12">
          <section className="lg:col-span-7">
            <QuizBuilder />
          </section>

          <aside className="lg:col-span-5">
            <Suspense
              fallback={
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                  Memuat daftar kuis...
                </div>
              }
            >
              <QuizList />
            </Suspense>
          </aside>
        </div>
      </div>
    </main>
  );
}