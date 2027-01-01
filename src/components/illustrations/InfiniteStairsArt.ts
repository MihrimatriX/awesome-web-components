// Drawing units: x = 0 is the middle of the picture, y = 0 the floor, up is negative.
const STEP_W = 66;
const STEP_H = 43;
const DEPTH_X = 46;
const DEPTH_Y = 25;
/** The stairs repeat after this many steps, because of the niches below them. */
const REPEAT = 4;
const TREAD_Y = -134;
const BEAT_S = 0.94;
const BALL = 46;
export const SCENE_W = 1320;
export const SCENE_H = 540;

/** Share of a beat the ball spends on the step, riding along with it. */
const CONTACT = 0.27;
const SAMPLES = 36;

export const u = (value: number) =>
  `calc(var(--mxac-infinite-stairs-u) * ${Number(value.toFixed(2))})`;
const n = (value: number) => Number(value.toFixed(3));

/**
 * The stairs slide one step down per beat. On the step the ball travels with them; in the air
 * it covers the step it has lost, so it stays in the window and the loop closes exactly.
 */
function ballFrames(): { ball: string; squash: string; shadow: string; ring: string } {
  let ball = "";
  let squash = "";
  let shadow = "";
  let ring = "";
  for (let i = 0; i <= SAMPLES; i += 1) {
    const t = i / SAMPLES;
    const at = `${n(t * 100)}%`;
    const air = Math.max(0, (t - CONTACT) / (1 - CONTACT));
    const hop = 4 * air * (1 - air);
    const x = STEP_W * (air - t);
    const y = STEP_H * (t - air);
    ball += `${at} { transform: translate(${u(x)}, calc(${u(y)} - ${u(96 * hop)} * var(--mxac-infinite-stairs-bounce))); }\n`;

    const pressed = t < CONTACT ? Math.sin((t / CONTACT) * Math.PI) ** 0.8 : 0;
    const fast = Math.abs(1 - 2 * air);
    const tall = 1 + 0.15 * fast ** 1.5 - 0.44 * pressed;
    const lean = t < CONTACT ? 0 : 13 * Math.sin(air * Math.PI * 2);
    squash += `${at} { transform: rotate(${n(lean)}deg) scale(${n(tall ** -0.75)}, ${n(tall)}); }\n`;

    // The shadow climbs to the next step while the ball is highest and the shadow palest.
    const climbed = air > 0.5 ? STEP_H : 0;
    shadow += `${at} { opacity: ${n(0.55 - 0.47 * hop)}; transform: translate(${u(x)}, ${u(STEP_H * t - climbed)}) scale(${n(1 - 0.5 * hop)}); }\n`;
    const spread = Math.min(1, t / 0.62);
    ring += `${at} { opacity: ${n(0.75 * (1 - spread) ** 1.3)}; transform: translate(${u(-STEP_W * t)}, ${u(STEP_H * t)}) scale(${n(0.35 + 0.85 * (1 - (1 - spread) ** 2.2))}); }\n`;
  }
  return { ball, squash, shadow, ring };
}

const frames = ballFrames();

const FIRST_STEP = -13;
const LAST_STEP = 16;
/** Left end of a tread, its near edge. */
const stepX = (step: number) => step * STEP_W - STEP_W / 2;
const stepY = (step: number) => TREAD_Y - step * STEP_H;

const STEPS = Array.from({ length: LAST_STEP - FIRST_STEP + 1 }, (_, i) => FIRST_STEP + i);
export const TREADS = STEPS.map(
  (k) => `M${stepX(k)} ${stepY(k)}h${STEP_W}l${-DEPTH_X} ${-DEPTH_Y}h${-STEP_W}z`,
).join("");
export const RISERS = STEPS.map(
  (k) => `M${stepX(k)} ${stepY(k)}v${STEP_H}l${-DEPTH_X} ${-DEPTH_Y}v${-STEP_H}z`,
).join("");
export const SIDE = `M${stepX(FIRST_STEP)} 700${STEPS.map((k) => `V${stepY(k)}h${STEP_W}`).join("")}V700Z`;
export const NOSING = STEPS.map((k) => `M${stepX(k)} ${stepY(k) + 2.5}h${STEP_W}`).join("");

