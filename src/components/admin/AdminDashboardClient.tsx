"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Shield,
  Users,
  CreditCard,
  Flag,
  Headphones,
  Crown,
  Package,
  Activity,
  Settings,
  Menu,
  X,
  Search,
  Pin,
  EyeOff,
  Trash2,
  Send,
  CheckCircle2,
} from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { useUi } from "@/components/providers/UiProvider";
import { EXTRA_DICT } from "@/lib/i18n-extra";

interface AdminOverviewData {
  stats: {
    userCount: number;
    postCount: number;
    openTickets: number;
    pendingTransfers: number;
    openReports: number;
    totalRevenue: number;
  };
  systemStatus: {
    database: string;
    paymentMode: string;
    aiConfigured: boolean;
  };
  hciMetrics: {
    taskCompletionRate: number;
    totalStudyMinutes: number;
    mockExamCount: number;
    aiQueryCount: number;
    gameScoreCount: number;
    telemetryCount?: number;
    avgDecisionMs?: number;
    firstChoiceLoyaltyPct?: number;
    zeroChoiceCount?: number;
    rulerToggleCount?: number;
    recentTelemetry?: Array<{ id: string; eventType: string; durationMs: number; createdAt: string }>;
  };
  users: Array<{
    id: string;
    email: string;
    username: string;
    isSuspended: boolean;
    role: { id: string; code: string; name: string };
    profile?: { displayName: string; yksRole: string } | null;
    subscriptions: Array<{ membership: { code: string; name: string } }>;
    userBadges: Array<{ badge: { code: string; name: string } }>;
  }>;
  roles: Array<{ id: string; code: string; name: string }>;
  badges: Array<{ id: string; code: string; name: string }>;
  memberships: Array<{
    id: string;
    code: string;
    name: string;
    monthlyPrice: number;
    aiDailyLimit: number;
    postDailyLimit: number;
  }>;
  products: Array<{
    id: string;
    name: string;
    price: number;
    category: string;
    isActive: boolean;
  }>;
  orders: Array<{
    id: string;
    orderNo: string;
    totalAmount: number;
    status: string;
    user: { username: string };
    items: Array<{ product: { name: string } }>;
    payments: Array<{ paymentMethod: { name: string } }>;
  }>;
  transfers: Array<{
    id: string;
    referenceCode: string;
    reviewStatus: string;
    user: { username: string; email: string };
    payment: { amount: number; currency: string };
  }>;
  posts: Array<{
    id: string;
    title: string;
    category: string;
    isPinned: boolean;
    isHidden: boolean;
    author: { username: string };
    _count: { comments: number; likes: number };
  }>;
  reports: Array<{
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    status: string;
    reporter: { username: string };
  }>;
  tickets: Array<{
    id: string;
    ticketNo: string;
    subject: string;
    category: string;
    status: string;
    user: { username: string; email: string };
    messages: Array<{
      id: string;
      content: string;
      isStaff: boolean;
      sender: { username: string };
    }>;
  }>;
  logs: Array<{
    id: string;
    action: string;
    entity: string | null;
    createdAt: string;
    user?: { username: string } | null;
  }>;
  settings: Array<{ key: string; value: string }>;
}

type AdminTab = "stats" | "users" | "catalog" | "payments" | "moderation" | "support" | "settings";

const LOG_LABELS: Record<string, string> = {
  AUTH_LOGIN: "Hesaba giriş yapıldı",
  AUTH_REGISTER: "Yeni hesap kaydı",
  AUTH_EMAIL_VERIFIED: "E-posta doğrulandı",
  PROFILE_UPDATED: "Profil güncellendi",
  PASSWORD_CHANGED: "Şifre değiştirildi",
  YKS_ONBOARDING_COMPLETED: "YKS çalışma planı oluşturuldu",
  COMMUNITY_POST_CREATED: "Topluluk gönderisi paylaşıldı",
  SUPPORT_TICKET_CREATED: "Destek talebi açıldı",
  ORDER_CREATED: "Sipariş oluşturuldu",
  PAYMENT_SUCCEEDED_WEBHOOK: "Ödeme onaylandı",
  ADMIN_APPROVE_TRANSFER: "Havale/EFT onaylandı",
  ADMIN_REJECT_TRANSFER: "Havale/EFT reddedildi",
  ADMIN_SUSPEND_USER: "Kullanıcı askıya alındı",
  ADMIN_UNSUSPEND_USER: "Askı kaldırıldı",
  ADMIN_CHANGE_ROLE: "Kullanıcı rolü değiştirildi",
  ADMIN_ASSIGN_MEMBERSHIP: "Üyelik paketi atandı",
  ADMIN_AWARD_BADGE: "Kullanıcıya rozet verildi",
  ADMIN_MODERATE_REPORT: "Şikâyet incelendi",
  ADMIN_REPLY_TICKET: "Destek talebi yanıtlandı",
  ADMIN_UPDATE_MEMBERSHIP: "Üyelik limiti güncellendi",
  ADMIN_CREATE_PRODUCT: "Yeni ürün eklendi",
  ADMIN_UPDATE_SETTING: "Platform ayarı güncellendi",
};

