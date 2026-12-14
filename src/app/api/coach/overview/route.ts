import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const students = await db.user.findMany({
    where: {
      profile: { yksRole: "STUDENT" },
      isSuspended: false,
    },
    take: 20,
    select: {
      id: true,
      username: true,
      profile: { select: { displayName: true } },
      yksProfile: true,
      yksTasks: { select: { id: true, status: true, durationMin: true } },
      yksMockExams: { orderBy: { takenAt: "desc" }, take: 5 },
      yksStudySessions: { select: { durationMin: true } },
      coachingReports: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });

  return NextResponse.json({ students });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  if (!body || !body.studentId) {
    return NextResponse.json({ error: "Öğrenci seçilmedi." }, { status: 400 });
  }

  if (body.action === "ASSIGN_TASK") {
    const task = await db.yksTask.create({
      data: {
        userId: body.studentId,
        title: String(body.title || "Koç Önerisi Çalışma"),
        subject: String(body.subject || "TYT Matematik"),
        examType: String(body.examType || "TYT"),
        durationMin: Number(body.durationMin || 45),
        priority: "HIGH",
      },
    });
    await db.notification.create({
      data: {
        userId: body.studentId,
        type: "SYSTEM",
        title: "Koçundan yeni görev atandı",
        body: `"${task.title}" çalışma planına eklendi.`,
        link: "/panel?tab=yks",
      },
    });
    return NextResponse.json({ ok: true, task });
  }

  if (body.action === "CREATE_REPORT") {
    const report = await db.coachingReport.create({
      data: {
        studentId: body.studentId,
        weekLabel: String(body.weekLabel || "Bu Hafta"),
        summary: String(body.summary || ""),
        nextSteps: String(body.nextSteps || ""),
      },
    });
    await db.notification.create({
      data: {
        userId: body.studentId,
        type: "SYSTEM",
        title: "Haftalık koçluk raporun hazır",
        body: `${report.weekLabel} değerlendirme notun paylaşıldı.`,
        link: "/panel?tab=kocveli",
      },
    });
    return NextResponse.json({ ok: true, report });
  }

  return NextResponse.json({ error: "Geçersiz koçluk işlemi." }, { status: 400 });
}