const arch = (x: number, y: number, width: number, height: number) => {
  const r = width / 2;
  return `M${n(x - r)} ${n(y)}V${n(y - height + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${n(y - height + r)}V${n(y)}Z`;
};

/** Little arches in the side of the stairs; every set of four steps looks the same. */
function niches(lit: boolean): string {
  let path = "";
  for (let turn = -4; turn <= 4; turn += 1) {
    for (let floor = 0; floor < 5; floor += 1) {
      for (let column = 0; column < 2; column += 1) {
        const warm = (floor * 2 + column) % 3 === 1;
        if (warm !== lit) continue;
        const step = turn * REPEAT + column * 2;
        const x = stepX(step) + STEP_W;
        const y = stepY(step) + 128 + floor * 112;
        if (y > -20 + REPEAT * STEP_H || x < -760 || x > 1040 || y < -560) continue;
        path += arch(x, y, 38, 70);
      }
    }
  }
  return path;
}
export const NICHES = niches(false);
export const LIT_NICHES = niches(true);

/** A second flight far behind, climbing the other way. */
const FAR_W = 34;
const FAR_H = 22;
const FAR_REPEAT = 4;
const farY = (step: number) => -72 + step * FAR_H;
export const FAR = (() => {
  let path = "M-760 700";
  for (let k = -24; k <= 24; k += 1) path += `V${n(farY(k))}h${FAR_W}`;
  return `${path}V700Z`;
})();

export const FAR_NICHES = (() => {
  let path = "";
  for (let turn = -6; turn <= 3; turn += 1) {
    for (let floor = 0; floor < 9; floor += 1) {
      const step = turn * FAR_REPEAT + (floor % 2) * 2;
      path += arch(-760 + (step + 24.5) * FAR_W, farY(step) + 62 + floor * 58, 17, 32);
    }
  }
  return path;
})();

export interface Opening {
  x: number;
  width: number;
  height: number;
}

const GAP = 34;
/** The large window with smaller ones on both sides, from the middle outwards. */
const ARCADE: readonly Opening[] = (() => {
  const list: Opening[] = [{ x: 0, width: 268, height: 412 }];
  let edge = 134;
  for (const [width, height] of [
    [180, 304],
    [128, 222],
    [92, 160],
  ] as const) {
    const x = edge + GAP + width / 2;
    list.push({ x: -x, width, height }, { x, width, height });
    edge = x + width / 2;
  }
  return list;
})();
/** One wall per width: a box shows as many openings as fit whole, never a cut one. */
export const ARCADES = [
  { name: "three", openings: ARCADE.slice(0, 3) },
  { name: "five", openings: ARCADE.slice(0, 5) },
  { name: "seven", openings: ARCADE },
] as const;
export const TALL: readonly Opening[] = [{ x: 0, width: 276, height: 528 }];

export const WALL_BOX = "M-2400 -1600H2400V800H-2400Z";
export const holes = (openings: readonly Opening[], dx = 0, dy = 0) =>
  openings.map(({ x, width, height }) => arch(x + dx, dy, width, height)).join("");

/** Light falling through the openings onto the floor. */
export const floorLight = (openings: readonly Opening[]) =>
  openings
    .map(({ x, width }) => {
      const r = width / 2;
      return `M${x - r} 7H${x + r}L${n((x + r) * 1.16 - 34)} 200H${n((x - r) * 1.16 - 34)}Z`;
    })
    .join("");

