import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSession, getSessionCookieOptions } from "@/lib/auth";

export const ADMIN_GATE_COOKIE = "admin_gate_unlocked";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.adminId || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const inputPassword = String(body.password ?? "");
    const expectedPassword = process.env.ADMIN_GATE_PASSWORD;

    if (!expectedPassword) {
      return NextResponse.json(
        { error: "ADMIN_GATE_PASSWORD belum diset di environment variable." },
        { status: 500 }
      );
    }

    const inputBuf = Buffer.from(inputPassword);
    const expectedBuf = Buffer.from(expectedPassword);

    const isMatch =
      inputBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(inputBuf, expectedBuf);

    if (!isMatch) {
      return NextResponse.json(
        { error: "Password admin salah." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_GATE_COOKIE, "1", {
      ...getSessionCookieOptions(),
      maxAge: 60 * 60 * 2, // Kunci terbuka selama 2 jam
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Gagal memverifikasi password." },
      { status: 500 }
    );
  }
}