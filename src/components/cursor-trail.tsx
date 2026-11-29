"use client";

import { useEffect, useRef, useState } from "react";

// Ribbon colours, outermost to outermost (rgb triplets so alpha can be applied).
const RAINBOW = [
  "239, 68, 68", // red    #EF4444
  "249, 115, 22", // orange #F97316
  "234, 179, 8", // yellow #EAB308
  "34, 197, 94", // green  #22C55E
  "59, 130, 246", // blue   #3B82F6
  "139, 92, 246", // violet #8B5CF6
];

const MAX_POINTS = 40;
const POINT_LIFE = 600; // ms
const LINE_SPACING = 3.5; // px between parallel ribbon lines
const WAVE_AMPLITUDE = 6; // px
const WAVE_FREQUENCY = 0.45; // radians per point
const WAVE_SPEED = 0.008; // radians per ms

const MAX_BUBBLES = 80;
const BUBBLE_LIFE = 1500; // ms
const POP_LIFE = 180; // ms
const BURST_COUNT = 8;

type Point = { x: number; y: number; t: number };

type Bubble = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  born: number;
  phase: number;
  sway: number;
};

export function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Start disabled so server and first client render match; decide after mount.
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const points: Point[] = [];
    const bubbles: Bubble[] = [];
    let colorIndex = 0;
    let frame = 0;
    let running = false;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const nextColor = () => {
      const c = RAINBOW[colorIndex];
      colorIndex = (colorIndex + 1) % RAINBOW.length;
      return c;
    };

    const drawRibbon = (now: number) => {
      // Expire old points (oldest are at the front).
      while (points.length && now - points[0].t > POINT_LIFE) points.shift();
      const n = points.length;
      if (n < 3) return;

      // Per-point unit normal (perpendicular to direction of motion) and wave offset.
      const normals: { nx: number; ny: number; wave: number }[] = [];
      for (let i = 0; i < n; i++) {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(n - 1, i + 1)];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        // Taper the wave toward the head so the ribbon stays attached to the cursor.
        const taper = Math.min(1, (n - 1 - i) / 6);
        const wave = Math.sin(i * WAVE_FREQUENCY - now * WAVE_SPEED) * WAVE_AMPLITUDE * taper;
        normals.push({ nx: -dy / len, ny: dx / len, wave });
      }

      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowBlur = 8;

      RAINBOW.forEach((color, k) => {
        const lane = (k - (RAINBOW.length - 1) / 2) * LINE_SPACING;
        const px = (i: number) => points[i].x + normals[i].nx * (normals[i].wave + lane);
        const py = (i: number) => points[i].y + normals[i].ny * (normals[i].wave + lane);
        ctx.shadowColor = `rgb(${color})`;

        // Each segment runs midpoint -> midpoint with the point itself as control,
        // which yields one continuous smooth curve while letting alpha vary per segment.
        for (let i = 1; i < n - 1; i++) {
          const head = i / (n - 1); // 0 at tail, 1 at head
          const age = 1 - (now - points[i].t) / POINT_LIFE;
          const alpha = Math.max(0, head * age);
          if (alpha <= 0.01) continue;
          const sx = i === 1 ? px(0) : (px(i - 1) + px(i)) / 2;
          const sy = i === 1 ? py(0) : (py(i - 1) + py(i)) / 2;
          const ex = i === n - 2 ? px(n - 1) : (px(i) + px(i + 1)) / 2;
          const ey = i === n - 2 ? py(n - 1) : (py(i) + py(i + 1)) / 2;
          ctx.strokeStyle = `rgba(${color}, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(px(i), py(i), ex, ey);
          ctx.stroke();
        }
      });

      ctx.shadowBlur = 0;
    };

    const drawBubbles = (now: number) => {
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        const age = now - b.born;

        if (age >= BUBBLE_LIFE + POP_LIFE) {
          bubbles.splice(i, 1);
          continue;
        }

        if (age >= BUBBLE_LIFE) {
          // Pop: a tiny expanding ring.
          const p = (age - BUBBLE_LIFE) / POP_LIFE;
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 * (1 - p)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 1.3 * (1 + p * 0.6), 0, Math.PI * 2);
          ctx.stroke();
          continue;
        }

        const t = age / BUBBLE_LIFE;
        // Burst velocity decays; bubbles rise and sway.
        b.vx *= 0.94;
        b.vy = b.vy * 0.94 - 0.03;
        b.x += b.vx + Math.sin(b.phase + age * 0.004) * b.sway;
        b.y += b.vy;

        const r = b.r * (1 + t * 0.3);
        const alpha = 1 - t;

        ctx.fillStyle = `rgba(${b.color}, ${0.18 * alpha})`;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 * alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * alpha})`;
        ctx.beginPath();
        ctx.arc(b.x - r * 0.35, b.y - r * 0.35, Math.max(1, r * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      drawRibbon(now);
      drawBubbles(now);

      if (points.length || bubbles.length) {
        frame = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    const start = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(tick);
    };

    const addBubble = (x: number, y: number, r: number, vx: number, vy: number) => {
      if (bubbles.length >= MAX_BUBBLES) return;
      bubbles.push({
        x,
        y,
        vx,
        vy,
        r,
        color: nextColor(),
        born: performance.now(),
        phase: Math.random() * Math.PI * 2,
        sway: 0.2 + Math.random() * 0.3,
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      points.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (points.length > MAX_POINTS) points.shift();

      const count = 1 + Math.round(Math.random());
      for (let i = 0; i < count; i++) {
        addBubble(
          e.clientX + (Math.random() - 0.5) * 8,
          e.clientY + (Math.random() - 0.5) * 8,
          4 + Math.random() * 10,
          (Math.random() - 0.5) * 0.6,
          -0.3 - Math.random() * 0.4,
        );
      }
      start();
    };

    const onClick = (e: MouseEvent) => {
      for (let i = 0; i < BURST_COUNT; i++) {
        const angle = (i / BURST_COUNT) * Math.PI * 2 + Math.random() * 0.3;
        const speed = 2.5 + Math.random() * 1.5;
        addBubble(e.clientX, e.clientY, 3 + Math.random() * 3, Math.cos(angle) * speed, Math.sin(angle) * speed);
      }
      start();
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onClick);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 50 }}
    />
  );
}
