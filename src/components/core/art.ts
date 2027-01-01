import { clamp, seededRandom } from "./utils";

/** A picture for components that show images. */
export interface ImageItem {
  src: string;
  /** Read by screen readers. Leave empty only when the picture adds nothing. */
  alt?: string;
  title?: string;
  text?: string;
}

interface SceneRecipe {
  title: string;
  alt: string;
  sky: readonly [string, string, string];
  /** Centre x, centre y and radius in percent of the picture, then colour. */
  sun: readonly [number, number, number, string];
  /** Ridge colours from far to near. */
  ridges: readonly string[];
  /** 0 is flat water or dunes, 1 is sharp peaks. */
  roughness: number;
  /** Height of the farthest ridge, from 0 (top) to 1 (bottom). */
  horizon: number;
  extra?: "stars" | "trees" | "city" | "water" | "clouds";
  seed: number;
}

const SCENES = {
  fjord: {
    title: "Fjord",
    alt: "Blue mountains above a calm fjord",
    sky: ["#0f3d5c", "#4f9bb5", "#f6d7a8"],
    sun: [68, 36, 7, "#fff1cf"],
    ridges: ["#6c9fb0", "#3c7086", "#1f4c62", "#0f2f42"],
    roughness: 0.9,
    horizon: 0.42,
    extra: "water",
    seed: 7,
  },
  dunes: {
    title: "Dunes",
    alt: "Orange sand dunes under a pale sun",
    sky: ["#f2a65a", "#f7c68b", "#fde9c9"],
    sun: [30, 30, 9, "#fffaf0"],
    ridges: ["#e79a55", "#cf7a3c", "#a9552a", "#74351d"],
    roughness: 0.12,
    horizon: 0.5,
    seed: 21,
  },
  forest: {
    title: "Forest",
    alt: "Misty pine forest in the morning",
    sky: ["#173f35", "#5f9c7d", "#e6f2c9"],
    sun: [52, 30, 8, "#fbffe3"],
    ridges: ["#86b598", "#4f8a6c", "#28604a", "#123a2e"],
    roughness: 0.5,
    horizon: 0.44,
    extra: "trees",
    seed: 33,
  },
  aurora: {
    title: "Aurora",
    alt: "Green northern lights over snowy peaks",
    sky: ["#060b26", "#11365a", "#2fb18b"],
    sun: [78, 20, 3.5, "#e9fbff"],
    ridges: ["#2b5c78", "#1c3f5c", "#122a44", "#0a172a"],
    roughness: 0.85,
    horizon: 0.55,
    extra: "stars",
    seed: 48,
  },
  coast: {
    title: "Coast",
    alt: "Turquoise sea below soft clouds",
    sky: ["#2f86d6", "#8accf0", "#f4fbff"],
    sun: [24, 24, 6, "#ffffff"],
    ridges: ["#58c3cf", "#2aa3b8", "#137f9d", "#f0d9a8"],
    roughness: 0.08,
    horizon: 0.52,
    extra: "clouds",
    seed: 59,
  },
  city: {
    title: "City",
    alt: "City skyline at dusk",
    sky: ["#1b1145", "#7a2f86", "#ff8f6b"],
    sun: [50, 50, 12, "#ffd9a0"],
    ridges: ["#6a2f7c", "#43205f", "#2a1446", "#160a2b"],
    roughness: 0.3,
    horizon: 0.58,
    extra: "city",
    seed: 64,
  },
  canyon: {
    title: "Canyon",
    alt: "Red canyon walls at sunset",
    sky: ["#3c1f4f", "#c4515a", "#ffc27a"],
    sun: [72, 42, 8, "#fff0c7"],
    ridges: ["#c2604f", "#943f3d", "#642a33", "#3a1724"],
    roughness: 0.65,
    horizon: 0.46,
    seed: 72,
  },
  meadow: {
    title: "Meadow",
    alt: "Green hills under a bright spring sky",
    sky: ["#54a7e8", "#a9dcf7", "#fdf8d8"],
    sun: [80, 22, 7, "#fffbe0"],
    ridges: ["#a5cf7a", "#77b255", "#4b8f3f", "#2b6632"],
    roughness: 0.25,
    horizon: 0.52,
    extra: "clouds",
    seed: 85,
  },
} satisfies Record<string, SceneRecipe>;

