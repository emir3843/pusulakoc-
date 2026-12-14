import React from "react";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Sade, düz #101010 yüzey kartı. AI glow efektleri kaldırıldı.
 */
export function SpotlightCard({ children, className = "" }: SpotlightCardProps) {
  return (
    <div
      className={`rounded-lg border border-white/[0.08] bg-[#101010] transition-colors duration-200 ${className}`}
    >
      {children}
    </div>
  );
}
