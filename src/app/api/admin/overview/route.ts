import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/rbac";

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN", "MODERATOR", "SUPPORT"];

export async function GET() {
  const auth = await requireRole(ADMIN_ROLES);
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [
    userCount,
    postCount,
    openTickets,
    pendingTransfers,
    openReports,
    paidOrdersSum,
    users,
    roles,
    badges,
    memberships,
    products,
    orders,
    transfers,
    posts,
    reports,
    tickets,
    logs,
    settings,
    totalTasks,
    doneTasks,
    sessionSum,
    mockExamCount,
    aiQueryCount,
    gameScoreCount,
    telemetryEvents,
  ] = await Promise.all([
    db.user.count(),
    db.communityPost.count(),
    db.supportTicket.count({ where: { status: { in: ["OPEN", "PENDING"] } } }),
    db.bankTransfer.count({ where: { reviewStatus: "PENDING" } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.order.aggregate({ where: { status: "PAID" }, _sum: { totalAmount: true } }),
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        email: true,
        username: true,
        isSuspended: true,
        createdAt: true,
        role: { select: { id: true, code: true, name: true } },
        profile: { select: { displayName: true, yksRole: true } },
        subscriptions: {
          where: { status: "ACTIVE" },
          take: 1,
          select: { membership: { select: { code: true, name: true } } },
        },
        userBadges: { include: { badge: { select: { code: true, name: true } } } },
      },
    }),
    db.role.findMany({ orderBy: { code: "asc" } }),
    db.badge.findMany({ orderBy: { name: "asc" } }),
    db.membership.findMany({ orderBy: { monthlyPrice: "asc" } }),
    db.product.findMany({ orderBy: { createdAt: "desc" } }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { username: true, email: true } },
        items: { include: { product: { select: { name: true } } } },
        payments: {
          include: { paymentMethod: { select: { name: true, code: true } } },
        },
      },
    }),
    db.bankTransfer.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        user: { select: { username: true, email: true } },
        payment: { select: { id: true, amount: true, currency: true, orderId: true } },
      },
    }),
    db.communityPost.findMany({
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 30,
      include: {
        author: { select: { username: true } },
        _count: { select: { comments: true, likes: true } },
      },
    }),
    db.report.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { reporter: { select: { username: true } } },
    }),
    db.supportTicket.findMany({
      orderBy: { updatedAt: "desc" },
      take: 30,
      include: {
        user: { select: { username: true, email: true } },
        messages: {
          orderBy: { createdAt: "asc" },
          include: { sender: { select: { username: true } } },
        },
      },
    }),
    db.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { user: { select: { username: true } } },
    }),
    db.platformSetting.findMany(),
    db.yksTask.count(),
    db.yksTask.count({ where: { status: "DONE" } }),
    db.yksStudySession.aggregate({ _sum: { durationMin: true } }),
    db.yksMockExam.count(),
    db.aiUsage.count(),
    db.yksGameScore.count(),
    db.hciTelemetryEvent.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  const taskCompletionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const sprintEvents = telemetryEvents.filter((e) => e.eventType === "SPRINT_TELEMETRY");
  const avgDecisionMs =
    sprintEvents.length > 0
      ? Math.round(sprintEvents.reduce((a, b) => a + b.durationMs, 0) / sprintEvents.length)
      : 0;
  let loyaltySum = 0;
  let loyaltySamples = 0;
  for (const ev of sprintEvents) {
    if (!ev.metadataJson) continue;
    try {
      const m = JSON.parse(ev.metadataJson) as { loyaltyPct?: number };
      if (typeof m.loyaltyPct === "number") {
        loyaltySum += m.loyaltyPct;
        loyaltySamples += 1;
      }
    } catch {
      // ignore malformed json
    }
  }
  const firstChoiceLoyaltyPct = loyaltySamples > 0 ? Math.round(loyaltySum / loyaltySamples) : 100;
  const zeroChoiceCount = telemetryEvents.filter((e) => e.eventType.startsWith("ZERO_CHOICE")).length;
  const rulerToggleCount = telemetryEvents.filter((e) => e.eventType === "RULER_TOGGLE").length;

  return NextResponse.json({
    stats: {
      userCount,
      postCount,
      openTickets,
      pendingTransfers,
      openReports,
      totalRevenue: paidOrdersSum._sum.totalAmount ?? 0,
    },
    systemStatus: {
      database: "SQLite / Prisma Aktif",
      paymentMode: process.env.PAYMENT_MODE === "live" ? "Canlı (Live)" : "Test Ortamı",
      aiConfigured: Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
    },
    hciMetrics: {
      taskCompletionRate,
      totalStudyMinutes: sessionSum._sum.durationMin ?? 0,
      mockExamCount,
      aiQueryCount,
      gameScoreCount,
      telemetryCount: telemetryEvents.length,
      avgDecisionMs,
      firstChoiceLoyaltyPct,
      zeroChoiceCount,
      rulerToggleCount,
      recentTelemetry: telemetryEvents.slice(0, 6),
    },
    users,
    roles,
    badges,
    memberships,
    products,
    orders,
    transfers,
    posts,
    reports,
    tickets,
    logs,
    settings,
  });
}
