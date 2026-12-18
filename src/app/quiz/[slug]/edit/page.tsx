import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuestionEditor } from "@/components/QuestionEditor";

async function EditQuizContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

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
      <div className="flex items-center justify-between text-xs">
        <Link
          href="/"
          className="font-semibold text-indigo-600 hover:text-indigo-800"
        >
          ← Kembali ke Daftar Kuis
        </Link>
        <Link
          href={`/quiz/${quiz.slug}`}
          className="font-medium text-slate-600 hover:text-slate-900"
        >
          Lihat Halaman Kuis →
        </Link>
      </div>

      <header className="space-y-1">
        <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
          Mode Edit Soal &amp; Rubrik
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {quiz.title}
        </h1>
        {quiz.description && (
          <p className="text-sm text-slate-600">{quiz.description}</p>
        )}
      </header>

      {quiz.questions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
          Belum ada soal pada kuis ini.
        </div>
      ) : (
        <QuestionEditor
          quizId={quiz.id}
          quizSlug={quiz.slug}
          questions={quiz.questions.map((q) => ({
            id: q.id,
            prompt: q.prompt,
            type: q.type,
            rubric: q.rubric,
            options: Array.isArray(q.options)
              ? q.options.map((opt) => String(opt))
              : [],
          }))}
        />
      )}
    </div>
  );
}

export default function EditQuizQuestionsPage({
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
              Memuat editor soal...
            </div>
          }
        >
          <EditQuizContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}