import { clamp, seededRandom } from "../core/utils";

/** The simulation and drawing behind `PixelCube`: six faces of cells that light up and fade. */

type Vec = readonly [number, number, number];

interface Face {
  /** CSS transform that puts the face in place; 1em is the cube's edge. */
  transform: string;
  /** The same placement as axes: towards the face's right, its bottom, and out of the cube. */
  right: Vec;
  down: Vec;
  out: Vec;
}

export const FACES: readonly Face[] = [
  { transform: "translateZ(.5em)", right: [1, 0, 0], down: [0, 1, 0], out: [0, 0, 1] },
  {
    transform: "rotateY(90deg) translateZ(.5em)",
    right: [0, 0, -1],
    down: [0, 1, 0],
    out: [1, 0, 0],
  },
  {
    transform: "rotateY(180deg) translateZ(.5em)",
    right: [-1, 0, 0],
    down: [0, 1, 0],
    out: [0, 0, -1],
  },
  {
    transform: "rotateY(-90deg) translateZ(.5em)",
    right: [0, 0, 1],
    down: [0, 1, 0],
    out: [-1, 0, 0],
  },
  {
    transform: "rotateX(90deg) translateZ(.5em)",
    right: [1, 0, 0],
    down: [0, 0, 1],
    out: [0, -1, 0],
  },
  {
    transform: "rotateX(-90deg) translateZ(.5em)",
    right: [1, 0, 0],
    down: [0, 0, -1],
    out: [0, 1, 0],
  },
];

export interface CubeLook {
  /** Cells along one edge. */
  cells: number;
  /** Share of cells that are lit at any time. */
  litRatio: number;
  color: string;
  accentColor: string;
  cubeColor: string;
}

export const START_YAW = 38;
export const START_PITCH = -24;
const SPIN = 0.2;
const MAX_PITCH = 86;
/** Steps between the waves that run over the cube by themselves. */
const WAVE_EVERY = 560;
const WAVE_SPEED = 0.021;
const WAVE_WIDTH = 0.17;
/** Towards the light, seen from the viewer: above, to the left and in front. */
const LIGHT: Vec = [-0.42, -0.62, 0.66];

interface Wave {
  from: Vec;
  radius: number;
}

interface Painted {
  key: string;
  base: HTMLCanvasElement;
  glows: readonly [HTMLCanvasElement, HTMLCanvasElement];
}

function surface(size: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext("2d")];
}

