import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const startSchema = z.object({
  targetUsername: z.string().trim().min(2).toLowerCase(),
  content: z.string().trim().min(1, "Mesaj boş olamaz.").max(2000),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const participants = await db.conversationParticipant.findMany({
    where: { userId: auth.user.id, isDeleted: false },
    include: {
      conversation: {
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  profile: { select: { displayName: true } },
                },
              },
            },
          },
          messages: {
            orderBy: { createdAt: "asc" },
            include: {
              sender: { select: { id: true, username: true } },
            },
          },
        },
      },
    },
    orderBy: { conversation: { updatedAt: "desc" } },
  });

  const conversations = participants.map((p) => p.conversation);
  return NextResponse.json({ conversations });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = startSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz mesaj isteği." },
      { status: 400 }
    );
  }

  const target = await db.user.findUnique({
    where: { username: parsed.data.targetUsername },
    include: { profile: true },
  });

  if (!target || target.id === auth.user.id) {
    return NextResponse.json({ error: "Hedef kullanıcı bulunamadı." }, { status: 404 });
  }

  if (target.profile && !target.profile.allowDirectMessages) {
    return NextResponse.json(
      { error: "Bu kullanıcı özel mesaj almaya kapalıdır." },
      { status: 403 }
    );
  }

  // Mevcut konusma var mi?
  const existing = await db.conversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId: auth.user.id } } },
        { participants: { some: { userId: target.id } } },
      ],
    },
  });

  let conversationId = existing?.id;

  if (!conversationId) {
    const conv = await db.conversation.create({
      data: {
        participants: {
          create: [{ userId: auth.user.id }, { userId: target.id }],
        },
      },
    });
    conversationId = conv.id;
  } else {
    await db.conversationParticipant.updateMany({
      where: { conversationId, userId: auth.user.id },
      data: { isDeleted: false },
    });
  }

  const msg = await db.message.create({
    data: {
      conversationId,
      senderId: auth.user.id,
      content: parsed.data.content,
    },
  });

  await db.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  await db.notification.create({
    data: {
      userId: target.id,
      type: "MESSAGE",
      title: "Yeni özel mesajın var",
      body: `@${auth.user.username} sana bir mesaj gönderdi.`,
      link: "/panel?tab=mesajlar",
    },
  });

  return NextResponse.json({ ok: true, conversationId, message: msg });
}
