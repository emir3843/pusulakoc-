"use client";

import React, { useState } from "react";
import { Cpu, Send, AlertCircle } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";

interface AiToolsClientProps {
  initialUsedToday: number;
  dailyLimit: number;
}

export function AiToolsClient({ initialUsedToday, dailyLimit }: AiToolsClientProps) {
  const [tool, setTool] = useState<"STUDY_PLANNER" | "EXAM_ANALYZER" | "QUESTION_COACH">("STUDY_PLANNER");
  const [prompt, setPrompt] = useState("");
  const [used, setUsed] = useState(initialUsedToday);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setReply("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "İstek başarısız.");
        return;
      }
      setReply(data.response);
      setUsed(dailyLimit - data.remainingToday);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <SpotlightCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(255,255,255,0.08)] pb-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-[#F2F2F2]" />
            <div>
              <h2 className="text-base font-semibold text-[#F2F2F2]">Yapay Zekâ Çalışma &amp; Analiz Araçları</h2>
              <p className="text-xs text-[#929292]">Üyelik limitinize bağlı akıllı çalışma öneri motoru</p>
            </div>
          </div>
          <span className="rounded-lg border border-[rgba(255,255,255,0.16)] bg-[#080808] px-3 py-1.5 text-xs font-semibold text-[#D4D4D4]">
            Bugün Kullanılan: {used} / {dailyLimit}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { id: "STUDY_PLANNER", label: "Akıllı Plan Optimizasyonu" },
              { id: "EXAM_ANALYZER", label: "Deneme Hata Analizi" },
              { id: "QUESTION_COACH", label: "Konu & Soru Stratejisi" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id as typeof tool)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  tool === item.id
                    ? "border-[#F2F2F2] bg-white/[0.08] text-white"
                    : "border-[rgba(255,255,255,0.1)] bg-[#080808] text-[#929292]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            required
            placeholder="Örn: AYT Matematik türev netlerimi 2 haftada nasıl artırabilirim?"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#080808] p-3.5 text-sm text-[#F2F2F2] placeholder-[#64748B] outline-none focus:border-[#F2F2F2]"
          />

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F2F2F2] text-[#080808] px-5 py-2.5 text-sm font-semibold  hover:bg-white disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {loading ? "Analiz ediliyor..." : "Analiz Oluştur"}
          </button>
        </form>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {reply && (
          <div className="mt-5 whitespace-pre-line rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#080808] p-4 text-sm leading-relaxed text-[#F2F2F2]">
            {reply}
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}
