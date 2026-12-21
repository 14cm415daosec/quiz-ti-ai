import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminProjectsDashboard } from "@/components/AdminProjectsDashboard";
import { ParticipantsManager } from "@/components/ParticipantsManager";

export const instant = false;

export default async function AdminPage() {
  const session = await getSession();

  if (!session?.adminId) {
    redirect("/login");
  }

  if (session.role !== "ADMIN") {
    redirect("/");
  }

  const projects = await prisma.quizProject.findMany({
    where: { adminId: session.adminId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { quizzes: true },
      },
    },
  });

  const formattedProjects = projects.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    _count: { quizzes: p._count.quizzes },
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-950 px-4 pb-10">
      <AdminProjectsDashboard
        userEmail={session.email}
        initialProjects={formattedProjects}
      />
      <ParticipantsManager />
    </div>
  );
}