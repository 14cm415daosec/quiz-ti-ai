import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminProjectsDashboard } from "@/components/AdminProjectsDashboard";

export default async function AdminPage() {
  const session = await getSession();
  if (!session?.adminId) {
    redirect("/admin/login");
  }

  const projects = await prisma.quizProject.findMany({
    where: { adminId: session.adminId },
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

  const serializedProjects = projects.map((project) => ({
    id: project.id,
    title: project.title,
    description: project.description,
    updatedAt: project.updatedAt.toISOString(),
    _count: project._count,
  }));

  return (
    <AdminProjectsDashboard
      userEmail={session.email}
      initialProjects={serializedProjects}
    />
  );
}