export function AdminDashboardClient({ roleCode }: { roleCode: string }) {
  const { lang, showToast } = useUi();
  const tx = EXTRA_DICT[lang].admin;
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [tab, setTab] = useState<AdminTab>("stats");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [userSearch, setUserSearch] = useState("");
  const [selectedBadgeByUser, setSelectedBadgeByUser] = useState<Record<string, string>>({});

  // Urun ekleme
  const [prodName, setProdName] = useState("");
  const [prodSlug, setProdSlug] = useState("");
  const [prodPrice, setProdPrice] = useState(99);
  const [prodDesc, setProdDesc] = useState("");

  // Uyelik duzenleme
  const [memEdits, setMemEdits] = useState<
    Record<string, { monthlyPrice: number; aiDailyLimit: number; postDailyLimit: number }>
  >({});

  // Canli destek secili talep
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketReply, setTicketReply] = useState("");

  // Sistem ayarlari
  const [settingEdits, setSettingEdits] = useState<Record<string, string>>({});
  const [logSearch, setLogSearch] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const json: AdminOverviewData = await res.json();
      setData(json);

      const mMap: Record<string, { monthlyPrice: number; aiDailyLimit: number; postDailyLimit: number }> = {};
      json.memberships.forEach((m) => {
        mMap[m.id] = {
          monthlyPrice: m.monthlyPrice,
          aiDailyLimit: m.aiDailyLimit,
          postDailyLimit: m.postDailyLimit,
        };
      });
      setMemEdits(mMap);

      const sMap: Record<string, string> = {};
      json.settings.forEach((s) => {
        sMap[s.key] = s.value;
      });
      setSettingEdits(sMap);

      if (!selectedTicketId && json.tickets[0]?.id) {
        setSelectedTicketId(json.tickets[0].id);
      }
    }
  }, [selectedTicketId]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (payload: Record<string, unknown>, okMessage?: string) => {
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(j.error ?? "İşlem gerçekleştirilemedi.");
      return;
    }
    if (okMessage) showToast(okMessage);
    await load();
  };

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(
      {
        action: "CREATE_PRODUCT",
        name: prodName,
        slug: prodSlug,
        price: prodPrice,
        description: prodDesc,
      },
      "Yeni dijital ürün eklendi."
    );
    setProdName("");
    setProdSlug("");
    setProdDesc("");
  };

  if (!data) {
    return <p className="py-16 text-center text-xs text-[#929292]">Yönetim konsolu yükleniyor...</p>;
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: "stats", label: tx.tabs.stats, icon: <Activity className="h-4 w-4" /> },
    { id: "users", label: `${tx.tabs.users} (${data.users.length})`, icon: <Users className="h-4 w-4" /> },
    { id: "catalog", label: tx.tabs.catalog, icon: <Package className="h-4 w-4" /> },
    { id: "payments", label: `${tx.tabs.payments} (${data.stats.pendingTransfers})`, icon: <CreditCard className="h-4 w-4" /> },
    { id: "moderation", label: `${tx.tabs.moderation} (${data.stats.openReports})`, icon: <Flag className="h-4 w-4" /> },
    { id: "support", label: `${tx.tabs.support} (${data.stats.openTickets})`, icon: <Headphones className="h-4 w-4" /> },
    { id: "settings", label: tx.tabs.settings, icon: <Settings className="h-4 w-4" /> },
  ];

  const filteredUsers = data.users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.profile?.displayName ?? "").toLowerCase().includes(q)
    );
  });

  const activeTicket = data.tickets.find((t) => t.id === selectedTicketId) ?? null;

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Mobil Menü */}
      <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#101010] px-4 py-3 lg:hidden">
        <span className="text-xs font-medium text-[#F2F2F2]">
          {navItems.find((n) => n.id === tab)?.label}
        </span>
        <button
          type="button"
          onClick={() => setMobileMenu((v) => !v)}
          className="rounded border border-white/[0.1] p-1.5 text-[#F2F2F2]"
        >
          {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Sol Admin Sidebar */}
      <aside className={`${mobileMenu ? "block" : "hidden"} w-full shrink-0 lg:block lg:w-64`}>
        <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-3">
          <div className="mb-3 border-b border-white/[0.08] px-2 pb-3">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[#929292]">
              <Shield className="h-3.5 w-3.5" /> {roleCode}
            </p>
            <h1 className="mt-0.5 text-sm font-medium text-[#F2F2F2]">Yönetim Merkezi</h1>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileMenu(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors ${
                  tab === item.id
                    ? "bg-[#F2F2F2] text-[#080808]"
                    : "text-[#929292] hover:bg-white/[0.04] hover:text-[#F2F2F2]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </aside>

      {/* Sağ İçerik Alanı */}
      <div className="min-w-0 flex-1 space-y-6">
        {/* 1. GENEL BAKIŞ & İBE ANALİTİĞİ */}
        {tab === "stats" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Kullanıcılar", val: data.stats.userCount },
                { label: "Gönderiler", val: data.stats.postCount },
                { label: "Açık Destek", val: data.stats.openTickets },
                { label: "Bekleyen Havale", val: data.stats.pendingTransfers },
                { label: "Açık Şikâyet", val: data.stats.openReports },
                { label: "Toplam Gelir", val: `₺${data.stats.totalRevenue}` },
              ].map((s, i) => (
                <SpotlightCard key={i} className="p-4">
                  <span className="text-[11px] text-[#929292]">{s.label}</span>
                  <p className="mt-1.5 text-xl font-medium text-[#F2F2F2]">{s.val}</p>
                </SpotlightCard>
              ))}
            </div>

            {/* Sistem Sağlık & Ortam Kartı */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SpotlightCard className="p-5">
                <h2 className="text-xs font-medium text-[#F2F2F2]">
                  {tx.hciCardTitle}
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-md bg-[#080808] p-3">
                    <span className="text-[11px] text-[#929292]">Görev Tamamlama</span>
                    <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                      %{data.hciMetrics.taskCompletionRate}
                    </p>
                  </div>
                  <div className="rounded-md bg-[#080808] p-3">
                    <span className="text-[11px] text-[#929292]">Odaklanma Süresi</span>
                    <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                      {data.hciMetrics.totalStudyMinutes} dk
                    </p>
                  </div>
                  <div className="rounded-md bg-[#080808] p-3">
                    <span className="text-[11px] text-[#929292]">Deneme &amp; AI Sorgu</span>
                    <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                      {data.hciMetrics.mockExamCount} / {data.hciMetrics.aiQueryCount}
                    </p>
                  </div>
                  <div className="rounded-md bg-[#080808] p-3">
                    <span className="text-[11px] text-[#929292]">Oyun Skoru Kaydı</span>
                    <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                      {data.hciMetrics.gameScoreCount}
                    </p>
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-5">
                <h2 className="text-xs font-medium text-[#F2F2F2]">{tx.sysStatusTitle}</h2>
                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between rounded-md bg-[#080808] px-3 py-2.5">
                    <span className="text-[#929292]">Veritabanı</span>
                    <span className="text-[#F2F2F2]">{data.systemStatus.database}</span>
                  </div>
                  <div className="flex justify-between rounded-md bg-[#080808] px-3 py-2.5">
                    <span className="text-[#929292]">Ödeme Ortamı</span>
                    <span className="text-[#F2F2F2]">{data.systemStatus.paymentMode}</span>
                  </div>
                  <div className="flex justify-between rounded-md bg-[#080808] px-3 py-2.5">
                    <span className="text-[#929292]">Harici LLM API</span>
                    <span className="text-[#F2F2F2]">
                      {data.systemStatus.aiConfigured ? "Bağlı" : "Yerel Analiz Modu"}
                    </span>
                  </div>
                </div>
              </SpotlightCard>
            </div>

            {/* Canlı İBE Telemetri Laboratuvarı */}
            <SpotlightCard className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-medium text-[#F2F2F2]">
                  {tx.labTitle}
                </h2>
                <span className="text-[11px] text-[#929292]">
                  {tx.totalEvents} {data.hciMetrics.telemetryCount ?? 0}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-md bg-[#080808] p-3">
                  <span className="text-[11px] text-[#929292]">İlk Şık Sadakati</span>
                  <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                    %{data.hciMetrics.firstChoiceLoyaltyPct ?? 100}
                  </p>
                </div>
                <div className="rounded-md bg-[#080808] p-3">
                  <span className="text-[11px] text-[#929292]">Ort. Karar Gecikmesi</span>
                  <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                    {((data.hciMetrics.avgDecisionMs ?? 0) / 1000).toFixed(2)} sn
                  </p>
                </div>
                <div className="rounded-md bg-[#080808] p-3">
                  <span className="text-[11px] text-[#929292]">Zero-Choice Kullanımı</span>
                  <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                    {data.hciMetrics.zeroChoiceCount ?? 0}
                  </p>
                </div>
                <div className="rounded-md bg-[#080808] p-3">
                  <span className="text-[11px] text-[#929292]">Okuma Cetveli (Aa)</span>
                  <p className="mt-1 text-base font-medium text-[#F2F2F2]">
                    {data.hciMetrics.rulerToggleCount ?? 0}
                  </p>
                </div>
              </div>
              {(data.hciMetrics.recentTelemetry?.length ?? 0) > 0 && (
                <div className="mt-4 divide-y divide-white/[0.06] border-t border-white/[0.08] pt-2">
                  {data.hciMetrics.recentTelemetry!.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between py-2 text-xs">
                      <span className="font-mono text-[#F2F2F2]">{ev.eventType}</span>
                      <span className="text-[#929292]">
                        {ev.durationMs > 0 ? `${(ev.durationMs / 1000).toFixed(2)} sn` : "Anlık Etkileşim"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </SpotlightCard>

            {/* Son Sistem Aktiviteleri */}
            <SpotlightCard className="p-5">
              <h2 className="text-xs font-medium text-[#F2F2F2]">{tx.recentLogs}</h2>
              <div className="mt-3 divide-y divide-white/[0.06]">
                {data.logs.slice(0, 6).map((l) => (
                  <div key={l.id} className="flex items-center justify-between py-2 text-xs">
                    <span className="text-[#F2F2F2]">{LOG_LABELS[l.action] ?? l.action}</span>
                    <span className="text-[#929292]">@{l.user?.username ?? "sistem"}</span>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* 2. KULLANICI & YETKİ YÖNETİMİ */}
        {tab === "users" && (
          <SpotlightCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-[#F2F2F2]">Kullanıcılar, Roller &amp; Rozetler</h2>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#929292]" />
                <input
                  type="search"
                  placeholder="Kullanıcı ara..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="rounded-md border border-white/[0.1] bg-[#080808] py-1.5 pl-8 pr-3 text-xs text-[#F2F2F2]"
                />
              </div>
            </div>

            <div className="space-y-3">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 rounded-md border border-white/[0.08] bg-[#080808] p-4 text-xs lg:flex-row lg:items-center lg:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#F2F2F2]">
                        {u.profile?.displayName ?? u.username}
                      </span>
                      <span className="text-[#929292]">@{u.username}</span>
                      <span className="rounded border border-white/[0.1] px-1.5 py-0.5 text-[10px] text-[#929292]">
                        {u.profile?.yksRole ?? "STUDENT"}
                      </span>
                      {u.isSuspended && (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">
                          Askıda
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-[#929292]">{u.email}</p>
                    {u.userBadges.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#929292]">
                        Rozetler: {u.userBadges.map((b) => b.badge.name).join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={u.role.id}
                      onChange={(e) =>
                        runAction(
                          { action: "CHANGE_ROLE", userId: u.id, roleId: e.target.value },
                          "Kullanıcı rolü güncellendi."
                        )
                      }
                      className="rounded border border-white/[0.1] bg-[#101010] px-2 py-1 text-[11px] text-[#F2F2F2]"
                    >
                      {data.roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={u.subscriptions[0]?.membership.code ?? "FREE"}
                      onChange={(e) =>
                        runAction(
                          { action: "ASSIGN_MEMBERSHIP", userId: u.id, membershipCode: e.target.value },
                          "Üyelik paketi güncellendi."
                        )
                      }
                      className="rounded border border-white/[0.1] bg-[#101010] px-2 py-1 text-[11px] text-[#F2F2F2]"
                    >
                      {data.memberships.map((m) => (
                        <option key={m.code} value={m.code}>
                          {m.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <select
                        value={selectedBadgeByUser[u.id] ?? data.badges[0]?.id ?? ""}
                        onChange={(e) =>
                          setSelectedBadgeByUser((p) => ({ ...p, [u.id]: e.target.value }))
                        }
                        className="rounded border border-white/[0.1] bg-[#101010] px-2 py-1 text-[11px] text-[#F2F2F2]"
                      >
                        {data.badges.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            {
                              action: "AWARD_BADGE",
                              userId: u.id,
                              badgeId: selectedBadgeByUser[u.id] ?? data.badges[0]?.id,
                            },
                            "Rozet verildi."
                          )
                        }
                        className="rounded border border-white/[0.12] bg-[#101010] px-2 py-1 text-[11px] text-[#F2F2F2]"
                      >
                        Rozet Ver
                      </button>
                    </div>

                    {u.role.code !== "SUPER_ADMIN" && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            { action: "SUSPEND_USER", userId: u.id, isSuspended: !u.isSuspended },
                            u.isSuspended ? "Kullanıcı engeli kaldırıldı." : "Kullanıcı askıya alındı."
                          )
                        }
                        className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                          u.isSuspended
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {u.isSuspended ? "Engeli Kaldır" : "Askıya Al"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>
        )}

        {/* 3. ÜYELİK & DİJİTAL ÜRÜNLER */}
        {tab === "catalog" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {data.memberships.map((m) => {
                const edit = memEdits[m.id] ?? {
                  monthlyPrice: m.monthlyPrice,
                  aiDailyLimit: m.aiDailyLimit,
                  postDailyLimit: m.postDailyLimit,
                };
                return (
                  <SpotlightCard key={m.id} className="p-5 space-y-3 text-xs">
                    <div className="flex items-center gap-2">
                      <Crown className="h-4 w-4 text-[#929292]" />
                      <h3 className="text-sm font-medium text-[#F2F2F2]">{m.name}</h3>
                    </div>
                    <label className="block text-[#929292]">
                      Aylık Fiyat (₺)
                      <input
                        type="number"
                        value={edit.monthlyPrice}
                        onChange={(e) =>
                          setMemEdits((p) => ({
                            ...p,
                            [m.id]: { ...edit, monthlyPrice: Number(e.target.value) },
                          }))
                        }
                        className="mt-1 w-full rounded border border-white/[0.1] bg-[#080808] px-2.5 py-1.5 text-[#F2F2F2]"
                      />
                    </label>
                    <label className="block text-[#929292]">
                      Günlük AI Limiti
                      <input
                        type="number"
                        value={edit.aiDailyLimit}
                        onChange={(e) =>
                          setMemEdits((p) => ({
                            ...p,
                            [m.id]: { ...edit, aiDailyLimit: Number(e.target.value) },
                          }))
                        }
                        className="mt-1 w-full rounded border border-white/[0.1] bg-[#080808] px-2.5 py-1.5 text-[#F2F2F2]"
                      />
                    </label>
                    <label className="block text-[#929292]">
                      Günlük Gönderi Limiti
                      <input
                        type="number"
                        value={edit.postDailyLimit}
                        onChange={(e) =>
                          setMemEdits((p) => ({
                            ...p,
                            [m.id]: { ...edit, postDailyLimit: Number(e.target.value) },
                          }))
                        }
                        className="mt-1 w-full rounded border border-white/[0.1] bg-[#080808] px-2.5 py-1.5 text-[#F2F2F2]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          { action: "UPDATE_MEMBERSHIP", id: m.id, ...edit },
                          `${m.name} paketi güncellendi.`
                        )
                      }
                      className="w-full rounded-md bg-[#F2F2F2] py-2 font-medium text-[#080808]"
                    >
                      Paketi Kaydet
                    </button>
                  </SpotlightCard>
                );
              })}
            </div>

            <SpotlightCard className="p-5 space-y-4">
              <h2 className="text-sm font-medium text-[#F2F2F2]">Dijital Ürün Ekle &amp; Yönet</h2>
              <form onSubmit={createProduct} className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                <input
                  type="text"
                  required
                  placeholder="Ürün Adı"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                />
                <input
                  type="text"
                  required
                  placeholder="slug-ornek"
                  value={prodSlug}
                  onChange={(e) => setProdSlug(e.target.value)}
                  className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                />
                <input
                  type="number"
                  required
                  value={prodPrice}
                  onChange={(e) => setProdPrice(Number(e.target.value))}
                  className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                />
                <input
                  type="text"
                  required
                  placeholder="Açıklama"
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                />
                <button
                  type="submit"
                  className="rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
                >
                  Ürün Ekle
                </button>
              </form>

              <div className="divide-y divide-white/[0.06]">
                {data.products.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <span className="font-medium text-[#F2F2F2]">{p.name}</span>
                      <span className="ml-2 text-[#929292]">₺{p.price}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          { action: "TOGGLE_PRODUCT", productId: p.id, isActive: !p.isActive },
                          "Ürün durumu güncellendi."
                        )
                      }
                      className={`rounded px-2.5 py-1 text-[11px] ${
                        p.isActive
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/[0.06] text-[#929292]"
                      }`}
                    >
                      {p.isActive ? "Satışta" : "Pasif"}
                    </button>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>
        )}

        {/* 4. SİPARİŞLER & HAVALE ONAY */}
        {tab === "payments" && (
          <div className="space-y-6">
            <SpotlightCard className="p-5 space-y-3">
              <h2 className="text-sm font-medium text-[#F2F2F2]">Havale / EFT Onay Kuyruğu</h2>
              {data.transfers.length === 0 ? (
                <p className="text-xs text-[#929292]">Havale kaydı bulunmuyor.</p>
              ) : (
                data.transfers.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#080808] p-3.5 text-xs"
                  >
                    <div>
                      <span className="font-mono text-[#F2F2F2]">{tr.referenceCode}</span>
                      <p className="mt-0.5 text-[#929292]">
                        @{tr.user.username} · ₺{tr.payment.amount} · {tr.reviewStatus}
                      </p>
                    </div>
                    {tr.reviewStatus === "PENDING" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              { action: "REVIEW_TRANSFER", transferId: tr.id, approve: true },
                              "Havale onaylandı."
                            )
                          }
                          className="rounded bg-emerald-600 px-3 py-1 font-medium text-white"
                        >
                          Onayla
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              { action: "REVIEW_TRANSFER", transferId: tr.id, approve: false },
                              "Havale reddedildi."
                            )
                          }
                          className="rounded bg-rose-600 px-3 py-1 font-medium text-white"
                        >
                          Reddet
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-3">
              <h2 className="text-sm font-medium text-[#F2F2F2]">Tüm Siparişler ({data.orders.length})</h2>
              {data.orders.length === 0 ? (
                <p className="text-xs text-[#929292]">Henüz sipariş kaydı yok.</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {data.orders.map((o) => (
                    <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                      <div>
                        <span className="font-mono text-[#F2F2F2]">{o.orderNo}</span>
                        <span className="ml-2 text-[#929292]">
                          @{o.user.username} · {o.items.map((i) => i.product.name).join(", ")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[#F2F2F2]">₺{o.totalAmount}</span>
                        <span className="rounded bg-[#080808] px-2 py-0.5 text-[11px] text-[#929292]">
                          {o.status}
                        </span>
                        {o.status === "PAID" && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction({ action: "REFUND_ORDER", orderId: o.id }, "Sipariş iade edildi.")
                            }
                            className="text-[11px] text-rose-400 hover:underline"
                          >
                            İade Et
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SpotlightCard>
          </div>
        )}

        {/* 5. TOPLULUK MODERASYONU */}
        {tab === "moderation" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SpotlightCard className="p-5 space-y-3">
              <h2 className="text-sm font-medium text-[#F2F2F2]">Topluluk Gönderileri ({data.posts.length})</h2>
              {data.posts.map((p) => (
                <div key={p.id} className="rounded-md bg-[#080808] p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#F2F2F2]">{p.title}</span>
                    <span className="text-[11px] text-[#929292]">@{p.author.username}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => runAction({ action: "MODERATE_POST", postId: p.id, op: "PIN" })}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.1] px-2 py-0.5 text-[#929292] hover:text-[#F2F2F2]"
                    >
                      <Pin className="h-3 w-3" /> {p.isPinned ? "Sabitlemeyi Kaldır" : "Sabitle"}
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction({ action: "MODERATE_POST", postId: p.id, op: "HIDE" })}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.1] px-2 py-0.5 text-[#929292] hover:text-[#F2F2F2]"
                    >
                      <EyeOff className="h-3 w-3" /> {p.isHidden ? "Göster" : "Gizle"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          { action: "MODERATE_POST", postId: p.id, op: "DELETE" },
                          "Gönderi silindi."
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-rose-500/30 px-2 py-0.5 text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" /> Sil
                    </button>
                  </div>
                </div>
              ))}
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-3">
              <h2 className="text-sm font-medium text-[#F2F2F2]">Şikâyet İnceleme ({data.reports.length})</h2>
              {data.reports.length === 0 ? (
                <p className="text-xs text-[#929292]">Açık şikâyet bulunmuyor.</p>
              ) : (
                data.reports.map((r) => (
                  <div key={r.id} className="rounded-md bg-[#080808] p-3 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium text-[#F2F2F2]">{r.targetType}</span>
                      <span className="text-[#929292]">{r.status}</span>
                    </div>
                    <p className="text-[#929292]">{r.reason}</p>
                    {r.status === "OPEN" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              {
                                action: "MODERATE_REPORT",
                                reportId: r.id,
                                status: "ACTION_TAKEN",
                                hideTarget: true,
                              },
                              "İçerik gizlendi."
                            )
                          }
                          className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          İçeriği Gizle
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAction({
                              action: "MODERATE_REPORT",
                              reportId: r.id,
                              status: "DISMISSED",
                              hideTarget: false,
                            })
                          }
                          className="rounded border border-white/[0.1] px-2.5 py-1 text-[11px] text-[#929292]"
                        >
                          Reddet
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </SpotlightCard>
          </div>
        )}

        {/* 6. CANLI DESTEK MASASI */}
        {tab === "support" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <SpotlightCard className="p-4 lg:col-span-4 space-y-2">
              <h2 className="text-xs font-medium text-[#929292]">Tüm Talepler ({data.tickets.length})</h2>
              {data.tickets.length === 0 ? (
                <p className="text-xs text-[#929292]">Henüz destek talebi yok.</p>
              ) : (
                data.tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`w-full rounded-md border p-3 text-left text-xs ${
                      selectedTicketId === t.id
                        ? "border-white/30 bg-[#080808]"
                        : "border-white/[0.06] bg-[#080808]/50"
                    }`}
                  >
                    <div className="flex justify-between">
                      <span className="font-mono text-[#F2F2F2]">{t.ticketNo}</span>
                      <span className="text-[11px] text-[#929292]">{t.status}</span>
                    </div>
                    <p className="mt-1 truncate font-medium text-[#F2F2F2]">{t.subject}</p>
                    <p className="text-[11px] text-[#929292]">@{t.user.username}</p>
                  </button>
                ))
              )}
            </SpotlightCard>

            <SpotlightCard className="flex min-h-[340px] flex-col justify-between p-5 lg:col-span-8">
              {activeTicket ? (
                <>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                      <div>
                        <h3 className="text-sm font-medium text-[#F2F2F2]">{activeTicket.subject}</h3>
                        <p className="text-[11px] text-[#929292]">
                          {activeTicket.ticketNo} · @{activeTicket.user.username} ({activeTicket.user.email})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            { action: "REPLY_TICKET", ticketId: activeTicket.id, status: "RESOLVED" },
                            "Talep çözüldü olarak işaretlendi."
                          )
                        }
                        className="inline-flex items-center gap-1 rounded border border-white/[0.12] px-2.5 py-1 text-xs text-[#F2F2F2]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Çözüldü İşaretle
                      </button>
                    </div>

                    <div className="my-4 max-h-64 space-y-2 overflow-y-auto">
                      {activeTicket.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-md p-3 text-xs ${
                            m.isStaff ? "border border-white/[0.14] bg-[#080808]" : "bg-[#080808]/60"
                          }`}
                        >
                          <p className="font-medium text-[#F2F2F2]">
                            @{m.sender.username} {m.isStaff && "(Yönetici/Destek)"}
                          </p>
                          <p className="mt-1 text-[#929292]">{m.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!ticketReply.trim()) return;
                      await runAction(
                        {
                          action: "REPLY_TICKET",
                          ticketId: activeTicket.id,
                          content: ticketReply,
                          status: "ANSWERED",
                        },
                        "Yanıt kullanıcıya iletildi."
                      );
                      setTicketReply("");
                    }}
                    className="flex gap-2 border-t border-white/[0.08] pt-3"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Destek yanıtı yaz..."
                      value={ticketReply}
                      onChange={(e) => setTicketReply(e.target.value)}
                      className="flex-1 rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
                    >
                      <Send className="h-3.5 w-3.5" /> Yanıtla
                    </button>
                  </form>
                </>
              ) : (
                <p className="m-auto text-xs text-[#929292]">
                  Görüntülemek ve yanıtlamak için soldan bir talep seçin.
                </p>
              )}
            </SpotlightCard>
          </div>
        )}

        {/* 7. SİSTEM AYARLARI & GÜVENLİK LOGLARI */}
        {tab === "settings" && (
          <div className="space-y-6">
            <SpotlightCard className="p-5 space-y-4">
              <h2 className="text-sm font-medium text-[#F2F2F2]">Platform Sistem Ayarları</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                {[
                  { key: "site_name", label: "Platform Adı" },
                  { key: "ai_global_daily_cap", label: "Global Günlük AI Kapasitesi" },
                  { key: "registration_open", label: "Yeni Kayıtlar Açık (true/false)" },
                  { key: "maintenance_mode", label: "Bakım Modu (true/false)" },
                ].map((item) => (
                  <div key={item.key} className="flex items-end gap-2 rounded-md bg-[#080808] p-3">
                    <label className="flex-1 text-[#929292]">
                      {item.label}
                      <input
                        type="text"
                        value={settingEdits[item.key] ?? ""}
                        onChange={(e) =>
                          setSettingEdits((p) => ({ ...p, [item.key]: e.target.value }))
                        }
                        className="mt-1 w-full rounded border border-white/[0.1] bg-[#101010] px-2.5 py-1.5 text-[#F2F2F2]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          { action: "UPDATE_SETTING", key: item.key, value: settingEdits[item.key] },
                          `${item.label} güncellendi.`
                        )
                      }
                      className="rounded bg-[#F2F2F2] px-3 py-1.5 font-medium text-[#080808]"
                    >
                      Kaydet
                    </button>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-medium text-[#F2F2F2]">Güvenlik ve İşlem Kayıtları</h2>
                <input
                  type="search"
                  placeholder="Log ara..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-1.5 text-xs text-[#F2F2F2]"
                />
              </div>
              <div className="divide-y divide-white/[0.06]">
                {data.logs
                  .filter((l) => {
                    if (!logSearch.trim()) return true;
                    const label = (LOG_LABELS[l.action] ?? l.action).toLowerCase();
                    return (
                      label.includes(logSearch.toLowerCase()) ||
                      (l.user?.username ?? "").toLowerCase().includes(logSearch.toLowerCase())
                    );
                  })
                  .map((l) => (
                    <div key={l.id} className="flex items-center justify-between py-2 text-xs">
                      <span className="text-[#F2F2F2]">{LOG_LABELS[l.action] ?? l.action}</span>
                      <span className="text-[#929292]">@{l.user?.username ?? "sistem"}</span>
                    </div>
                  ))}
              </div>
            </SpotlightCard>
          </div>
        )}
      </div>
    </div>
  );
}
