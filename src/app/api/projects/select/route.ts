import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const projectId =
      typeof body?.projectId === "string" ? body.projectId.trim() : "";

    if (!projectId) {
      return NextResponse.json(
        { error: "projectId wajib diisi." },
        { status: 400 }
      );
    }

    const project = await prisma.quizProject.findFirst({
      where: { id: projectId, adminId: session.adminId },
      select: { id: true },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project tidak ditemukan." },
        { status: 404 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set("active_project_id", project.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return NextResponse.json({ ok: true, projectId: project.id });
  } catch (err) {
    console.error("POST /api/projects/select error:", err);
    return NextResponse.json(
      { error: "Gagal memilih project." },
      { status: 500 }
    );
  }
}