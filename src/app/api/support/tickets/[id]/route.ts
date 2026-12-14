import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const replySchema = z.object({
  content: z.string().trim().min(1, "Mesaj boş olamaz.").max(2000),
  attachmentUrl: z.string().trim().max(250000).optional().default(""),
});

const statusSchema = z.object({
  status: z.enum(["OPEN", "PENDING", "ANSWERED", "RESOLVED"]),
  assignToMe: z.boolean().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const ticket = await db.supportTicket.findUnique({ where: { id } });
  if (!ticket) return NextResponse.json({ error: "Talep bulunamadı." }, { status: 404 });

  const isStaff = ["SUPER_ADMIN", "ADMIN", "SUPPORT"].includes(auth.user.role.code);
  if (ticket.userId !== auth.user.id && !isStaff) {
    return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz mesaj." },
      { status: 400 }
    );
  }

  const msg = await db.supportMessage.create({
    data: {
      ticketId: id,
      senderId: auth.user.id,
      content: parsed.data.content,
      attachmentUrl: parsed.data.attachmentUrl || null,
      isStaff,
    },
    include: {
      sender: { select: { username: true, profile: { select: { displayName: true } } } },
    },
  });

  await db.supportTicket.update({
    where: { id },
    data: {
      status: isStaff ? "ANSWERED" : "OPEN",
      assignedToId: isStaff && !ticket.assignedToId ? auth.user.id : ticket.assignedToId,
    },
  });

  if (isStaff && ticket.userId !== auth.user.id) {
    await db.notification.create({
      data: {
        userId: ticket.userId,
        type: "SUPPORT",
        title: `Destek talebin yanıtlandı (${ticket.ticketNo})`,
        body: `"${ticket.subject}" konulu talebine destek ekibi yanıt verdi.`,
        link: "/panel?tab=destek",
      },
    });
  }

  return NextResponse.json({ ok: true, message: msg });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const ticket = await db.supportTicket.findUnique({ where: { id } });
  if (!ticket) return NextResponse.json({ error: "Talep bulunamadı." }, { status: 404 });

  const isStaff = ["SUPER_ADMIN", "ADMIN", "SUPPORT"].includes(auth.user.role.code);
  if (ticket.userId !== auth.user.id && !isStaff) {
    return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz durum." }, { status: 400 });

  const updated = await db.supportTicket.update({
    where: { id },
    data: {
      status: parsed.data.status,
      assignedToId: parsed.data.assignToMe && isStaff ? auth.user.id : ticket.assignedToId,
    },
  });

  return NextResponse.json({ ok: true, ticket: updated });
}
