import React from "react";

interface GlassSurfaceProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Sade, koyu #101010 panel yüzeyi (gereksiz glassmorphism ve gölge kaldırıldı).
 */
export function GlassSurface({ children, className = "" }: GlassSurfaceProps) {
  return (
    <div className={`rounded-lg border border-white/[0.08] bg-[#101010] ${className}`}>
      {children}
    </div>
  );
}
