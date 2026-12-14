"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Play, RotateCcw, Zap, Layers, Plus, Trophy } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { useUi } from "@/components/providers/UiProvider";
import { EXTRA_DICT } from "@/lib/i18n-extra";

interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  bestStreak: number;
  score: number;
  mode: string;
}

interface Question {
  subject: string;
  q: string;
  options: string[];
  answer: number;
  topicHint: string;
}

const QUESTIONS: Question[] = [
  {
    subject: "TYT Matematik",
    q: "x² − 5x + 6 = 0 denkleminin kökler toplamı kaçtır?",
    options: ["-5", "5", "6", "-6"],
    answer: 1,
    topicHint: "İkinci Dereceden Denklemler",
  },
  {
    subject: "TYT Matematik",
    q: "log₂(16) + log₃(9) ifadesinin değeri kaçtır?",
    options: ["5", "6", "7", "8"],
    answer: 1,
    topicHint: "Logaritma Özellikleri",
  },
  {
    subject: "TYT Türkçe",
    q: "Aşağıdaki cümlelerin hangisinde 'de' bağlacı yanlış yazılmıştır?",
    options: [
      "Sen de bizimle gelmelisin.",
      "Kitabı masada unutmuşum.",
      "Bu soruyu da çözeriz.",
      "Ev de kimse kalmamış.",
    ],
    answer: 3,
    topicHint: "Bağlaç ve Ek Olan -de Yazımı",
  },
  {
    subject: "AYT Matematik",
    q: "f(x) = 3x² + 4x fonksiyonunun x = 2 noktasındaki türevi kaçtır?",
    options: ["12", "14", "16", "20"],
    answer: 2,
    topicHint: "Türev Alma Kuralları",
  },
  {
    subject: "TYT Fizik",
    q: "SI birim sisteminde kuvvetin birimi nedir?",
    options: ["Joule", "Watt", "Newton", "Pascal"],
    answer: 2,
    topicHint: "Fizik Bilimine Giriş ve Birimler",
  },
  {
    subject: "TYT Tarih",
    q: "TBMM hangi tarihte açılmıştır?",
    options: ["19 Mayıs 1919", "23 Nisan 1920", "29 Ekim 1923", "30 Ağustos 1922"],
    answer: 1,
    topicHint: "Kurtuluş Savaşı Hazırlık Dönemi",
  },
  {
    subject: "TYT Biyoloji",
    q: "Hücrede protein sentezinden sorumlu organel hangisidir?",
    options: ["Lizozom", "Ribozom", "Golgi", "Sentrozom"],
    answer: 1,
    topicHint: "Hücre Organelleri",
  },
  {
    subject: "TYT Kimya",
    q: "Nötr bir atomun elektron vermesiyle oluşan iyon türü hangisidir?",
    options: ["Anyon", "Katyon", "İzotop", "İzobar"],
    answer: 1,
    topicHint: "Atomun Yapısı ve İyonlar",
  },
];

const FLASHCARDS = [
  { front: "Türev: (xⁿ)'", back: "n · xⁿ⁻¹ (Üs başa gelir, 1 azalır)" },
  { front: "Logaritma: logₐ(x · y)", back: "logₐ(x) + logₐ(y)" },
  { front: "Fizik: Newton'un 2. Yasası", back: "Fₙₑₜ = m · a (Kuvvet = Kütle × İvme)" },
  { front: "Kimya: İdeal Gaz Denklemi", back: "P · V = n · R · T" },
  { front: "Türkçe: Özne-Yüklem Uyumu", back: "İnsan dışı çoğul öznelerde yüklem tekil olur." },
  { front: "Coğrafya: Mutlak Konum", back: "Bir yerin Ekvator'a ve Başlangıç Meridyeni'ne göre konumu." },
];

interface TelemetryItem {
  latencyMs: number;
  switched: boolean;
  firstWasCorrect: boolean;
  finalWasCorrect: boolean;
}

