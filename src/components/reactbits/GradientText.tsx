"use client";

import React from "react";

interface GradientTextProps {
  children: React.ReactNode;
  className?: string;
}

export function GradientText({ children, className = "" }: GradientTextProps) {
  return (
    <span
      className={`bg-gradient-to-r from-[#F2F2F2] via-[#F2F2F2] to-[#D4D4D4] bg-[length:200%_auto] bg-clip-text text-transparent animate-[gradient-shift_6s_ease-in-out_infinite] ${className}`}
    >
      {children}
    </span>
  );
}
