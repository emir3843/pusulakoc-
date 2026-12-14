import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logActivity } from "@/lib/rbac";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`register:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Çok fazla kayıt denemesi. Lütfen bir dakika bekleyin." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek gövdesi." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Form doğrulama hatası." },
      { status: 400 }
    );
  }

  const { email, username, displayName, password, yksRole } = parsed.data;

  const existing = await db.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true, username: true },
  });

  if (existing) {
    return NextResponse.json(
      {
        error:
          existing.email === email
            ? "Bu e-posta adresi zaten kayıtlı."
            : "Bu kullanıcı adı zaten kullanılıyor.",
      },
      { status: 409 }
    );
  }

  const [userRole, freePlan] = await Promise.all([
    db.role.findUnique({ where: { code: "USER" } }),
    db.membership.findUnique({ where: { code: "FREE" } }),
  ]);

  if (!userRole || !freePlan) {
    return NextResponse.json(
      { error: "Sistem başlangıç rolleri veya üyelik paketleri eksik." },
      { status: 500 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const verifyToken = crypto.randomBytes(24).toString("hex");

  const user = await db.user.create({
    data: {
      email,
      username,
      passwordHash,
      verifyToken,
      roleId: userRole.id,
      profile: {
        create: {
          displayName,
          yksRole,
        },
      },
      subscriptions: {
        create: {
          membershipId: freePlan.id,
          status: "ACTIVE",
        },
      },
      yksProfile: {
        create: {
          onboardingDone: false,
        },
      },
    },
    select: {
      id: true,
      email: true,
      username: true,
      role: { select: { code: true } },
    },
  });

  await logActivity({
    userId: user.id,
    action: "AUTH_REGISTER",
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
    user: { id: user.id, email: user.email, username: user.username },
    verifyUrl: `/eposta-dogrula?token=${verifyToken}`,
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
