"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Compass,
  Cpu,
  Crown,
  User,
  Users,
  MessageSquare,
  Bell,
  Headphones,
  ShoppingBag,
  CreditCard,
  Settings,
  Menu,
  X,
  ArrowRight,
  Activity,
} from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { YksWorkspaceClient, type YksProfileData, type YksTaskItem, type YksExamItem, type YksSessionItem, type YksResourceItem } from "./YksWorkspaceClient";
import { AiToolsClient } from "./AiToolsClient";
import { AccountSettingsClient } from "./AccountSettingsClient";
import { SupportClient } from "./SupportClient";
import { MessagesClient } from "./MessagesClient";
import { PaymentsHistoryClient } from "./PaymentsHistoryClient";
import { NotificationsClient } from "./NotificationsClient";
import { CoachParentClient } from "./CoachParentClient";
import { useUi } from "@/components/providers/UiProvider";
import { EXTRA_DICT } from "@/lib/i18n-extra";

type TabId =
  | "genel"
  | "yks"
  | "kocveli"
  | "ai"
  | "uyelik"
  | "profil"
  | "mesajlar"
  | "bildirimler"
  | "destek"
  | "odemeler";

interface DashboardShellProps {
  initialTab?: string;
  user: {
    id: string;
    email: string;
    username: string;
    emailVerifiedAt: string | null;
    roleCode: string;
    roleName: string;
    displayName: string;
    bio: string;
    avatarUrl: string;
    isProfilePublic: boolean;
    showBadges: boolean;
    allowDirectMessages: boolean;
    membershipCode: string;
    membershipName: string;
    membershipExpiresAt: string | null;
    aiDailyLimit: number;
    aiUsedToday: number;
  };
  yks: {
    profile: YksProfileData;
    tasks: YksTaskItem[];
    exams: YksExamItem[];
    sessions: YksSessionItem[];
    resources: YksResourceItem[];
  };
  recentActivities: Array<{ id: string; action: string; createdAt: string }>;
  memberships: Array<{
    code: string;
    name: string;
    tagline: string;
    monthlyPrice: number;
    aiDailyLimit: number;
    features: string[];
  }>;
}

