"use client";

import React from "react";
import { SpotlightCard } from "./SpotlightCard";
import { GlareHover } from "./GlareHover";

export interface BentoItem {
  title: string;
  description: string;
  badge?: string;
  icon: React.ReactNode;
  span?: string;
}

interface MagicBentoProps {
  items: BentoItem[];
  className?: string;
}

export function MagicBento({ items, className = "" }: MagicBentoProps) {
  return (
    <div className={`grid grid-cols-1 gap-4 md:grid-cols-6 ${className}`}>
      {items.map((item, idx) => (
        <SpotlightCard
          key={idx}
          className={`${item.span ?? "md:col-span-2"} group`}
        >
          <GlareHover className="h-full p-6 flex flex-col justify-between">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#101010] text-[#F2F2F2] transition-transform duration-300 group-hover:scale-105">
                  {item.icon}
                </div>
                {item.badge && (
                  <span className="rounded-md border border-[rgba(255,255,255,0.1)] bg-[#101010] px-2.5 py-1 text-[11px] font-medium text-[#D4D4D4]">
                    {item.badge}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-[#F2F2F2]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#929292]">
                {item.description}
              </p>
            </div>
          </GlareHover>
        </SpotlightCard>
      ))}
    </div>
  );
}
