import { clamp, type Point } from "../core/utils";

/** CSS pixels per cell of the water grid. */
const CELL = 3.2;
/** How hard neighbouring cells pull, which sets the speed of the waves. Unstable from 0.5 on. */
const TENSION = 0.32;
/** Height below which a surface counts as calm. */
const CALM = 0.0022;

const VERTEX = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() {
  uv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D picture;
uniform sampler2D water;
uniform vec2 size;
uniform vec2 cell;
uniform float depth;

/* Cubic B-spline in four taps: the grid is much coarser than the screen and would show. */
vec4 surface(vec2 at) {
  vec2 p = at / cell - 0.5;
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = 1.0 - g0;
  vec2 a = (i - 0.5 + w1 / g0) * cell;
  vec2 b = (i + 1.5 + w3 / g1) * cell;
  return g0.y * (g0.x * texture(water, a) + g1.x * texture(water, vec2(b.x, a.y)))
    + g1.y * (g0.x * texture(water, vec2(a.x, b.y)) + g1.x * texture(water, b));
}

void main() {
  vec4 w = surface(uv);
  vec2 bend = w.xy * depth / size;
  /* Water bends blue a little more than red. */
  vec3 seen = vec3(
    texture(picture, uv + bend * 0.93).r,
    texture(picture, uv + bend).g,
    texture(picture, uv + bend * 1.08).b);

  /* Crests gather the light and troughs spread it, like the bottom of a pool. */
  seen *= 1.0 + clamp(-w.w * 3.4, -0.34, 0.7);

  /* Relief: slopes that face the lamp at the top left are lighter. */
  seen *= 1.0 + clamp(dot(w.xy, vec2(-0.55, -0.85)) * -2.4, -0.3, 0.34);

  vec3 normal = normalize(vec3(-w.xy * 4.2, 1.0));
  vec3 halfway = normalize(vec3(-0.42, -0.62, 1.0));
  float shine = pow(max(dot(normal, halfway), 0.0), 42.0);
  float flat_ = pow(halfway.z, 42.0);
  float steep = clamp(length(w.xy) * 6.0, 0.0, 1.0);
  seen += vec3(1.0, 0.99, 0.96) * max(shine - flat_, 0.0) * 0.85 * steep;
  seen += vec3(0.72, 0.88, 1.0) * (1.0 - normal.z) * 0.42;
  color = vec4(seen, 1.0);
}`;

type Uniforms = Record<"size" | "cell" | "depth", WebGLUniformLocation | null>;

/** Starts compiling the shaders. The program must not be asked about before `isLinked`. */
function startProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "corner");
  gl.linkProgram(program);
  return program;
}

/** Any other question about a program makes the page wait for the compiler, up to a second. */
function isLinked(gl: WebGL2RenderingContext, program: WebGLProgram): boolean {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  return !parallel || Boolean(gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));
}

function finishProgram(gl: WebGL2RenderingContext, program: WebGLProgram): Uniforms | null {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(gl.getUniformLocation(program, "picture"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "water"), 1);
  return {
    size: gl.getUniformLocation(program, "size"),
    cell: gl.getUniformLocation(program, "cell"),
    depth: gl.getUniformLocation(program, "depth"),
  };
}

function newTexture(gl: WebGL2RenderingContext, wrap: number): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return texture;
}

/** One card's water: a grid of heights that pull on their neighbours. */
interface Pool {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  cols: number;
  rows: number;
  heights: Float32Array;
  speeds: Float32Array;
  /** Slope x, slope y, height and curvature of every cell, as the shader wants them. */
  texels: Float32Array;
  picture: WebGLTexture;
  water: WebGLTexture;
  awake: boolean;
}

export interface Surface {
  /** Lies over the plain picture and stays empty while the water is calm. */
  canvas: HTMLCanvasElement;
  src: string;
}

export interface WaterSettings {
  strength: number;
  calm: number;
}

export interface Water {
  /** Moves every surface on by 1/60 s and repaints the ones that are not calm. */
  step: () => void;
  /** Drops a stone; x and y run from 0 to 1. */
  drop: (index: number, x: number, y: number, weight?: number) => void;
  /** Draws a finger through the water from one point to another. */
  stir: (index: number, from: Point, to: Point) => void;
  /** Where the pointer rests and dents the surface, or null. */
  press: (point: (Point & { index: number }) | null) => void;
  /** Paints the surfaces as they are now, after the settings changed. */
  repaint: () => void;
  /** Runs the waves on and paints once, for a picture that will not move. */
  pose: (steps: number) => void;
  /** Call when the cards changed size. */
  resize: () => void;
  dispose: () => void;
}

/**
 * Turns pictures into water surfaces. One WebGL canvas that is never shown does the
 * drawing for all of them, since browsers only allow a handful. Without WebGL 2, or for a
 * picture from a site that does not share it, the plain picture simply stays.
 */
export function createWater(
  surfaces: readonly Surface[],
  settings: () => WaterSettings,
  onReady: (index: number) => void,
): Water | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  const program = gl && startProgram(gl);
  if (!gl || !program) return null;
  let uniforms: Uniforms | null = null;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const pools = new Map<number, Pool>();
  const pictures = new Map<number, HTMLImageElement>();
  let pressed: (Point & { index: number }) | null = null;
  let disposed = false;

  const build = (index: number) => {
    const surface = surfaces[index]!;
    const image = pictures.get(index);
    const width = surface.canvas.clientWidth;
    const height = surface.canvas.clientHeight;
    const ctx = surface.canvas.getContext("2d");
    const old = pools.get(index);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!image || !ctx || width === 0 || height === 0 || gl.isContextLost()) return;
    if (old?.width === width && old.height === height && old.dpr === dpr) return;

    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    // The same crop as `object-fit: cover`, so nothing jumps when the water wakes up.
    const framed = document.createElement("canvas");
    framed.width = w;
    framed.height = h;
    const naturalW = image.naturalWidth || 640;
    const naturalH = image.naturalHeight || 800;
    const fit = Math.max(w / naturalW, h / naturalH);
    const framedCtx = framed.getContext("2d");
    if (!framedCtx) return;
    framedCtx.imageSmoothingQuality = "high";
    // The colour of the empty tray, which shows through see-through pictures.
    framedCtx.fillStyle = "#bcd0d6";
    framedCtx.fillRect(0, 0, w, h);
    framedCtx.drawImage(
      image,
      (w - naturalW * fit) / 2,
      (h - naturalH * fit) / 2,
      naturalW * fit,
      naturalH * fit,
    );

    const picture = old?.picture ?? newTexture(gl, gl.MIRRORED_REPEAT);
    const water = old?.water ?? newTexture(gl, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, framed);
    } catch {
      return;
    }
    surface.canvas.width = w;
    surface.canvas.height = h;
    const cols = Math.max(8, Math.round(width / CELL));
    const rows = Math.max(8, Math.round(height / CELL));
    pools.set(index, {
      ctx,
      width,
      height,
      dpr,
      cols,
      rows,
      heights: new Float32Array(cols * rows),
      speeds: new Float32Array(cols * rows),
      texels: new Float32Array(cols * rows * 4),
      picture,
      water,
      awake: false,
    });
  };

  /** Adds to a round patch with soft edges. `radius` is in cells. */
  const dent = (
    pool: Pool,
    field: Float32Array,
    x: number,
    y: number,
    radius: number,
    amount: number,
  ) => {
    const cx = x * pool.cols;
    const cy = y * pool.rows;
    const x1 = Math.min(pool.cols - 1, Math.ceil(cx + radius));
    const y1 = Math.min(pool.rows - 1, Math.ceil(cy + radius));
    for (let row = Math.max(0, Math.floor(cy - radius)); row <= y1; row += 1) {
      for (let col = Math.max(0, Math.floor(cx - radius)); col <= x1; col += 1) {
        const d = Math.hypot(col + 0.5 - cx, row + 0.5 - cy) / radius;
        const at = row * pool.cols + col;
        if (d < 1) field[at] = field[at]! + amount * (0.5 + 0.5 * Math.cos(d * Math.PI));
      }
    }
    pool.awake = true;
  };

  const flow = (pool: Pool, keep: number) => {
    const { cols, rows, heights, speeds } = pool;
    for (let row = 0, at = 0; row < rows; row += 1) {
      const up = row > 0 ? -cols : 0;
      const down = row < rows - 1 ? cols : 0;
      for (let col = 0; col < cols; col += 1, at += 1) {
        const around =
          heights[at + up]! +
          heights[at + down]! +
          heights[col > 0 ? at - 1 : at]! +
          heights[col < cols - 1 ? at + 1 : at]!;
        speeds[at] = (speeds[at]! + (around - heights[at]! * 4) * TENSION) * keep;
      }
    }
    let highest = 0;
    for (let at = 0; at < heights.length; at += 1) {
      // The small pull towards zero brings the level back after a long press.
      const next = (heights[at]! + speeds[at]!) * 0.997;
      heights[at] = next;
      const size = Math.abs(next) + Math.abs(speeds[at]!);
      if (size > highest) highest = size;
    }
    pool.awake = highest > CALM;
  };

  const paint = (pool: Pool) => {
    if (!uniforms) return;
    const { cols, rows, heights, texels, ctx } = pool;
    for (let row = 0, at = 0; row < rows; row += 1) {
      const up = row > 0 ? -cols : 0;
      const down = row < rows - 1 ? cols : 0;
      for (let col = 0; col < cols; col += 1, at += 1) {
        const here = heights[at]!;
        const west = heights[col > 0 ? at - 1 : at]!;
        const east = heights[col < cols - 1 ? at + 1 : at]!;
        const north = heights[at + up]!;
        const south = heights[at + down]!;
        texels[at * 4] = (east - west) * 0.5;
        texels[at * 4 + 1] = (south - north) * 0.5;
        texels[at * 4 + 2] = here;
        texels[at * 4 + 3] = west + east + north + south - here * 4;
      }
    }
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    if (canvas.width < w || canvas.height < h) {
      canvas.width = Math.max(canvas.width, w);
      canvas.height = Math.max(canvas.height, h);
    }
    gl.viewport(0, canvas.height - h, w, h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pool.picture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, pool.water);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cols, rows, 0, gl.RGBA, gl.FLOAT, texels);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(uniforms.size, pool.width, pool.height);
    gl.uniform2f(uniforms.cell, 1 / cols, 1 / rows);
    // Small cards get gentler bends, or their picture would be torn to pieces.
    const bend = clamp(Math.min(pool.width, pool.height) * 0.8, 45, 260);
    gl.uniform1f(uniforms.depth, bend * settings().strength);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
  };

  const radiusOf = (pool: Pool) => clamp(Math.min(pool.cols, pool.rows) * 0.11, 3.5, 11);
  // 0.1 keeps the water restless for long, 3 stops it almost at once.
  // Waves cross a small card several times as often, so there they have to tire sooner or
  // every new stone would fall into leftovers of the last ones.
  const keepNow = (pool: Pool) =>
    1 - 0.011 * settings().calm * clamp(58 / Math.min(pool.cols, pool.rows), 1, 2.4);

  const step = () => {
    if (gl.isContextLost()) return;
    pools.forEach((pool, index) => {
      if (pressed?.index === index) {
        dent(pool, pool.speeds, pressed.x, pressed.y, radiusOf(pool) * 1.5, -0.015);
      }
      if (!pool.awake) return;
      flow(pool, keepNow(pool));
      if (pool.awake) paint(pool);
      else {
        pool.heights.fill(0);
        pool.speeds.fill(0);
        pool.ctx.clearRect(0, 0, pool.ctx.canvas.width, pool.ctx.canvas.height);
      }
    });
  };

  const load = () => {
    surfaces.forEach(({ src }, index) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (disposed) return;
        pictures.set(index, image);
        build(index);
        if (pools.has(index)) onReady(index);
      };
      image.src = src;
    });
  };
  const start = () => {
    if (disposed || gl.isContextLost()) return;
    if (!isLinked(gl, program)) {
      waiting = setTimeout(start, 30);
      return;
    }
    uniforms = finishProgram(gl, program);
    if (uniforms) load();
  };
  start();

  const clearAll = () => {
    for (const { canvas: target } of surfaces) {
      target.getContext("2d")?.clearRect(0, 0, target.width, target.height);
    }
  };
  // The plain pictures underneath take over when the browser takes the graphics away.
  canvas.addEventListener("webglcontextlost", clearAll);

  return {
    step,
    drop: (index, x, y, weight = 1) => {
      const pool = pools.get(index);
      if (!pool) return;
      const radius = radiusOf(pool);
      dent(pool, pool.heights, x, y, radius, -2.1 * weight);
      // The rim thrown up around the stone.
      dent(pool, pool.heights, x, y, radius * 1.7, 0.62 * weight);
    },
    stir: (index, from, to) => {
      const pool = pools.get(index);
      if (!pool) return;
      const cells = Math.hypot((to.x - from.x) * pool.cols, (to.y - from.y) * pool.rows);
      const radius = radiusOf(pool) * 0.72;
      const steps = Math.min(12, Math.ceil(cells / (radius * 0.5)));
      for (let i = 1; i <= steps; i += 1) {
        const part = i / steps;
        dent(
          pool,
          pool.heights,
          from.x + (to.x - from.x) * part,
          from.y + (to.y - from.y) * part,
          radius,
          (-0.2 * Math.min(1, cells / 2)) / Math.sqrt(steps),
        );
      }
    },
    press: (point) => {
      pressed = point;
    },
    repaint: () => {
      for (const pool of pools.values()) if (pool.awake && !gl.isContextLost()) paint(pool);
    },
    pose: (steps) => {
      for (const pool of pools.values()) {
        const keep = keepNow(pool);
        for (let i = 0; i < steps; i += 1) flow(pool, keep);
        if (pool.awake && !gl.isContextLost()) paint(pool);
      }
    },
    resize: () => {
      for (const index of surfaces.keys()) build(index);
    },
    dispose: () => {
      disposed = true;
      clearTimeout(waiting);
      canvas.removeEventListener("webglcontextlost", clearAll);
      clearAll();
      pools.clear();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
