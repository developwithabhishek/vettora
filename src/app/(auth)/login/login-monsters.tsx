"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

// Four little monsters flanking the octopus. Their eyes follow the cursor,
// they bob idly, jump + blink on hover, and cover their eyes while the
// password field has focus.

const INK = "#1E1B2E";
const VB_W = 56; // viewBox width; rendered at 56px so 1 unit = 1px
const VB_H = 64;

type Eye = { cx: number; cy: number; r: number; pupil: number; max: number };
type Arm = { sx: number; sy: number; hx: number; hy: number; rx: number; ry: number };

type MonsterDef = {
  name: string;
  color: string;
  bob: { duration: number; delay: number };
  eyes: Eye[];
  arms: [Arm, Arm];
  /** Drawn behind the eyes (body, horns, antennae...). */
  body: ReactNode;
  /** Drawn on top of the body but below the hands (mouth, cheeks...). */
  face: ReactNode;
};

const MONSTERS: MonsterDef[] = [
  {
    name: "blob",
    color: "#22C55E",
    bob: { duration: 2.4, delay: 0 },
    eyes: [{ cx: 28, cy: 31, r: 10, pupil: 5, max: 4 }],
    arms: [
      { sx: 9, sy: 46, hx: 22, hy: 31, rx: 9, ry: 8 },
      { sx: 47, sy: 46, hx: 34, hy: 31, rx: 9, ry: 8 },
    ],
    body: (
      <path
        d="M8 60 C 2 42, 8 14, 28 13 C 48 14, 54 42, 48 60 Q 43 55 38 60 Q 33 55 28 60 Q 23 55 18 60 Q 13 55 8 60 Z"
        fill="#22C55E"
      />
    ),
    face: (
      <>
        <ellipse cx="20" cy="19" rx="5" ry="2.5" fill="#fff" opacity="0.25" />
        <path d="M22 47 Q28 52 34 47" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
      </>
    ),
  },
  {
    name: "fuzzy",
    color: "#8B5CF6",
    bob: { duration: 3.1, delay: -0.8 },
    eyes: [
      { cx: 21, cy: 36, r: 6, pupil: 3, max: 2.5 },
      { cx: 35, cy: 36, r: 6, pupil: 3, max: 2.5 },
    ],
    arms: [
      { sx: 9, sy: 48, hx: 20, hy: 36, rx: 8, ry: 7 },
      { sx: 47, sy: 48, hx: 36, hy: 36, rx: 8, ry: 7 },
    ],
    body: (
      <>
        <path d="M15 24 L13 11 L22 20 Z" fill="#DDD6FE" />
        <path d="M41 24 L43 11 L34 20 Z" fill="#DDD6FE" />
        <ellipse cx="20" cy="60" rx="6" ry="3" fill="#7C3AED" />
        <ellipse cx="36" cy="60" rx="6" ry="3" fill="#7C3AED" />
        {/* Dashed outline in the same colour gives a fuzzy edge. */}
        <circle
          cx="28"
          cy="39"
          r="20"
          fill="#8B5CF6"
          stroke="#8B5CF6"
          strokeWidth="4"
          strokeDasharray="1.5 2.5"
          strokeLinecap="round"
        />
      </>
    ),
    face: (
      <>
        <circle cx="16" cy="46" r="2.5" fill="#F0ABFC" opacity="0.5" />
        <circle cx="40" cy="46" r="2.5" fill="#F0ABFC" opacity="0.5" />
        <ellipse cx="28" cy="49" rx="3" ry="3.5" fill={INK} />
      </>
    ),
  },
  {
    name: "three-eyes",
    color: "#F59E0B",
    bob: { duration: 2.7, delay: -1.6 },
    eyes: [
      { cx: 18, cy: 31, r: 5, pupil: 2.5, max: 2 },
      { cx: 28, cy: 24, r: 5, pupil: 2.5, max: 2 },
      { cx: 38, cy: 31, r: 5, pupil: 2.5, max: 2 },
    ],
    arms: [
      { sx: 8, sy: 50, hx: 20, hy: 28, rx: 11, ry: 9 },
      { sx: 48, sy: 50, hx: 36, hy: 28, rx: 11, ry: 9 },
    ],
    body: (
      <>
        <rect x="7" y="13" width="42" height="47" rx="18" fill="#F59E0B" />
        <rect x="12" y="56" width="9" height="6" rx="3" fill="#D97706" />
        <rect x="35" y="56" width="9" height="6" rx="3" fill="#D97706" />
      </>
    ),
    face: (
      <>
        <path d="M15 42 Q28 56 41 42 Z" fill={INK} />
        <path
          d="M17 42.5 L19.5 46 L22 43 L24.5 47 L27 43.2 L29.5 47 L32 43 L34.5 46 L37 43 L39 42.5 Z"
          fill="#fff"
        />
      </>
    ),
  },
  {
    name: "antennae",
    color: "#EC4899",
    bob: { duration: 3.5, delay: -0.4 },
    eyes: [
      { cx: 21, cy: 38, r: 6, pupil: 3, max: 2.5 },
      { cx: 35, cy: 38, r: 6, pupil: 3, max: 2.5 },
    ],
    arms: [
      { sx: 10, sy: 50, hx: 20, hy: 38, rx: 8, ry: 7 },
      { sx: 46, sy: 50, hx: 36, hy: 38, rx: 8, ry: 7 },
    ],
    body: (
      <>
        <g className="lm-antennae" stroke="#EC4899" strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M22 24 Q18 14 14 8" />
          <path d="M34 24 Q38 14 42 8" />
        </g>
        <circle cx="14" cy="8" r="3.5" fill="#FBCFE8" />
        <circle cx="42" cy="8" r="3.5" fill="#FBCFE8" />
        <ellipse cx="28" cy="41" rx="19" ry="20" fill="#EC4899" />
      </>
    ),
    face: (
      <>
        <circle cx="15" cy="48" r="2.5" fill="#fff" opacity="0.3" />
        <circle cx="41" cy="48" r="2.5" fill="#fff" opacity="0.3" />
        <path d="M24 50 Q28 54 32 50" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
      </>
    ),
  },
];