export const styles = {
  id: "infinite-stairs",
  css: `
.mxac-root .mxac-infinite-stairs {
  /* One drawing unit. The arcade is 760 units wide with three openings. */
  --mxac-infinite-stairs-u: min(calc(100cqh / 480), calc(100cqw / 756));
  --mxac-infinite-stairs-floor: 424;
  --mxac-infinite-stairs-rise: 0;
  --mxac-infinite-stairs-stair-mid: color-mix(in oklab, var(--mxac-infinite-stairs-stair) 74%, var(--mxac-infinite-stairs-ball));
  --mxac-infinite-stairs-stair-dark: color-mix(in oklab, var(--mxac-infinite-stairs-stair) 40%, var(--mxac-infinite-stairs-sky));
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-infinite-stairs-wall);
}

.mxac-root :is(.mxac-infinite-stairs-five, .mxac-infinite-stairs-seven, .mxac-infinite-stairs-tall) {
  display: none;
}

@container (min-aspect-ratio: 2.18) {
  .mxac-root .mxac-infinite-stairs-five { display: inline; }
  .mxac-root .mxac-infinite-stairs-three { display: none; }
}

@container (min-aspect-ratio: 2.72) {
  .mxac-root .mxac-infinite-stairs-seven { display: inline; }
  .mxac-root .mxac-infinite-stairs-five { display: none; }
}

@container (max-aspect-ratio: 1) {
  .mxac-root .mxac-infinite-stairs {
    --mxac-infinite-stairs-u: min(calc(100cqh / 612), calc(100cqw / 322));
    --mxac-infinite-stairs-floor: 544;
    --mxac-infinite-stairs-rise: -56;
  }
  .mxac-root .mxac-infinite-stairs-tall { display: inline; }
  .mxac-root .mxac-infinite-stairs-three { display: none; }
}

/* The point x = 0, y = 0 of the drawing: the middle of the box, on the floor. */
.mxac-root .mxac-infinite-stairs-origin {
  position: absolute;
  top: calc(50% + var(--mxac-infinite-stairs-u) * (var(--mxac-infinite-stairs-floor) - var(--mxac-infinite-stairs-half)));
  left: 50%;
  --mxac-infinite-stairs-half: 240;
}

@container (max-aspect-ratio: 1) {
  .mxac-root .mxac-infinite-stairs-origin { --mxac-infinite-stairs-half: 306; }
}

.mxac-root .mxac-infinite-stairs-scene {
  position: absolute;
  bottom: 0;
  left: ${u(-SCENE_W / 2)};
  width: ${u(SCENE_W)};
  height: ${u(SCENE_H)};
  overflow: hidden;
  background: linear-gradient(
    color-mix(in oklab, var(--mxac-infinite-stairs-sky), #000 22%),
    var(--mxac-infinite-stairs-sky) 45%,
    color-mix(in oklab, var(--mxac-infinite-stairs-sky), var(--mxac-infinite-stairs-wall) 62%)
  );
}

.mxac-root .mxac-infinite-stairs-sun {
  position: absolute;
  top: ${u(SCENE_H - 372)};
  left: ${u(SCENE_W / 2 - 92)};
  width: ${u(196)};
  height: ${u(196)};
  border-radius: 50%;
  background: var(--mxac-infinite-stairs-sun);
  box-shadow:
    0 0 0 ${u(26)} color-mix(in srgb, var(--mxac-infinite-stairs-stair) 13%, transparent),
    0 0 0 ${u(62)} color-mix(in srgb, var(--mxac-infinite-stairs-stair) 8%, transparent);
  transform: translateY(calc(var(--mxac-infinite-stairs-u) * var(--mxac-infinite-stairs-rise)));
  animation: mxac-infinite-stairs-sun ${BEAT_S * 8}s ease-in-out infinite alternate;
}

/* Everything that scrolls is one picture moved as a whole. */
.mxac-root .mxac-infinite-stairs-layer {
  position: absolute;
  top: ${u(SCENE_H)};
  left: ${u(SCENE_W / 2)};
  width: 0;
  height: 0;
  will-change: transform;
}

.mxac-root .mxac-infinite-stairs-layer svg {
  position: absolute;
  display: block;
  overflow: visible;
}

.mxac-root .mxac-infinite-stairs-clouds {
  animation: mxac-infinite-stairs-clouds ${BEAT_S * 56}s linear infinite;
}

.mxac-root .mxac-infinite-stairs-far {
  animation: mxac-infinite-stairs-far ${BEAT_S * 3 * FAR_REPEAT}s linear infinite;
}

.mxac-root .mxac-infinite-stairs-near {
  animation: mxac-infinite-stairs-near ${BEAT_S * REPEAT}s linear infinite;
}

/* Everything starts in the middle of a jump, which also makes the best still picture. */
.mxac-root .mxac-infinite-stairs-scene :is(.mxac-infinite-stairs-layer, .mxac-infinite-stairs-spot *) {
  animation-delay: ${(BEAT_S * -0.56).toFixed(3)}s;
}

/* The spot where the ball meets the step at the start of a beat. */
.mxac-root .mxac-infinite-stairs-spot {
  position: absolute;
  top: calc(${u(SCENE_H + TREAD_Y - DEPTH_Y / 2)} + var(--mxac-infinite-stairs-u) * var(--mxac-infinite-stairs-rise));
  left: ${u(SCENE_W / 2 - DEPTH_X / 2)};
}

.mxac-root .mxac-infinite-stairs-shadow,
.mxac-root .mxac-infinite-stairs-ring {
  position: absolute;
  top: ${u(-7)};
  left: ${u(-23)};
  width: ${u(46)};
  height: ${u(14)};
  border-radius: 50%;
}

.mxac-root .mxac-infinite-stairs-shadow {
  background: var(--mxac-infinite-stairs-sky);
  animation: mxac-infinite-stairs-shadow ${BEAT_S}s linear infinite;
}

.mxac-root .mxac-infinite-stairs-ring {
  border: ${u(2.6)} solid var(--mxac-infinite-stairs-ball);
  animation: mxac-infinite-stairs-ring ${BEAT_S}s linear infinite;
}

.mxac-root .mxac-infinite-stairs-hop {
  position: absolute;
  bottom: 0;
  left: ${u(-BALL / 2)};
  width: ${u(BALL)};
  height: ${u(BALL)};
  will-change: transform;
  animation: mxac-infinite-stairs-ball ${BEAT_S}s linear infinite;
}

.mxac-root .mxac-infinite-stairs-ball {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 50%;
  background: var(--mxac-infinite-stairs-ball);
  box-shadow: inset ${u(-5)} ${u(-6)} 0 color-mix(in oklab, var(--mxac-infinite-stairs-ball), var(--mxac-infinite-stairs-sky) 38%);
  transform-origin: 50% 100%;
  will-change: transform;
  animation: mxac-infinite-stairs-squash ${BEAT_S}s linear infinite;
}

.mxac-root .mxac-infinite-stairs-ball::after {
  content: "";
  position: absolute;
  top: 15%;
  left: 20%;
  width: 30%;
  height: 22%;
  border-radius: 50%;
  background: var(--mxac-infinite-stairs-stair);
  opacity: 0.9;
  transform: rotate(-32deg);
}

.mxac-root .mxac-infinite-stairs-wall {
  position: absolute;
  top: ${u(-1600)};
  left: ${u(-2400)};
  display: block;
  width: ${u(4800)};
  height: ${u(2400)};
}

/* Lamp light on the wall, from above. */
.mxac-root .mxac-infinite-stairs-light {
  position: absolute;
  inset: 0;
  background: radial-gradient(70cqw 90cqh at 50% 8%, rgb(255 236 200 / 0.22), transparent 70%);
  pointer-events: none;
}

@keyframes mxac-infinite-stairs-near {
  to { transform: translate(${u(-STEP_W * REPEAT)}, ${u(STEP_H * REPEAT)}); }
}

@keyframes mxac-infinite-stairs-far {
  to { transform: translate(${u(FAR_W * FAR_REPEAT)}, ${u(FAR_H * FAR_REPEAT)}); }
}

@keyframes mxac-infinite-stairs-clouds {
  to { transform: translateX(${u(-SCENE_W)}); }
}

@keyframes mxac-infinite-stairs-sun {
  from { scale: 0.975; }
  to { scale: 1.025; }
}

@keyframes mxac-infinite-stairs-ball {
${frames.ball}}

@keyframes mxac-infinite-stairs-squash {
${frames.squash}}

@keyframes mxac-infinite-stairs-shadow {
${frames.shadow}}

@keyframes mxac-infinite-stairs-ring {
${frames.ring}}
`,
};
