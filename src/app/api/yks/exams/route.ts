import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const examSchema = z.object({
  title: z.string().trim().min(2).max(100),
  examType: z.enum(["TYT", "AYT", "YDT"]).default("TYT"),
  correct: z.number().int().min(0).max(120),
  wrong: z.number().int().min(0).max(120),
  empty: z.number().int().min(0).max(120),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const exams = await db.yksMockExam.findMany({
    where: { userId: auth.user.id },
    orderBy: { takenAt: "desc" },
  });
  return NextResponse.json({ exams });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = examSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz deneme verisi." }, { status: 400 });
  }

  const { title, examType, correct, wrong, empty } = parsed.data;
  if (examType === "TYT" && correct + wrong + empty > 120) {
    return NextResponse.json(
      { error: "TYT denemesinde Doğru + Yanlış + Boş toplamı 120'yi aşamaz." },
      { status: 400 }
    );
  }

  const netScore = Number((correct - wrong / 4).toFixed(2));
  const exam = await db.yksMockExam.create({
    data: {
      userId: auth.user.id,
      title,
      examType,
      correct,
      wrong,
      empty,
      netScore,
    },
  });

  return NextResponse.json({ ok: true, exam });
}