type Tracked = { svg: SVGSVGElement | null; pupils: (SVGGElement | null)[] };

function Monster({
  def,
  shy,
  registry,
}: {
  def: MonsterDef;
  shy: boolean;
  registry: RefObject<Map<string, Tracked>>;
}) {
  const tracked = useRef<Tracked>({ svg: null, pupils: [] });

  useEffect(() => {
    const map = registry.current;
    map.set(def.name, tracked.current);
    return () => {
      map.delete(def.name);
    };
  }, [registry, def.name]);

  return (
    <div
      className={`lm-monster${shy ? " lm-shy" : ""}`}
      style={{
        animationDuration: `${def.bob.duration}s`,
        animationDelay: `${def.bob.delay}s`,
      }}
    >
      <svg
        ref={(el) => {
          tracked.current.svg = el;
        }}
        className="lm-svg"
        width={VB_W}
        height={VB_H}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        style={{ filter: `drop-shadow(0 0 6px ${def.color}66)` }}
      >
        {def.body}

        <g className="lm-eyes">
          {def.eyes.map((eye, i) => (
            <g key={i}>
              <circle cx={eye.cx} cy={eye.cy} r={eye.r} fill="#fff" />
              <g
                ref={(el) => {
                  tracked.current.pupils[i] = el;
                }}
                className="lm-pupil"
              >
                <circle cx={eye.cx} cy={eye.cy} r={eye.pupil} fill={INK} />
                <circle
                  cx={eye.cx + eye.pupil * 0.35}
                  cy={eye.cy - eye.pupil * 0.35}
                  r={Math.max(0.8, eye.pupil * 0.3)}
                  fill="#fff"
                />
              </g>
            </g>
          ))}
        </g>

        {def.face}

        {def.arms.map((arm, i) => (
          <g
            key={i}
            className="lm-arm"
            style={{
              transformOrigin: `${arm.sx}px ${arm.sy}px`,
              transform: shy ? "rotate(0deg)" : `rotate(${i === 0 ? -120 : 120}deg)`,
            }}
          >
            <path
              d={`M${arm.sx} ${arm.sy} Q ${arm.sx} ${arm.hy + 4} ${arm.hx} ${arm.hy}`}
              stroke={def.color}
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse
              cx={arm.hx}
              cy={arm.hy}
              rx={arm.rx}
              ry={arm.ry}
              fill={def.color}
              stroke={INK}
              strokeOpacity="0.25"
              strokeWidth="1"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function LoginMonsters({ children }: { children?: ReactNode }) {
  const trackedRef = useRef<Map<string, Tracked>>(new Map());
  const [shy, setShy] = useState(false);

  // Pupils follow the cursor (same approach as the octopus).
  useEffect(() => {
    let frame = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        MONSTERS.forEach((def) => {
          const t = trackedRef.current.get(def.name);
          const svg = t?.svg;
          if (!t || !svg) return;
          const rect = svg.getBoundingClientRect();
          if (rect.width === 0) return; // hidden on small screens
          const scale = rect.width / VB_W;
          def.eyes.forEach((eye, i) => {
            const pupil = t.pupils[i];
            if (!pupil) return;
            const dx = e.clientX - (rect.left + eye.cx * scale);
            const dy = e.clientY - (rect.top + eye.cy * scale);
            const dist = Math.hypot(dx, dy);
            const k = dist === 0 ? 0 : Math.min(eye.max, dist / 20) / dist;
            pupil.setAttribute(
              "transform",
              `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)})`,
            );
          });
        });
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  // Cover eyes while a password input has focus.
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

  const render = (def: MonsterDef) => (
    <Monster key={def.name} def={def} shy={shy} registry={trackedRef} />
  );

  return (
    <div className="lm-row">
      <style>{STYLES}</style>
      <div className="lm-side" aria-hidden="true">
        {MONSTERS.slice(0, 2).map(render)}
      </div>
      {children}
      <div className="lm-side" aria-hidden="true">
        {MONSTERS.slice(2).map(render)}
      </div>
    </div>
  );
}

const STYLES = `
.lm-row {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
}
.lm-side {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  /* line the monsters up with the octopus, which has a bottom margin */
  margin-bottom: 0.75rem;
}
.lm-monster {
  width: 56px;
  animation: lm-bob ease-in-out infinite;
}
.lm-svg {
  display: block;
  overflow: visible;
  cursor: default;
  transform-origin: 50% 100%;
}
.lm-monster:hover .lm-svg {
  animation: lm-jump 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.lm-eyes {
  transform-box: fill-box;
  transform-origin: center;
}
.lm-monster:hover .lm-eyes {
  animation: lm-blink 0.6s ease-in-out;
}
.lm-pupil {
  transition: transform 0.08s linear;
}
.lm-arm {
  transform-box: view-box;
  opacity: 0;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
}
.lm-shy .lm-arm {
  opacity: 1;
}
.lm-antennae {
  transform-box: view-box;
  transform-origin: 28px 24px;
  animation: lm-sway 2.2s ease-in-out infinite alternate;
}
@keyframes lm-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}
@keyframes lm-jump {
  0% { transform: translateY(0) scale(1, 1); }
  20% { transform: translateY(0) scale(1.08, 0.9); }
  50% { transform: translateY(-14px) scale(0.95, 1.06); }
  80% { transform: translateY(0) scale(1.05, 0.94); }
  100% { transform: translateY(0) scale(1, 1); }
}
@keyframes lm-blink {
  0%, 30%, 70%, 100% { transform: scaleY(1); }
  50% { transform: scaleY(0.1); }
}
@keyframes lm-sway {
  from { transform: rotate(-4deg); }
  to { transform: rotate(4deg); }
}
@media (max-width: 639.98px) {
  .lm-side {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lm-monster,
  .lm-monster:hover .lm-svg,
  .lm-antennae {
    animation: none;
  }
}
`;
