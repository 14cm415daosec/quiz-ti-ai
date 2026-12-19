import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getSessionCookieOptions,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const inviteCode = String(body.inviteCode ?? "").trim();

    if (!name || !email || password.length < 8) {
      return NextResponse.json(
        { error: "Nama, email, dan password minimal 8 karakter wajib diisi." },
        { status: 400 }
      );
    }

    const expectedInvite = process.env.ADMIN_INVITE_CODE;
    if (expectedInvite && inviteCode !== expectedInvite) {
      return NextResponse.json(
        { error: "Kode undangan admin tidak valid." },
        { status: 403 }
      );
    }

    const existing = await prisma.adminUser.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email tersebut sudah terdaftar." },
        { status: 409 }
      );
    }

    const user = await prisma.adminUser.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role: "ADMIN",
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    const token = createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({ user }, { status: 201 });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Gagal membuat akun admin." },
      { status: 500 }
    );
  }
}