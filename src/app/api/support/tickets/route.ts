import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { db } from "@/lib/db";
import { requireAuth, logActivity } from "@/lib/rbac";

const createTicketSchema = z.object({
  category: z.enum(["TEKNIK", "ODEME", "UYELIK", "KOCLUK", "DIGER"]),
  subject: z.string().trim().min(4, "Konu en az 4 karakter olmalıdır.").max(120),
  message: z.string().trim().min(5, "Mesaj en az 5 karakter olmalıdır.").max(2000),
  attachmentUrl: z.string().trim().max(250000).optional().default(""),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const isStaff = ["SUPER_ADMIN", "ADMIN", "SUPPORT"].includes(auth.user.role.code);

  const tickets = await db.supportTicket.findMany({
    where: isStaff ? {} : { userId: auth.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      user: { select: { username: true, profile: { select: { displayName: true } } } },
      assignedTo: { select: { username: true, profile: { select: { displayName: true } } } },
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          sender: { select: { username: true, profile: { select: { displayName: true } } } },
        },
      },
    },
  });

  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz destek talebi." },
      { status: 400 }
    );
  }

  const sub = await db.subscription.findFirst({
    where: { userId: auth.user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: { membership: true },
  });
  const priority = sub?.membership.code === "PREMIUM" ? "PRIORITY_PREMIUM" : "NORMAL";
  const ticketNo = "PK-" + crypto.randomBytes(3).toString("hex").toUpperCase();

  const ticket = await db.supportTicket.create({
    data: {
      ticketNo,
      userId: auth.user.id,
      category: parsed.data.category,
      subject: parsed.data.subject,
      status: "OPEN",
      priority,
      messages: {
        create: {
          senderId: auth.user.id,
          content: parsed.data.message,
          attachmentUrl: parsed.data.attachmentUrl || null,
          isStaff: false,
        },
      },
    },
    include: {
      messages: {
        include: {
          sender: { select: { username: true, profile: { select: { displayName: true } } } },
        },
      },
    },
  });

  await logActivity({
    userId: auth.user.id,
    action: "SUPPORT_TICKET_CREATED",
    entity: "SupportTicket",
    entityId: ticket.id,
  });

  return NextResponse.json({ ok: true, ticket });
}
