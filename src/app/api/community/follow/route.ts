import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => ({}));
  const targetUserId = typeof body.targetUserId === "string" ? body.targetUserId : "";
  if (!targetUserId || targetUserId === auth.user.id) {
    return NextResponse.json({ error: "Geçersiz kullanıcı." }, { status: 400 });
  }

  const existing = await db.userFollow.findUnique({
    where: {
      followerId_followingId: {
        followerId: auth.user.id,
        followingId: targetUserId,
      },
    },
  });

  if (existing) {
    await db.userFollow.delete({
      where: {
        followerId_followingId: {
          followerId: auth.user.id,
          followingId: targetUserId,
        },
      },
    });
    return NextResponse.json({ ok: true, following: false });
  }

  await db.userFollow.create({
    data: { followerId: auth.user.id, followingId: targetUserId },
  });

  await db.notification.create({
    data: {
      userId: targetUserId,
      type: "FOLLOW",
      title: "Yeni takipçin var",
      body: `@${auth.user.username} seni takip etmeye başladı.`,
      link: `/profil/${auth.user.username}`,
    },
  });

  return NextResponse.json({ ok: true, following: true });
}