export type SceneName = keyof typeof SCENES;

export const SCENE_NAMES = Object.keys(SCENES) as SceneName[];

const f = (value: number) => value.toFixed(1).replace(/\.0$/, "");

/** Jagged or rolling outline between two heights, by midpoint displacement. */
function ridgeHeights(base: number, sway: number, roughness: number, random: () => number) {
  let points = [base + (random() - 0.5) * sway, base + (random() - 0.5) * sway];
  let spread = sway;
  for (let pass = 0; pass < 5; pass += 1) {
    const next: number[] = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i]!;
      const b = points[i + 1]!;
      next.push(a, (a + b) / 2 + (random() - 0.5) * spread);
    }
    next.push(points[points.length - 1]!);
    points = next;
    spread *= 0.3 + roughness * 0.28;
  }
  return points;
}

function ridgePath(points: readonly number[], w: number, h: number, smooth: boolean): string {
  const dx = w / (points.length - 1);
  let d = `M0 ${f(points[0]!)}`;
  for (let i = 1; i < points.length; i += 1) {
    const x = i * dx;
    const y = points[i]!;
    d += smooth
      ? `C${f(x - dx / 2)} ${f(points[i - 1]!)} ${f(x - dx / 2)} ${f(y)} ${f(x)} ${f(y)}`
      : `L${f(x)} ${f(y)}`;
  }
  return `${d}V${h}H0Z`;
}

