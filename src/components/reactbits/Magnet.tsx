"use client";

import React, { useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

interface MagnetProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export function Magnet({ children, className = "", strength = 0.22 }: MagnetProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setPos({ x: dx, y: dy });
  };

  const handleLeave = () => setPos({ x: 0, y: 0 });

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        transition: pos.x === 0 && pos.y === 0 ? "transform 0.35s cubic-bezier(0.22,1,0.36,1)" : "transform 0.08s linear",
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
}
