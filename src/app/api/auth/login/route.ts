import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logActivity } from "@/lib/rbac";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`login:${ip}`, 15, 60_000)) {
    return NextResponse.json(
      { error: "Çok fazla giriş denemesi. Lütfen bir dakika sonra tekrar deneyin." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek gövdesi." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Eksik giriş bilgisi." },
      { status: 400 }
    );
  }

  const { identifier, password } = parsed.data;

  const user = await db.user.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }],
    },
    select: {
      id: true,
      email: true,
      username: true,
      passwordHash: true,
      isSuspended: true,
      suspendedUntil: true,
      role: { select: { code: true } },
    },
  });

  if (!user) {
    return NextResponse.json(
      { error: "E-posta/kullanıcı adı veya şifre hatalı." },
      { status: 401 }
    );
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: "E-posta/kullanıcı adı veya şifre hatalı." },
      { status: 401 }
    );
  }

  if (user.isSuspended) {
    return NextResponse.json(
      { error: "Hesabınız geçici olarak askıya alınmıştır. Destek ile iletişime geçin." },
      { status: 403 }
    );
  }

  await logActivity({
    userId: user.id,
    action: "AUTH_LOGIN",
    entity: "User",
    entityId: user.id,
    ipAddress: ip,
  });

  const token = await createSessionToken({
    userId: user.id,
    roleCode: user.role.code,
  });

  const res = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      roleCode: user.role.code,
    },
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
