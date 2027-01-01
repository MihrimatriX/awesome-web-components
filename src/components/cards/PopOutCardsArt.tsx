import { type ReactNode, useId } from "react";

const useSvgId = () => `mxac-poc${useId().replace(/[^\w-]/g, "")}`;

/**
 * One drawing layer. Moving parts get a layer of their own, because the browser can move a
 * whole `<svg>` without repainting it, but not a group inside one.
 */
function Layer({ move, children }: { move?: string; children: ReactNode }) {
  return (
    <svg
      className={move ? `mxac-pop-out-cards-${move}` : undefined}
      viewBox="0 0 200 240"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function Figure({ move, children }: { move?: string; children: ReactNode }) {
  return (
    <span className={`mxac-pop-out-cards-figure${move ? ` mxac-pop-out-cards-${move}` : ""}`}>
      {children}
    </span>
  );
}

function Scene({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 260 320"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function Eyes({ x, y, gap, size }: { x: number; y: number; gap: number; size: number }) {
  return (
    <svg
      className="mxac-pop-out-cards-eyes"
      viewBox="0 0 200 240"
      aria-hidden="true"
      focusable="false"
      style={{ transformOrigin: `50% ${(y / 2.4).toFixed(1)}%` }}
    >
      {[x - gap, x + gap].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={y} rx={size} ry={size * 1.25} fill="#251a3d" />
          <circle cx={cx + size * 0.3} cy={y - size * 0.45} r={size * 0.36} fill="#fff" />
        </g>
      ))}
    </svg>
  );
}

export function RocketSubject() {
  const id = useSvgId();
  return (
    <Figure move="tilted">
      <Layer move="flame">
        <defs>
          {" "}
          <linearGradient id={`${id}-fire`} x2="0" y2="1">
            <stop stopColor="#ffd257" />
            <stop offset="1" stopColor="#ff5a3c" />
          </linearGradient>
        </defs>{" "}
        <path
          fill={`url(#${id}-fire)`}
          d="M78 182c-9 22 12 30 22 55 10-25 31-33 22-55-12 7-32 7-44 0Z"
        />
        <path fill="#fff6c9" d="M89 185c-4 13 7 19 11 32 4-13 15-19 11-32-6 3-16 3-22 0Z" />
      </Layer>
      <Layer>
        <defs>
          <linearGradient id={`${id}-hull`}>
            <stop stopColor="#fffdf8" />
            <stop offset="0.55" stopColor="#f6ecdf" />
            <stop offset="1" stopColor="#c7b4cf" />
          </linearGradient>
          <linearGradient id={`${id}-red`}>
            <stop stopColor="#ff8f6b" />
            <stop offset="0.6" stopColor="#f4505f" />
            <stop offset="1" stopColor="#b92a5c" />
          </linearGradient>
          <linearGradient id={`${id}-glass`} x2="1" y2="1">
            <stop stopColor="#d9fbff" />
            <stop offset="1" stopColor="#62c4f2" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${id}-red)`}
          d="M66 124c-28 15-34 46-29 78 11-14 25-19 42-21zM134 124c28 15 34 46 29 78-11-14-25-19-42-21z"
        />
        <path fill="#4b3a69" d="M78 174h44l-4 15c-10 5-26 5-36 0z" />
        <path
          fill={`url(#${id}-hull)`}
          d="M100 8c36 28 46 76 40 122-2 22-8 38-17 51-14 5-32 5-46 0-9-13-15-29-17-51-6-46 4-94 40-122Z"
        />
        <path
          fill={`url(#${id}-red)`}
          d="M100 8c18 14 30 33 36 55-22-9-50-9-72 0 6-22 18-41 36-55Z"
        />
        <path
          fill={`url(#${id}-red)`}
          d="M63 149c24 8 50 8 74 0-2 8-4 14-7 20-20 6-40 6-60 0-3-6-5-12-7-20Z"
        />
        <path
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.75"
          d="M70 76c-3 18-3 36-1 54M80 41c2-4 5-8 8-12"
        />
        <circle cx="100" cy="103" r="30" fill="#5b4785" />
        <circle cx="100" cy="102" r="26" fill="#ffc95c" />
        <circle cx="100" cy="103" r="22" fill={`url(#${id}-glass)`} />
        <path
          fill="none"
          stroke="#251a3d"
          strokeWidth="2.6"
          strokeLinecap="round"
          d="M95 109c3 4 7 4 10 0"
        />
        <g fill="#ff7d8e" opacity="0.65">
          <circle cx="86" cy="109" r="3.6" />
          <circle cx="114" cy="109" r="3.6" />
        </g>
        <path fill="#fff" opacity="0.6" d="M83 97c2-8 8-13 15-14-5 4-9 8-11 15-1 2-4 2-4-1Z" />
      </Layer>{" "}
      <Eyes x={100} y={101} gap={8.5} size={3.6} />
    </Figure>
  );
}

export function FoxSubject() {
  const id = useSvgId();
  return (
    <Figure>
      <Layer move="tail">
        <defs>
          {" "}
          <linearGradient id={`${id}-t-fur`} x1="0.2" x2="0.9" y2="1">
            <stop stopColor="#ffb057" />
            <stop offset="0.55" stopColor="#fb7a2c" />
            <stop offset="1" stopColor="#d94f1c" />
          </linearGradient>
          <linearGradient id={`${id}-t-cream`} x2="0" y2="1">
            <stop stopColor="#fffaf0" />
            <stop offset="1" stopColor="#ffe0bf" />
          </linearGradient>
        </defs>{" "}
        <path
          fill={`url(#${id}-t-fur)`}
          d="M118 216c44 18 84-16 74-62-5-24-24-38-37-32-9 4-8 15-3 24 11 20-5 36-34 40z"
        />
        <path
          fill={`url(#${id}-t-cream)`}
          d="M192 154c-5-24-24-38-37-32-9 4-8 15-3 24 3 5 4 10 3 14 9-4 13 2 19-3 5-4 11-6 18-3Z"
        />
      </Layer>
      <Layer>
        <defs>
          <linearGradient id={`${id}-fur`} x1="0.2" x2="0.9" y2="1">
            <stop stopColor="#ffb057" />
            <stop offset="0.55" stopColor="#fb7a2c" />
            <stop offset="1" stopColor="#d94f1c" />
          </linearGradient>
          <linearGradient id={`${id}-cream`} x2="0" y2="1">
            <stop stopColor="#fffaf0" />
            <stop offset="1" stopColor="#ffe0bf" />
          </linearGradient>
          <linearGradient id={`${id}-scarf`}>
            <stop stopColor="#7c8cff" />
            <stop offset="1" stopColor="#4338ca" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${id}-fur)`}
          d="M100 118c-32 2-50 46-50 84 0 22 20 30 50 30s50-8 50-30c0-38-18-82-50-84Z"
        />
        <path
          fill={`url(#${id}-cream)`}
          d="M100 138c-18 4-26 32-24 58 2 20 46 20 48 0 2-26-6-54-24-58Z"
        />
        <path
          fill="#c9461a"
          opacity="0.35"
          d="M150 202c0-20-5-42-15-58 3 30 2 62-13 84 18-3 28-12 28-26Z"
        />
        <g fill="#4a2436">
          <path d="M68 214c0-9 28-9 29 2 1 15-3 18-15 18s-15-6-14-20ZM132 214c0-9-28-9-29 2-1 15 3 18 15 18s15-6 14-20Z" />
        </g>
        <path
          fill={`url(#${id}-scarf)`}
          d="M62 122c20 18 56 18 76 0 9 8 7 20-1 25-20 13-54 13-74 0-8-5-10-17-1-25Z"
        />
        <path fill="#3730a3" d="M112 148c9-2 16-5 22-9 5 14 8 28 7 40l-10-5-9 7c0-12-4-23-10-33Z" />
        <path
          fill={`url(#${id}-fur)`}
          d="M50 68C42 38 46 14 56 8c17 8 32 24 38 40zM150 68c8-30 4-54-6-60-17 8-32 24-38 40z"
        />
        <path
          fill="#4a2436"
          d="M56 54c-4-17-3-29 2-35 10 6 18 15 23 25zM144 54c4-17 3-29-2-35-10 6-18 15-23 25z"
        />
        <path
          fill={`url(#${id}-fur)`}
          d="M100 36c36-2 60 20 62 48 1 18-16 31-32 42-12 9-22 15-30 15s-18-6-30-15c-16-11-33-24-32-42 2-28 26-50 62-48Z"
        />
        <path
          fill={`url(#${id}-cream)`}
          d="M38 84c0-3 1-6 1-6 20-4 40 4 49 20 4 8 8 12 12 12s8-4 12-12c9-16 29-24 49-20 0 0 1 3 1 6 0 18-16 31-32 42-12 9-22 15-30 15s-18-6-30-15c-16-11-32-24-32-42Z"
        />
        <path
          fill="#ffd9a3"
          opacity="0.55"
          d="M74 48c12-7 28-9 42-6-14 2-26 6-36 14-6 5-13-3-6-8Z"
        />
        <g fill="#ff8f7a" opacity="0.55">
          <ellipse cx="61" cy="106" rx="8" ry="5" />
          <ellipse cx="139" cy="106" rx="8" ry="5" />
        </g>
        <path fill="#3a1b30" d="M90 113c3-5 17-5 20 0 2 5-6 11-10 11s-12-6-10-11Z" />
        <path
          fill="none"
          stroke="#3a1b30"
          strokeWidth="2.8"
          strokeLinecap="round"
          d="M100 124v4M91 128c3 4 7 4 9 0 2 4 6 4 9 0"
        />
        <ellipse cx="97" cy="114" rx="3" ry="1.700" fill="#fff" opacity="0.7" />
      </Layer>{" "}
      <Eyes x={100} y={88} gap={25} size={6} />
    </Figure>
  );
}

export function BalloonSubject() {
  const id = useSvgId();
  return (
    <Figure move="sway">
      <Layer>
        <defs>
          <radialGradient id={`${id}-shade`} cx="0.34" cy="0.26" r="0.85">
            <stop stopColor="#fff" stopOpacity="0.6" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.62" stopColor="#8a1e5c" stopOpacity="0" />
            <stop offset="1" stopColor="#8a1e5c" stopOpacity="0.5" />
          </radialGradient>
          <linearGradient id={`${id}-wood`}>
            <stop stopColor="#e9ad6c" />
            <stop offset="1" stopColor="#a8643a" />
          </linearGradient>
        </defs>
        <path
          fill="none"
          stroke="#7a4a3a"
          strokeWidth="2.4"
          d="M82 172l3 32M118 172l-3 32M94 174v30M106 174v30"
        />
        <path
          fill="#ff6f61"
          d="M100 6c47 0 74 35 74 74 0 40-36 66-53 92H79C62 146 26 120 26 80 26 41 53 6 100 6Z"
        />
        <path
          fill="#ffc64f"
          d="M100 6c42 16 52 48 52 76 0 36-22 64-35 90H83C70 146 48 118 48 82c0-28 10-60 52-76Z"
        />
        <path
          fill="#fff5e2"
          d="M100 6c20 20 28 48 28 76 0 36-12 62-20 90H92c-8-28-20-54-20-90 0-28 8-56 28-76Z"
        />
        <path
          fill={`url(#${id}-shade)`}
          d="M100 6c47 0 74 35 74 74 0 40-36 66-53 92H79C62 146 26 120 26 80 26 41 53 6 100 6Z"
        />
        <path fill="#c93f56" d="M78 168c14 5 30 5 44 0l-4 13c-11 4-25 4-36 0z" />
        <path
          fill="none"
          stroke="#251a3d"
          strokeWidth="3.200"
          strokeLinecap="round"
          d="M92 97c4 7 12 7 16 0"
        />
        <g fill="#ff8a7a" opacity="0.6">
          <circle cx="80" cy="97" r="5" />
          <circle cx="120" cy="97" r="5" />
        </g>
        <path fill={`url(#${id}-wood)`} d="M79 205h42l-3 24c-1 5-4 7-8 7H90c-4 0-7-2-8-7z" />
        <path
          fill="none"
          stroke="#83482b"
          strokeWidth="2"
          opacity="0.6"
          d="M81 215h38M82 225h36M90 207v27M100 207v28M110 207v27"
        />
        <rect x="75" y="200" width="50" height="9" rx="4.500" fill="#7a4230" />
        <g fill="#ffc64f">
          <path d="M74 207c6 0 7 12 4 15s-9 1-9-4 1-11 5-11ZM126 207c-6 0-7 12-4 15s9 1 9-4-1-11-5-11Z" />
        </g>
      </Layer>{" "}
      <Eyes x={100} y={84} gap={14} size={5} />
    </Figure>
  );
}

const STARS = [
  [28, 40, 2],
  [66, 88, 1.4],
  [108, 30, 1.6],
  [150, 66, 2.2],
  [228, 120, 1.6],
  [40, 148, 1.8],
  [92, 180, 1.3],
  [176, 168, 1.5],
  [236, 30, 1.5],
  [18, 210, 1.5],
  [216, 206, 2],
] as const;

export function SpaceScene() {
  return (
    <Scene>
      <g fill="#fff">
        {STARS.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} opacity="0.85" />
        ))}
      </g>
      <g transform="rotate(-18 208 72)">
        <circle cx="208" cy="72" r="24" fill="#ffb86b" />
        <path fill="#ff8a72" d="M186 82c12 6 32 6 44 0-5 9-13 14-22 14s-17-5-22-14Z" />
        <ellipse
          cx="208"
          cy="74"
          rx="40"
          ry="8"
          fill="none"
          stroke="#ffe3b8"
          strokeWidth="4"
          opacity="0.85"
        />
        <path fill="#ffb86b" d="M184 72a24 24 0 0 1 48 0z" />
      </g>
      <path
        fill="#8d6cf0"
        opacity="0.55"
        d="M0 250c20-26 52-22 62-4 14-26 54-26 66 0 16-20 48-18 58 6 18-20 56-16 74 8v60H0z"
      />
      <path
        fill="#b79bff"
        opacity="0.7"
        d="M0 284c18-20 44-16 54 0 16-20 48-18 60 2 14-18 46-18 58 0 18-18 60-16 88 6v28H0z"
      />
    </Scene>
  );
}

