import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [notifications, profile] = await Promise.all([
    db.notification.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.userProfile.findUnique({
      where: { userId: auth.user.id },
      select: { notifyOnComment: true, notifyOnMessage: true, notifyOnSupport: true },
    }),
  ]);

  return NextResponse.json({ notifications, preferences: profile });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => ({}));

  if (body.markAllRead) {
    await db.notification.updateMany({
      where: { userId: auth.user.id, isRead: false },
      data: { isRead: true },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.id) {
    await db.notification.updateMany({
      where: { id: body.id, userId: auth.user.id },
      data: { isRead: true },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.preferences) {
    await db.userProfile.update({
      where: { userId: auth.user.id },
      data: {
        notifyOnComment: Boolean(body.preferences.notifyOnComment),
        notifyOnMessage: Boolean(body.preferences.notifyOnMessage),
        notifyOnSupport: Boolean(body.preferences.notifyOnSupport),
      },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Geçersiz bildirim isteği." }, { status: 400 });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Kimlik gerekli." }, { status: 400 });

  await db.notification.deleteMany({
    where: { id, userId: auth.user.id },
  });

  return NextResponse.json({ ok: true });
}
