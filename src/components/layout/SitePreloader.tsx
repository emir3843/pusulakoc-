"use client";

import React, { useEffect, useState } from "react";
import { useUi } from "@/components/providers/UiProvider";

export function SitePreloader() {
  const { t, reducedMotion } = useUi();
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    try {
      if (sessionStorage.getItem("pusula_preloader_seen")) return;
      sessionStorage.setItem("pusula_preloader_seen", "1");
    } catch {
      return;
    }

    setVisible(true);
    const fadeTimer = setTimeout(() => setFading(true), 1150);
    const hideTimer = setTimeout(() => setVisible(false), 1600);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [reducedMotion]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#080808] px-6 transition-opacity duration-500 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="w-full max-w-xs text-center">
        <p className="text-[11px] font-medium tracking-[0.22em] text-[#929292] uppercase">
          PusulaKoç
        </p>
        <p className="mt-2.5 text-lg font-medium tracking-tight text-[#F2F2F2]">
          {t.hero.title}
        </p>
        <div className="mx-auto mt-5 h-[1px] w-40 overflow-hidden bg-white/[0.08]">
          <div
            className="h-full bg-[#F2F2F2] transition-all duration-1000 ease-out"
            style={{ width: fading ? "100%" : "65%" }}
          />
        </div>
      </div>
    </div>
  );
}
