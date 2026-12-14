"use client";

import React, { useEffect, useRef } from "react";

/**
 * ReactBits Lightfall esintili son derece hafif, siyah-beyaz dikey ışık süzmesi.
 * İçeriği asla bastırmaz, mobilde ve prefers-reduced-motion açıkken statik/kapalı kalır.
 */
export function Lightfall({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.innerWidth < 768;

    let animId = 0;
    let w = 0;
    let h = 0;
    let t = 0;

    const beams = [
      { xRatio: 0.22, width: 120, speed: 0.004, alpha: 0.028 },
      { xRatio: 0.52, width: 160, speed: 0.003, alpha: 0.032 },
      { xRatio: 0.78, width: 110, speed: 0.005, alpha: 0.022 },
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = w;
      canvas.height = h;
    };

    const render = () => {
      ctx.clearRect(0, 0, w, h);
      t += 1;

      beams.forEach((b, idx) => {
        const drift = reduced || isMobile ? 0 : Math.sin(t * b.speed + idx * 2) * 18;
        const cx = w * b.xRatio + drift;
        const grad = ctx.createLinearGradient(cx, 0, cx, h);
        grad.addColorStop(0, `rgba(242, 242, 242, ${b.alpha})`);
        grad.addColorStop(0.55, `rgba(242, 242, 242, ${(b.alpha * 0.45).toFixed(4)})`);
        grad.addColorStop(1, "rgba(8, 8, 8, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - b.width * 0.35, 0);
        ctx.lineTo(cx + b.width * 0.35, 0);
        ctx.lineTo(cx + b.width * 0.9, h);
        ctx.lineTo(cx - b.width * 0.9, h);
        ctx.closePath();
        ctx.fill();
      });

      if (!reduced && !isMobile) {
        animId = requestAnimationFrame(render);
      }
    };

    resize();
    render();
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
