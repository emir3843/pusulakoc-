"use client";

import React, { useEffect, useState } from "react";
import { Users, ClipboardCheck, FileText } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";

interface StudentOverview {
  id: string;
  username: string;
  profile?: { displayName: string } | null;
  yksProfile?: { field: string; targetGoal: string } | null;
  yksTasks: Array<{ id: string; status: string; durationMin: number }>;
  yksMockExams: Array<{ id: string; title: string; examType: string; netScore: number }>;
  yksStudySessions: Array<{ durationMin: number }>;
  coachingReports: Array<{ id: string; weekLabel: string; summary: string; nextSteps: string }>;
}

export function CoachParentClient({ yksRole }: { yksRole: string }) {
  const [students, setStudents] = useState<StudentOverview[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [viewMode, setViewMode] = useState<"coach" | "parent">(
    yksRole === "PARENT" ? "parent" : "coach"
  );

  const [taskTitle, setTaskTitle] = useState("");
  const [taskSubject, setTaskSubject] = useState("AYT Matematik");
  const [repSummary, setRepSummary] = useState("");
  const [repNext, setRepNext] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/coach/overview");
    if (res.ok) {
      const d = await res.json();
      setStudents(d.students ?? []);
      if (d.students?.[0]?.id && !selectedId) {
        setSelectedId(d.students[0].id);
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = students.find((s) => s.id === selectedId) ?? students[0] ?? null;

  const assignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    const res = await fetch("/api/coach/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ASSIGN_TASK",
        studentId: active.id,
        title: taskTitle,
        subject: taskSubject,
      }),
    });
    if (res.ok) {
      setTaskTitle("");
      setMsg("Öğrenciye görev atandı.");
      load();
    }
  };

  const createReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    const res = await fetch("/api/coach/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_REPORT",
        studentId: active.id,
        weekLabel: "Haftalık Değerlendirme",
        summary: repSummary,
        nextSteps: repNext,
      }),
    });
    if (res.ok) {
      setRepSummary("");
      setRepNext("");
      setMsg("Haftalık rapor kaydedildi.");
      load();
    }
  };

  const totalMin = active?.yksStudySessions.reduce((a, b) => a + b.durationMin, 0) ?? 0;
  const doneTasks = active?.yksTasks.filter((t) => t.status === "DONE").length ?? 0;
  const totalTasks = active?.yksTasks.length ?? 0;
  const completionPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#929292]" />
          <h2 className="text-base font-medium text-[#F2F2F2]">
            {viewMode === "coach" ? "Koç Yönetim Masası" : "Veli Takip Paneli"}
          </h2>
        </div>

        <div className="flex rounded-md border border-white/[0.1] bg-[#101010] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode("coach")}
            className={`rounded px-3 py-1 ${
              viewMode === "coach" ? "bg-[#F2F2F2] font-medium text-[#080808]" : "text-[#929292]"
            }`}
          >
            Koç Görünümü
          </button>
          <button
            type="button"
            onClick={() => setViewMode("parent")}
            className={`rounded px-3 py-1 ${
              viewMode === "parent" ? "bg-[#F2F2F2] font-medium text-[#080808]" : "text-[#929292]"
            }`}
          >
            Veli Görünümü
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-md border border-white/[0.14] bg-[#101010] px-4 py-2 text-xs text-[#F2F2F2]">
          {msg}
        </div>
      )}

      {students.length === 0 ? (
        <SpotlightCard className="p-6 text-xs text-[#929292]">
          Sistemde henüz öğrenci rolünde kayıtlı kullanıcı bulunmuyor. Öğrenci rolüyle yeni bir hesap açtığınızda burada otomatik listelenir.
        </SpotlightCard>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SpotlightCard className="p-4 lg:col-span-4">
            <h3 className="text-xs font-medium text-[#929292]">Öğrenciler ({students.length})</h3>
            <div className="mt-3 space-y-2">
              {students.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full rounded-md border p-3 text-left text-xs ${
                    active?.id === s.id
                      ? "border-white/30 bg-[#080808]"
                      : "border-white/[0.07] bg-[#080808]/50"
                  }`}
                >
                  <p className="font-medium text-[#F2F2F2]">
                    {s.profile?.displayName ?? s.username}
                  </p>
                  <p className="text-[11px] text-[#929292]">
                    @{s.username} · {s.yksProfile?.field ?? "Sayısal"}
                  </p>
                </button>
              ))}
            </div>
          </SpotlightCard>

          <div className="space-y-4 lg:col-span-8">
            {active && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <SpotlightCard className="p-4">
                    <span className="text-[11px] text-[#929292]">Toplam Odaklanma</span>
                    <p className="mt-1 text-lg font-medium text-[#F2F2F2]">{totalMin} dk</p>
                  </SpotlightCard>
                  <SpotlightCard className="p-4">
                    <span className="text-[11px] text-[#929292]">Görev Tamamlama</span>
                    <p className="mt-1 text-lg font-medium text-[#F2F2F2]">
                      %{completionPct} ({doneTasks}/{totalTasks})
                    </p>
                  </SpotlightCard>
                  <SpotlightCard className="p-4">
                    <span className="text-[11px] text-[#929292]">Son Deneme</span>
                    <p className="mt-1 text-lg font-medium text-[#F2F2F2]">
                      {active.yksMockExams[0] ? `${active.yksMockExams[0].netScore} Net` : "-"}
                    </p>
                  </SpotlightCard>
                </div>

                {viewMode === "coach" && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <SpotlightCard className="p-5">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#F2F2F2]">
                        <ClipboardCheck className="h-4 w-4 text-[#929292]" /> Öğrenciye Görev Ata
                      </div>
                      <form onSubmit={assignTask} className="mt-3 space-y-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Görev başlığı"
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          className="w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Ders"
                          value={taskSubject}
                          onChange={(e) => setTaskSubject(e.target.value)}
                          className="w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                        />
                        <button
                          type="submit"
                          className="rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
                        >
                          Görev Ata
                        </button>
                      </form>
                    </SpotlightCard>

                    <SpotlightCard className="p-5">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#F2F2F2]">
                        <FileText className="h-4 w-4 text-[#929292]" /> Haftalık Rapor Yaz
                      </div>
                      <form onSubmit={createReport} className="mt-3 space-y-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Haftalık özet"
                          value={repSummary}
                          onChange={(e) => setRepSummary(e.target.value)}
                          className="w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Sıradaki adım / Veli desteği"
                          value={repNext}
                          onChange={(e) => setRepNext(e.target.value)}
                          className="w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                        />
                        <button
                          type="submit"
                          className="rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
                        >
                          Raporu Paylaş
                        </button>
                      </form>
                    </SpotlightCard>
                  </div>
                )}

                <SpotlightCard className="p-5">
                  <h3 className="text-xs font-medium text-[#F2F2F2]">Koç Gelişim Notları</h3>
                  {active.coachingReports.length === 0 ? (
                    <p className="mt-2 text-xs text-[#929292]">Henüz koçluk raporu eklenmedi.</p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {active.coachingReports.map((r) => (
                        <div key={r.id} className="rounded-md bg-[#080808] p-3 text-xs">
                          <p className="font-medium text-[#F2F2F2]">{r.weekLabel}</p>
                          <p className="mt-1 text-[#929292]">{r.summary}</p>
                          <p className="mt-1 text-[11px] text-[#929292]">Sonraki Adım: {r.nextSteps}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </SpotlightCard>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
