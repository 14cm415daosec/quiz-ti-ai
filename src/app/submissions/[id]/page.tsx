import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { cleanupExpiredSubmissions } from "@/lib/cleanup-submissions";

async function SubmissionsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  await cleanupExpiredSubmissions();

  const quiz = await prisma.quiz.findUnique({
    where: { slug },
    include: {
      submissions: {
        orderBy: { submittedAt: "desc" },
      },
    },
  });

  if (!quiz) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-xs">
        <Link
          href="/"
          className="font-semibold text-indigo-600 hover:text-indigo-800"
        >
          ← Kembali ke Halaman Admin
        </Link>
        <Link
          href={`/quiz/${quiz.slug}/edit`}
          className="font-medium text-slate-600 hover:text-slate-900"
        >
          Edit Soal
        </Link>
      </div>

      <header className="space-y-1 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
          Rekap Peserta &amp; Skor Nilai ({quiz.submissions.length})
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {quiz.title}
        </h1>
        {quiz.description && (
          <p className="text-sm text-slate-600">{quiz.description}</p>
        )}
      </header>

      {quiz.submissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
          Belum ada peserta yang mengirimkan jawaban untuk kuis ini.
        </div>
      ) : (
        <div className="space-y-3">
          {quiz.submissions.map((sub, idx) => (
            <div
              key={sub.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm"
            >
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {sub.studentName || `Peserta #${idx + 1}`}
                </h2>
                <p className="text-xs text-slate-500">
                  {new Date(sub.submittedAt).toLocaleString("id-ID")}
                </p>
              </div>

              <span
                className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-bold ${
                  sub.totalScore >= 70
                    ? "bg-emerald-100 text-emerald-800"
                    : sub.totalScore >= 40
                    ? "bg-amber-100 text-amber-800"
                    : "bg-red-100 text-red-700"
                }`}
              >
                Skor: {sub.totalScore} / 100
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function QuizSubmissionsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Memuat daftar peserta...
            </div>
          }
        >
          <SubmissionsContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}