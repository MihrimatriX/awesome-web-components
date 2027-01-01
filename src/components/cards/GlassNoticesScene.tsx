import { useId } from "react";
import { seededRandom } from "../core/utils";

const random = seededRandom(12);
const STARS = Array.from({ length: 34 }, () => ({
  x: Math.round(random() * 720),
  y: Math.round(random() * 190),
  r: Number((0.5 + random() * 1.1).toFixed(2)),
  light: Number((0.25 + random() * 0.6).toFixed(2)),
}));

/** An evening over the hills, drawn with hard edges so the glass has something to blur. */
export function GlassNoticesScene() {
  const id = `mxac-glass-notices-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <div className="mxac-glass-notices-scene" aria-hidden="true">
      <svg viewBox="0 0 720 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1147" />
          <stop offset=".34" stopColor="#5a2170" />
          <stop offset=".6" stopColor="#c8406d" />
          <stop offset=".8" stopColor="#ff8a5c" />
        </linearGradient>
        <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc07a" />
          <stop offset="1" stopColor="#ff5a5f" />
        </linearGradient>
        <rect width="720" height="450" fill={`url(#${id}-sky)`} />
        {STARS.map(({ x, y, r, light }) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" opacity={light} />
        ))}
        <circle cx="470" cy="214" r="128" fill="#ff8a7a" opacity=".22" />
        <circle cx="470" cy="214" r="92" fill={`url(#${id}-sun)`} />
        <path
          d="M0 262C70 232 120 196 184 208s92 62 160 58 104-62 176-60 120 48 200 34v210H0Z"
          fill="#8d2d74"
        />
        <path d="M0 318C84 286 150 300 226 320s132 14 204-16 176-44 290 2v144H0Z" fill="#54206a" />
        <path d="M0 366c110-36 190-8 300 6s230-50 420-14v92H0Z" fill="#2a1450" />
        <path d="M0 414c130-26 250 10 380 2s220-28 340-8v42H0Z" fill="#160b35" />
      </svg>
    </div>
  );
}
