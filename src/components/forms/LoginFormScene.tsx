import { type CSSProperties, memo, useId } from "react";
import { seededRandom } from "../core/utils";

const WIDTH = 1200;
const HEIGHT = 700;
const SHORE = 560;

const round = (value: number) => Math.round(value * 10) / 10;

/** A range of soft hills, closed down to the water. */
function hills(seed: number, top: number, swing: number, count: number): string {
  const random = seededRandom(seed);
  const step = WIDTH / count;
  const points = Array.from({ length: count + 2 }, (_, index) => ({
    x: (index - 0.5) * step,
    y: top + (random() - 0.5) * 2 * swing * (index % 2 ? 0.5 : 1),
  }));
  let path = `M${round(points[0]!.x)} ${round(points[0]!.y)}`;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]!;
    const to = points[i]!;
    const middle = round((from.x + to.x) / 2);
    path += `C${middle} ${round(from.y)} ${middle} ${round(to.y)} ${round(to.x)} ${round(to.y)}`;
  }
  return `${path}V${SHORE}H${-step}Z`;
}

/** One ragged fir per entry, all in a single path. */
function firs(seed: number, from: number, to: number, count: number, tall: number): string {
  const random = seededRandom(seed);
  let path = "";
  for (let i = 0; i < count; i++) {
    const x = from + ((to - from) * (i + random() * 0.8)) / count;
    const height = tall * (0.55 + random() * 0.6);
    const foot = SHORE + 16 + random() * 10;
    path += `M${round(x)} ${round(foot - height)}`;
    for (let tier = 1; tier <= 4; tier++) {
      const y = foot - height + (height * tier) / 4.4;
      const half = height * 0.055 * tier + 2;
      path += `L${round(x + half)} ${round(y)}L${round(x + half * 0.5)} ${round(y - 2)}`;
    }
    path += `L${round(x + 2)} ${round(foot)}H${round(x - 2)}`;
    for (let tier = 4; tier >= 1; tier--) {
      const y = foot - height + (height * tier) / 4.4;
      const half = height * 0.055 * tier + 2;
      path += `L${round(x - half * 0.5)} ${round(y - 2)}L${round(x - half)} ${round(y)}`;
    }
    path += "Z";
  }
  return path;
}

const FAR = hills(11, 428, 52, 7);
const MIDDLE = hills(23, 474, 36, 6);
const NEAR = hills(5, 524, 20, 8);
const LEFT_FIRS = firs(31, -20, 330, 17, 150);
const RIGHT_FIRS = firs(47, 900, 1230, 16, 165);

const STARS = (() => {
  const random = seededRandom(8);
  return Array.from({ length: 64 }, () => ({
    x: round(random() * WIDTH),
    y: round(random() ** 1.5 * 330),
    r: round(0.7 + random() * 1.2),
  }));
})();

/** Broken light of the evening sky on the water. */
const RIPPLES = (() => {
  const random = seededRandom(19);
  return Array.from({ length: 34 }, (_, index) => {
    const y = SHORE + 14 + (index / 34) * 120;
    const length = 24 + random() * 120;
    const x = WIDTH / 2 + (random() - 0.5) * (340 + index * 22) - length / 2;
    return `M${round(x)} ${round(y)}h${round(length)}`;
  }).join("");
})();

interface Lantern {
  /** Share of the width. */
  x: number;
  size: number;
  seconds: number;
  start: number;
  drift: number;
}

const LANTERNS: readonly Lantern[] = (() => {
  const random = seededRandom(77);
  const count = 11;
  return Array.from({ length: count }, (_, index) => {
    // Every third one is close by.
    const size = [0.5, 0.78, 1.25][index % 3]! * (0.85 + random() * 0.3);
    return {
      x: ((index * 7) % count) / count + random() * 0.045,
      size,
      seconds: 34 / (0.55 + size * 0.5),
      start: (index * 0.382 + random() * 0.1) % 1,
      drift: (random() - 0.5) * 7,
    };
  });
})();

