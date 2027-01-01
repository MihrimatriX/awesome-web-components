export interface CastOptions {
  /** Lamp position as fractions of the box. */
  x: number;
  y: number;
  depth: number;
  softness: number;
}

export interface ShadowCaster {
  /** Takes the silhouette again. Call it when the box or the text changed size. */
  resize: () => void;
  cast: (options: CastOptions) => void;
}

/**
 * How far each pass moves the smear made so far, in steps of one copy. The first passes double
 * it; the blurred ones overlap it, or a light line would show where two soft ends meet.
 */
const SHIFTS = [1, 2, 4, 6, 10, 17, 29, 50, 86] as const;
/** Two-sided turns per pass; each halves the angle, so the copies blend instead of showing. */
const HALVINGS = [0, 2, 2, 2, 2, 2, 3, 3, 3] as const;
/** Copies of the text along every ray of light. */
const COPIES = SHIFTS.reduce<number>((sum, shift) => sum + shift, 1);
/** Strength left at the far end of the shadow. */
const TAIL = 0.03;
/** Blur at the far end, as the standard deviation of an angle in radians. */
const SPREAD = 0.05;
/** Plenty for something this soft, and it keeps a full-screen hero cheap. */
const MAX_PIXELS = 620_000;

interface Layer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

function createLayer(alpha = false): Layer | null {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha });
  return ctx ? { canvas, ctx } : null;
}

/** Draws `source` scaled and turned around a point, or as it is when no point is given. */
function paint(
  { ctx }: Layer,
  source: Layer,
  {
    alpha = 1,
    mode = "source-over",
    around,
    scale = 1,
    turn = 0,
  }: {
    alpha?: number;
    mode?: GlobalCompositeOperation;
    around?: readonly [number, number];
    scale?: number;
    turn?: number;
  } = {},
): void {
  const [x, y] = around ?? [0, 0];
  const cos = Math.cos(turn) * scale;
  const sin = Math.sin(turn) * scale;
  ctx.setTransform(cos, sin, -sin, cos, x - cos * x + sin * y, y - sin * x - cos * y);
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
  ctx.drawImage(source.canvas, 0, 0);
}

function clear({ canvas, ctx }: Layer): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

/**
 * Draws the shadow a point light throws from `words` onto the wall behind them, as a dark
 * on white picture that the stylesheet multiplies with the wall.
 *
 * Seen from the lamp, the shadow of a letter is the letter scaled up around the lamp, and a
 * letter with depth smears along everything in between. Instead of drawing 200 scaled copies,
 * each pass lays the smear so far over itself further out, so nine passes do. The
 * piece a pass adds is turned to and fro around the lamp first, which blurs it sideways. A
 * pass over distance d adds a variance of d, and the variances add up like the distances do,
 * so the penumbra widens evenly along the whole shadow, without a step between two passes.
 */
export function createShadowCaster(
  target: HTMLCanvasElement,
  words: HTMLElement,
): ShadowCaster | null {
  const ctx = target.getContext("2d", { alpha: false });
  // An opaque canvas would get subpixel text, and coloured fringes in the shadow with it.
  const silhouette = createLayer(true);
  const smear = createLayer();
  const first = createLayer();
  const second = createLayer();
  if (!ctx || !silhouette || !smear || !first || !second) return null;
  const out: Layer = { canvas: target, ctx };
  let width = 0;
  let height = 0;

  const resize = () => {
    const boxWidth = target.clientWidth;
    const boxHeight = target.clientHeight;
    if (boxWidth === 0 || boxHeight === 0) return;
    const ratio = Math.min(1, Math.sqrt(MAX_PIXELS / (boxWidth * boxHeight)));
    width = Math.round(boxWidth * ratio);
    height = Math.round(boxHeight * ratio);
    for (const { canvas } of [out, silhouette, smear, first, second]) {
      canvas.width = width;
      canvas.height = height;
    }

    const pen = silhouette.ctx;
    const font = getComputedStyle(words);
    const shift = new DOMMatrixReadOnly(font.transform);
    pen.setTransform(ratio, 0, 0, ratio, shift.e * ratio, shift.f * ratio);
    pen.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    pen.textBaseline = "alphabetic";
    pen.fillStyle = "#0c0b12";
    for (const word of words.querySelectorAll<HTMLElement>("[data-word]")) {
      const text = word.textContent ?? "";
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(text);
      // CSS centres the font box inside the line box.
      const baseline = words.offsetTop + word.offsetTop + (word.offsetHeight - up - down) / 2 + up;
      pen.fillText(text, words.offsetLeft + word.offsetLeft, baseline);
    }
    // Emoji bring their own colours, but not into their shadow.
    pen.globalCompositeOperation = "source-in";
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillRect(0, 0, width, height);
    pen.globalCompositeOperation = "destination-over";
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, width, height);
  };

  const cast = ({ x, y, depth, softness }: CastOptions) => {
    if (width === 0) return;
    clear(out);
    if (depth === 0) return;

    const around = [x * width, y * height] as const;
    const logReach = Math.log(1 + depth * 1.15) / COPIES;
    const logFade = Math.log(TAIL) / COPIES;

    paint(smear, silhouette);
    for (const [pass, distance] of SHIFTS.entries()) {
      let piece = first;
      let spare = second;
      clear(piece);
      // Fading towards white keeps the darkest-wins blend below an exact "nearest copy".
      paint(piece, smear, {
        around,
        scale: Math.exp(logReach * distance),
        alpha: Math.exp(logFade * distance),
      });
      const halvings = HALVINGS[pass]!;
      const spread = SPREAD * softness * Math.sqrt(distance / COPIES);
      let turn = spread / Math.sqrt((1 - 0.25 ** halvings) / 0.75);
      for (let i = 0; i < halvings && spread > 0; i += 1) {
        // The upright copy fills the wedges the turned ones leave open at the edges.
        paint(spare, piece);
        paint(spare, piece, { around, turn });
        paint(spare, piece, { around, turn: -turn, alpha: 0.5 });
        [piece, spare] = [spare, piece];
        turn /= 2;
      }
      paint(smear, piece, { mode: "darken" });
    }
    paint(out, smear);
  };

  return { resize, cast };
}
