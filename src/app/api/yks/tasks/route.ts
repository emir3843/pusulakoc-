import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const createTaskSchema = z.object({
  title: z.string().trim().min(2).max(120),
  subject: z.string().trim().min(2).max(50),
  examType: z.enum(["TYT", "AYT", "YDT"]).default("TYT"),
  durationMin: z.number().int().min(10).max(240).default(45),
  priority: z.enum(["LOW", "NORMAL", "HIGH"]).default("NORMAL"),
  scheduledAt: z.string().optional(),
});

const updateTaskSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "IN_PROGRESS", "DONE", "POSTPONED"]).optional(),
  scheduledAt: z.string().optional(),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const tasks = await db.yksTask.findMany({
    where: { userId: auth.user.id },
    orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ tasks });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz görev bilgisi." }, { status: 400 });
  }

  const task = await db.yksTask.create({
    data: {
      userId: auth.user.id,
      title: parsed.data.title,
      subject: parsed.data.subject,
      examType: parsed.data.examType,
      durationMin: parsed.data.durationMin,
      priority: parsed.data.priority,
      scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : new Date(),
    },
  });

  return NextResponse.json({ ok: true, task });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz güncelleme isteği." }, { status: 400 });
  }

  const existing = await db.yksTask.findFirst({
    where: { id: parsed.data.id, userId: auth.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Görev bulunamadı." }, { status: 404 });
  }

  const task = await db.yksTask.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status ?? existing.status,
      scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : existing.scheduledAt,
    },
  });

  return NextResponse.json({ ok: true, task });
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Görev kimliği gerekli." }, { status: 400 });

  await db.yksTask.deleteMany({
    where: { id, userId: auth.user.id },
  });

  return NextResponse.json({ ok: true });
}
