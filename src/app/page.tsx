import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
export const instant = false;

type HomePageProps = {
  searchParams: Promise<{ project?: string }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const session = await getSession();
  if (!session?.adminId) {
    redirect("/admin/login");
  }

  const { project: queryProjectId } = await searchParams;
  const cookieStore = await cookies();
  const activeProjectId =
    queryProjectId?.trim() || cookieStore.get("active_project_id")?.value;

  if (!activeProjectId) {
    redirect("/admin");
  }

  const project = await prisma.quizProject.findFirst({
    where: {
      id: activeProjectId,
      adminId: session.adminId,
    },
    select: {
      id: true,
      title: true,
      description: true,
      quizzes: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          slug: true,
          title: true,
          createdAt: true,
        },
      },
    },
  });

  if (!project) {
    redirect("/admin");
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-400">
              Project Aktif
            </p>
            <h1 className="text-2xl font-semibold text-white">{project.title}</h1>
            <p className="text-sm text-slate-400">
              {project.description || "Siap menyusun soal baru untuk project ini."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
            >
              ← Kembali ke Beranda Project
            </Link>
          </div>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-medium text-white">
              Builder Soal ({project.quizzes.length} kuis)
            </h2>
            <span className="text-xs text-slate-400">
              Admin: {session.email}
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            Hubungkan komponen builder kuis/soal lama kamu ke{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">
              projectId={project.id}
            </code>{" "}
            agar soal dan submission tersimpan di project ini.
          </p>

          {project.quizzes.length > 0 && (
            <ul className="mt-4 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
              {project.quizzes.map((quiz) => (
                <li
                  key={quiz.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <span className="font-medium text-slate-100">{quiz.title}</span>
                  <span className="text-xs text-slate-400">/quiz/{quiz.slug}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}