"use client";

import { useEffect, useRef, useState } from "react";

const TEAL = "#14B8A6";
const VIOLET = "#8B5CF6";
const INK = "#1E1B2E";

// Eye centres in SVG units (viewBox is 120x120, rendered at 120px, so 1 unit = 1px).
const EYES = [
  { cx: 47, cy: 48 },
  { cx: 73, cy: 48 },
];
const MAX_PUPIL_OFFSET = 3.5; // eye r=9, pupil r=4.5 -> keeps the pupil inside the white

// Bottom tentacles. The last one is the one that waves on hover.
const TENTACLES = [
  { d: "M36 68 C 26 82, 20 94, 28 104", ox: 36, oy: 68 },
  { d: "M46 72 C 42 88, 38 98, 44 108", ox: 46, oy: 72 },
  { d: "M56 74 C 56 90, 50 100, 56 110", ox: 56, oy: 74 },
  { d: "M64 74 C 64 90, 70 100, 64 110", ox: 64, oy: 74 },
  { d: "M74 72 C 78 88, 82 98, 76 108", ox: 74, oy: 72 },
  { d: "M84 68 C 94 82, 100 94, 92 104", ox: 84, oy: 68, wave: true },
];

export function Octopus() {
  const svgRef = useRef<SVGSVGElement>(null);
  const pupilRefs = useRef<(SVGGElement | null)[]>([]);
  const [shy, setShy] = useState(false);

  // Pupils follow the cursor.
  useEffect(() => {
    let frame = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const scale = rect.width / 120;
        EYES.forEach((eye, i) => {
          const pupil = pupilRefs.current[i];
          if (!pupil) return;
          const dx = e.clientX - (rect.left + eye.cx * scale);
          const dy = e.clientY - (rect.top + eye.cy * scale);
          const dist = Math.hypot(dx, dy);
          const k =
            dist === 0 ? 0 : Math.min(MAX_PUPIL_OFFSET, dist / 20) / dist;
          pupil.setAttribute(
            "transform",
            `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)})`,
          );
        });
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  // Shy mode: cover eyes while a password input has focus.
  useEffect(() => {
    const isPassword = (t: EventTarget | null) =>
      t instanceof HTMLInputElement && t.type === "password";
    const onIn = (e: FocusEvent) => {
      if (isPassword(e.target)) setShy(true);
    };
    const onOut = (e: FocusEvent) => {
      if (isPassword(e.target)) setShy(false);
    };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);

  return (
    <div className={`octo${shy ? " octo-shy" : ""}`} aria-hidden="true">
      <style>{STYLES}</style>
      <svg
        ref={svgRef}
        className="octo-svg"
        width="120"
        height="120"
        viewBox="0 0 120 120"
      >
        {/* Tentacles (behind the head) */}
        <g stroke={TEAL} strokeWidth="8" strokeLinecap="round" fill="none">
          {TENTACLES.map((t, i) => (
            <path
              key={i}
              d={t.d}
              className={t.wave ? "octo-tentacle octo-wave" : "octo-tentacle"}
              style={{
                transformOrigin: `${t.ox}px ${t.oy}px`,
                animationDelay: `${i * -0.35}s`,
              }}
            />
          ))}
        </g>

        {/* Head */}
        <ellipse cx="60" cy="46" rx="34" ry="32" fill={TEAL} />
        <ellipse cx="50" cy="28" rx="12" ry="6" fill="#fff" opacity="0.18" />

        {/* Spots */}
        <g fill={VIOLET}>
          <circle cx="50" cy="22" r="4" />
          <circle cx="70" cy="19" r="3" />
          <circle cx="82" cy="32" r="3.5" />
          <circle cx="37" cy="36" r="2.5" />
          <circle cx="86" cy="58" r="2" />
        </g>

        {/* Cheeks + smile */}
        <circle cx="38" cy="60" r="4" fill={VIOLET} opacity="0.35" />
        <circle cx="82" cy="60" r="4" fill={VIOLET} opacity="0.35" />
        <path
          d="M54 62 Q60 67 66 62"
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Eyes */}
        <g className="octo-eyes">
          {EYES.map((eye, i) => (
            <g key={i}>
              <circle cx={eye.cx} cy={eye.cy} r="9" fill="#fff" />
              <g
                ref={(el) => {
                  pupilRefs.current[i] = el;
                }}
                className="octo-pupil"
              >
                <circle cx={eye.cx} cy={eye.cy} r="4.5" fill={INK} />
                <circle
                  cx={eye.cx + 1.5}
                  cy={eye.cy - 1.5}
                  r="1.3"
                  fill="#fff"
                />
              </g>
            </g>
          ))}
        </g>

        {/* Arms that cover the eyes in shy mode */}
        <g fill={TEAL} stroke={TEAL} strokeLinecap="round">
          <g className="octo-arm octo-arm-left">
            <path
              d="M30 76 C 24 62, 32 52, 44 49"
              strokeWidth="8"
              fill="none"
            />
            <ellipse cx="47" cy="48" rx="11" ry="8" strokeWidth="1" />
            <circle cx="43" cy="51" r="1.4" fill={VIOLET} stroke="none" />
            <circle cx="49" cy="52" r="1.4" fill={VIOLET} stroke="none" />
          </g>
          <g className="octo-arm octo-arm-right">
            <path
              d="M90 76 C 96 62, 88 52, 76 49"
              strokeWidth="8"
              fill="none"
            />
            <ellipse cx="73" cy="48" rx="11" ry="8" strokeWidth="1" />
            <circle cx="71" cy="52" r="1.4" fill={VIOLET} stroke="none" />
            <circle cx="77" cy="51" r="1.4" fill={VIOLET} stroke="none" />
          </g>
        </g>
      </svg>
    </div>
  );
}

const STYLES = `
.octo {
  display: flex;
  justify-content: center;
  margin-bottom: 0.75rem;
}
.octo-svg {
  overflow: visible;
  filter: drop-shadow(0 0 12px rgba(20, 184, 166, 0.45)) drop-shadow(0 0 4px rgba(139, 92, 246, 0.25));
  animation: octo-float 3s ease-in-out infinite;
}
.octo-tentacle {
  transform-box: view-box;
  animation: octo-wiggle 2.4s ease-in-out infinite alternate;
}
.octo-pupil {
  transition: transform 0.08s linear;
}
.octo-eyes {
  transform-box: fill-box;
  transform-origin: center;
}
.octo:hover .octo-wave {
  animation: octo-wave 0.6s ease-in-out infinite alternate;
}
.octo:hover .octo-eyes {
  animation: octo-blink 1.6s ease-in-out infinite;
}
.octo-arm {
  transform-box: view-box;
  opacity: 0;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
}
.octo-arm-left {
  transform-origin: 30px 76px;
  transform: rotate(-110deg);
}
.octo-arm-right {
  transform-origin: 90px 76px;
  transform: rotate(110deg);
}
.octo-shy .octo-arm {
  opacity: 1;
  transform: rotate(0deg);
}
@keyframes octo-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
@keyframes octo-wiggle {
  from { transform: rotate(-5deg); }
  to { transform: rotate(5deg); }
}
@keyframes octo-wave {
  from { transform: rotate(10deg); }
  to { transform: rotate(-40deg); }
}
@keyframes octo-blink {
  0%, 40%, 50%, 100% { transform: scaleY(1); }
  45% { transform: scaleY(0.1); }
}
@media (prefers-reduced-motion: reduce) {
  .octo-svg,
  .octo-tentacle {
    animation: none;
  }
}
`;
