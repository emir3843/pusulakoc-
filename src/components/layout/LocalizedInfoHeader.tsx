"use client";

import React from "react";
import { useUi } from "@/components/providers/UiProvider";

export function LocalizedInfoHeader({
  i18nKey,
  fallbackBadge,
  fallbackTitle,
  fallbackSubtitle,
}: {
  i18nKey?: "about" | "help";
  fallbackBadge: string;
  fallbackTitle: string;
  fallbackSubtitle: string;
}) {
  const { t } = useUi();
  const data = i18nKey ? t.info[i18nKey] : null;
  return (
    <>
      <span className="text-xs text-[#929292]">{data ? data.badge : fallbackBadge}</span>
      <h1 className="mt-1.5 text-2xl font-medium tracking-tight text-[#F2F2F2] sm:text-3xl">
        {data ? data.title : fallbackTitle}
      </h1>
      <p className="mt-2 text-sm text-[#929292]">{data ? data.subtitle : fallbackSubtitle}</p>
    </>
  );
}

export function LocalizedAboutBody() {
  const { t } = useUi();
  return (
    <>
      <p>{t.info.about.p1}</p>
      <p>{t.info.about.p2}</p>
    </>
  );
}

export function LocalizedHelpBody() {
  const { t } = useUi();
  return (
    <div id="sss" className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-[#F2F2F2]">{t.info.help.q1}</h2>
        <p className="mt-1">{t.info.help.a1}</p>
      </div>
      <div>
        <h2 className="text-base font-semibold text-[#F2F2F2]">{t.info.help.q2}</h2>
        <p className="mt-1">{t.info.help.a2}</p>
      </div>
      <div>
        <h2 className="text-base font-semibold text-[#F2F2F2]">{t.info.help.q3}</h2>
        <p className="mt-1">{t.info.help.a3}</p>
      </div>
    </div>
  );
}
