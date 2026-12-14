import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const sendSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: conversationId } = await context.params;
  const participant = await db.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: auth.user.id } },
  });
  if (!participant) return NextResponse.json({ error: "Konuşma bulunamadı." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Mesaj boş olamaz." }, { status: 400 });

  const msg = await db.message.create({
    data: {
      conversationId,
      senderId: auth.user.id,
      content: parsed.data.content,
    },
    include: { sender: { select: { id: true, username: true } } },
  });

  // Okundu olarak kendi disindakileri isaretleme; gonderen gunceller
  await db.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  const others = await db.conversationParticipant.findMany({
    where: { conversationId, userId: { not: auth.user.id } },
  });
  for (const o of others) {
    await db.notification.create({
      data: {
        userId: o.userId,
        type: "MESSAGE",
        title: "Yeni mesaj",
        body: `@${auth.user.username} mesaj gönderdi.`,
        link: "/panel?tab=mesajlar",
      },
    });
  }

  return NextResponse.json({ ok: true, message: msg });
}

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: conversationId } = await context.params;
  await db.message.updateMany({
    where: {
      conversationId,
      senderId: { not: auth.user.id },
      isRead: false,
    },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: conversationId } = await context.params;
  await db.conversationParticipant.updateMany({
    where: { conversationId, userId: auth.user.id },
    data: { isDeleted: true },
  });

  return NextResponse.json({ ok: true });
}
