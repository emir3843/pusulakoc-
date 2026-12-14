import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const sessionSchema = z.object({
  subject: z.string().trim().min(2).max(60),
  durationMin: z.number().int().min(1).max(180),
  mode: z.enum(["POMODORO", "FREE"]).default("POMODORO"),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const sessions = await db.yksStudySession.findMany({
    where: { userId: auth.user.id },
    orderBy: { completedAt: "desc" },
    take: 30,
  });
  return NextResponse.json({ sessions });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = sessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz oturum verisi (1-180 dk)." }, { status: 400 });
  }

  const session = await db.yksStudySession.create({
    data: {
      userId: auth.user.id,
      subject: parsed.data.subject,
      durationMin: parsed.data.durationMin,
      mode: parsed.data.mode,
    },
  });

  return NextResponse.json({ ok: true, session });
}
