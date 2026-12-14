"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Lightfall } from "@/components/reactbits/Lightfall";
import { useUi } from "@/components/providers/UiProvider";

type PreviewRole = "student" | "coach" | "parent";

const ROLE_HREFS: Record<PreviewRole, string> = {
  student: "/kayit?role=STUDENT",
  coach: "/kayit?role=COACH",
  parent: "/giris",
};

export function HeroSection() {
  const { t } = useUi();
  const [role, setRole] = useState<PreviewRole>("student");
  const current = t.hero.roles[role];
  const currentHref = ROLE_HREFS[role];

  return (
    <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#080808]">
      <div className="pointer-events-none absolute inset-0">
        <Lightfall />
      </div>

      <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-6">
          <p className="text-xs font-medium text-[#929292]">
            {t.hero.kicker}
          </p>

          <h1 className="mt-4 text-3xl font-medium tracking-tight text-[#F2F2F2] sm:text-4xl lg:leading-[1.15]">
            {t.hero.title}
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#929292] sm:text-[15px]">
            {t.hero.subtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="#ai-araclari"
              className="inline-flex items-center gap-2 rounded-md bg-[#F2F2F2] px-4 py-2.5 text-[13px] font-medium text-[#080808] transition-colors hover:bg-white"
            >
              {t.hero.ctaExplore}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <Link
              href="/topluluk"
              className="inline-flex items-center gap-2 rounded-md border border-white/[0.12] bg-[#101010] px-4 py-2.5 text-[13px] font-medium text-[#F2F2F2] transition-colors hover:border-white/25"
            >
              {t.hero.ctaCommunity}
            </Link>
          </div>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/[0.08] pt-6">
            <div>
              <p className="font-mono text-xs font-medium text-[#F2F2F2]">D − Y/4</p>
              <p className="mt-0.5 text-[11px] text-[#929292]">TYT / AYT</p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-[#F2F2F2]">3 / Gün</p>
              <p className="mt-0.5 text-[11px] text-[#929292]">Zero-Choice</p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-[#F2F2F2]">TR · EN · DE</p>
              <p className="mt-0.5 text-[11px] text-[#929292]">HCI / İBE</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <span className="text-xs font-medium text-[#929292]">
                {t.hero.previewTitle}
              </span>
              <div className="flex rounded-md border border-white/[0.08] bg-[#080808] p-0.5 text-xs">
                {(["student", "coach", "parent"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    className={`rounded px-2.5 py-1 text-xs transition-colors ${
                      role === item
                        ? "bg-[#F2F2F2] font-medium text-[#080808]"
                        : "text-[#929292] hover:text-[#F2F2F2]"
                    }`}
                  >
                    {t.hero.roles[item].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <h2 className="text-base font-medium text-[#F2F2F2]">{current.title}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-[#929292]">{current.subtitle}</p>

              <ul className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
                {current.bullets.map((b, i) => (
                  <li key={i} className="text-[13px] text-[#929292]">
                    — {b}
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
                <span className="text-[11px] text-[#929292]">{t.hero.dbNote}</span>
                <Link
                  href={currentHref}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#F2F2F2] hover:underline"
                >
                  {current.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
