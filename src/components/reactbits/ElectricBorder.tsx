"use client";

import React from "react";

interface ElectricBorderProps {
  children: React.ReactNode;
  className?: string;
  active?: boolean;
}

export function ElectricBorder({
  children,
  className = "",
  active = false,
}: ElectricBorderProps) {
  return (
    <div
      className={`rounded-lg border bg-[#101010] ${
        active ? "border-white/25" : "border-white/[0.08]"
      } ${className}`}
    >
      {children}
    </div>
  );
}
