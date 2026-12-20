import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_req: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const project = await prisma.quizProject.findFirst({
      where: { id, adminId: session.adminId },
      include: {
        quizzes: {
          orderBy: { createdAt: "desc" },
          select: { id: true, slug: true, title: true, createdAt: true },
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ project });
  } catch (err) {
    console.error("GET /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memuat detail project." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.quizProject.findFirst({
      where: { id, adminId: session.adminId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Project tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : undefined;
    const description =
      typeof body?.description === "string" ? body.description.trim() : undefined;

    const updated = await prisma.quizProject.update({
      where: { id: existing.id },
      data: {
        ...(title ? { title } : {}),
        ...(description !== undefined ? { description: description || null } : {}),
      },
    });

    return NextResponse.json({ project: updated });
  } catch (err) {
    console.error("PATCH /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui project." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.quizProject.findFirst({
      where: { id, adminId: session.adminId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Project tidak ditemukan." },
        { status: 404 }
      );
    }

    await prisma.quizProject.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus project." },
      { status: 500 }
    );
  }
}