import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth, logActivity } from "@/lib/rbac";

const onboardingSchema = z.object({
  grade: z.string().min(2).max(40),
  field: z.string().min(2).max(40),
  targetGoal: z.string().min(2).max(80),
  dailyMinutes: z.number().int().min(30).max(720),
  weeklyDays: z.number().int().min(1).max(7),
  levelSummary: z.string().min(2).max(80),
  generatePlan: z.boolean().optional().default(true),
});

const SUBJECTS_BY_FIELD: Record<string, Array<{ subject: string; examType: string; title: string }>> = {
  Sayısal: [
    { subject: "TYT Türkçe", examType: "TYT", title: "Paragrafta Anlam & Hız Pratiği" },
    { subject: "TYT Matematik", examType: "TYT", title: "Temel Kavramlar & Problem Rutini" },
    { subject: "AYT Matematik", examType: "AYT", title: "Fonksiyonlar ve Türev Tekrarı" },
    { subject: "AYT Fizik", examType: "AYT", title: "Elektriksel Potansiyel & Kuvvet" },
    { subject: "AYT Kimya", examType: "AYT", title: "Gazlar ve Çözeltiler Soru Çözümü" },
    { subject: "AYT Biyoloji", examType: "AYT", title: "Sistemler Konu Pekiştirme" },
  ],
  "Eşit Ağırlık": [
    { subject: "TYT Türkçe", examType: "TYT", title: "Paragrafta Anlam & Dil Bilgisi" },
    { subject: "TYT Matematik", examType: "TYT", title: "Problem Çözüm Seti" },
    { subject: "AYT Matematik", examType: "AYT", title: "İkinci Dereceden Denklemler & Polinom" },
    { subject: "AYT Edebiyat", examType: "AYT", title: "Divan ve Tanzimat Edebiyatı" },
    { subject: "AYT Tarih", examType: "AYT", title: "Kurtuluş Savaşı & İnkılaplar" },
  ],
  Sözel: [
    { subject: "TYT Türkçe", examType: "TYT", title: "Paragraf & Anlam Bilgisi" },
    { subject: "AYT Edebiyat", examType: "AYT", title: "Cumhuriyet Dönemi Eser-Yazar" },
    { subject: "AYT Tarih", examType: "AYT", title: "Çağdaş Türk ve Dünya Tarihi" },
    { subject: "AYT Coğrafya", examType: "AYT", title: "Türkiye Ekonomik Coğrafyası" },
  ],
  Dil: [
    { subject: "TYT Türkçe", examType: "TYT", title: "Paragraf & Sözel Mantık" },
    { subject: "YDT İngilizce", examType: "YDT", title: "Reading & Cloze Test Pratiği" },
    { subject: "YDT Kelime", examType: "YDT", title: "Akademik Kelime & Phrasal Verbs" },
  ],
};

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const profile = await db.yksStudyProfile.findUnique({
    where: { userId: auth.user.id },
  });
  return NextResponse.json({ profile });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Lütfen tüm çalışma bilgilerini geçerli doldurun." }, { status: 400 });
  }

  const data = parsed.data;
  const profile = await db.yksStudyProfile.upsert({
    where: { userId: auth.user.id },
    update: {
      grade: data.grade,
      field: data.field,
      targetGoal: data.targetGoal,
      dailyMinutes: data.dailyMinutes,
      weeklyDays: data.weeklyDays,
      levelSummary: data.levelSummary,
      onboardingDone: true,
    },
    create: {
      userId: auth.user.id,
      grade: data.grade,
      field: data.field,
      targetGoal: data.targetGoal,
      dailyMinutes: data.dailyMinutes,
      weeklyDays: data.weeklyDays,
      levelSummary: data.levelSummary,
      onboardingDone: true,
    },
  });

  // Mevcut PusulaKoc kurali: Gunluk kapasiteye gore en fazla 3 gorev/gun ile 7 gunluk plan
  if (data.generatePlan) {
    const pool = SUBJECTS_BY_FIELD[data.field] ?? SUBJECTS_BY_FIELD["Sayısal"];
    const perDay = data.dailyMinutes >= 180 ? 3 : data.dailyMinutes >= 100 ? 2 : 1;
    const taskDuration = Math.max(30, Math.min(60, Math.floor(data.dailyMinutes / perDay)));

    const tasksToCreate = [];
    const now = new Date();
    for (let day = 0; day < 7; day++) {
      if (day >= data.weeklyDays) continue;
      for (let slot = 0; slot < perDay; slot++) {
        const item = pool[(day + slot) % pool.length];
        const scheduled = new Date(now.getTime() + day * 86_400_000);
        tasksToCreate.push({
          userId: auth.user.id,
          title: item.title,
          subject: item.subject,
          examType: item.examType,
          durationMin: taskDuration,
          priority: slot === 0 ? "HIGH" : "NORMAL",
          status: "PENDING",
          scheduledAt: scheduled,
        });
      }
    }

    if (tasksToCreate.length > 0) {
      await db.yksTask.createMany({ data: tasksToCreate });
    }
  }

  await logActivity({
    userId: auth.user.id,
    action: "YKS_ONBOARDING_COMPLETED",
    entity: "YksStudyProfile",
    entityId: profile.id,
  });

  return NextResponse.json({ ok: true, profile });
}
