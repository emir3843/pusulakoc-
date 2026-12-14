"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, RotateCcw, X } from "lucide-react";
import { DICT, type Lang } from "@/lib/i18n";
import { EXTRA_DICT } from "@/lib/i18n-extra";
import { SitePreloader } from "@/components/layout/SitePreloader";

interface ToastState {
  id: number;
  message: string;
  onUndo?: () => void;
}

interface UiContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  cycleLang: () => void;
  t: (typeof DICT)[Lang];
  largeText: boolean;
  setLargeText: (v: boolean) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  focusMode: boolean;
  setFocusMode: (v: boolean) => void;
  readingRuler: boolean;
  setReadingRuler: (v: boolean) => void;
  logHciEvent: (eventType: string, durationMs?: number, metadata?: Record<string, unknown>) => void;
  openCommandPalette: () => void;
  openTour: () => void;
  showToast: (message: string, onUndo?: () => void) => void;
}

const UiContext = createContext<UiContextValue | null>(null);

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used inside UiProvider");
  return ctx;
}

export function UiProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>("tr");
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [readingRuler, setReadingRulerState] = useState(false);
  const [rulerY, setRulerY] = useState(320);

  const logHciEvent = useCallback(
    (eventType: string, durationMs = 0, metadata?: Record<string, unknown>) => {
      fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, durationMs, metadata }),
      }).catch(() => {});
    },
    []
  );

  const setReadingRuler = useCallback(
    (v: boolean) => {
      setReadingRulerState(v);
      logHciEvent("RULER_TOGGLE", 0, { enabled: v });
    },
    [logHciEvent]
  );

  useEffect(() => {
    if (!readingRuler) return;
    const onMove = (e: PointerEvent) => setRulerY(e.clientY);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [readingRuler]);

  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("pusula_lang") as Lang | null;
    if (saved && ["tr", "en", "de"].includes(saved)) {
      setLangState(saved);
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("pusula_lang", l);
    document.documentElement.lang = l;
  }, []);

  const cycleLang = useCallback(() => {
    const order: Lang[] = ["tr", "en", "de"];
    const next = order[(order.indexOf(lang) + 1) % order.length];
    setLang(next);
  }, [lang, setLang]);

  useEffect(() => {
    document.documentElement.dataset.textScale = largeText ? "large" : "normal";
    document.documentElement.dataset.contrast = highContrast ? "high" : "normal";
    document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
  }, [largeText, highContrast, reducedMotion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery("");
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setTourOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    const id = Date.now();
    setToast({ id, message, onUndo });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 6000);
  }, []);

  const tx = EXTRA_DICT[lang];
  const commands = [
    { label: tx.cmd.home, action: () => router.push("/") },
    { label: tx.cmd.panel, action: () => router.push("/panel") },
    { label: tx.cmd.yks, action: () => router.push("/panel?tab=yks") },
    { label: tx.cmd.ai, action: () => router.push("/panel?tab=ai") },
    { label: tx.cmd.community, action: () => router.push("/topluluk") },
    { label: tx.cmd.support, action: () => router.push("/panel?tab=destek") },
    { label: tx.cmd.checkout, action: () => router.push("/odeme") },
    { label: tx.cmd.admin, action: () => router.push("/admin") },
    { label: tx.cmd.tour, action: () => { setTourStep(0); setTourOpen(true); } },
    { label: "TR (Türkçe)", action: () => setLang("tr") },
    { label: "EN (English)", action: () => setLang("en") },
    { label: "DE (Deutsch)", action: () => setLang("de") },
    {
      label: focusMode ? tx.cmd.focusOff : tx.cmd.focusOn,
      action: () => setFocusMode((v) => !v),
    },
    {
      label: readingRuler ? tx.cmd.rulerOff : tx.cmd.rulerOn,
      action: () => setReadingRuler(!readingRuler),
    },
    {
      label: largeText ? tx.cmd.textNormal : tx.cmd.textLarge,
      action: () => setLargeText((v) => !v),
    },
  ];

  const filteredCommands = commands.filter((c) =>
    c.label.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  return (
    <UiContext.Provider
      value={{
        lang,
        setLang,
        cycleLang,
        t: DICT[lang],
        largeText,
        setLargeText,
        highContrast,
        setHighContrast,
        reducedMotion,
        setReducedMotion,
        focusMode,
        setFocusMode,
        readingRuler,
        setReadingRuler,
        logHciEvent,
        openCommandPalette: () => {
          setCmdQuery("");
          setCmdOpen(true);
        },
        openTour: () => {
          setTourStep(0);
          setTourOpen(true);
        },
        showToast,
      }}
    >
      <SitePreloader />
      {children}

      {/* Ctrl+K Komut Paleti */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 px-4 pt-24"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-lg border border-white/[0.12] bg-[#101010] p-2"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Komut Paleti"
          >
            <div className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2">
              <Search className="h-4 w-4 text-[#929292]" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder={tx.cmd.placeholder}
                className="w-full bg-transparent text-[13px] text-[#F2F2F2] placeholder-[#555555] outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded px-1.5 py-0.5 text-[10px] text-[#929292] border border-white/[0.1]"
              >
                ESC
              </button>
            </div>
            <div className="mt-1 max-h-72 overflow-y-auto py-1">
              {filteredCommands.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-[#929292]">{tx.cmd.empty}</p>
              ) : (
                filteredCommands.map((cmd, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      cmd.action();
                      setCmdOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-[13px] text-[#F2F2F2] hover:bg-white/[0.06]"
                  >
                    <span>{cmd.label}</span>
                    <span className="text-[11px] text-[#929292]">↵</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3 Adımlı Sistem Rehberi (Learnability) */}
      {tourOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4"
          onClick={() => setTourOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-white/[0.12] bg-[#101010] p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Sistem Turu"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="text-xs font-medium text-[#929292]">
                {tx.tour.header} {tourStep + 1} / 3
              </span>
              <button
                type="button"
                onClick={() => setTourOpen(false)}
                className="text-[#929292] hover:text-[#F2F2F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {tx.tour.steps.map((item, idx) =>
              idx === tourStep ? (
                <div key={idx} className="my-5 space-y-2">
                  <h3 className="text-base font-medium text-[#F2F2F2]">{item.t}</h3>
                  <p className="text-[13px] leading-relaxed text-[#929292]">{item.d}</p>
                </div>
              ) : null
            )}
            <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
              <button
                type="button"
                disabled={tourStep === 0}
                onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                className="rounded-md border border-white/[0.1] px-3 py-1.5 text-xs text-[#F2F2F2] disabled:opacity-40"
              >
                {tx.tour.prev}
              </button>
              {tourStep < 2 ? (
                <button
                  type="button"
                  onClick={() => setTourStep((s) => Math.min(2, s + 1))}
                  className="rounded-md bg-[#F2F2F2] px-4 py-1.5 text-xs font-medium text-[#080808]"
                >
                  {tx.tour.next}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTourOpen(false)}
                  className="rounded-md bg-[#F2F2F2] px-4 py-1.5 text-xs font-medium text-[#080808]"
                >
                  {tx.tour.done}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Okuma Cetveli (Reading Ruler - Bilişsel Odak & Disleksi Desteği) */}
      {readingRuler && (
        <div className="pointer-events-none fixed inset-0 z-[45]" aria-hidden="true">
          <div
            className="absolute inset-x-0 top-0 bg-black/60 transition-[height] duration-75"
            style={{ height: Math.max(0, rulerY - 36) }}
          />
          <div
            className="absolute inset-x-0 border-y border-white/25"
            style={{ top: Math.max(0, rulerY - 36), height: 72 }}
          />
          <div
            className="absolute inset-x-0 bottom-0 bg-black/60 transition-[top] duration-75"
            style={{ top: rulerY + 36 }}
          />
        </div>
      )}

      {/* Global Undo Toast (Hata Önleme ve Kurtarma) */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-3 rounded-lg border border-white/[0.14] bg-[#101010] px-4 py-2.5 text-xs text-[#F2F2F2]">
          <span>{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                setToast(null);
              }}
              className="inline-flex items-center gap-1 rounded bg-[#F2F2F2] px-2.5 py-1 text-[11px] font-medium text-[#080808] hover:bg-white"
            >
              <RotateCcw className="h-3 w-3" /> {tx.undo}
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Kapat"
            className="text-[#929292] hover:text-[#F2F2F2]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </UiContext.Provider>
  );
}