/** A lake between firs at dusk, with paper lanterns rising over it. */
export const LoginFormScene = memo(function LoginFormScene() {
  const id = useId().replace(/[^\w-]/g, "");
  return (
    <div className="mxac-login-form-scene" aria-hidden="true">
      <svg
        className="mxac-login-form-land"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={`${id}-sky`}
            x1="0"
            y1="0"
            x2="0"
            y2={SHORE}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#0c2340" />
            <stop offset="0.3" stopColor="#1a4661" />
            <stop offset="0.55" stopColor="#48788a" />
            <stop offset="0.72" stopColor="#c99a86" />
            <stop offset="0.86" stopColor="#ffb06c" />
            <stop offset="1" stopColor="#ffdba0" />
          </linearGradient>
          <linearGradient
            id={`${id}-water`}
            x1="0"
            y1={SHORE}
            x2="0"
            y2={HEIGHT}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#d98f62" />
            <stop offset="0.3" stopColor="#6f6a72" />
            <stop offset="1" stopColor="#123047" />
          </linearGradient>
          <radialGradient
            id={`${id}-glow`}
            cx="600"
            cy="505"
            r="430"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#fff0c4" stopOpacity="0.95" />
            <stop offset="0.28" stopColor="#ffc981" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ff9f6b" stopOpacity="0" />
          </radialGradient>
          <linearGradient
            id={`${id}-far`}
            x1="0"
            y1="380"
            x2="0"
            y2={SHORE}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#8b7f8a" />
            <stop offset="1" stopColor="#e0a27e" />
          </linearGradient>
          <linearGradient
            id={`${id}-middle`}
            x1="0"
            y1="440"
            x2="0"
            y2={SHORE}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#3f5c6c" />
            <stop offset="1" stopColor="#8d7a78" />
          </linearGradient>
          <linearGradient
            id={`${id}-near`}
            x1="0"
            y1="500"
            x2="0"
            y2={SHORE + 20}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#17394b" />
            <stop offset="1" stopColor="#0d2636" />
          </linearGradient>
        </defs>
        <rect width={WIDTH} height={SHORE + 4} fill={`url(#${id}-sky)`} />
        <g fill="#fff6dc">
          {STARS.map((star, index) => (
            <circle
              key={index}
              cx={star.x}
              cy={star.y}
              r={star.r}
              opacity={Math.max(0.2, 0.95 - star.y / 380)}
            />
          ))}
        </g>
        <rect width={WIDTH} height={HEIGHT} fill={`url(#${id}-glow)`} />
        <path d={FAR} fill={`url(#${id}-far)`} />
        <path d={MIDDLE} fill={`url(#${id}-middle)`} />
        <path d={NEAR} fill={`url(#${id}-near)`} />
        <rect y={SHORE} width={WIDTH} height={HEIGHT - SHORE} fill={`url(#${id}-water)`} />
        <path
          d={RIPPLES}
          fill="none"
          stroke="#ffe2ad"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.42"
        />
        <path d={LEFT_FIRS} fill="#0a2030" />
        <path d={RIGHT_FIRS} fill="#0a2030" />
      </svg>
      {LANTERNS.map((lantern, index) => (
        <div
          key={index}
          className="mxac-login-form-rise"
          style={
            {
              left: `${round(lantern.x * 100)}%`,
              "--mxac-login-form-size": lantern.size.toFixed(2),
              "--mxac-login-form-drift": `${round(lantern.drift)}cqw`,
              animationDuration: `${round(lantern.seconds)}s, 9s`,
              animationDelay: `${round(-lantern.seconds * lantern.start)}s, ${round(-lantern.start * 9)}s`,
            } as CSSProperties
          }
        >
          {/* The picture is on a child: the browser goes over the moving element's own styles on every frame. */}
          <div className="mxac-login-form-lantern" />
        </div>
      ))}
    </div>
  );
});