export function DashboardShell({
  initialTab,
  user,
  yks,
  recentActivities,
  memberships,
}: DashboardShellProps) {
  const { lang, t, focusMode, setFocusMode, logHciEvent, showToast } = useUi();
  const tx = EXTRA_DICT[lang];
  const validTabs: TabId[] = ["genel", "yks", "kocveli", "ai", "uyelik", "profil", "mesajlar", "bildirimler", "destek", "odemeler"];
  const startTab = validTabs.includes(initialTab as TabId) ? (initialTab as TabId) : "genel";

  const [activeTab, setActiveTab] = useState<TabId>(startTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Zero-Choice (Hick Yasası) Tek Görev Modu
  const [zeroChoice, setZeroChoice] = useState(false);
  const [zeroStartTs, setZeroStartTs] = useState<number>(0);
  const [zeroSeconds, setZeroSeconds] = useState(25 * 60);
  const [localTasks, setLocalTasks] = useState(yks.tasks);

  React.useEffect(() => {
    if (!zeroChoice) return;
    const iv = setInterval(() => {
      setZeroSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(iv);
  }, [zeroChoice]);

  const nextZeroTask = localTasks.find((tk) => tk.status !== "DONE") ?? null;

  const enterZeroChoice = () => {
    setZeroChoice(true);
    setZeroStartTs(Date.now());
    setZeroSeconds(25 * 60);
    logHciEvent("ZERO_CHOICE_START", 0, { taskCount: localTasks.filter((x) => x.status !== "DONE").length });
  };

  const completeZeroTask = async () => {
    if (!nextZeroTask) return;
    const elapsed = Math.max(500, Date.now() - zeroStartTs);
    await fetch("/api/yks/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: nextZeroTask.id, status: "DONE" }),
    });
    setLocalTasks((prev) => prev.map((tk) => (tk.id === nextZeroTask.id ? { ...tk, status: "DONE" } : tk)));
    setZeroStartTs(Date.now());
    logHciEvent("ZERO_CHOICE_DONE", elapsed, { taskId: nextZeroTask.id, subject: nextZeroTask.subject });
    showToast(`Tamamlandı: ${nextZeroTask.title}`);
  };

  const menuItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "genel", label: t.panel.tabs.genel, icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "yks", label: t.panel.tabs.yks, icon: <Compass className="h-4 w-4" /> },
    { id: "kocveli", label: t.panel.tabs.kocveli, icon: <Users className="h-4 w-4" /> },
    { id: "ai", label: t.panel.tabs.ai, icon: <Cpu className="h-4 w-4" /> },
    { id: "uyelik", label: t.panel.tabs.uyelik, icon: <Crown className="h-4 w-4" /> },
    { id: "mesajlar", label: t.panel.tabs.mesajlar, icon: <MessageSquare className="h-4 w-4" /> },
    { id: "bildirimler", label: t.panel.tabs.bildirimler, icon: <Bell className="h-4 w-4" /> },
    { id: "destek", label: t.panel.tabs.destek, icon: <Headphones className="h-4 w-4" /> },
    { id: "odemeler", label: t.panel.tabs.odemeler, icon: <CreditCard className="h-4 w-4" /> },
    { id: "profil", label: t.panel.tabs.profil, icon: <Settings className="h-4 w-4" /> },
  ];

  const selectTab = (id: TabId) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  if (zeroChoice) {
    const mins = String(Math.floor(zeroSeconds / 60)).padStart(2, "0");
    const secs = String(zeroSeconds % 60).padStart(2, "0");
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
        <div className="rounded-lg border border-white/[0.1] bg-[#101010] p-8 text-center">
          <p className="text-[11px] uppercase tracking-wider text-[#929292]">
            {tx.zeroChoice.kicker}
          </p>
          {nextZeroTask ? (
            <>
              <h1 className="mt-4 text-2xl font-medium text-[#F2F2F2]">{nextZeroTask.title}</h1>
              <p className="mt-2 text-xs text-[#929292]">
                {nextZeroTask.subject} · {nextZeroTask.durationMin} dk
              </p>
              <div className="my-8 font-mono text-5xl font-medium tracking-tight text-[#F2F2F2]">
                {mins}:{secs}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={completeZeroTask}
                  className="rounded-md bg-[#F2F2F2] px-5 py-2.5 text-xs font-medium text-[#080808] hover:bg-white"
                >
                  {tx.zeroChoice.completeBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setZeroChoice(false)}
                  className="rounded-md border border-white/[0.12] bg-[#080808] px-4 py-2.5 text-xs text-[#929292] hover:text-[#F2F2F2]"
                >
                  {tx.zeroChoice.backBtn}
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="mt-4 text-xl font-medium text-[#F2F2F2]">
                {tx.zeroChoice.allDoneTitle}
              </h1>
              <p className="mt-2 text-xs text-[#929292]">
                {tx.zeroChoice.allDoneSub}
              </p>
              <button
                type="button"
                onClick={() => setZeroChoice(false)}
                className="mt-6 rounded-md bg-[#F2F2F2] px-5 py-2.5 text-xs font-medium text-[#080808]"
              >
                {tx.zeroChoice.returnBtn}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      {/* Mobil Sidebar Aç/Kapat */}
      <div className="flex items-center justify-between rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#101010] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F2F2]">
          <User className="h-4 w-4 text-[#F2F2F2]" />
          <span>{menuItems.find((m) => m.id === activeTab)?.label}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#141414] p-2 text-[#F2F2F2]"
          aria-label="Panel menüsünü aç/kapat"
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Sidebar (Odak Modunda Gizlenir) */}
      {!focusMode && (
      <aside
        className={`${
          mobileMenuOpen ? "block" : "hidden"
        } w-full shrink-0 lg:block lg:w-64`}
      >
        <div className="rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[#101010] p-3">
          <div className="mb-3 rounded-xl bg-[#141414] p-3.5">
            <p className="truncate text-sm font-semibold text-[#F2F2F2]">{user.displayName}</p>
            <p className="truncate text-xs text-[#929292]">@{user.username}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#080808] px-2 py-0.5 text-[11px] font-semibold text-[#F2F2F2]">
              <Crown className="h-3 w-3" /> {user.membershipName}
            </span>
          </div>

          <nav className="space-y-1" aria-label="Panel Menüsü">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  activeTab === item.id
                    ? "bg-[#F2F2F2] text-[#080808]"
                    : "text-[#929292] hover:bg-[#141414] hover:text-[#F2F2F2]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}

            <Link
              href="/topluluk"
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-[#929292] hover:bg-[#141414] hover:text-[#F2F2F2]"
            >
              <Users className="h-4 w-4" />
              <span>{t.nav.community}</span>
            </Link>
          </nav>
        </div>
      </aside>
      )}

      {/* Ana İçerik */}
      <div className="min-w-0 flex-1">
        {focusMode && (
          <div className="mb-4 flex items-center justify-between rounded-md border border-white/[0.1] bg-[#101010] px-4 py-2 text-xs">
            <span className="text-[#929292]">Odak (Zen) Modu Aktif — Dikkat dağıtıcılar gizlendi</span>
            <button
              type="button"
              onClick={() => setFocusMode(false)}
              className="font-medium text-[#F2F2F2] hover:underline"
            >
              Çık
            </button>
          </div>
        )}
        {activeTab === "genel" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs text-[#929292]">{t.nav.panel}</p>
                <h1 className="mt-1 text-xl font-medium text-[#F2F2F2]">
                  {t.panel.welcome}, {user.displayName}
                </h1>
                <p className="mt-1 text-xs text-[#929292]">
                  {t.panel.brandSub} · {user.membershipName}
                </p>
              </div>
              <button
                type="button"
                onClick={enterZeroChoice}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#101010] px-3.5 py-2 text-xs font-medium text-[#F2F2F2] hover:border-white/25"
              >
                <Compass className="h-3.5 w-3.5" />
                {tx.overview.zeroBtn}
              </button>
            </div>

            {/* YKS Geri Sayım ve Günlük Ritim Çubuğu (Visibility of System Status) */}
            {(() => {
              const yksTarget = new Date("2027-06-19T10:00:00+03:00").getTime();
              const daysLeft = Math.max(0, Math.ceil((yksTarget - Date.now()) / 86_400_000));
              const doneCnt = yks.tasks.filter((t) => t.status === "DONE").length;
              const pct = yks.tasks.length > 0 ? Math.round((doneCnt / yks.tasks.length) * 100) : 0;
              return (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/[0.08] bg-[#101010] px-4 py-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-[#929292]">{tx.overview.countdownLabel}</span>
                    <span className="font-medium text-[#F2F2F2]">{daysLeft} {tx.overview.daysLeft}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[#929292]">{tx.overview.progressLabel} %{pct}</span>
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#080808]">
                      <div className="h-full bg-[#F2F2F2]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Özet Kartları */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SpotlightCard className="p-5">
                <span className="text-xs text-[#929292]">{tx.overview.membershipLevel}</span>
                <p className="mt-1 text-xl font-bold text-[#F2F2F2]">{user.membershipName}</p>
                <p className="mt-1 text-xs text-[#929292]">
                  {user.membershipExpiresAt ? `${tx.overview.expires} ${user.membershipExpiresAt}` : tx.overview.unlimited}
                </p>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <span className="text-xs text-[#929292]">{tx.overview.dailyAi}</span>
                <p className="mt-1 text-xl font-bold text-[#F2F2F2]">
                  {user.aiUsedToday} / {user.aiDailyLimit}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#080808]">
                  <div
                    className="h-full bg-[#F2F2F2]"
                    style={{
                      width: `${Math.min(100, Math.round((user.aiUsedToday / Math.max(1, user.aiDailyLimit)) * 100))}%`,
                    }}
                  />
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <span className="text-xs text-[#929292]">YKS Görevleri</span>
                <p className="mt-1 text-xl font-bold text-[#F2F2F2]">
                  {yks.tasks.filter((t) => t.status === "DONE").length} / {yks.tasks.length}
                </p>
                <p className="mt-1 text-xs text-[#929292]">Tamamlanan görev</p>
              </SpotlightCard>
            </div>

            {/* Hızlı Erişim Kartları */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SpotlightCard className="p-5">
                <h2 className="text-sm font-semibold text-[#F2F2F2]">Hızlı Erişim</h2>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => selectTab("yks")}
                    className="flex items-center justify-between rounded-xl bg-[#101010] px-3.5 py-3 text-xs font-medium text-[#F2F2F2] hover:bg-[#1E293B]"
                  >
                    <span>YKS Planım</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F2F2F2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab("ai")}
                    className="flex items-center justify-between rounded-xl bg-[#101010] px-3.5 py-3 text-xs font-medium text-[#F2F2F2] hover:bg-[#1E293B]"
                  >
                    <span>AI Analizi</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F2F2F2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab("uyelik")}
                    className="flex items-center justify-between rounded-xl bg-[#101010] px-3.5 py-3 text-xs font-medium text-[#F2F2F2] hover:bg-[#1E293B]"
                  >
                    <span>Üyelik Yükselt</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F2F2F2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab("profil")}
                    className="flex items-center justify-between rounded-xl bg-[#101010] px-3.5 py-3 text-xs font-medium text-[#F2F2F2] hover:bg-[#1E293B]"
                  >
                    <span>Profil Ayarları</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F2F2F2]" />
                  </button>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#F2F2F2]" />
                  <h2 className="text-sm font-semibold text-[#F2F2F2]">Son Aktiviteler</h2>
                </div>
                {recentActivities.length === 0 ? (
                  <p className="mt-3 text-xs text-[#929292]">Henüz aktivite kaydı bulunmuyor.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {recentActivities.map((act) => (
                      <li
                        key={act.id}
                        className="flex items-center justify-between rounded-lg bg-[#101010] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[#F2F2F2]">
                          {({
                            AUTH_LOGIN: "Hesaba giriş yapıldı",
                            AUTH_REGISTER: "Hesap oluşturuldu",
                            AUTH_EMAIL_VERIFIED: "E-posta doğrulandı",
                            PROFILE_UPDATED: "Profil güncellendi",
                            PASSWORD_CHANGED: "Şifre değiştirildi",
                            YKS_ONBOARDING_COMPLETED: "YKS çalışma planı oluşturuldu",
                            COMMUNITY_POST_CREATED: "Topluluk gönderisi paylaşıldı",
                            SUPPORT_TICKET_CREATED: "Destek talebi açıldı",
                            ORDER_CREATED: "Sipariş oluşturuldu",
                            PAYMENT_SUCCEEDED_WEBHOOK: "Ödeme onaylandı",
                            ADMIN_APPROVE_TRANSFER: "Havale/EFT onaylandı",
                          } as Record<string, string>)[act.action] ?? act.action}
                        </span>
                        <span className="text-[#929292]">{act.createdAt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </SpotlightCard>
            </div>
          </div>
        )}

        {activeTab === "yks" && (
          <YksWorkspaceClient
            initialProfile={yks.profile}
            initialTasks={yks.tasks}
            initialExams={yks.exams}
            initialSessions={yks.sessions}
            initialResources={yks.resources}
          />
        )}

        {activeTab === "kocveli" && <CoachParentClient yksRole={user.roleCode} />}

        {activeTab === "ai" && (
          <AiToolsClient initialUsedToday={user.aiUsedToday} dailyLimit={user.aiDailyLimit} />
        )}

        {activeTab === "uyelik" && (
          <div className="space-y-6">
            <SpotlightCard className="p-6">
              <h2 className="text-base font-semibold text-[#F2F2F2]">
                Mevcut Üyeliğin: <span className="text-[#F2F2F2]">{user.membershipName}</span>
              </h2>
              <p className="mt-1 text-xs text-[#929292]">
                Günlük AI Kullanım Hakkı: {user.aiDailyLimit} ·{" "}
                {user.membershipExpiresAt
                  ? `Abonelik Bitiş Tarihi: ${user.membershipExpiresAt}`
                  : "Standart süresiz erişim"}
              </p>
            </SpotlightCard>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {memberships.map((m) => (
                <SpotlightCard key={m.code} className="p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#F2F2F2]">{m.name}</h3>
                    <p className="mt-1 text-xs text-[#929292]">{m.tagline}</p>
                    <p className="mt-4 text-2xl font-bold text-[#F2F2F2]">
                      {m.monthlyPrice === 0 ? "Ücretsiz" : `₺${m.monthlyPrice}/ay`}
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs text-[#929292]">
                      {m.features.map((f, i) => (
                        <li key={i}>• {f}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-5">
                    {m.code === user.membershipCode ? (
                      <span className="block w-full rounded-lg border border-emerald-500/30 bg-emerald-500/10 py-2 text-center text-xs font-semibold text-emerald-300">
                        Aktif Planın
                      </span>
                    ) : (
                      <Link
                        href={`/odeme?plan=${m.code}`}
                        className="block w-full rounded-lg bg-[#F2F2F2] text-[#080808] py-2 text-center text-xs font-semibold  hover:bg-white"
                      >
                        {m.name} Planına Geç
                      </Link>
                    )}
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </div>
        )}

        {activeTab === "profil" && (
          <AccountSettingsClient
            initialUser={{
              id: user.id,
              email: user.email,
              username: user.username,
              emailVerifiedAt: user.emailVerifiedAt,
              roleName: user.roleName,
              membershipName: user.membershipName,
              displayName: user.displayName,
              bio: user.bio,
              avatarUrl: user.avatarUrl,
              isProfilePublic: user.isProfilePublic,
              showBadges: user.showBadges,
              allowDirectMessages: user.allowDirectMessages,
            }}
          />
        )}

        {activeTab === "mesajlar" && <MessagesClient currentUserId={user.id} />}

        {activeTab === "destek" && <SupportClient />}

        {activeTab === "bildirimler" && <NotificationsClient />}

        {activeTab === "odemeler" && <PaymentsHistoryClient />}
      </div>
    </div>
  );
}
