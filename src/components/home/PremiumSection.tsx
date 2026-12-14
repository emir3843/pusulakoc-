"use client";

import React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { useUi } from "@/components/providers/UiProvider";
import { localizePlan } from "@/lib/i18n";

export interface MembershipPlanItem {
  code: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  aiDailyLimit: number;
  features: string[];
  isHighlighted: boolean;
}

interface PremiumSectionProps {
  plans: MembershipPlanItem[];
}

export function PremiumSection({ plans }: PremiumSectionProps) {
  const { lang, t } = useUi();
  return (
    <section id="premium" className="border-b border-white/[0.08] bg-[#080808] py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-[#929292]">{t.premium.kicker}</p>
          <h2 className="mt-1.5 text-2xl font-medium tracking-tight text-[#F2F2F2]">
            {t.premium.title}
          </h2>
          <p className="mt-1.5 text-[13px] text-[#929292]">
            {t.premium.subtitle}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {plans.map((plan) => {
            const loc = localizePlan(lang, plan.code, plan.tagline, plan.features);
            return (
            <div
              key={plan.code}
              className={`flex flex-col justify-between rounded-lg border bg-[#101010] p-6 ${
                plan.isHighlighted ? "border-white/25" : "border-white/[0.08]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-[#F2F2F2]">{plan.name}</h3>
                  {plan.isHighlighted && (
                    <span className="text-[11px] font-medium text-[#F2F2F2]">{t.premium.recommended}</span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[#929292]">{loc.tagline}</p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-2xl font-medium text-[#F2F2F2]">
                    {plan.monthlyPrice === 0 ? t.premium.freeLabel : `₺${plan.monthlyPrice}`}
                  </span>
                  {plan.monthlyPrice > 0 && (
                    <span className="text-xs text-[#929292]">{t.premium.perMonth}</span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[#929292]">
                  {plan.aiDailyLimit} {t.premium.dailyAiSuffix}
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-white/[0.08] pt-5">
                  {loc.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-[13px] text-[#929292]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F2F2F2]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                <Link
                  href={plan.monthlyPrice === 0 ? "/kayit" : `/odeme?plan=${plan.code}`}
                  className={`block w-full rounded-md py-2.5 text-center text-[13px] font-medium transition-colors ${
                    plan.isHighlighted || plan.code === "PREMIUM"
                      ? "bg-[#F2F2F2] text-[#080808] hover:bg-white"
                      : "border border-white/[0.12] bg-[#080808] text-[#F2F2F2] hover:border-white/25"
                  }`}
                >
                  {plan.monthlyPrice === 0 ? t.premium.freeStart : `${plan.name} · ${t.premium.chooseSuffix}`}
                </Link>
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
