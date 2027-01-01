/**
 * The walk, worked out from the feet up: each foot is put where a foot on the moving ground
 * has to be, and the knee and hip angles follow from that. So the feet cannot slide.
 * Units are drawing units; the man is about 200 tall and walks to the right.
 */

/** Length of one full cycle (two steps) and how long it takes at normal speed. */
export const STRIDE = 148;
export const CYCLE_S = 1.14;

export const THIGH = 50;
export const SHIN = 48;
/** Ankle above the sole, heel behind it, ball of the foot in front of it. */
export const ANKLE = 9;
const HEEL = 8;
const BALL = 13;

const STANCE = 0.6;
const SAMPLES = 32;
const DEG = 180 / Math.PI;

const ease = (t: number) => t * t * (3 - 2 * t);
const ramp = (t: number, from: number, to: number) =>
  ease(Math.min(1, Math.max(0, (t - from) / (to - from))));
const wave = (p: number, shift = 0) => Math.cos((p - shift) * Math.PI * 2);

/** Height of the hips: highest when one leg stands straight, lowest with both feet down. */
export const hipHeight = (p: number) => 101.2 + 2.6 * Math.cos((p - 0.32) * Math.PI * 4);

interface Foot {
  x: number;
  y: number;
  /** Toes up is positive, in radians. */
  pitch: number;
}

/** Ankle of a foot that touches the ground with its heel or the ball, at stance time `p`. */
function planted(p: number): Foot {
  const flatX = STRIDE * (STANCE / 2 - p) + 3;
  const pitch = ((1 - ramp(p, 0, 0.11)) * 20 - ramp(p, 0.33, STANCE + 0.06) * 62) / DEG;
  const pivot = pitch > 0 ? -HEEL : BALL;
  // The ankle turns around whichever point is on the ground.
  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  return {
    x: flatX + pivot + (-pivot * cos - ANKLE * sin),
    y: -pivot * sin + ANKLE * cos,
    pitch,
  };
}

function foot(p: number): Foot {
  if (p <= STANCE) return planted(p);
  const t = (p - STANCE) / (1 - STANCE);
  const span = 1 - STANCE;
  const from = planted(STANCE);
  const to = planted(0);
  const before = planted(STANCE - 0.01);
  const after = planted(0.01);
  // Leaves and meets the ground at the ground's own speed.
  const hermite = (a: number, slopeA: number, b: number, slopeB: number) =>
    a * (1 + 2 * t) * (1 - t) ** 2 +
    slopeA * span * t * (1 - t) ** 2 +
    b * t * t * (3 - 2 * t) +
    slopeB * span * t * t * (t - 1);
  return {
    x: hermite(from.x, (from.x - before.x) * 100, to.x, (after.x - to.x) * 100),
    y:
      hermite(from.y, (from.y - before.y) * 100, to.y, (after.y - to.y) * 100) +
      5 * Math.sin(Math.PI * t) ** 2,
    pitch: hermite(from.pitch, -2.4, to.pitch, 0),
  };
}

export interface LegPose {
  thigh: number;
  knee: number;
  foot: number;
}

/** Joint angles in CSS degrees, each relative to the part above it. */
export function legPose(p: number): LegPose {
  const ankle = foot(p);
  const dx = ankle.x;
  const dy = hipHeight(p) - ankle.y;
  const reach = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.3);
  const toAnkle = Math.atan2(dx, dy);
  const bend = Math.acos((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach));
  const flex = Math.PI - Math.acos((THIGH ** 2 + SHIN ** 2 - reach ** 2) / (2 * THIGH * SHIN));
  const thigh = toAnkle + bend;
  const shin = thigh - flex;
  return { thigh: -thigh * DEG, knee: flex * DEG, foot: -(ankle.pitch - shin) * DEG };
}

function keyframes(name: string, pose: (p: number) => string): string {
  let css = `@keyframes mxac-walking-man-${name} {\n`;
  for (let i = 0; i <= SAMPLES; i += 1) {
    css += `${Number(((i / SAMPLES) * 100).toFixed(3))}% { transform: ${pose((i % SAMPLES) / SAMPLES)}; }\n`;
  }
  return `${css}}\n`;
}

const turn = (degrees: number) => `rotate(${degrees.toFixed(2)}deg)`;

/** `p` 0 is the moment the near foot lands. The far limbs run half a cycle behind. */
export const GAIT_CSS = [
  keyframes(
    "bob",
    (p) =>
      `translateY(calc(var(--mxac-walking-man-u) * ${(hipHeight(0.32) - hipHeight(p)).toFixed(2)}))`,
  ),
  keyframes("thigh", (p) => turn(legPose(p).thigh)),
  keyframes("knee", (p) => turn(legPose(p).knee)),
  keyframes("foot", (p) => turn(legPose(p).foot)),
  // The coat hangs over the thigh and follows it part of the way, a moment late.
  keyframes("skirt", (p) => turn(legPose((p + 0.97) % 1).thigh * 0.5 + 3)),
  keyframes("torso", (p) => turn(2.6 + 1.1 * Math.cos((p - 0.08) * Math.PI * 4))),
  keyframes("head", (p) => turn(-1.8 - 1.5 * Math.cos((p - 0.16) * Math.PI * 4))),
  // Arms swing against the legs; the elbow closes on the way forward.
  keyframes("arm", (p) => turn(4 + 25 * wave(p, 0.03))),
  keyframes("elbow", (p) => turn(-22 + 15 * wave(p, 0.1))),
  keyframes("bag", (p) => turn(-2 + 3.4 * Math.cos((p - 0.24) * Math.PI * 4))),
  keyframes("scarf", (p) => turn(7 * Math.sin(p * Math.PI * 4) + 4 * wave(p, 0.2))),
  keyframes("scarf-end", (p) => turn(-4 + 17 * Math.sin((p - 0.13) * Math.PI * 4))),
].join("");