export function ForestScene() {
  return (
    <Scene>
      <circle cx="196" cy="74" r="34" fill="#fff3c4" opacity="0.9" />
      <circle cx="196" cy="74" r="56" fill="#fff3c4" opacity="0.18" />
      <path fill="#6fc7a4" d="M0 170c50-40 90-30 130-6s90 14 130-16v172H0z" />
      <path
        fill="#2f9479"
        d="M26 240l22-76 22 76zM62 250l17-58 17 58zM186 246l21-78 21 78zM222 256l18-64 18 64zM-8 250L8 196l16 54z"
      />
      <path fill="#1f7565" d="M0 236c60-30 110-16 150-4s80 6 110-8v96H0z" />
      <path fill="#155a52" d="M0 282c70-22 170-22 260 0v38H0z" />
      <g fill="#ffb454">
        <path d="M46 92c12-8 20-2 20-2s-4 12-20 2ZM112 46c2-13 12-14 12-14s2 12-12 14ZM232 148c-12-6-12-15-12-15s12 2 12 15Z" />
      </g>
    </Scene>
  );
}

export function SkyScene() {
  return (
    <Scene>
      <g fill="#fff">
        <path
          opacity="0.9"
          d="M14 96c2-14 20-16 26-6 8-14 32-10 32 8 14 0 16 16 4 18H18c-14-2-16-18-4-20Z"
        />
        <path
          opacity="0.75"
          d="M178 62c2-11 16-13 21-5 7-11 26-8 26 7 11 0 13 13 3 14h-47c-11-1-13-14-3-16Z"
        />
        <path
          opacity="0.65"
          d="M196 172c2-11 16-13 21-5 7-11 26-8 26 7 11 0 13 13 3 14h-47c-11-1-13-14-3-16Z"
        />
      </g>
      <path fill="#8fa8ea" opacity="0.75" d="M0 246l44-50 34 36 44-60 46 62 32-34 60 58v62H0z" />
      <path fill="#fff" opacity="0.8" d="M122 172l17 23-10 5-8-6-9 8-7-6z" />
      <path fill="#6d7fd6" d="M0 276c44-34 84-26 124-8s90 12 136-14v66H0z" />
      <path fill="#4f5cba" d="M0 300c80-22 170-20 260-4v24H0z" />
    </Scene>
  );
}
