import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth"; // sesuaikan path helper sesi kamu

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const projects = await prisma.quizProject.findMany({
      where: { adminId: session.adminId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { quizzes: true },
        },
      },
    });

    return NextResponse.json({ projects });
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar project." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : null;

    if (!title) {
      return NextResponse.json(
        { error: "Nama project wajib diisi." },
        { status: 400 }
      );
    }

    const project = await prisma.quizProject.create({
      data: {
        title,
        description: description || null,
        adminId: session.adminId,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json(
      { error: "Gagal membuat project baru." },
      { status: 500 }
    );
  }
}