import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ParticipantsManager } from "@/components/ParticipantsManager";
import { AdminGate } from "@/components/AdminGate";

export default async function AdminPage() {
  const session = await getSession();

  if (!session?.adminId) {
    redirect("/login");
  }

  if (session.role !== "ADMIN") {
    redirect("/");
  }

  const cookieStore = await cookies();
  const isUnlocked = cookieStore.get("admin_gate_unlocked")?.value === "1";

  if (!isUnlocked) {
    return <AdminGate />;
  }

  const projects = await prisma.quizProject.findMany({
    where: {
      adminId: session.adminId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      _count: {
        select: {
          quizzes: true,
        },
      },
    },
  });

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
              Beranda Project Admin
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-white">
              Quiz TI AI Workspace
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Login sebagai {session.email}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
            >
              ← Beranda Project
            </Link>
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

        {/* Daftar Project */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Daftar Project ({projects.length})
            </h2>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
              <p className="text-sm font-medium text-slate-200">
                Belum ada project di akun ini
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Buat project pertama (misalnya <strong>Project1</strong>) untuk mulai menyusun soal baru.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/?project=${project.id}`}
                  className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-indigo-500/60 hover:bg-slate-900"
                >
                  <h3 className="font-semibold text-white group-hover:text-indigo-300">
                    {project.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                    {project.description || "Tidak ada deskripsi."}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                    <span>{project._count.quizzes} kuis</span>
                    <span className="text-indigo-400 transition group-hover:translate-x-0.5">
                      Buka →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Kelola Akun Peserta */}
        <ParticipantsManager />
      </div>
    </main>
  );
}