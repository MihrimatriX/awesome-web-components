import { seededRandom } from "../core/utils";
import { CYCLE_S, GAIT_CSS, STRIDE } from "./WalkingManGait";
import { STREET, type Tile } from "./WalkingManStreet";

const V = "--mxac-walking-man";
const u = (value: number) => `calc(var(${V}-u) * ${value})`;

/** A strip that repeats sideways. `pace` 1 moves exactly with the ground under his feet. */
function strip(name: string, tile: Tile, pace: number, bottom: number, scale = 1): string {
  const width = tile.width * scale;
  return `
.mxac-root .mxac-walking-man-${name} {
  bottom: calc(var(${V}-ground) + ${u(bottom)});
  width: calc(100% + ${u(width)});
  height: ${u(tile.height * scale)};
  animation: mxac-walking-man-${name} ${((width / (STRIDE * pace)) * CYCLE_S).toFixed(3)}s linear infinite;
}
@keyframes mxac-walking-man-${name} {
  to { transform: translateX(${u(-width)}); }
}
`;
}

const picture = (name: string, tile: Tile, scale = 1) => `
.mxac-root .mxac-walking-man-${name} {
  background: ${tile.url} 0 100% / ${u(tile.width * scale)} 100% repeat-x;
}
`;

/** Seconds one day lasts at the normal rate; other lengths change the playback rate. */
export const DAY_S = 48;

const HOUSE_SCALE = 1.28;

const stars = (() => {
  const random = seededRandom(23);
  const dot = (size: number, color: string) =>
    `radial-gradient(circle at ${Math.round(random() * 100)}% ${Math.round(random() * 74)}%, ${color} 0 ${size}px, transparent ${size + 0.6}px)`;
  return Array.from({ length: 34 }, (_, i) =>
    dot(i % 6 ? 0.6 : 1.2, i % 4 ? "#dfe6ff" : "#ffe9c4"),
  ).join(", ");
})();

/** An arc across the sky between two moments of the day, starting and ending behind the street. */
function skyArc(name: string, from: number, to: number): string {
  let css = `@keyframes mxac-walking-man-day-${name} {\n`;
  const at = (percent: number, t: number) => {
    const x = 6 + t * 88;
    const y = 100 - 86 * Math.sin(t * Math.PI) ** 0.62;
    return `${percent.toFixed(2)}% { transform: translate(${x.toFixed(1)}cqw, ${y.toFixed(1)}cqh); }\n`;
  };
  css += at(0, 0);
  for (let i = 0; i <= 12; i += 1) css += at(from + ((to - from) * i) / 12, i / 12);
  css += at(100, 1);
  return `${css}}\n`;
}

/** Brightness, saturation and warmth of the light at dawn, sunset and night. */
function tone(name: string, dawn: number[], dusk: number[], night: number[]): string {
  const light = ([brightness, saturation, warmth]: number[]) =>
    `{ filter: brightness(${brightness}) saturate(${saturation}) sepia(${warmth}); }`;
  return `@keyframes mxac-walking-man-day-${name} {
  0%, 100% ${light(dawn)}
  16%, 34% ${light([1, 1, 0])}
  49% ${light(dusk)}
  66%, 84% ${light(night)}
}`;
}

const sky = (from: string, middle: string, to: string) =>
  `linear-gradient(${from}, ${middle} 48%, ${to} 82%)`;

/** The four moments of the day, as shares of the loop: dawn 0, noon 0.25, sunset 0.5, night 0.75. */
export const MOMENTS = { dawn: 0.02, day: 0.25, dusk: 0.49, night: 0.76 } as const;