function paintGlow(color: string, size: number): HTMLCanvasElement {
  const [canvas, ctx] = surface(size);
  if (!ctx) return canvas;
  const half = size / 2;
  const fade = ctx.createRadialGradient(half, half, 0, half, half, half);
  fade.addColorStop(0, "rgba(0,0,0,.75)");
  fade.addColorStop(0.25, "rgba(0,0,0,.38)");
  fade.addColorStop(0.55, "rgba(0,0,0,.1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** A face with every light off. */
function paintBase(color: string, size: number, cells: number): HTMLCanvasElement {
  const [canvas, ctx] = surface(size);
  if (!ctx) return canvas;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  const cell = size / cells;
  const inset = cell * 0.11;
  const side = cell - inset * 2;
  for (let index = 0; index < cells * cells; index += 1) {
    const x = (index % cells) * cell + inset;
    const y = Math.floor(index / cells) * cell + inset;
    ctx.beginPath();
    ctx.roundRect(x, y, side, side, cell * 0.1);
    ctx.fillStyle = "rgba(0,0,0,.38)";
    ctx.fill();
    ctx.lineWidth = Math.max(0.6, cell * 0.035);
    ctx.strokeStyle = "rgba(255,255,255,.085)";
    ctx.stroke();
  }
  return canvas;
}

export class CubeEngine {
  yaw = START_YAW;
  pitch = START_PITCH;
  /** While the user holds the cube it does not move by itself. */
  held = false;
  private yawSpeed = SPIN;
  private pitchSpeed = 0;
  private direction = 1;
  private clock = 0;
  private nextWave = WAVE_EVERY * 0.45;
  private waves: Wave[] = [];
  private readonly random = seededRandom(0x51ce);
  private cells = 0;
  private levels = new Float32Array();
  /** Light of the passing waves, apart from the cells' own so it leaves no haze behind. */
  private flashes = new Float32Array();
  private timers = new Float32Array();
  private accents = new Uint8Array();
  private centers: Vec[] = [];
  private painted: Painted | null = null;
  /** Mean brightness of the lit cells, for the light the cube throws around it. */
  brightness = 0;

  private build(look: CubeLook) {
    this.cells = look.cells;
    const perFace = look.cells * look.cells;
    const total = perFace * FACES.length;
    this.levels = new Float32Array(total);
    this.flashes = new Float32Array(total);
    this.timers = new Float32Array(total);
    this.accents = new Uint8Array(total);
    this.centers = Array.from({ length: total }, (_, index): Vec => {
      const face = FACES[Math.floor(index / perFace)] as Face;
      const cell = index % perFace;
      const u = ((cell % look.cells) + 0.5) / look.cells - 0.5;
      const v = (Math.floor(cell / look.cells) + 0.5) / look.cells - 0.5;
      return [0, 1, 2].map(
        (axis) =>
          (face.right[axis] ?? 0) * u + (face.down[axis] ?? 0) * v + (face.out[axis] ?? 0) * 0.5,
      ) as unknown as Vec;
    });
    // Long enough for the lights to settle into their steady number.
    for (let i = 0; i < 120; i += 1) this.light(4, look.litRatio);
  }

  /** A ring of light that starts at a cell and runs over the edges to the far side. */
  wave(from: Vec) {
    this.waves.push({ from, radius: 0 });
    if (this.waves.length > 4) this.waves.shift();
    this.nextWave = this.clock + WAVE_EVERY;
  }

  /** The point of the cube under a spot of a face, both from 0 to 1. */
  pointOn(faceIndex: number, fx: number, fy: number): Vec | null {
    const face = FACES[faceIndex];
    if (!face) return null;
    return [0, 1, 2].map(
      (axis) =>
        (face.right[axis] ?? 0) * (fx - 0.5) +
        (face.down[axis] ?? 0) * (fy - 0.5) +
        (face.out[axis] ?? 0) * 0.5,
    ) as unknown as Vec;
  }

  /** The face the viewer sees most of. */
  frontFace(): number {
    let best = 0;
    FACES.forEach((_, index) => {
      if (this.view(index)[2] > this.view(best)[2]) best = index;
    });
    return best;
  }

  turn(yaw: number, pitch: number) {
    this.yaw += yaw;
    this.pitch = clamp(this.pitch + pitch, -MAX_PITCH, MAX_PITCH);
  }

  /** Gives the cube a push; it eases back into its slow turn, in the same direction. */
  fling(yaw: number, pitch: number) {
    this.yawSpeed = clamp(yaw, -9, 9);
    this.pitchSpeed = clamp(pitch, -6, 6);
    if (Math.abs(yaw) > 0.3) this.direction = Math.sign(yaw);
  }

  step(dt: number, look: CubeLook) {
    this.sync(look);
    this.clock += dt;
    if (!this.held) {
      this.yawSpeed += (SPIN * this.direction - this.yawSpeed) * Math.min(1, 0.035 * dt);
      this.pitchSpeed *= Math.max(0, 1 - 0.06 * dt);
      this.turn(this.yawSpeed * dt, this.pitchSpeed * dt);
      const rest = START_PITCH + Math.sin(this.clock / 210) * 9;
      this.pitch += (rest - this.pitch) * Math.min(1, 0.008 * dt);
    }
    if (this.clock > this.nextWave) {
      this.wave(
        this.pointOn(this.frontFace(), this.random(), this.random()) ?? ([0, 0, 0.5] as const),
      );
    }
    for (const wave of this.waves) wave.radius += WAVE_SPEED * dt;
    this.waves = this.waves.filter((wave) => wave.radius < 2);
    this.light(dt, look.litRatio);
  }

  private sync(look: CubeLook) {
    if (look.cells !== this.cells) this.build(look);
  }

  private light(dt: number, litRatio: number) {
    const { levels, flashes, timers, accents, centers, random, waves } = this;
    const meanOn = 150;
    const chance = (litRatio / (1 - litRatio) / meanOn) * dt;
    const rise = 1 - 0.86 ** dt;
    const fall = 0.965 ** dt;
    const flashFall = 0.87 ** dt;
    let sum = 0;
    for (let i = 0; i < levels.length; i += 1) {
      let level = levels[i] as number;
      const timer = timers[i] as number;
      if (timer > 0) {
        timers[i] = timer - dt;
        level += (1 - level) * rise;
      } else {
        level *= fall;
        if (random() < chance) {
          timers[i] = 30 + random() * 190;
          accents[i] = random() < 0.24 ? 1 : 0;
        }
      }
      let flash = (flashes[i] as number) * flashFall;
      for (const { from, radius } of waves) {
        const [x, y, z] = centers[i] as Vec;
        const gap = Math.abs(Math.hypot(x - from[0], y - from[1], z - from[2]) - radius);
        if (gap < WAVE_WIDTH) {
          flash = Math.max(flash, (1 - gap / WAVE_WIDTH) * (1 - radius / 2.1));
        }
      }
      levels[i] = level;
      flashes[i] = flash;
      sum += Math.max(level, flash);
    }
    this.brightness = sum / Math.max(1, levels.length);
  }

  /** A face's outward direction as the viewer sees it. */
  private view(faceIndex: number): Vec {
    const [x, y, z] = (FACES[faceIndex] as Face).out;
    const yaw = (this.yaw * Math.PI) / 180;
    const pitch = (this.pitch * Math.PI) / 180;
    const turned = z * Math.cos(yaw) - x * Math.sin(yaw);
    return [
      x * Math.cos(yaw) + z * Math.sin(yaw),
      y * Math.cos(pitch) - turned * Math.sin(pitch),
      y * Math.sin(pitch) + turned * Math.cos(pitch),
    ];
  }

  draw(canvases: readonly (HTMLCanvasElement | null)[], look: CubeLook) {
    this.sync(look);
    const size = canvases[0]?.width ?? 0;
    if (size === 0) return;
    const { cells } = look;
    const cell = size / cells;

    const key = [size, cells, look.color, look.accentColor, look.cubeColor].join("|");
    if (this.painted?.key !== key) {
      const glowSize = Math.ceil(cell * 4.6);
      this.painted = {
        key,
        base: paintBase(look.cubeColor, size, cells),
        glows: [paintGlow(look.color, glowSize), paintGlow(look.accentColor, glowSize)],
      };
    }
    const { base, glows } = this.painted;

    canvases.forEach((canvas, faceIndex) => {
      const normal = this.view(faceIndex);
      // Turned away from the viewer: nothing to paint.
      if (normal[2] < 0.1) return;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;

      const facing = normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2];
      const shade = 0.3 + 0.7 * Math.max(0, facing);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.drawImage(base, 0, 0);
      ctx.fillStyle = `rgba(0,0,0,${(1 - shade).toFixed(3)})`;
      ctx.fillRect(0, 0, size, size);
      ctx.lineWidth = Math.max(1, size / 130);
      ctx.strokeStyle = `rgba(255,255,255,${(0.05 + shade * 0.17).toFixed(3)})`;
      ctx.strokeRect(0, 0, size, size);

      const first = faceIndex * cells * cells;
      for (let pass = 0; pass < 2; pass += 1) {
        for (let index = 0; index < cells * cells; index += 1) {
          const level = Math.max(
            this.levels[first + index] as number,
            this.flashes[first + index] as number,
          );
          if (level < 0.02) continue;
          const accent = this.accents[first + index] === 1;
          const x = ((index % cells) + 0.5) * cell;
          const y = (Math.floor(index / cells) + 0.5) * cell;
          if (pass === 0) {
            const reach = cell * (3 + level * 1.5);
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = level * level * 0.55;
            ctx.drawImage(glows[accent ? 1 : 0], x - reach / 2, y - reach / 2, reach, reach);
          } else {
            const side = cell * (0.56 + level * 0.22);
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = Math.min(1, level * 1.1);
            ctx.fillStyle = accent ? look.accentColor : look.color;
            ctx.beginPath();
            ctx.roundRect(x - side / 2, y - side / 2, side, side, cell * 0.1);
            ctx.fill();
          }
        }
      }
    });
  }
}
