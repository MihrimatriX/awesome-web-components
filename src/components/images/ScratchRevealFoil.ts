import { clamp, seededRandom, TAU } from "../core/utils";

export interface Tints {
  dark: string;
  mid: string;
  light: string;
  bright: string;
  /** The label on the plate, and the light or shadow along its lower edge. */
  ink: string;
  inkEdge: string;
}

/** Shades of any CSS colour, read back from a pixel because canvas cannot mix colours. */
export function tintsOf(color: string): Tints {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let rgb = [214, 173, 84];
  if (ctx) {
    ctx.fillStyle = "#d6ad54";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    rgb = [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }
  const towards = (to: number, share: number) =>
    `rgb(${rgb.map((channel) => Math.round(channel + (to - channel) * share)).join(",")})`;
  const [r = 0, g = 0, b = 0] = rgb;
  const isDark = r * 0.3 + g * 0.59 + b * 0.11 < 125;
  return {
    ink: isDark ? "#ffffff" : towards(0, 0.62),
    inkEdge: isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.65)",
    dark: towards(0, 0.26),
    mid: towards(0, 0.04),
    light: towards(255, 0.34),
    bright: towards(255, 0.66),
  };
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
}

/** Draws an untouched foil: brushed metal, a stamped pattern and a plate with the label. */
export function paintFoil(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tints: Tints,
  label: string,
): void {
  const random = seededRandom(11);
  const side = Math.min(w, h);
  const metal = ctx.createLinearGradient(0, h * 0.1, w, h * 0.9);
  const stops: Array<[number, string]> = [
    [0, tints.dark],
    [0.16, tints.mid],
    [0.31, tints.light],
    [0.38, tints.bright],
    [0.46, tints.light],
    [0.62, tints.mid],
    [0.76, tints.dark],
    [0.9, tints.light],
    [1, tints.mid],
  ];
  for (const [at, color] of stops) metal.addColorStop(at, color);
  ctx.fillStyle = metal;
  ctx.fillRect(0, 0, w, h);

  // Brushed grain.
  ctx.lineWidth = 0.7;
  for (const tone of ["255,255,255", "40,24,0"]) {
    ctx.strokeStyle = `rgba(${tone},0.13)`;
    ctx.beginPath();
    for (let i = 0; i < h * 0.9; i += 1) {
      const y = random() * h;
      const x = random() * w - w * 0.2;
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * (0.1 + random() * 0.4), y + random() - 0.5);
    }
    ctx.stroke();
  }

  // Stamped pattern: a light copy one pixel lower makes it look pressed in.
  const gap = clamp(side * 0.13, 20, 54);
  const rows = Math.ceil(h / (gap * 0.62));
  for (const [shift, fill] of [
    [1, "rgba(255,255,255,0.4)"],
    [0, "rgba(60,36,0,0.24)"],
  ] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let row = 0; row <= rows; row += 1) {
      for (let x = row % 2 ? gap / 2 : 0; x <= w + gap; x += gap) {
        sparkle(ctx, x + shift, row * gap * 0.62 + shift, gap * ((row + x) % 2 < 1 ? 0.27 : 0.2));
      }
    }
    ctx.fill();
  }

  const inset = clamp(side * 0.035, 5, 14);
  ctx.lineWidth = Math.max(1, side * 0.005);
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.roundRect(inset + 1, inset + 1, w - inset * 2, h - inset * 2, inset);
  ctx.stroke();
  ctx.strokeStyle = "rgba(60,36,0,0.4)";
  ctx.beginPath();
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, inset);
  ctx.stroke();

  if (!label) return;
  const font = (size: number) =>
    `800 ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  let size = clamp(side * 0.15, 12, 62);
  ctx.font = font(size);
  size *= Math.min(1, (w * 0.62) / Math.max(1, ctx.measureText(label).width));
  ctx.font = font(size);
  const plateW = ctx.measureText(label).width + size * 1.7;
  const plateH = size * 2.1;
  const left = (w - plateW) / 2;
  const top = (h - plateH) / 2;
  const plate = ctx.createLinearGradient(left, top, left + plateW * 0.3, top + plateH);
  // White letters need the darker end of the metal.
  const shades =
    tints.ink === "#ffffff" ? [tints.mid, tints.dark] : [tints.bright, tints.light, tints.mid];
  shades.forEach((shade, index) => {
    plate.addColorStop(index / (shades.length - 1), shade);
  });
  ctx.save();
  ctx.shadowColor = "rgba(50,30,0,0.45)";
  ctx.shadowBlur = size * 0.3;
  ctx.shadowOffsetY = size * 0.1;
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.roundRect(left, top, plateW, plateH, plateH / 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(60,36,0,0.38)";
  ctx.beginPath();
  ctx.roundRect(
    left + size * 0.2,
    top + size * 0.2,
    plateW - size * 0.4,
    plateH - size * 0.4,
    plateH,
  );
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = tints.inkEdge;
  ctx.fillText(label, w / 2, h / 2 + size * 0.06 + 1);
  ctx.fillStyle = tints.ink;
  ctx.fillText(label, w / 2, h / 2 + size * 0.06);
}

/** Torn shapes the scratch is built from. A round brush would look like an eraser. */
export function tornStamps(radius: number, dpr: number): HTMLCanvasElement[] {
  const random = seededRandom(5);
  return Array.from({ length: 7 }, () => {
    const canvas = document.createElement("canvas");
    const size = Math.ceil(radius * 2.5 * dpr);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    ctx.translate(size / 2, size / 2);
    ctx.beginPath();
    // Uneven corners: evenly spaced ones would leave an edge like the teeth of a saw.
    let bump = random();
    for (let angle = 0; angle < TAU; angle += 0.07 + random() * 0.2) {
      if (random() < 0.45) bump = random();
      const reach = radius * dpr * (0.87 + bump * 0.16 + random() * 0.045);
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
    ctx.closePath();
    ctx.fill();
    return canvas;
  });
}

/** Keeps count of the cleared share on a coarse grid, which is far cheaper than reading pixels. */
export class ClearedGrid {
  private readonly cols = 54;
  private readonly rows = 34;
  private cells = new Uint8Array(54 * 34);
  private cleared = 0;

  get share(): number {
    return this.cleared / this.cells.length;
  }

  reset(): void {
    this.cells.fill(0);
    this.cleared = 0;
  }

  /** Marks a disc, in fractions of the foil. Returns the share it newly cleared. */
  clear(x: number, y: number, rx: number, ry: number): number {
    const { cols, rows, cells } = this;
    const before = this.cleared;
    const toRow = Math.min(rows - 1, Math.floor((y + ry) * rows));
    const toCol = Math.min(cols - 1, Math.floor((x + rx) * cols));
    for (let row = Math.max(0, Math.floor((y - ry) * rows)); row <= toRow; row += 1) {
      const dy = ((row + 0.5) / rows - y) / ry;
      for (let col = Math.max(0, Math.floor((x - rx) * cols)); col <= toCol; col += 1) {
        const dx = ((col + 0.5) / cols - x) / rx;
        const cell = row * cols + col;
        if (cells[cell] || dx * dx + dy * dy > 1) continue;
        cells[cell] = 1;
        this.cleared += 1;
      }
    }
    return (this.cleared - before) / cells.length;
  }
}
