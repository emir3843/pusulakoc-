import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAuth, logActivity } from "@/lib/rbac";
import { updateProfileSchema } from "@/lib/validators";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const fullUser = await db.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      email: true,
      username: true,
      emailVerifiedAt: true,
      createdAt: true,
      role: { select: { code: true, name: true } },
      profile: true,
      subscriptions: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { membership: true },
      },
      userBadges: {
        include: { badge: true },
      },
      _count: {
        select: { posts: true, comments: true },
      },
    },
  });

  return NextResponse.json({ user: fullUser });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Doğrulama hatası." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (data.username !== auth.user.username) {
    const taken = await db.user.findUnique({
      where: { username: data.username },
      select: { id: true },
    });
    if (taken && taken.id !== auth.user.id) {
      return NextResponse.json({ error: "Bu kullanıcı adı zaten alınmış." }, { status: 409 });
    }
  }

  await db.$transaction([
    db.user.update({
      where: { id: auth.user.id },
      data: { username: data.username },
    }),
    db.userProfile.upsert({
      where: { userId: auth.user.id },
      update: {
        displayName: data.displayName,
        bio: data.bio,
        avatarUrl: data.avatarUrl || null,
        isProfilePublic: data.isProfilePublic,
        showBadges: data.showBadges,
        allowDirectMessages: data.allowDirectMessages,
      },
      create: {
        userId: auth.user.id,
        displayName: data.displayName,
        bio: data.bio,
        avatarUrl: data.avatarUrl || null,
        isProfilePublic: data.isProfilePublic,
        showBadges: data.showBadges,
        allowDirectMessages: data.allowDirectMessages,
      },
    }),
  ]);

  await logActivity({
    userId: auth.user.id,
    action: "PROFILE_UPDATED",
    entity: "User",
    entityId: auth.user.id,
  });

  return NextResponse.json({ ok: true, message: "Profil bilgileriniz güncellendi." });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Şifre doğrulaması gerekli." }, { status: 400 });
  }

  if (!body.password) {
    return NextResponse.json({ error: "Hesabı silmek için şifrenizi girin." }, { status: 400 });
  }

  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { passwordHash: true },
  });

  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    return NextResponse.json({ error: "Mevcut şifre hatalı." }, { status: 403 });
  }

  await db.user.delete({ where: { id: auth.user.id } });

  const res = NextResponse.json({ ok: true, message: "Hesabınız kalıcı olarak silindi." });
  res.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