export function YksGamesClient({ onTaskAdded }: { onTaskAdded?: () => void }) {
  const { lang, showToast, logHciEvent } = useUi();
  const tx = EXTRA_DICT[lang].games;
  const [mode, setMode] = useState<"sprint" | "flashcard">("sprint");

  // 60 Sn Sprint State
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [wrongTopics, setWrongTopics] = useState<Array<{ subject: string; topicHint: string }>>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Tereddut & Ilk Sik Sadakati Telemetrisi
  const [qStartTs, setQStartTs] = useState<number>(0);
  const [firstChoice, setFirstChoice] = useState<number | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [telemetryLog, setTelemetryLog] = useState<TelemetryItem[]>([]);

  // Flashcard State
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);

  const loadLeaderboard = useCallback(async () => {
    const res = await fetch("/api/yks/games");
    if (res.ok) {
      const d = await res.json();
      setLeaderboard(d.leaderboard ?? []);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const saveGameScore = useCallback(
    async (finalScore: number, finalBestStreak: number) => {
      if (finalScore <= 0 && finalBestStreak <= 0) return;
      await fetch("/api/yks/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "SPRINT",
          score: finalScore,
          bestStreak: finalBestStreak,
        }),
      });
      loadLeaderboard();
    },
    [loadLeaderboard]
  );

  const flushTelemetry = useCallback(
    (items: TelemetryItem[]) => {
      if (items.length === 0) return;
      const avgMs = Math.round(items.reduce((a, b) => a + b.latencyMs, 0) / items.length);
      const switchedCnt = items.filter((i) => i.switched).length;
      const lostBySwitch = items.filter((i) => i.switched && i.firstWasCorrect && !i.finalWasCorrect).length;
      const gainedBySwitch = items.filter((i) => i.switched && !i.firstWasCorrect && i.finalWasCorrect).length;
      const loyaltyPct = Math.round(((items.length - switchedCnt) / items.length) * 100);
      logHciEvent("SPRINT_TELEMETRY", avgMs, {
        total: items.length,
        switchedCnt,
        lostBySwitch,
        gainedBySwitch,
        loyaltyPct,
      });
    },
    [logHciEvent]
  );

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPlaying(false);
          setFinished(true);
          saveGameScore(score, bestStreak);
          flushTelemetry(telemetryLog);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [playing, score, bestStreak, saveGameScore, flushTelemetry, telemetryLog]);

  const startSprint = () => {
    setPlaying(true);
    setFinished(false);
    setTimeLeft(60);
    setQIdx(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setWrongTopics([]);
    setTelemetryLog([]);
    setFirstChoice(null);
    setSelectedChoice(null);
    setQStartTs(Date.now());
  };

  const selectOption = useCallback(
    (optIdx: number) => {
      if (!playing) return;
      if (firstChoice === null) {
        setFirstChoice(optIdx);
      }
      setSelectedChoice(optIdx);
    },
    [playing, firstChoice]
  );

  const confirmAnswer = useCallback(
    (explicitOpt?: number) => {
      if (!playing) return;
      const finalOpt = explicitOpt !== undefined ? explicitOpt : selectedChoice;
      if (finalOpt === null) return;
      const initOpt = firstChoice !== null ? firstChoice : finalOpt;

      const current = QUESTIONS[qIdx % QUESTIONS.length];
      const latencyMs = Math.max(200, Date.now() - qStartTs);
      const switched = initOpt !== finalOpt;

      setTelemetryLog((prev) => [
        ...prev,
        {
          latencyMs,
          switched,
          firstWasCorrect: initOpt === current.answer,
          finalWasCorrect: finalOpt === current.answer,
        },
      ]);

      if (finalOpt === current.answer) {
        const nextStreak = streak + 1;
        setScore((s) => s + 10 + streak * 2);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
      } else {
        setStreak(0);
        setWrongTopics((prev) =>
          prev.some((w) => w.topicHint === current.topicHint)
            ? prev
            : [...prev, { subject: current.subject, topicHint: current.topicHint }]
        );
      }
      setFirstChoice(null);
      setSelectedChoice(null);
      setQStartTs(Date.now());
      setQIdx((i) => i + 1);
    },
    [playing, selectedChoice, firstChoice, qIdx, qStartTs, streak]
  );

  // Klavyeden 1-4 secim, Enter ile onay (HCI Keyboard Efficiency)
  useEffect(() => {
    if (!playing || mode !== "sprint") return;
    const onKey = (e: KeyboardEvent) => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        selectOption(Number(e.key) - 1);
      } else if (e.key === "Enter" && selectedChoice !== null) {
        e.preventDefault();
        confirmAnswer();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, mode, selectOption, confirmAnswer, selectedChoice]);

  const addWrongToTasks = async (item: { subject: string; topicHint: string }) => {
    const res = await fetch("/api/yks/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `Tekrar: ${item.topicHint}`,
        subject: item.subject,
        examType: item.subject.startsWith("AYT") ? "AYT" : "TYT",
        durationMin: 30,
      }),
    });
    if (res.ok) {
      showToast(`"${item.topicHint}" görev planına eklendi.`);
      onTaskAdded?.();
    }
  };

  const currentQ = QUESTIONS[qIdx % QUESTIONS.length];
  const currentCard = FLASHCARDS[cardIdx % FLASHCARDS.length];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("sprint")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium ${
              mode === "sprint"
                ? "bg-[#F2F2F2] text-[#080808]"
                : "border border-white/[0.1] bg-[#101010] text-[#929292]"
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> {tx.sprintTab}
          </button>
          <button
            type="button"
            onClick={() => setMode("flashcard")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium ${
              mode === "flashcard"
                ? "bg-[#F2F2F2] text-[#080808]"
                : "border border-white/[0.1] bg-[#101010] text-[#929292]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> {tx.flashcardTab}
          </button>
        </div>
        <span className="text-[11px] text-[#929292]">
          {mode === "sprint" ? tx.sprintHint : tx.cardHint}
        </span>
      </div>

      {mode === "sprint" ? (
        <SpotlightCard className="p-6">
          {!playing && !finished ? (
            <div className="py-6 text-center">
              <Zap className="mx-auto h-6 w-6 text-[#929292]" />
              <h3 className="mt-3 text-base font-medium text-[#F2F2F2]">{tx.sprintTitle}</h3>
              <p className="mt-1.5 text-xs text-[#929292]">
                {tx.sprintDesc}
              </p>
              <button
                type="button"
                onClick={startSprint}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#F2F2F2] px-5 py-2.5 text-xs font-medium text-[#080808]"
              >
                <Play className="h-3.5 w-3.5" /> {tx.startBtn}
              </button>
            </div>
          ) : finished ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                  <h3 className="text-base font-medium text-[#F2F2F2]">{tx.timeUp} {score} {tx.points}</h3>
                  <p className="text-xs text-[#929292]">{qIdx} {tx.answeredCount}</p>
                </div>
                <button
                  type="button"
                  onClick={startSprint}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {tx.playAgain}
                </button>
              </div>

              {telemetryLog.length > 0 && (() => {
                const avgSec = (
                  telemetryLog.reduce((a, b) => a + b.latencyMs, 0) /
                  telemetryLog.length /
                  1000
                ).toFixed(1);
                const switchedCnt = telemetryLog.filter((i) => i.switched).length;
                const loyaltyPct = Math.round(((telemetryLog.length - switchedCnt) / telemetryLog.length) * 100);
                const lostBySwitch = telemetryLog.filter((i) => i.switched && i.firstWasCorrect && !i.finalWasCorrect).length;
                const gainedBySwitch = telemetryLog.filter((i) => i.switched && !i.firstWasCorrect && i.finalWasCorrect).length;
                return (
                  <div className="rounded-md border border-white/[0.08] bg-[#080808] p-4">
                    <p className="text-xs font-medium text-[#F2F2F2]">
                      {tx.telemetryTitle}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                      <div>
                        <span className="text-[#929292]">{tx.loyalty}</span>
                        <p className="mt-0.5 text-base font-medium text-[#F2F2F2]">%{loyaltyPct}</p>
                      </div>
                      <div>
                        <span className="text-[#929292]">{tx.avgTime}</span>
                        <p className="mt-0.5 text-base font-medium text-[#F2F2F2]">{avgSec} {tx.sec}</p>
                      </div>
                      <div>
                        <span className="text-[#929292]">{tx.switches}</span>
                        <p className="mt-0.5 text-base font-medium text-[#F2F2F2]">{switchedCnt} {tx.times}</p>
                      </div>
                      <div>
                        <span className="text-[#929292]">{tx.netImpact}</span>
                        <p className="mt-0.5 text-base font-medium text-[#F2F2F2]">
                          {gainedBySwitch - lostBySwitch >= 0
                            ? `+${gainedBySwitch - lostBySwitch}`
                            : `${gainedBySwitch - lostBySwitch}`}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {wrongTopics.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#F2F2F2]">
                    Eksik Tespit Edilen Konular (Görev Planına Ekle):
                  </p>
                  {wrongTopics.map((w, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-md bg-[#080808] px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-[#929292]">
                        <strong className="text-[#F2F2F2]">{w.subject}</strong> · {w.topicHint}
                      </span>
                      <button
                        type="button"
                        onClick={() => addWrongToTasks(w)}
                        className="inline-flex items-center gap-1 rounded border border-white/[0.12] px-2.5 py-1 text-[11px] text-[#F2F2F2] hover:bg-white/[0.06]"
                      >
                        <Plus className="h-3 w-3" /> Göreve Ekle
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 text-xs">
                <span className="text-[#929292]">{currentQ.subject}</span>
                <div className="flex items-center gap-4">
                  <span className="text-[#929292]">{tx.streak} {streak}x</span>
                  <span className="font-medium text-[#F2F2F2]">{tx.score} {score}</span>
                  <span className="font-mono font-medium text-[#F2F2F2]">{timeLeft}s</span>
                </div>
              </div>

              <h3 className="mt-5 text-base font-medium text-[#F2F2F2]">{currentQ.q}</h3>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  const isSelected = selectedChoice === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectOption(idx)}
                      className={`flex items-center gap-3 rounded-md border px-4 py-3 text-left text-[13px] transition-colors ${
                        isSelected
                          ? "border-[#F2F2F2] bg-white/[0.08] text-[#F2F2F2]"
                          : "border-white/[0.1] bg-[#080808] text-[#F2F2F2] hover:border-white/30"
                      }`}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-white/[0.14] text-[11px] text-[#929292]">
                        {idx + 1}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                <span className="text-[11px] text-[#929292]">
                  {firstChoice !== null && selectedChoice !== null && firstChoice !== selectedChoice
                    ? tx.switchDetected
                    : tx.selectPrompt}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setFinished(true);
                      saveGameScore(score, bestStreak);
                      flushTelemetry(telemetryLog);
                    }}
                    className="rounded-md border border-white/[0.12] px-3 py-1.5 text-xs text-[#929292] hover:text-[#F2F2F2]"
                  >
                    {tx.finishBtn}
                  </button>
                  <button
                    type="button"
                    disabled={selectedChoice === null}
                    onClick={() => confirmAnswer()}
                    className="rounded-md bg-[#F2F2F2] px-4 py-1.5 text-xs font-medium text-[#080808] disabled:opacity-40"
                  >
                    {tx.confirmBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </SpotlightCard>
      ) : (
        <SpotlightCard className="p-6 text-center">
          <div className="flex items-center justify-between text-xs text-[#929292]">
            <span>
              Kart {(cardIdx % FLASHCARDS.length) + 1} / {FLASHCARDS.length}
            </span>
            <span>Pekiştirilen: {knownCount}</span>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="my-6 flex min-h-[150px] w-full flex-col items-center justify-center rounded-lg border border-white/[0.1] bg-[#080808] p-6 transition-colors hover:border-white/25"
          >
            <span className="text-[11px] uppercase tracking-wider text-[#929292]">
              {flipped ? "Açıklama / Formül" : "Kavram"}
            </span>
            <p className="mt-2 text-lg font-medium text-[#F2F2F2]">
              {flipped ? currentCard.back : currentCard.front}
            </p>
          </button>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => i + 1);
              }}
              className="rounded-md border border-white/[0.12] px-4 py-2 text-xs text-[#929292] hover:text-[#F2F2F2]"
            >
              Tekrar Et
            </button>
            <button
              type="button"
              onClick={() => {
                setKnownCount((k) => k + 1);
                setFlipped(false);
                setCardIdx((i) => i + 1);
              }}
              className="rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
            >
              Biliyorum
            </button>
          </div>
        </SpotlightCard>
      )}

      {/* En Çok Seri Yapan Üyeler (Gerçek Veritabanı Liderlik Tablosu) */}
      <SpotlightCard className="p-5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#929292]" />
            <h3 className="text-xs font-medium text-[#F2F2F2]">En Çok Seri Yapan Üyeler</h3>
          </div>
          <span className="text-[11px] text-[#929292]">İlk 10 Sıralaması</span>
        </div>

        {leaderboard.length === 0 ? (
          <p className="mt-3 text-xs text-[#929292]">
            Henüz kayıtlı oyun skoru yok. 60 Sn YKS Sprint oynayarak ilk sıraya yerleşebilirsin.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-white/[0.06]">
            {leaderboard.map((row, idx) => (
              <div
                key={row.userId}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 font-mono text-[#929292]">#{idx + 1}</span>
                  <Link
                    href={`/profil/${row.username}`}
                    className="font-medium text-[#F2F2F2] hover:underline"
                  >
                    {row.displayName}
                  </Link>
                  <span className="text-[11px] text-[#929292]">@{row.username}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[#929292]">
                    En İyi Seri: <strong className="text-[#F2F2F2]">{row.bestStreak}x</strong>
                  </span>
                  <span className="font-mono font-medium text-[#F2F2F2]">{row.score} P</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}
