import React from "react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DashboardShell } from "@/components/panel/DashboardShell";

export const dynamic = "force-dynamic";

export default async function PanelPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    redirect("/giris");
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [user, yksProfile, yksTasks, yksExams, yksSessions, yksResources, aiUsedToday, activities, memberships] =
    await Promise.all([
      db.user.findUnique({
        where: { id: sessionUser.id },
        select: {
          id: true,
          email: true,
          username: true,
          emailVerifiedAt: true,
          role: { select: { code: true, name: true } },
          profile: true,
          subscriptions: {
            where: { status: "ACTIVE" },
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { membership: true },
          },
        },
      }),
      db.yksStudyProfile.findUnique({ where: { userId: sessionUser.id } }),
      db.yksTask.findMany({
        where: { userId: sessionUser.id },
        orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
      }),
      db.yksMockExam.findMany({
        where: { userId: sessionUser.id },
        orderBy: { takenAt: "desc" },
      }),
      db.yksStudySession.findMany({
        where: { userId: sessionUser.id },
        orderBy: { completedAt: "desc" },
        take: 20,
      }),
      db.yksResource.findMany({
        where: { userId: sessionUser.id },
        orderBy: { createdAt: "desc" },
      }),
      db.aiUsage.count({
        where: { userId: sessionUser.id, createdAt: { gte: startOfDay } },
      }),
      db.activityLog.findMany({
        where: { userId: sessionUser.id },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      db.membership.findMany({ orderBy: { monthlyPrice: "asc" } }),
    ]);

  if (!user) redirect("/giris");

  const activeSub = user.subscriptions[0];
  const membershipCode = activeSub?.membership.code ?? "FREE";
  const membershipName = activeSub?.membership.name ?? "Free";
  const aiDailyLimit = activeSub?.membership.aiDailyLimit ?? 5;

  const navbarUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    roleCode: user.role.code,
    displayName: user.profile?.displayName ?? user.username,
    membershipName,
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#080808] text-[#F2F2F2]">
      <Navbar user={navbarUser} />
      <DashboardShell
        initialTab={tab}
        user={{
          id: user.id,
          email: user.email,
          username: user.username,
          emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
          roleCode: user.role.code,
          roleName: user.role.name,
          displayName: user.profile?.displayName ?? user.username,
          bio: user.profile?.bio ?? "",
          avatarUrl: user.profile?.avatarUrl ?? "",
          isProfilePublic: user.profile?.isProfilePublic ?? true,
          showBadges: user.profile?.showBadges ?? true,
          allowDirectMessages: user.profile?.allowDirectMessages ?? true,
          membershipCode,
          membershipName,
          membershipExpiresAt: activeSub?.expiresAt
            ? new Intl.DateTimeFormat("tr-TR").format(activeSub.expiresAt)
            : null,
          aiDailyLimit,
          aiUsedToday,
        }}
        yks={{
          profile: {
            grade: yksProfile?.grade ?? "12. Sınıf",
            field: yksProfile?.field ?? "Sayısal",
            targetGoal: yksProfile?.targetGoal ?? "İlk 5.000",
            dailyMinutes: yksProfile?.dailyMinutes ?? 240,
            weeklyDays: yksProfile?.weeklyDays ?? 5,
            levelSummary: yksProfile?.levelSummary ?? "Orta",
            onboardingDone: yksProfile?.onboardingDone ?? false,
          },
          tasks: yksTasks.map((t) => ({
            ...t,
            scheduledAt: t.scheduledAt.toISOString(),
          })),
          exams: yksExams.map((e) => ({
            ...e,
            takenAt: e.takenAt.toISOString(),
          })),
          sessions: yksSessions.map((s) => ({
            ...s,
            completedAt: s.completedAt.toISOString(),
          })),
          resources: yksResources,
        }}
        recentActivities={activities.map((a) => ({
          id: a.id,
          action: a.action,
          createdAt: new Intl.DateTimeFormat("tr-TR", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          }).format(a.createdAt),
        }))}
        memberships={memberships.map((m) => {
          let features: string[] = [];
          try {
            features = JSON.parse(m.featuresJson);
          } catch {
            features = [];
          }
          return {
            code: m.code,
            name: m.name,
            tagline: m.tagline,
            monthlyPrice: m.monthlyPrice,
            aiDailyLimit: m.aiDailyLimit,
            features,
          };
        })}
      />
      <Footer />
    </div>
  );
}
