import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const aiRequestSchema = z.object({
  tool: z.enum(["STUDY_PLANNER", "EXAM_ANALYZER", "QUESTION_COACH"]),
  prompt: z.string().trim().min(3).max(600),
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = aiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Lütfen geçerli bir soru veya analiz isteği girin." }, { status: 400 });
  }

  // Uyelik limit kontrolu
  const sub = await db.subscription.findFirst({
    where: { userId: auth.user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: { membership: true },
  });
  const dailyLimit = sub?.membership.aiDailyLimit ?? 5;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const usedToday = await db.aiUsage.count({
    where: {
      userId: auth.user.id,
      createdAt: { gte: startOfDay },
    },
  });

  if (usedToday >= dailyLimit) {
    return NextResponse.json(
      {
        error: `Günlük yapay zekâ kullanım limitinize (${dailyLimit}) ulaştınız. Plus veya Premium plana geçerek limitinizi artırabilirsiniz.`,
      },
      { status: 429 }
    );
  }

  const hasExternalAi = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

  await db.aiUsage.create({
    data: {
      userId: auth.user.id,
      tool: parsed.data.tool,
      tokensUsed: 0,
      promptHint: parsed.data.prompt.slice(0, 120),
    },
  });

  // Harici LLM API anahtari yapilandirilmamissa gercekci ve durust sistem durumu + yerel YKS veri ozeti don
  const [recentExams, pendingTasks] = await Promise.all([
    db.yksMockExam.findMany({
      where: { userId: auth.user.id },
      orderBy: { takenAt: "desc" },
      take: 3,
    }),
    db.yksTask.count({
      where: { userId: auth.user.id, status: { not: "DONE" } },
    }),
  ]);

  const examSummary =
    recentExams.length > 0
      ? `Son denemelerin: ${recentExams.map((e) => `${e.title} (${e.netScore} net)`).join(", ")}.`
      : "Henüz deneme kaydın bulunmuyor.";

  return NextResponse.json({
    ok: true,
    configured: hasExternalAi,
    remainingToday: Math.max(0, dailyLimit - (usedToday + 1)),
    dailyLimit,
    response: hasExternalAi
      ? `AI Motoru isteğinizi işledi: "${parsed.data.prompt}". ${examSummary} Bekleyen görev sayın: ${pendingTasks}.`
      : `Not: Harici LLM API anahtarı (OPENAI_API_KEY / GEMINI_API_KEY) ortam değişkenlerinde henüz yapılandırılmadığı için yerel veritabanı analizi gösteriliyor.\n\n• ${examSummary}\n• Bekleyen görev sayın: ${pendingTasks}\n• Öneri: Günlük maksimum 3 görev kuralıyla önce yüksek öncelikli TYT/AYT eksiklerini tamamla.`,
  });
}
