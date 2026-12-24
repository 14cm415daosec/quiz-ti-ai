import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminProjectsDashboard } from "@/components/AdminProjectsDashboard";
import { QuizBuilder } from "@/components/QuizBuilder";
import { CopyQuizLink } from "@/components/CopyQuizLink";

export const instant = false;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  await connection();

  const session = await getSession();
  if (!session?.adminId) {
    redirect("/login");
  }

  const params = await searchParams;
  const activeProjectId = params.project;

  // Jika ada ?project=... di URL, buka tampilan QuizBuilder untuk project tersebut
  if (activeProjectId) {
    const activeProject = await prisma.quizProject.findFirst({
      where: {
        id: activeProjectId,
        adminId: session.adminId,
      },
      include: {
        quizzes: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            _count: {
              select: {
                questions: true,
                submissions: true,
              },
            },
          },
        },
      },
    });

    if (!activeProject) {
      redirect("/");
    }

    return (
      <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
        <div className="mx-auto max-w-5xl space-y-8">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <Link
                href="/"
                className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                ← Kembali ke Daftar Project
              </Link>
              <h1 className="mt-1 text-2xl font-semibold text-white">
                {activeProject.title}
              </h1>
              <p className="text-sm text-slate-400">
                {activeProject.description ||
                  "Kelola paket soal dan penilaian otomatis AI."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
                >
                  Logout
                </button>
              </form>
            </div>
          </header>

          {/* Pembuat Paket Soal & Rubrik AI */}
          <QuizBuilder projectId={activeProject.id} />

          {/* Daftar Kuis yang Sudah Dibuat di Project Ini */}
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-white">
              Daftar Kuis di Project Ini ({activeProject.quizzes.length})
            </h2>

            {activeProject.quizzes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
                Belum ada kuis di project ini. Silakan buat paket latihan pertama di atas.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {activeProject.quizzes.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                  >
                    <div>
                      <h3 className="font-semibold text-white">{quiz.title}</h3>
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
        </div>
      </main>
    );
  }

  // Default: tampilkan daftar project
  const projects = await prisma.quizProject.findMany({
    where: {
      adminId: session.adminId,
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      updatedAt: true,
      _count: {
        select: { quizzes: true },
      },
    },
  });

  const initialProjects = projects.map((p) => ({
    ...p,
    updatedAt: p.updatedAt.toISOString(),
  }));

  return (
    <AdminProjectsDashboard
      userEmail={session.email}
      initialProjects={initialProjects}
      isAdmin={session.role === "ADMIN"}
    />
  );
}