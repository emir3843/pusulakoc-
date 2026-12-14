"use client";

import React from "react";
import { useUi } from "@/components/providers/UiProvider";

export function FeaturesSection() {
  const { t } = useUi();
  return (
    <section id="ai-araclari" className="border-b border-white/[0.08] bg-[#080808] py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-[#929292]">{t.features.kicker}</p>
          <h2 className="mt-1.5 text-2xl font-medium tracking-tight text-[#F2F2F2]">
            {t.features.title}
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#929292]">
            {t.features.subtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 border-t border-l border-white/[0.08] md:grid-cols-2 lg:grid-cols-3">
          {t.features.items.map((item) => (
            <div
              key={item.code}
              className="border-r border-b border-white/[0.08] bg-[#080808] p-6 transition-colors hover:bg-[#101010]"
            >
              <span className="font-mono text-[11px] text-[#929292]">{item.code}</span>
              <h3 className="mt-3 text-sm font-medium text-[#F2F2F2]">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#929292]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
