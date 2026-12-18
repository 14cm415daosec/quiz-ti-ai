import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuizRunner } from "@/components/QuizRunner";

async function TakeQuizContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const isGuest = resolvedSearchParams?.mode === "guest";

  const quiz = await prisma.quiz.findUnique({
    where: { slug },
    include: {
      questions: {
        orderBy: { id: "asc" },
      },
    },
  });

  if (!quiz) {
    notFound();
  }

  return (
    <div className="space-y-6">
      {!isGuest && (
        <div className="flex items-center justify-between text-xs">
          <Link
            href="/"
            className="font-semibold text-indigo-600 hover:text-indigo-800"
          >
            ← Kembali ke Daftar Kuis
          </Link>
          <Link
            href={`/quiz/${quiz.slug}/edit`}
            className="font-medium text-slate-600 hover:text-slate-900"
          >
            Edit Soal
          </Link>
        </div>
      )}

      <header className="space-y-1 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
          Mode Pengerjaan Kuis
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {quiz.title}
        </h1>
        {quiz.description && (
          <p className="text-sm text-slate-600">{quiz.description}</p>
        )}
      </header>

      <QuizRunner
        quizId={quiz.id}
        quizSlug={quiz.slug}
        isGuest={isGuest}
        questions={quiz.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          type: q.type,
          options: Array.isArray(q.options)
            ? q.options.map((opt) => String(opt))
            : [],
        }))}
      />
    </div>
  );
}

export default function QuizDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Memuat kuis...
            </div>
          }
        >
          <TakeQuizContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}