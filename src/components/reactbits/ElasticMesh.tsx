"use client";

import React, { useEffect, useRef } from "react";

interface ElasticMeshProps {
  className?: string;
  cols?: number;
  rows?: number;
  accentColor?: string;
}

/**
 * React Bits tarzı interaktif Elastic Mesh bileşeni.
 * Mobilde düşük grid yoğunluğu kullanır ve prefers-reduced-motion açıkken statik ağ çizer.
 */
export function ElasticMesh({
  className = "",
  cols = 14,
  rows = 9,
  accentColor = "rgba(56, 189, 248, 0.35)",
}: ElasticMeshProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.innerWidth < 768;
    const gridCols = isMobile ? Math.max(8, Math.floor(cols * 0.6)) : cols;
    const gridRows = isMobile ? Math.max(6, Math.floor(rows * 0.6)) : rows;

    let animId = 0;
    let width = 0;
    let height = 0;
    const mouse = { x: -9999, y: -9999, active: false };

    interface Point {
      ox: number;
      oy: number;
      x: number;
      y: number;
      vx: number;
      vy: number;
    }

    let points: Point[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      points = [];
      for (let r = 0; r <= gridRows; r++) {
        for (let c = 0; c <= gridCols; c++) {
          const px = (c / gridCols) * width;
          const py = (r / gridRows) * height;
          points.push({ ox: px, oy: py, x: px, y: py, vx: 0, vy: 0 });
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      if (!reducedMotion) {
        const radius = isMobile ? 90 : 150;
        for (const p of points) {
          if (mouse.active) {
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < radius && dist > 0.1) {
              const force = ((radius - dist) / radius) * 3.2;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }
          // Yay geri çekme kuvveti
          p.vx += (p.ox - p.x) * 0.08;
          p.vy += (p.oy - p.y) * 0.08;
          p.vx *= 0.84;
          p.vy *= 0.84;
          p.x += p.vx;
          p.y += p.vy;
        }
      }

      const stride = gridCols + 1;
      ctx.lineWidth = 1;

      for (let r = 0; r <= gridRows; r++) {
        for (let c = 0; c <= gridCols; c++) {
          const idx = r * stride + c;
          const p = points[idx];
          if (!p) continue;

          if (c < gridCols) {
            const right = points[idx + 1];
            const stretch = Math.hypot(right.x - p.x, right.y - p.y);
            const alpha = Math.min(0.45, 0.12 + stretch / 420);
            ctx.strokeStyle = accentColor.replace(/[\d.]+\)$/, `${alpha.toFixed(2)})`);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(right.x, right.y);
            ctx.stroke();
          }

          if (r < gridRows) {
            const down = points[idx + stride];
            const stretch = Math.hypot(down.x - p.x, down.y - p.y);
            const alpha = Math.min(0.45, 0.12 + stretch / 420);
            ctx.strokeStyle = accentColor.replace(/[\d.]+\)$/, `${alpha.toFixed(2)})`);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(down.x, down.y);
            ctx.stroke();
          }

          // Düğüm noktaları
          const disp = Math.hypot(p.x - p.ox, p.y - p.oy);
          ctx.fillStyle = disp > 2 ? "rgba(56, 189, 248, 0.75)" : "rgba(148, 163, 184, 0.22)";
          ctx.beginPath();
          ctx.arc(p.x, p.y, disp > 2 ? 1.9 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        animId = requestAnimationFrame(draw);
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const onLeave = () => {
      mouse.active = false;
    };

    resize();
    draw();

    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [cols, rows, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`h-full w-full touch-none ${className}`}
    />
  );
}
