"use client";

import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  Clock,
  Plus,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  BarChart3,
  Compass,
  ExternalLink,
  Trash2,
  Sliders,
} from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { useUi } from "@/components/providers/UiProvider";
import { EXTRA_DICT } from "@/lib/i18n-extra";
import { YksGamesClient } from "./YksGamesClient";

export interface YksProfileData {
  grade: string;
  field: string;
  targetGoal: string;
  dailyMinutes: number;
  weeklyDays: number;
  levelSummary: string;
  onboardingDone: boolean;
}

export interface YksTaskItem {
  id: string;
  title: string;
  subject: string;
  examType: string;
  durationMin: number;
  priority: string;
  status: string;
  scheduledAt: string;
}

export interface YksExamItem {
  id: string;
  title: string;
  examType: string;
  correct: number;
  wrong: number;
  empty: number;
  netScore: number;
  takenAt: string;
}

export interface YksSessionItem {
  id: string;
  subject: string;
  durationMin: number;
  mode: string;
  completedAt: string;
}

export interface YksResourceItem {
  id: string;
  title: string;
  publisher: string;
  category: string;
  subject: string;
  totalPages: number;
}

interface YksWorkspaceProps {
  initialProfile: YksProfileData;
  initialTasks: YksTaskItem[];
  initialExams: YksExamItem[];
  initialSessions: YksSessionItem[];
  initialResources: YksResourceItem[];
}

