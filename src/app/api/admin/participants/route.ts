import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session?.adminId || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const participants = await prisma.adminUser.findMany({
    where: { role: "PARTICIPANT" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ participants });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.adminId || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!name || !email || password.length < 8) {
      return NextResponse.json(
        { error: "Nama, email, dan password minimal 8 karakter wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);

    const participant = await prisma.adminUser.create({
      data: {
        name,
        email,
        passwordHash,
        role: "PARTICIPANT",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ participant }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat akun peserta." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session?.adminId || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();

  if (!id) {
    return NextResponse.json(
      { error: "ID peserta wajib disertakan." },
      { status: 400 }
    );
  }

  try {
    const target = await prisma.adminUser.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!target || target.role !== "PARTICIPANT") {
      return NextResponse.json(
        { error: "Akun peserta tidak ditemukan." },
        { status: 404 }
      );
    }

    await prisma.adminUser.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus akun peserta." },
      { status: 500 }
    );
  }
}