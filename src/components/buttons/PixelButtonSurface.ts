import { clamp, seededRandom } from "../core/utils";

export type PixelVariant = "trail" | "flood" | "sparkle";

export interface PixelSettings {
  label: string;
  color: string;
  variant: PixelVariant;
  rows: number;
  face: string;
  ink: string;
}

type Rgb = readonly [number, number, number];

interface Burst {
  col: number;
  row: number;
  radius: number;
}

/** Cells drawn past each edge of the button, for the pixels that escape. */
const BLEED = 3;
/** Energy above which a cell covers the label and the label turns dark on it. */
const BRIGHT = 0.42;
/** Scripts whose letters change shape next to each other: Arabic, Syriac, the Indic ones… */
const JOINED = /[\u0600-\u08ff\u0900-\u0dff\u0f00-\u109f\u1780-\u17ff\ufb50-\ufeff]/;

/** Any CSS colour as 0–255 channels, read back from the browser. */
function readColor(color: string, ctx: CanvasRenderingContext2D): Rgb {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  ctx.clearRect(0, 0, 1, 1);
  return [r, g, b];
}

function mix(from: Rgb, to: Rgb, amount: number): string {
  const channel = (at: 0 | 1 | 2) => Math.round(from[at] + (to[at] - from[at]) * amount);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

function luminance([r, g, b]: Rgb): number {
  const linear = (value: number) => (value / 255) ** 2.2;
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** The grid of pixels over one button: which cells are lit, and how they are drawn. */
export class PixelSurface {
  readonly button: HTMLElement;
  hovered = false;
  focused = false;
  /** Driven by the automatic motion. */
  auto = false;
  /** Shows the still picture, and goes back to it after use. */
  posed = false;
  /** Nothing is lit. */
  dark = true;

  private readonly canvas: HTMLCanvasElement | null;
  private readonly ctx: CanvasRenderingContext2D | null;
  /** The lit cells with the dark label cut into them, laid over the dim ones. */
  private readonly top = document.createElement("canvas");
  private readonly lightText = document.createElement("canvas");
  private readonly darkText = document.createElement("canvas");
  private signature = "";
  private variant: PixelVariant = "trail";
  private cols = 0;
  private rows = 0;
  private xs: number[] = [];
  private ys: number[] = [];
  private energy = new Float32Array(0);
  private decay = new Float32Array(0);
  private tone = new Uint8Array(0);
  private shades: string[] = [];
  private tones: string[] = [];
  /** Pointer position in cells. */
  private col = 0;
  private row = 0;
  /** How far, in cells, a flood has spread. */
  private front = 0;
  private frontCol = 0;
  private frontRow = 0;
  private bursts: Burst[] = [];
  /** Cells the label stands on: from column, to column, from row, to row. */
  private words: readonly [number, number, number, number] = [0, 0, 0, 0];

  constructor(button: HTMLElement) {
    this.button = button;
    this.canvas = button.querySelector("canvas");
    this.ctx = this.canvas?.getContext("2d") ?? null;
  }

  /** Someone is using the button right now. */
  get held(): boolean {
    return this.hovered || this.focused;
  }

  /** Takes new settings or a new size. Returns false when nothing changed. */
  configure(settings: PixelSettings): boolean {
    const { canvas, ctx, button } = this;
    const width = button.offsetWidth;
    const height = button.offsetHeight;
    if (!canvas || !ctx || width === 0 || height === 0) return false;

    const ratio = clamp(window.devicePixelRatio || 1, 1, 2);
    const signature = JSON.stringify([settings, width, height, ratio]);
    if (signature === this.signature) return false;
    this.signature = signature;
    this.variant = settings.variant;

    const innerRows = settings.rows;
    const innerCols = Math.max(4, Math.round(width / (height / innerRows)));
    const cellWidth = width / innerCols;
    const cellHeight = height / innerRows;
    const cols = innerCols + BLEED * 2;
    const rows = innerRows + BLEED * 2;
    if (cols !== this.cols || rows !== this.rows) {
      this.cols = cols;
      this.rows = rows;
      this.energy = new Float32Array(cols * rows);
      this.decay = new Float32Array(cols * rows);
      this.tone = new Uint8Array(cols * rows);
      this.front = 0;
      this.bursts = [];
    }

    canvas.style.left = `${-BLEED * cellWidth}px`;
    canvas.style.top = `${-BLEED * cellHeight}px`;
    canvas.style.width = `${cols * cellWidth}px`;
    canvas.style.height = `${rows * cellHeight}px`;
    for (const layer of [canvas, this.top, this.lightText, this.darkText]) {
      layer.width = Math.round(cols * cellWidth * ratio);
      layer.height = Math.round(rows * cellHeight * ratio);
    }
    // Cell edges on whole device pixels, so neighbours neither overlap nor leave gaps.
    this.xs = Array.from({ length: cols + 1 }, (_, i) => Math.round((i * canvas.width) / cols));
    this.ys = Array.from({ length: rows + 1 }, (_, i) => Math.round((i * canvas.height) / rows));

    const color = readColor(settings.color, ctx);
    const face = readColor(settings.face, ctx);
    const white: Rgb = [255, 255, 255];
    const black: Rgb = [0, 0, 0];
    this.shades = [0.14, 0.26, 0.42].map((amount) => mix(face, color, amount));
    this.tones = [
      mix(color, black, 0.2),
      mix(color, black, 0.1),
      mix(color, white, 0),
      mix(color, white, 0),
      mix(color, white, 0.22),
      mix(color, white, 0.7),
    ];
    this.drawText(this.lightText, settings.ink, ratio, BLEED * cellWidth, BLEED * cellHeight);
    const onColor = luminance(color) > 0.16 ? "#0d0a0c" : "#ffffff";
    this.drawText(this.darkText, onColor, ratio, BLEED * cellWidth, BLEED * cellHeight);
    this.words = this.findWords();
    this.draw();
    return true;
  }

  private findWords(): readonly [number, number, number, number] {
    const element = this.button.querySelector(".mxac-pixel-button-text");
    if (!element?.firstChild) return [0, 0, 0, 0];
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    const from = this.locate({ clientX: rect.left, clientY: rect.top });
    const to = this.locate({ clientX: rect.right, clientY: rect.bottom });
    return [from.col, to.col, from.row, to.row];
  }

  /**
   * Repeats the DOM label on a canvas: glyph by glyph so letter-spacing stays exact, or word by
   * word in scripts whose letters join.
   */
  private drawText(
    target: HTMLCanvasElement,
    color: string,
    ratio: number,
    offsetX: number,
    offsetY: number,
  ): void {
    const ctx = target.getContext("2d");
    const element = this.button.querySelector(".mxac-pixel-button-text");
    const text = element?.firstChild;
    if (!ctx || !element || !(text instanceof Text)) return;

    const style = getComputedStyle(element);
    const origin = this.button.getBoundingClientRect();
    // Undo any transform the page puts on the component.
    const scale = origin.width / this.button.offsetWidth || 1;
    const limit = element.getBoundingClientRect().bottom;
    ctx.setTransform(ratio, 0, 0, ratio, offsetX * ratio, offsetY * ratio);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = color;
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = ctx.measureText("M");

    const range = document.createRange();
    let at = 0;
    const pieces = JOINED.test(text.data) ? (text.data.match(/\S+|\s+/g) ?? []) : text.data;
    ctx.direction = style.direction === "rtl" ? "rtl" : "ltr";
    ctx.textAlign = "left";
    for (const glyph of pieces) {
      range.setStart(text, at);
      at += glyph.length;
      range.setEnd(text, at);
      const rect = range.getBoundingClientRect();
      // Lines past the clamp are hidden in the button too.
      if (rect.bottom > limit + 2) break;
      const baseline = rect.top + (rect.height * ascent) / (ascent + descent);
      ctx.fillText(glyph, (rect.left - origin.left) / scale, (baseline - origin.top) / scale);
    }
  }

  private locate(event: { clientX: number; clientY: number }): { col: number; row: number } {
    const rect = this.button.getBoundingClientRect();
    return {
      col: BLEED + ((event.clientX - rect.left) / rect.width) * (this.cols - BLEED * 2) - 0.5,
      row: BLEED + ((event.clientY - rect.top) / rect.height) * (this.rows - BLEED * 2) - 0.5,
    };
  }

  hover(event: { clientX: number; clientY: number }): void {
    const { col, row } = this.locate(event);
    this.col = col;
    this.row = row;
    if (!this.hovered && !this.focused) this.startFront(col, row);
    this.hovered = true;
  }

  /** Sends a ring of light out from the pointer, or from the centre. */
  burst(event?: { clientX: number; clientY: number }): void {
    const from = event
      ? this.locate(event)
      : { col: (this.cols - 1) / 2, row: (this.rows - 1) / 2 };
    this.bursts.push({ ...from, radius: 0 });
    if (this.bursts.length > 4) this.bursts.shift();
  }

  /** Places the automatic pointer; `progress` runs from 0 to 1 over its visit. */
  wander(progress: number): void {
    const innerCols = this.cols - BLEED * 2;
    const innerRows = this.rows - BLEED * 2;
    const eased = progress * progress * (3 - 2 * progress);
    this.col = BLEED + innerCols * (this.variant === "flood" ? 0.14 : eased * 0.96);
    this.row = BLEED + innerRows * (0.45 + Math.sin(progress * 9) * 0.3);
    if (progress === 0) this.startFront(this.col, this.row);
  }

  private startFront(col: number, row: number): void {
    this.front = 0;
    this.frontCol = col;
    this.frontRow = row;
  }

  private light(index: number, energy: number, decay: number, random: () => number): void {
    if (energy > this.energy[index]!) this.energy[index] = energy;
    this.decay[index] = decay;
    this.tone[index] = Math.floor(random() ** 0.8 * this.tones.length);
  }

  /** One sixtieth of a second. Cheap when the button is dark and nobody is near. */
  step(random: () => number = Math.random): void {
    const active = this.held || this.auto;
    if (!active && this.dark && this.bursts.length === 0) return;
    this.posed = false;
    this.advance(active, random);
    this.draw();
  }

  /** Chance multiplier: cells outside the button light up rarely, less so further out. */
  private share(col: number, row: number): number {
    const outside = Math.max(
      BLEED - col,
      col - (this.cols - 1 - BLEED),
      BLEED - row,
      row - (this.rows - 1 - BLEED),
    );
    return outside <= 0 ? 1 : 0.16 / (outside * outside);
  }

  private advance(active: boolean, random: () => number): void {
    const { cols, rows, energy, decay, variant } = this;
    const flooding = active && (this.focused || variant === "flood");
    if (this.focused && this.front === 0) this.startFront((cols - 1) / 2, (rows - 1) / 2);
    this.front = flooding ? this.front + 0.18 + this.front * 0.035 : 0;
    const pointing = this.hovered || (this.auto && !this.focused);
    const reach = (rows - BLEED * 2) * (variant === "trail" ? 0.42 : 0.3);

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const index = row * cols + col;
        if (energy[index]! > 0) energy[index] = Math.max(0, energy[index]! - decay[index]!);

        const share = this.share(col, row);
        if (pointing) {
          const distance = Math.hypot(col - this.col, row - this.row) / reach;
          const near = Math.exp(-distance * distance * 0.55);
          const far = variant === "trail" ? 0.05 * Math.exp(-distance * 0.5) : 0;
          // Away from the pointer the glitter stays dim behind the label, to keep it readable.
          const [fromCol, toCol, fromRow, toRow] = this.words;
          const covered = col > fromCol - 1 && col < toCol + 1 && row > fromRow && row < toRow;
          if (random() < (near * 0.2 + far * (covered ? 0.3 : 1)) * share) {
            this.light(index, between(random, 0.55, 1), between(random, 0.011, 0.032), random);
          }
          if (variant === "sparkle" && random() < 0.0095 * share) {
            const peak = covered && near < 0.2 ? 0.4 : 1;
            this.light(
              index,
              peak * between(random, 0.3, 1),
              peak * between(random, 0.008, 0.022),
              random,
            );
          }
        }
        if (flooding) {
          const distance = Math.hypot(col - this.frontCol, row - this.frontRow);
          if (distance < this.front && random() < 0.085 * share) {
            this.light(index, between(random, 0.6, 1), between(random, 0.005, 0.016), random);
          }
        }
      }
    }

    for (const burst of this.bursts) {
      burst.radius += 0.75;
      for (let index = 0; index < energy.length; index += 1) {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const gap = Math.hypot(col - burst.col, row - burst.row);
        if (Math.abs(gap - burst.radius) < 0.9 && random() < 0.62 * this.share(col, row)) {
          this.light(index, 1, between(random, 0.03, 0.06), random);
        }
      }
    }
    this.bursts = this.bursts.filter((burst) => burst.radius < cols);
  }

  private draw(): void {
    const { canvas, ctx, top, cols, rows, xs, ys, energy } = this;
    const topCtx = top.getContext("2d");
    if (!canvas || !ctx || !topCtx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    topCtx.globalCompositeOperation = "source-over";
    topCtx.clearRect(0, 0, top.width, top.height);

    let lit = 0;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const index = row * cols + col;
        const value = energy[index]!;
        if (value <= 0.04) continue;
        lit += 1;
        const bright = value > BRIGHT;
        const target = bright ? topCtx : ctx;
        // Whole steps of shade, never a smooth fade: that is what makes it read as pixels.
        target.fillStyle = bright
          ? this.tones[this.tone[index]!]!
          : this.shades[Math.min(2, Math.floor((value / BRIGHT) * 3))]!;
        target.fillRect(xs[col]!, ys[row]!, xs[col + 1]! - xs[col]!, ys[row + 1]! - ys[row]!);
      }
    }
    this.dark = lit === 0;
    if (this.dark) return;

    ctx.globalCompositeOperation = "source-atop";
    ctx.drawImage(this.lightText, 0, 0);
    topCtx.globalCompositeOperation = "source-atop";
    topCtx.drawImage(this.darkText, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(top, 0, 0);
  }

  clear(): void {
    this.energy.fill(0);
    this.bursts = [];
    this.front = 0;
    this.draw();
  }

  /** A finished still picture for paused and reduced-motion use: mid-sweep. */
  pose(): void {
    if (this.cols === 0) return;
    this.clear();
    const random = seededRandom(this.cols * 31 + this.variant.length);
    this.auto = true;
    this.wander(0);
    // Glitter is all over the button already; stop short of the label to keep that readable.
    const way = this.variant === "sparkle" ? 0.18 : 0.42;
    for (let i = 0; i <= 66; i += 1) {
      this.wander(0.12 + (i / 66) * way);
      this.advance(true, random);
    }
    this.auto = false;
    this.posed = true;
    this.front = 0;
    this.draw();
  }

  /** The still answer to hover and focus: the whole face lit, without flicker. */
  fillStill(): void {
    if (this.cols === 0) return;
    this.clear();
    const random = seededRandom(7);
    const { cols, rows } = this;
    for (let index = 0; index < cols * rows; index += 1) {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const inside = col >= BLEED && col < cols - BLEED && row >= BLEED && row < rows - BLEED;
      if (inside || random() < 0.05) {
        this.light(index, between(random, 0.5, 1), 0.02, random);
      }
    }
    this.draw();
  }
}

function between(random: () => number, min: number, max: number): number {
  return min + random() * (max - min);
}