export function YksWorkspaceClient({
  initialProfile,
  initialTasks,
  initialExams,
  initialSessions,
  initialResources,
}: YksWorkspaceProps) {
  const { lang, showToast } = useUi();
  const tx = EXTRA_DICT[lang].yks;
  const [subTab, setSubTab] = useState<
    "gorevler" | "denemeler" | "simulator" | "oyunlar" | "pomodoro" | "kaynaklar" | "sihirbaz"
  >(initialProfile.onboardingDone ? "gorevler" : "sihirbaz");

  // 5 Adimli Kademeli Sihirbaz (Hick's Law & Progressive Disclosure)
  const [profile, setProfile] = useState<YksProfileData>(initialProfile);
  const [wizStep, setWizStep] = useState(1);
  const [quizAns, setQuizAns] = useState({ q1: "", q2: "", q3: "" });
  const [wizSaving, setWizSaving] = useState(false);

  // Gorevler
  const [tasks, setTasks] = useState<YksTaskItem[]>(initialTasks);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskSubject, setNewTaskSubject] = useState("TYT Matematik");
  const [newTaskExam, setNewTaskExam] = useState<"TYT" | "AYT" | "YDT">("TYT");
  const [newTaskMin] = useState(45);

  // Denemeler
  const [exams, setExams] = useState<YksExamItem[]>(initialExams);
  const [examTitle, setExamTitle] = useState("");
  const [examType, setExamType] = useState<"TYT" | "AYT" | "YDT">("TYT");
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [empty] = useState(0);
  const [examErr, setExamErr] = useState("");

  // Interaktif TYT Net Simulatoru (Direct Manipulation)
  const [simTrD, setSimTrD] = useState(28);
  const [simTrY, setSimTrY] = useState(6);
  const [simMatD, setSimMatD] = useState(24);
  const [simMatY, setSimMatY] = useState(5);
  const [simSosD, setSimSosD] = useState(14);
  const [simSosY, setSimSosY] = useState(3);
  const [simFenD, setSimFenD] = useState(12);
  const [simFenY, setSimFenY] = useState(4);

  const simTotalNet =
    simTrD - simTrY / 4 + (simMatD - simMatY / 4) + (simSosD - simSosY / 4) + (simFenD - simFenY / 4);

  // Pomodoro
  const [sessions, setSessions] = useState<YksSessionItem[]>(initialSessions);
  const [pomoSubject, setPomoSubject] = useState("TYT Matematik");
  const [pomoMinutes, setPomoMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Kaynaklar
  const [resources, setResources] = useState<YksResourceItem[]>(initialResources);
  const [resTitle, setResTitle] = useState("");
  const [resPub, setResPub] = useState("MEB / OGM");
  const [resSubject, setResSubject] = useState("Matematik");
  const [resPages] = useState(200);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running]);

  const saveWizard = async () => {
    setWizSaving(true);
    try {
      const res = await fetch("/api/yks/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, generatePlan: true }),
      });
      if (res.ok) {
        const tasksRes = await fetch("/api/yks/tasks");
        const tasksJson = await tasksRes.json();
        if (tasksJson.tasks) setTasks(tasksJson.tasks);
        setProfile((p) => ({ ...p, onboardingDone: true }));
        setSubTab("gorevler");
        showToast("7 günlük kişiselleştirilmiş planın oluşturuldu.");
      }
    } finally {
      setWizSaving(false);
    }
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const res = await fetch("/api/yks/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTaskTitle,
        subject: newTaskSubject,
        examType: newTaskExam,
        durationMin: Number(newTaskMin),
      }),
    });
    const data = await res.json();
    if (res.ok && data.task) {
      setTasks((prev) => [data.task, ...prev]);
      setNewTaskTitle("");
    }
  };

  const toggleTaskStatus = async (id: string, status: string) => {
    const res = await fetch("/api/yks/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    }
  };

  // HCI #3: Hata Kurtarma (Undo Toast ile Gorev Silme)
  const deleteTask = async (task: YksTaskItem) => {
    const res = await fetch(`/api/yks/tasks?id=${task.id}`, { method: "DELETE" });
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      showToast(`"${task.title}" silindi`, async () => {
        const restoreRes = await fetch("/api/yks/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: task.title,
            subject: task.subject,
            examType: task.examType,
            durationMin: task.durationMin,
          }),
        });
        const d = await restoreRes.json();
        if (restoreRes.ok && d.task) {
          setTasks((prev) => [d.task, ...prev]);
        }
      });
    }
  };

  const addExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setExamErr("");
    const res = await fetch("/api/yks/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: examTitle,
        examType,
        correct: Number(correct),
        wrong: Number(wrong),
        empty: Number(empty),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setExamErr(data.error ?? "Deneme eklenemedi.");
      return;
    }
    if (data.exam) {
      setExams((prev) => [data.exam, ...prev]);
      setExamTitle("");
    }
  };

  const logPomodoroSession = async () => {
    const res = await fetch("/api/yks/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: pomoSubject,
        durationMin: pomoMinutes,
        mode: "POMODORO",
      }),
    });
    const data = await res.json();
    if (res.ok && data.session) {
      setSessions((prev) => [data.session, ...prev]);
      showToast(`${pomoMinutes} dk çalışma oturumu kaydedildi.`);
    }
  };

  const addResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim()) return;
    const res = await fetch("/api/yks/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: resTitle,
        publisher: resPub,
        subject: resSubject,
        totalPages: Number(resPages),
      }),
    });
    const data = await res.json();
    if (res.ok && data.resource) {
      setResources((prev) => [data.resource, ...prev]);
      setResTitle("");
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  // SVG Cizgi Grafigi Verisi
  const chartExams = [...exams].reverse().slice(-8);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "gorevler", label: tx.tabs.gorevler },
          { id: "denemeler", label: tx.tabs.denemeler },
          { id: "simulator", label: tx.tabs.simulator },
          { id: "oyunlar", label: tx.tabs.oyunlar },
          { id: "pomodoro", label: tx.tabs.pomodoro },
          { id: "kaynaklar", label: tx.tabs.kaynaklar },
          { id: "sihirbaz", label: tx.tabs.sihirbaz },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as typeof subTab)}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
              subTab === tab.id
                ? "bg-[#F2F2F2] text-[#080808]"
                : "border border-white/[0.1] bg-[#101010] text-[#929292] hover:text-[#F2F2F2]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. GÖREV PLANI */}
      {subTab === "gorevler" && (
        <div className="space-y-4">
          <SpotlightCard className="p-5">
            <h3 className="text-xs font-medium text-[#F2F2F2]">{tx.addTaskBtn}</h3>
            <form onSubmit={addTask} className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                required
                placeholder={tx.newTaskPlaceholder}
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="sm:col-span-5 rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <input
                type="text"
                required
                value={newTaskSubject}
                onChange={(e) => setNewTaskSubject(e.target.value)}
                className="sm:col-span-3 rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <select
                value={newTaskExam}
                onChange={(e) => setNewTaskExam(e.target.value as "TYT" | "AYT" | "YDT")}
                className="sm:col-span-2 rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              >
                <option value="TYT">TYT</option>
                <option value="AYT">AYT</option>
                <option value="YDT">YDT</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-md bg-[#F2F2F2] px-3 py-2 text-xs font-medium text-[#080808] hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5" /> Ekle
              </button>
            </form>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <h3 className="text-xs font-medium text-[#F2F2F2]">Görevlerim ({tasks.length})</h3>
            {tasks.length === 0 ? (
              <p className="mt-3 text-xs text-[#929292]">
                Henüz görev yok. Yukarıdan görev ekleyebilir veya 5 Adımlı Tanışma Sihirbazı ile otomatik 7 günlük plan üretebilirsin.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.07] bg-[#080808] px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[11px] text-[#929292]">
                        <span className="font-medium text-[#F2F2F2]">{task.examType}</span>
                        <span>· {task.subject}</span>
                        <span>· {task.durationMin} dk</span>
                      </div>
                      <p
                        className={`mt-1 text-[13px] font-medium ${
                          task.status === "DONE" ? "line-through text-[#666666]" : "text-[#F2F2F2]"
                        }`}
                      >
                        {task.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          toggleTaskStatus(task.id, task.status === "DONE" ? "PENDING" : "DONE")
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                          task.status === "DONE"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "border border-white/[0.12] bg-[#101010] text-[#F2F2F2]"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {task.status === "DONE" ? "Tamamlandı" : "Tamamla"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task)}
                        aria-label="Görevi sil"
                        className="rounded p-1.5 text-[#929292] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>
        </div>
      )}

      {/* 2. DENEME ANALİZİ + SVG GELİŞİM GRAFİĞİ */}
      {subTab === "denemeler" && (
        <div className="space-y-4">
          <SpotlightCard className="p-5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#929292]" />
              <h3 className="text-xs font-medium text-[#F2F2F2]">Yeni Deneme Kaydı (Net = Doğru − Yanlış/4)</h3>
            </div>
            {examErr && <p className="mt-2 text-xs text-rose-400">{examErr}</p>}
            <form onSubmit={addExam} className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-6">
              <input
                type="text"
                required
                placeholder="Deneme Adı"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                className="col-span-2 rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as "TYT" | "AYT" | "YDT")}
                className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              >
                <option value="TYT">TYT</option>
                <option value="AYT">AYT</option>
                <option value="YDT">YDT</option>
              </select>
              <input
                type="number"
                min={0}
                max={120}
                placeholder="Doğru"
                value={correct}
                onChange={(e) => setCorrect(Number(e.target.value))}
                className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <input
                type="number"
                min={0}
                max={120}
                placeholder="Yanlış"
                value={wrong}
                onChange={(e) => setWrong(Number(e.target.value))}
                className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <button
                type="submit"
                className="rounded-md bg-[#F2F2F2] px-3 py-2 text-xs font-medium text-[#080808] hover:bg-white"
              >
                Kaydet ({(correct - wrong / 4).toFixed(2)})
              </button>
            </form>
          </SpotlightCard>

          {chartExams.length >= 2 && (
            <SpotlightCard className="p-5">
              <h3 className="text-xs font-medium text-[#F2F2F2]">Net Gelişim Çizelgesi</h3>
              <svg viewBox="0 0 600 140" className="mt-3 h-32 w-full">
                {(() => {
                  const maxNet = Math.max(120, ...chartExams.map((e) => e.netScore));
                  const pts = chartExams.map((e, i) => {
                    const x = 30 + (i * 540) / Math.max(1, chartExams.length - 1);
                    const y = 120 - (Math.max(0, e.netScore) / maxNet) * 100;
                    return { x, y, net: e.netScore, title: e.title };
                  });
                  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
                  return (
                    <>
                      <path d={pathD} fill="none" stroke="#F2F2F2" strokeWidth="1.5" />
                      {pts.map((p, idx) => (
                        <g key={idx}>
                          <circle cx={p.x} cy={p.y} r="3.5" fill="#F2F2F2" />
                          <text x={p.x} y={p.y - 8} textAnchor="middle" fill="#929292" fontSize="10">
                            {p.net}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            </SpotlightCard>
          )}

          <SpotlightCard className="p-5">
            <h3 className="text-xs font-medium text-[#F2F2F2]">Deneme Geçmişim ({exams.length})</h3>
            {exams.length === 0 ? (
              <p className="mt-3 text-xs text-[#929292]">Henüz deneme kaydı eklenmedi.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {exams.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between rounded-md border border-white/[0.07] bg-[#080808] p-4"
                  >
                    <div>
                      <span className="text-[11px] text-[#929292]">{ex.examType}</span>
                      <p className="text-[13px] font-medium text-[#F2F2F2]">{ex.title}</p>
                      <p className="text-xs text-[#929292]">
                        {ex.correct}D · {ex.wrong}Y · {ex.empty}B
                      </p>
                    </div>
                    <span className="text-lg font-medium text-[#F2F2F2]">{ex.netScore} Net</span>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>
        </div>
      )}

      {/* 3. İNTERAKTİF TYT NET SİMÜLATÖRÜ (Direct Manipulation) */}
      {subTab === "simulator" && (
        <SpotlightCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#929292]" />
              <div>
                <h3 className="text-sm font-medium text-[#F2F2F2]">İnteraktif TYT Net Simülatörü</h3>
                <p className="text-xs text-[#929292]">
                  Sürgüleri kaydırarak net hedefini ve ders ağırlıklarını anlık test et.
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[#929292]">Tahmini Toplam Net</span>
              <p className="text-2xl font-medium text-[#F2F2F2]">{simTotalNet.toFixed(2)} / 120</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {[
              { name: "TYT Türkçe (40)", d: simTrD, y: simTrY, max: 40, setD: setSimTrD, setY: setSimTrY },
              { name: "TYT Matematik (40)", d: simMatD, y: simMatY, max: 40, setD: setSimMatD, setY: setSimMatY },
              { name: "TYT Sosyal (20)", d: simSosD, y: simSosY, max: 20, setD: setSimSosD, setY: setSimSosY },
              { name: "TYT Fen (20)", d: simFenD, y: simFenY, max: 20, setD: setSimFenD, setY: setSimFenY },
            ].map((item) => (
              <div key={item.name} className="rounded-md border border-white/[0.08] bg-[#080808] p-4 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#F2F2F2]">{item.name}</span>
                  <span className="text-[#929292]">{(item.d - item.y / 4).toFixed(2)} Net</span>
                </div>
                <label className="block text-[11px] text-[#929292]">
                  Doğru: {item.d}
                  <input
                    type="range"
                    min={0}
                    max={item.max}
                    value={item.d}
                    onChange={(e) => item.setD(Number(e.target.value))}
                    className="mt-1 w-full accent-[#F2F2F2]"
                  />
                </label>
                <label className="block text-[11px] text-[#929292]">
                  Yanlış: {item.y}
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, item.max - item.d)}
                    value={item.y}
                    onChange={(e) => item.setY(Number(e.target.value))}
                    className="mt-1 w-full accent-[#929292]"
                  />
                </label>
              </div>
            ))}
          </div>
        </SpotlightCard>
      )}

      {/* 4. SORU OYUNLARI */}
      {subTab === "oyunlar" && (
        <YksGamesClient
          onTaskAdded={async () => {
            const res = await fetch("/api/yks/tasks");
            const d = await res.json();
            if (d.tasks) setTasks(d.tasks);
          }}
        />
      )}

      {/* 5. POMODORO MOTORU */}
      {subTab === "pomodoro" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <SpotlightCard className="p-6 text-center">
            <Clock className="mx-auto h-5 w-5 text-[#929292]" />
            <h3 className="mt-2 text-sm font-medium text-[#F2F2F2]">Odaklanma Sayacı</h3>
            <div className="mt-4 flex justify-center gap-2">
              {[25, 45, 50].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setPomoMinutes(m);
                    setSecondsLeft(m * 60);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    pomoMinutes === m ? "bg-[#F2F2F2] text-[#080808]" : "bg-[#080808] text-[#929292]"
                  }`}
                >
                  {m} dk
                </button>
              ))}
            </div>
            <div className="my-6 font-mono text-4xl font-medium tracking-wider text-[#F2F2F2]">
              {mm}:{ss}
            </div>
            <input
              type="text"
              value={pomoSubject}
              onChange={(e) => setPomoSubject(e.target.value)}
              className="mb-4 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-center text-[13px] text-[#F2F2F2]"
            />
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? "Duraklat" : "Başlat"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(pomoMinutes * 60);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Sıfırla
              </button>
              <button
                type="button"
                onClick={logPomodoroSession}
                className="rounded-md border border-white/[0.12] bg-[#080808] px-3 py-2 text-xs font-medium text-[#F2F2F2]"
              >
                Kaydet
              </button>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6">
            <h3 className="text-xs font-medium text-[#F2F2F2]">Çalışma Oturumlarım ({sessions.length})</h3>
            {sessions.length === 0 ? (
              <p className="mt-3 text-xs text-[#929292]">Henüz kaydedilmiş oturum bulunmuyor.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {sessions.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between rounded-md bg-[#080808] px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-[#F2F2F2]">{s.subject}</span>
                    <span className="text-[#929292]">{s.durationMin} dk</span>
                  </li>
                ))}
              </ul>
            )}
          </SpotlightCard>
        </div>
      )}

      {/* 5. KAYNAKLARIM & MEB 2026 */}
      {subTab === "kaynaklar" && (
        <div className="space-y-4">
          <SpotlightCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#929292]" />
                <h3 className="text-xs font-medium text-[#F2F2F2]">Resmî MEB ve ÖSYM Bağlantıları</h3>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-[#929292]">
                <a
                  href="https://ogmmateryal.eba.gov.tr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#F2F2F2]"
                >
                  OGM Materyal <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://ttkb.meb.gov.tr/meb_iys_dosyalar/2025_11/26164023_2026_yks.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#F2F2F2]"
                >
                  MEB 2026 PDF <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://www.osym.gov.tr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#F2F2F2]"
                >
                  ÖSYM <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <h3 className="text-xs font-medium text-[#F2F2F2]">Yeni Kaynak Ekle</h3>
            <form onSubmit={addResource} className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              <input
                type="text"
                required
                placeholder="Kaynak Adı"
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                className="sm:col-span-2 rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <input
                type="text"
                required
                placeholder="Yayınevi"
                value={resPub}
                onChange={(e) => setResPub(e.target.value)}
                className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <input
                type="text"
                required
                placeholder="Ders"
                value={resSubject}
                onChange={(e) => setResSubject(e.target.value)}
                className="rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
              />
              <button
                type="submit"
                className="rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
              >
                Ekle
              </button>
            </form>
            <div className="mt-4 space-y-2">
              {resources.length === 0 ? (
                <p className="text-xs text-[#929292]">Henüz kaynak eklenmedi.</p>
              ) : (
                resources.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-md bg-[#080808] px-4 py-2.5 text-xs"
                  >
                    <span className="text-[#F2F2F2]">{r.title}</span>
                    <span className="text-[#929292]">
                      {r.publisher} · {r.subject}
                    </span>
                  </div>
                ))
              )}
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* 6. 5 ADIMLI KADEMELİ SİHİRBAZ (Hick's Law & Progressive Disclosure) */}
      {subTab === "sihirbaz" && (
        <SpotlightCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#929292]" />
              <h3 className="text-sm font-medium text-[#F2F2F2]">
                5 Adımlı Tanışma Sihirbazı (Adım {wizStep} / 5)
              </h3>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <span
                  key={s}
                  className={`h-1.5 w-8 rounded-full ${
                    s <= wizStep ? "bg-[#F2F2F2]" : "bg-white/[0.1]"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {wizStep === 1 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-[#929292]">Sınıf</label>
                  <select
                    value={profile.grade}
                    onChange={(e) => setProfile({ ...profile, grade: e.target.value })}
                    className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
                  >
                    <option value="11. Sınıf">11. Sınıf</option>
                    <option value="12. Sınıf">12. Sınıf</option>
                    <option value="Mezun">Mezun</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#929292]">Alan</label>
                  <select
                    value={profile.field}
                    onChange={(e) => setProfile({ ...profile, field: e.target.value })}
                    className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
                  >
                    <option value="Sayısal">Sayısal</option>
                    <option value="Eşit Ağırlık">Eşit Ağırlık</option>
                    <option value="Sözel">Sözel</option>
                    <option value="Dil">Dil</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#929292]">Hedef Sıralama</label>
                  <input
                    type="text"
                    value={profile.targetGoal}
                    onChange={(e) => setProfile({ ...profile, targetGoal: e.target.value })}
                    className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
                  />
                </div>
              </div>
            )}

            {wizStep === 2 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#929292]">Günlük Çalışma (Dakika)</label>
                  <input
                    type="number"
                    min={30}
                    max={600}
                    value={profile.dailyMinutes}
                    onChange={(e) => setProfile({ ...profile, dailyMinutes: Number(e.target.value) })}
                    className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#929292]">Haftalık Çalışma Günü</label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={profile.weeklyDays}
                    onChange={(e) => setProfile({ ...profile, weeklyDays: Number(e.target.value) })}
                    className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2]"
                  />
                </div>
              </div>
            )}

            {wizStep === 3 && (
              <div className="space-y-3">
                <p className="text-xs text-[#929292]">
                  İsteğe Bağlı 3 Soruluk Hızlı Matematik Yoklaması (Seviye Belirleme):
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-md bg-[#080808] p-3">
                    <p className="text-[#F2F2F2]">1) −3 + 7 × 2 = ?</p>
                    <input
                      type="text"
                      placeholder="Cevabın"
                      value={quizAns.q1}
                      onChange={(e) => setQuizAns({ ...quizAns, q1: e.target.value })}
                      className="mt-2 w-full rounded border border-white/[0.1] bg-[#101010] px-2.5 py-1.5 text-[#F2F2F2]"
                    />
                  </div>
                  <div className="rounded-md bg-[#080808] p-3">
                    <p className="text-[#F2F2F2]">2) 2x + 6 = 14 → x = ?</p>
                    <input
                      type="text"
                      placeholder="Cevabın"
                      value={quizAns.q2}
                      onChange={(e) => setQuizAns({ ...quizAns, q2: e.target.value })}
                      className="mt-2 w-full rounded border border-white/[0.1] bg-[#101010] px-2.5 py-1.5 text-[#F2F2F2]"
                    />
                  </div>
                  <div className="rounded-md bg-[#080808] p-3">
                    <p className="text-[#F2F2F2]">3) Genel Seviyen</p>
                    <select
                      value={profile.levelSummary}
                      onChange={(e) => setProfile({ ...profile, levelSummary: e.target.value })}
                      className="mt-2 w-full rounded border border-white/[0.1] bg-[#101010] px-2.5 py-1.5 text-[#F2F2F2]"
                    >
                      <option value="Başlangıç">Başlangıç</option>
                      <option value="Orta">Orta</option>
                      <option value="İleri">İleri</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {wizStep === 4 && (
              <div className="rounded-md bg-[#080808] p-4 text-xs text-[#929292] space-y-1.5">
                <p className="font-medium text-[#F2F2F2]">Konu Haritası Kapsamı ({profile.field})</p>
                <p>
                  MEB 2026 YKS kapsamına göre {profile.field} alanı konuları günlük {profile.dailyMinutes} dk
                  kapasiteye göre önceliklendirilir.
                </p>
              </div>
            )}

            {wizStep === 5 && (
              <div className="rounded-md bg-[#080808] p-4 text-xs text-[#929292] space-y-1.5">
                <p className="font-medium text-[#F2F2F2]">Plan Özeti Hazır</p>
                <p>
                  {profile.grade} · {profile.field} · Hedef: {profile.targetGoal} · Haftada {profile.weeklyDays} gün,
                  günlük {profile.dailyMinutes} dk (en fazla 3 görev/gün kuralıyla).
                </p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
              <button
                type="button"
                disabled={wizStep === 1}
                onClick={() => setWizStep((s) => Math.max(1, s - 1))}
                className="rounded-md border border-white/[0.1] px-4 py-2 text-xs text-[#F2F2F2] disabled:opacity-40"
              >
                Geri
              </button>
              {wizStep < 5 ? (
                <button
                  type="button"
                  onClick={() => setWizStep((s) => Math.min(5, s + 1))}
                  className="rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
                >
                  Devam Et
                </button>
              ) : (
                <button
                  type="button"
                  disabled={wizSaving}
                  onClick={saveWizard}
                  className="rounded-md bg-[#F2F2F2] px-5 py-2 text-xs font-medium text-[#080808]"
                >
                  {wizSaving ? "Oluşturuluyor..." : "7 Günlük Planımı Oluştur"}
                </button>
              )}
            </div>
          </div>
        </SpotlightCard>
      )}
    </div>
  );
}
