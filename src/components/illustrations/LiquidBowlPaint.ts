/** Colours of the liquids: any CSS colour in, a set of matching shades out. */
export type Rgb = readonly [number, number, number];

export interface Paint {
  light: string;
  pale: string;
  base: string;
  deep: string;
  dark: string;
  darkTone: Rgb;
  /** The dark shade without any opacity, so a gradient to it stays in the same hue. */
  shadeless: string;
  halo: HTMLCanvasElement;
}

export const WHITE: Rgb = [255, 255, 255];
const INK: Rgb = [8, 4, 24];

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const css = ([r, g, b]: Rgb, alpha = 1) =>
  `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)} / ${alpha})`;

/** Any CSS colour as numbers, read back from a painted pixel. */
export function createColorReader(): (color: string) => Rgb {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  return (color) => {
    if (!ctx) return WHITE;
    ctx.fillStyle = "#fff";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r = 255, g = 255, b = 255] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
}

export function createPaint(color: Rgb): Paint {
  const halo = document.createElement("canvas");
  halo.width = 128;
  halo.height = 128;
  const ctx = halo.getContext("2d");
  if (ctx) {
    const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 8; i += 1) fade.addColorStop(i / 8, css(color, (1 - i / 8) ** 2.2));
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 128, 128);
  }
  const darkTone = mix(color, INK, 0.62);
  return {
    light: css(mix(color, WHITE, 0.38)),
    pale: css(mix(color, WHITE, 0.74)),
    base: css(color),
    deep: css(mix(color, INK, 0.3)),
    dark: css(darkTone),
    darkTone,
    shadeless: css(darkTone, 0),
    halo,
  };
}
