import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminProjectsDashboard } from "@/components/AdminProjectsDashboard";
import { QuizBuilder } from "@/components/QuizBuilder";
import { ProjectQuizList } from "@/components/ProjectQuizList";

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
            <div className="flex items-center gap-3.5">
              <img
                src="/logo-quiz.png"
                alt="Logo Quiz TI AI"
                className="h-12 w-12 rounded-xl bg-white object-contain p-0.5 shadow"
              />
              <div>
                <Link
                  href="/"
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  ← Kembali ke Daftar Project
                </Link>
                <h1 className="mt-0.5 text-2xl font-semibold text-white">
                  {activeProject.title}
                </h1>
                <p className="text-sm text-slate-400">
                  {activeProject.description ||
                    "Kelola paket soal dan penilaian otomatis AI."}
                </p>
              </div>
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

          {/* Daftar Kuis (dengan Pencarian & Hapus) */}
          <ProjectQuizList initialQuizzes={activeProject.quizzes} />
        </div>
      </main>
    );
  }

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