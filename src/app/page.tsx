import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function HomePage() {
  const session = await getSession();
  if (!session?.adminId) {
    redirect("/login");
  }

  const projects = await prisma.quizProject.findMany({
    where: {
      adminId: session.adminId,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      _count: {
        select: { quizzes: true },
      },
    },
  });

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-indigo-400">
              Quiz TI AI Workspace
            </p>
            <h1 className="text-2xl font-semibold text-white">Daftar Project</h1>
            <p className="text-sm text-slate-400">Login sebagai {session.email}</p>
          </div>
          <div className="flex items-center gap-2">
            {session.role === "ADMIN" && (
              <Link
                href="/admin"
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
              >
                Panel Admin
              </Link>
            )}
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

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
            <p className="text-sm font-medium text-slate-200">
              Belum ada project saat ini
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Project yang kamu buat akan tampil di sini.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <h2 className="font-semibold text-white">{project.title}</h2>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                  {project.description || "Tidak ada deskripsi."}
                </p>
                <p className="mt-4 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                  {project._count.quizzes} kuis
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}