function buildScene(recipe: SceneRecipe, w: number, h: number): string {
  const random = seededRandom(recipe.seed);
  const [top, middle, bottom] = recipe.sky;
  const [sunX, sunY, sunR, sunColor] = recipe.sun;
  const side = Math.min(w, h);
  const cx = (sunX / 100) * w;
  const cy = (sunY / 100) * h;
  const r = (sunR / 100) * side;
  const horizon = recipe.horizon * h;
  const parts: string[] = [
    `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".45" stop-color="${middle}"/><stop offset=".8" stop-color="${bottom}"/></linearGradient>`,
    `<radialGradient id="g"><stop stop-color="${sunColor}" stop-opacity=".75"/><stop offset="1" stop-color="${sunColor}" stop-opacity="0"/></radialGradient></defs>`,
    `<path fill="url(#s)" d="M0 0h${w}v${h}H0z"/>`,
  ];

  if (recipe.extra === "stars") {
    for (let i = 0; i < 70; i += 1) {
      const size = 0.4 + random() * 1.3;
      parts.push(
        `<circle cx="${f(random() * w)}" cy="${f(random() * horizon)}" r="${f(size)}" fill="#fff" opacity="${f(0.3 + random() * 0.7)}"/>`,
      );
    }
    for (let i = 0; i < 3; i += 1) {
      const y = h * (0.2 + i * 0.09);
      parts.push(
        `<path d="M${f(-w * 0.1)} ${f(y + h * 0.16)}C${f(w * 0.25)} ${f(y - h * 0.22)} ${f(w * 0.55)} ${f(y + h * 0.3)} ${f(w * 1.1)} ${f(y - h * 0.08)}" fill="none" stroke="${["#4dffb8", "#39d3c5", "#8f7bff"][i]}" stroke-width="${f(h * 0.1)}" opacity=".16"/>`,
      );
    }
  }

  parts.push(
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 4)}" fill="url(#g)"/>`,
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${sunColor}"/>`,
  );

  if (recipe.extra === "clouds") {
    for (let i = 0; i < 4; i += 1) {
      const x = ((i + random() * 0.7) / 4) * w;
      const y = h * (0.1 + random() * 0.24);
      const size = side * (0.05 + random() * 0.05);
      parts.push(
        `<g fill="#fff" opacity=".82"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(size * 2.3)}" ry="${f(size * 0.55)}"/><circle cx="${f(x - size * 0.6)}" cy="${f(y - size * 0.4)}" r="${f(size * 0.75)}"/><circle cx="${f(x + size * 0.5)}" cy="${f(y - size * 0.55)}" r="${f(size)}"/></g>`,
      );
    }
  }

  const count = recipe.ridges.length;
  recipe.ridges.forEach((color, index) => {
    const depth = index / (count - 1);
    const base = horizon + (h * 0.94 - horizon) * depth * 0.86;
    const sway = h * (0.06 + recipe.roughness * 0.3) * (1 - depth * 0.45);

    if (recipe.extra === "city") {
      let x = -4;
      let d = `M-4 ${h}`;
      while (x < w) {
        const width = side * (0.035 + random() * 0.06);
        const y = base - h * random() * (0.3 - depth * 0.16);
        d += `V${f(y)}H${f(x + width)}`;
        if (depth > 0.3) {
          for (let wy = y + side * 0.025; wy < h; wy += side * 0.035) {
            if (random() < 0.45) {
              parts.push(
                `<!--${index}--><path fill="#ffd98a" opacity=".75" d="M${f(x + width * 0.3)} ${f(wy)}h${f(side * 0.01)}v${f(side * 0.014)}h-${f(side * 0.01)}z"/>`,
              );
            }
          }
        }
        x += width;
      }
      // Windows were queued first; move the buildings of this row behind them.
      const firstWindow = parts.findIndex((part) => part.startsWith(`<!--${index}-->`));
      const building = `<path fill="${color}" d="${d}V${h}Z"/>`;
      if (firstWindow < 0) parts.push(building);
      else parts.splice(firstWindow, 0, building);
      return;
    }

    const points = ridgeHeights(base, sway, recipe.roughness, random);
    parts.push(`<path fill="${color}" d="${ridgePath(points, w, h, recipe.roughness < 0.6)}"/>`);

    if (recipe.extra === "trees" && index > 0) {
      const trees = Math.round((w / side) * (34 - index * 6));
      let d = "";
      for (let i = 0; i < trees; i += 1) {
        const x = ((i + random()) / trees) * w;
        const at = clamp(Math.round((x / w) * (points.length - 1)), 0, points.length - 1);
        const y = points[at]! + h * 0.02;
        const size = side * (0.05 + random() * 0.05) * (0.6 + index * 0.35);
        d += `M${f(x)} ${f(y - size * 1.7)}l${f(size * 0.42)} ${f(size * 1.8)}h-${f(size * 0.84)}z`;
      }
      parts.push(`<path fill="${color}" d="${d}"/>`);
    }
  });

  if (recipe.extra === "water") {
    const y = h * 0.8;
    parts.push(
      `<path fill="#2f7f97" d="M0 ${f(y)}H${w}V${h}H0z"/>`,
      `<path fill="${sunColor}" opacity=".35" d="M${f(cx - r)} ${f(y)}h${f(r * 2)}l${f(r * 1.4)} ${f(h - y)}h-${f(r * 4.8)}z"/>`,
    );
    for (let i = 0; i < 14; i += 1) {
      parts.push(
        `<path stroke="#dff6ff" stroke-width="${f(side * 0.004)}" opacity=".4" d="M${f(random() * w)} ${f(y + random() * (h - y))}h${f(side * (0.05 + random() * 0.14))}"/>`,
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${parts.join("").replace(/<!--\d+-->/g, "")}</svg>`;
}

const cache = new Map<string, string>();

/**
 * A landscape drawn in SVG, as a data URI for `<img src>`, `background-image` or a canvas
 * (it never taints one). The same arguments always give the same picture, so it is safe
 * to render on the server.
 */
export function sceneImage(name: SceneName, width = 960, height = 600): string {
  const key = `${name}:${width}x${height}`;
  let uri = cache.get(key);
  if (!uri) {
    const svg = buildScene(SCENES[name] ?? SCENES.fjord, width, height);
    uri = `data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%22/g, "'")}`;
    cache.set(key, uri);
  }
  return uri;
}

/** `count` built-in pictures with titles and alt texts, for an `images` prop's default. */
export function sceneItems(count: number, width?: number, height?: number): ImageItem[] {
  return Array.from({ length: count }, (_, index) => {
    const name = SCENE_NAMES[index % SCENE_NAMES.length]!;
    const { title, alt } = SCENES[name];
    return { src: sceneImage(name, width, height), title, alt };
  });
}