export const walkingManStyles = {
  id: "walking-man",
  css: `
.mxac-root .mxac-walking-man {
  /* One drawing unit: the man is 200 tall. */
  ${V}-u: min(calc(100cqh / 322), calc(100cqw / 232));
  ${V}-ground: calc(${u(54)} + (100cqh - ${u(322)}) * 0.3);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #16204a;
}

.mxac-root .mxac-walking-man-fill,
.mxac-root .mxac-walking-man-strip {
  position: absolute;
  left: 0;
}

.mxac-root .mxac-walking-man-fill {
  top: 0;
  width: 100%;
  height: 100%;
}

.mxac-root .mxac-walking-man-strip {
  will-change: transform;
}

/* The day runs on its own clock. A fixed time of day is the same clock, held at one moment. */
.mxac-root .mxac-walking-man-day {
  animation-duration: ${DAY_S}s;
  animation-delay: calc(${-DAY_S}s * var(${V}-moment));
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.mxac-root .mxac-walking-man[data-mxac-walking-man-fixed] .mxac-walking-man-day {
  animation-play-state: paused;
}

.mxac-root .mxac-walking-man-night-sky { background: ${stars}, ${sky("#0c1334", "#1e2a5e", "#46508c")}; }
.mxac-root .mxac-walking-man-day-sky { background: ${sky("#57a9dd", "#9fd3ea", "#e6f3ec")}; }
.mxac-root .mxac-walking-man-dawn-sky { background: ${sky("#6f86c4", "#e3a9b6", "#ffd9ae")}; }
.mxac-root .mxac-walking-man-dusk-sky { background: ${sky("#4b4a8f", "#dd6f74", "#ffbe6b")}; }

.mxac-root :is(.mxac-walking-man-sun, .mxac-walking-man-moon) {
  position: absolute;
  top: ${u(-23)};
  left: ${u(-23)};
  width: ${u(46)};
  height: ${u(46)};
  border-radius: 50%;
}

.mxac-root .mxac-walking-man-sun {
  background: #fff1c4;
  box-shadow: 0 0 ${u(26)} ${u(8)} rgb(255 214 130 / 0.75);
  animation-name: mxac-walking-man-day-sun;
}

.mxac-root .mxac-walking-man-moon {
  top: ${u(-16)};
  left: ${u(-16)};
  width: ${u(32)};
  height: ${u(32)};
  background: radial-gradient(circle at 64% 34%, #d3dcf2 0 12%, transparent 13%), radial-gradient(circle at 36% 62%, #d3dcf2 0 9%, transparent 10%), #f4f6ff;
  box-shadow: 0 0 ${u(22)} ${u(5)} rgb(190 205 255 / 0.4);
  animation-name: mxac-walking-man-day-moon;
}

.mxac-root .mxac-walking-man-dark { animation-name: mxac-walking-man-day-dark; }
.mxac-root .mxac-walking-man-noon { animation-name: mxac-walking-man-day-noon; }
.mxac-root .mxac-walking-man-dawn { animation-name: mxac-walking-man-day-dawn; }
.mxac-root .mxac-walking-man-dusk { animation-name: mxac-walking-man-day-dusk; }
.mxac-root .mxac-walking-man-street-tone { animation-name: mxac-walking-man-day-street; }
.mxac-root .mxac-walking-man-man-tone { animation-name: mxac-walking-man-day-man; }
.mxac-root .mxac-walking-man-lit { animation-name: mxac-walking-man-day-lit; }
.mxac-root .mxac-walking-man-glow { animation-name: mxac-walking-man-day-glow; }

${strip("skyline", STREET.city.day, 0.1, 12, 1.2)}
${strip("houses", STREET.facade, 0.5, 14, HOUSE_SCALE)}
${strip("posts", STREET.posts, 1, 2)}
${strip("lamps", STREET.lampLight, 1, 2)}
${strip("pavement", STREET.pavement, 1, -19)}
${strip("road", STREET.road, 1.14, -58)}
${picture("night-city", STREET.city.night, 1.2)}
${picture("day-city", STREET.city.day, 1.2)}
${picture("dawn-city", STREET.city.dawn, 1.2)}
${picture("dusk-city", STREET.city.dusk, 1.2)}
${picture("facade", STREET.facade, HOUSE_SCALE)}
${picture("lights", STREET.lights, HOUSE_SCALE)}
${picture("posts-art", STREET.posts)}
${picture("lamps-art", STREET.lampLight)}
${picture("pavement-art", STREET.pavement)}
${picture("road-art", STREET.road)}

.mxac-root .mxac-walking-man-lamps { pointer-events: none; }

/* Asphalt below the road strip, for tall boxes. */
.mxac-root .mxac-walking-man-asphalt {
  top: auto;
  bottom: 0;
  height: calc(max(0px, var(${V}-ground) - ${u(57)}));
  background: linear-gradient(#4a4d5c, #33364a);
}

.mxac-root .mxac-walking-man-shadow {
  position: absolute;
  bottom: calc(var(${V}-ground) - ${u(5)});
  left: calc(50% - ${u(44)});
  width: ${u(88)};
  height: ${u(11)};
  border-radius: 50%;
  background: radial-gradient(closest-side, rgb(30 20 40 / 0.5), transparent);
}

/* The point on the ground between his feet. */
.mxac-root .mxac-walking-man-figure {
  position: absolute;
  bottom: var(${V}-ground);
  left: 50%;
  width: 0;
  height: 0;
}

.mxac-root .mxac-walking-man-joint {
  position: absolute;
  width: 0;
  height: 0;
  transform-origin: 0 0;
  will-change: transform;
  animation: ${CYCLE_S}s linear infinite;
}

.mxac-root .mxac-walking-man-piece {
  position: absolute;
  top: ${u(-60)};
  left: ${u(-60)};
  display: block;
  width: ${u(120)};
  height: ${u(120)};
  overflow: visible;
}

${[
  "bob",
  "thigh",
  "knee",
  "foot",
  "skirt",
  "torso",
  "head",
  "arm",
  "elbow",
  "bag",
  "scarf",
  "scarf-end",
]
  .map(
    (part) => `.mxac-root .mxac-walking-man-${part} { animation-name: mxac-walking-man-${part}; }`,
  )
  .join("\n")}

.mxac-root .mxac-walking-man-joint.mxac-walking-man-far { animation-delay: ${-CYCLE_S / 2}s; }

${GAIT_CSS}
${skyArc("sun", 1, 56)}
${skyArc("moon", 55, 99)}
/* Gone while another picture covers it fully, or its dark outline shows around the towers. */
@keyframes mxac-walking-man-day-dark {
  0%, 50% { opacity: 0; }
  54%, 98% { opacity: 1; }
  100% { opacity: 0; }
}
@keyframes mxac-walking-man-day-noon {
  0%, 3% { opacity: 0; }
  15%, 50% { opacity: 1; }
  53%, 100% { opacity: 0; }
}
@keyframes mxac-walking-man-day-dawn {
  0%, 5% { opacity: 1; }
  19%, 86% { opacity: 0; }
  98%, 100% { opacity: 1; }
}
@keyframes mxac-walking-man-day-dusk {
  0%, 34% { opacity: 0; }
  47%, 54% { opacity: 1; }
  66%, 100% { opacity: 0; }
}
${tone("street", [0.86, 0.92, 0.14], [0.86, 1.2, 0.18], [0.42, 0.72, 0])}
${tone("man", [0.95, 0.96, 0.1], [0.97, 1.12, 0.1], [0.66, 0.8, 0])}
@keyframes mxac-walking-man-day-lit {
  0%, 45% { opacity: 0; }
  55%, 92% { opacity: 1; }
  99%, 100% { opacity: 0; }
}
@keyframes mxac-walking-man-day-glow {
  0%, 47% { opacity: 0; }
  57%, 90% { opacity: 1; }
  97%, 100% { opacity: 0; }
}
`,
};
