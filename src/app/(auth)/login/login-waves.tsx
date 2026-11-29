"use client";

// Decorative background for the login page: three layered, endlessly sliding
// waves along the bottom of the screen plus a few slowly rising bubbles.

// Each path spans 2880 units (two copies of a 1440-wide strip) and the layer is
// 200% of the viewport wide, so sliding it by -50% loops seamlessly.
const PERIOD = 720;
const WIDTH = PERIOD * 4;

function wavePath(baseline: number, amplitude: number) {
  let d = `M0 ${baseline} Q ${PERIOD / 4} ${baseline - amplitude} ${PERIOD / 2} ${baseline}`;
  for (let x = PERIOD; x <= WIDTH; x += PERIOD / 2) {
    d += ` T ${x} ${baseline}`;
  }
  return `${d} V 200 H 0 Z`;
}

const LAYERS = [
  { color: "#14B8A6", opacity: 0.25, d: wavePath(70, 28), duration: 18, reverse: false },
  { color: "#8B5CF6", opacity: 0.3, d: wavePath(95, 24), duration: 14, reverse: true },
  { color: "#3B82F6", opacity: 0.35, d: wavePath(120, 20), duration: 10, reverse: false },
];

const BUBBLES = [
  { left: "8%", size: 8, duration: 11, delay: 0 },
  { left: "22%", size: 5, duration: 14, delay: 3 },
  { left: "37%", size: 10, duration: 13, delay: 6 },
  { left: "54%", size: 6, duration: 10, delay: 1.5 },
  { left: "68%", size: 9, duration: 15, delay: 4.5 },
  { left: "81%", size: 5, duration: 12, delay: 8 },
  { left: "93%", size: 7, duration: 16, delay: 2 },
];

export function LoginWaves() {
  return (
    <div className="lw" aria-hidden="true">
      <style>{STYLES}</style>
      <div className="lw-sea">
        {LAYERS.map((layer, i) => (
          <div
            key={i}
            className="lw-layer"
            style={{
              animationDuration: `${layer.duration}s`,
              animationDirection: layer.reverse ? "reverse" : "normal",
            }}
          >
            <svg
              viewBox={`0 0 ${WIDTH} 200`}
              preserveAspectRatio="none"
              width="100%"
              height="100%"
            >
              <path d={layer.d} fill={layer.color} fillOpacity={layer.opacity} />
            </svg>
          </div>
        ))}
      </div>
      {BUBBLES.map((b, i) => (
        <span
          key={i}
          className="lw-bubble"
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

const STYLES = `
.lw {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
}
.lw-sea {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 25vh;
}
.lw-layer {
  position: absolute;
  inset: 0 auto 0 0;
  width: 200%;
  animation: lw-slide linear infinite;
}
.lw-layer svg {
  display: block;
}
.lw-bubble {
  position: absolute;
  bottom: -12px;
  border-radius: 9999px;
  border: 1px solid rgba(165, 243, 252, 0.45);
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.5), rgba(20, 184, 166, 0.15) 60%, transparent 70%);
  opacity: 0;
  animation: lw-rise ease-in infinite;
}
@keyframes lw-slide {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
@keyframes lw-rise {
  0% { transform: translate(0, 0); opacity: 0; }
  10% { opacity: 0.8; }
  50% { transform: translate(6px, -18vh); }
  100% { transform: translate(-4px, -36vh); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .lw-layer {
    animation: none;
  }
  .lw-bubble {
    animation: none;
    display: none;
  }
}
`;
