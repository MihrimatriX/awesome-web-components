import { clamp, seededRandom } from "../core/utils";

/**
 * Very wide, so every box shape finds a composed cut in the middle: a panorama shows all of
 * it, a phone only the central sixth.
 */
const W = 2400;
const H = 900;
const CENTER = W / 2;

type Random = () => number;
type Spot = readonly [x: number, y: number];

const at = (x: number, y: number) => `${Math.round(x)} ${Math.round(y)}`;

/** Roughens the lines between the given summits and saddles. */
function ridge(spots: readonly Spot[], rough: number, random: Random): Spot[] {
  let line = [...spots];
  for (let pass = 0, size = rough; pass < 4; pass += 1, size *= 0.52) {
    const next: Spot[] = [];
    line.forEach((spot, index) => {
      const after = line[index + 1];
      next.push(spot);
      if (!after) return;
      const span = after[0] - spot[0];
      next.push([
        spot[0] + span * (0.42 + random() * 0.16),
        (spot[1] + after[1]) / 2 + (random() - 0.5) * size * Math.min(1, span / 60),
      ]);
    });
    line = next;
  }
  return line;
}

const fill = (line: readonly Spot[]) => `M0 ${H}L${line.map(([x, y]) => at(x, y)).join("L")}V${H}Z`;

function heightAt(line: readonly Spot[], x: number): number {
  const next = line.findIndex((spot) => spot[0] >= x);
  const b = line[next] ?? line[line.length - 1]!;
  const a = line[next - 1] ?? b;
  return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}

/** The flank turned away from the sun: everything between a crooked spine and the skyline. */
function shade(line: readonly Spot[], summit: Spot, reach: number, fall: number, random: Random) {
  const side = summit[0] < CENTER + 60 ? -1 : 1;
  const top = heightAt(line, summit[0]);
  const end = summit[0] + side * reach;
  const skyline = line.filter(([x]) =>
    side < 0 ? x < summit[0] && x > end : x > summit[0] && x < end,
  );
  if (side > 0) skyline.reverse();
  const spine: string[] = [];
  for (let i = 1; i <= 7; i += 1) {
    const sway = (i % 2 ? 1 : -1) * (6 + random() * 15) * (0.5 + i * 0.16);
    spine.push(at(summit[0] - side * i * 4 + sway, top + (fall * i) / 7));
  }
  return `M${at(summit[0], top)}L${spine.join("L")}L${skyline.map(([x, y]) => at(x, y)).join("L")}Z`;
}

/** Snow on a summit, running down the gullies in tongues. */
function snow(line: readonly Spot[], summit: Spot, depth: number, random: Random): string {
  const top = heightAt(line, summit[0]);
  const cap = line.filter(([x, y]) => Math.abs(x - summit[0]) < depth * 2.4 && y < top + depth);
  const first = cap[0];
  const last = cap[cap.length - 1];
  if (!first || !last) return "";
  const teeth = 8;
  const hem: string[] = [];
  for (let i = 1; i < teeth; i += 1) {
    const x = last[0] + ((first[0] - last[0]) * i) / teeth;
    const middle = 1 - Math.abs(i / teeth - 0.5) * 1.1;
    hem.push(
      at(
        x,
        heightAt(line, x) +
          depth * middle * (i % 2 ? 0.25 + random() * 0.3 : 0.75 + random() * 0.6),
      ),
    );
  }
  return `M${cap.map(([x, y]) => at(x, y)).join("L")}L${hem.join("L")}Z`;
}

/** One pine: a slim crown with drooping, uneven branches. */
export function pine(x: number, foot: number, height: number, random: Random): string {
  const tiers = Math.round(clamp(height / 16, 5, 19));
  const width = height * (0.19 + random() * 0.05);
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 1; i <= tiers; i += 1) {
    const part = i / tiers;
    const y = foot - height * (1 - part * 0.93);
    const reach = width * part ** 0.9;
    const drop = height * 0.018;
    right.push(
      `L${at(x + reach * (0.74 + random() * 0.4), y + drop)}L${at(x + reach * 0.4, y - drop * 1.3)}`,
    );
    left.unshift(
      `L${at(x - reach * 0.4, y - drop * 1.3)}L${at(x - reach * (0.74 + random() * 0.4), y + drop)}`,
    );
  }
  const trunk = Math.max(1, height * 0.016);
  return `M${at(x, foot - height)}${right.join("")}L${at(x + trunk, foot - height * 0.07)}V${Math.round(foot + 12)}H${Math.round(x - trunk)}V${Math.round(foot - height * 0.07)}${left.join("")}Z`;
}

function wave(ground: number, sway: number, phase: number) {
  return (x: number) =>
    ground + Math.sin(x / 330 + phase) * sway + Math.sin(x / 121 + phase * 2.3) * sway * 0.28;
}

function floor(groundAt: (x: number) => number): string {
  let path = `M0 ${H}`;
  for (let x = 0; x <= W; x += 60) path += `L${at(x, groundAt(x))}`;
  return `${path}V${H}Z`;
}

function stand(
  groundAt: (x: number) => number,
  count: number,
  tall: number,
  phase: number,
  random: Random,
): string {
  let path = "";
  for (let i = 0; i < count; i += 1) {
    const x = ((i + 0.1 + random() * 0.8) / count) * W;
    // Groups and clearings, and lower trees in the middle so the valley stays open.
    const group = 0.62 + 0.38 * Math.sin(x / 105 + phase * 3);
    const open = 0.62 + 0.38 * Math.min(1, Math.abs(x - CENTER) / 620);
    path += pine(x, groundAt(x) + 8, tall * (0.62 + random() * 0.6) * group * open, random);
  }
  return path;
}

interface Tone {
  /** Colour at the skyline and in the mist at its foot. */
  color: string;
  mist: string;
  shade: string;
  snow: string;
}

type Draw = (random: Random) => {
  base: string;
  shades?: string;
  snows?: string;
  extra?: (dusk: boolean) => string;
};

interface LayerArt {
  name: string;
  top: number;
  day: Tone;
  dusk: Tone;
  draw: Draw;
}

const range =
  (
    spots: readonly Spot[],
    rough: number,
    summits: readonly [number, number, number, number][],
  ): Draw =>
  (random) => {
    const line = ridge(spots, rough, random);
    const flat = (paths: string[]) => paths.join("");
    return {
      base: fill(line),
      shades: flat(summits.map(([i, reach, drop]) => shade(line, spots[i]!, reach, drop, random))),
      snows: flat(summits.map(([i, , , cap]) => (cap ? snow(line, spots[i]!, cap, random) : ""))),
    };
  };

const tone = (color: string, mist: string, dark = color, white = "#fff"): Tone => ({
  color,
  mist,
  shade: dark,
  snow: white,
});

const LAYERS: readonly LayerArt[] = [
  {
    name: "far",
    top: 340,
    day: tone("#9cc7da", "#e3f0ea", "#84b4cd", "#f6fcff"),
    dusk: tone("#a8567f", "#f59a6c", "#8c4678", "#ffc9a8"),
    draw: range(
      [
        [0, 470],
        [170, 392],
        [330, 452],
        [520, 352],
        [700, 430],
        [850, 388],
        [1010, 446],
        [1200, 420],
        [1340, 452],
        [1500, 366],
        [1660, 440],
        [1850, 345],
        [2040, 436],
        [2230, 372],
        [2400, 440],
      ],
      34,
      [
        [1, 130, 120, 30],
        [3, 160, 150, 44],
        [5, 120, 90, 26],
        [9, 140, 130, 40],
        [11, 160, 160, 48],
        [13, 130, 110, 34],
      ],
    ),
  },
  {
    name: "mid",
    top: 400,
    day: tone("#5f9db6", "#c3e0dd", "#4784a3", "#f4fbfd"),
    dusk: tone("#6f3d78", "#d3708a", "#56306c", "#f3a497"),
    draw: range(
      [
        [0, 520],
        [210, 430],
        [400, 530],
        [610, 470],
        [780, 402],
        [960, 520],
        [1110, 556],
        [1260, 560],
        [1420, 500],
        [1600, 396],
        [1780, 508],
        [1960, 452],
        [2160, 540],
        [2400, 470],
      ],
      46,
      [
        [1, 190, 190, 52],
        [3, 110, 110, 20],
        [4, 190, 220, 66],
        [8, 120, 110, 0],
        [9, 200, 230, 72],
        [11, 160, 150, 40],
      ],
    ),
  },
  {
    name: "near",
    top: 530,
    day: tone("#3c8084", "#9ecbb9", "#2f6d76"),
    dusk: tone("#46306c", "#8d4c82", "#38285f"),
    draw: (random) => {
      const spots: Spot[] = [
        [0, 560],
        [190, 520],
        [420, 590],
        [640, 548],
        [860, 622],
        [1090, 655],
        [1310, 650],
        [1510, 600],
        [1730, 540],
        [1960, 604],
        [2180, 530],
        [2400, 580],
      ];
      const line = ridge(spots, 30, random);
      let trees = "";
      for (let i = 0; i < 190; i += 1) {
        const x = ((i + random()) / 190) * W;
        trees += pine(x, heightAt(line, x) + 5, 15 + random() * 17, random);
      }
      return {
        base: fill(line) + trees,
        shades: [1, 3, 8, 10].map((i) => shade(line, spots[i]!, 190, 170, random)).join(""),
      };
    },
  },
  {
    name: "hills",
    top: 640,
    day: tone("#2b6b60", "#6fa98c"),
    dusk: tone("#2c2356", "#5f3a72"),
    draw: (random) => {
      const ground = wave(684, 24, 1.1);
      return {
        base: floor(ground) + stand(ground, 105, 72, 0.7, random),
        extra: cabin,
      };
    },
  },
  {
    name: "forest",
    top: 700,
    day: tone("#174a43", "#2f6d5b"),
    dusk: tone("#1a1740", "#33265c"),
    draw: (random) => {
      const ground = wave(790, 20, 3.4);
      return { base: floor(ground) + stand(ground, 66, 150, 2.2, random) };
    },
  },
];

/** A cabin at the edge of the wood; its windows light up at dusk. */
function cabin(dusk: boolean): string {
  const wall = dusk ? "#1a1538" : "#7b4a35";
  const roof = dusk ? "#110e2a" : "#45302d";
  const pane = dusk ? "#ffd27a" : "#cfe6e3";
  const glow = dusk ? `<circle cx="1322" cy="668" r="62" fill="url(#w)"/>` : "";
  return (
    `${glow}<path fill="${wall}" d="M1293 655h58v34h-58z"/>` +
    `<path fill="${roof}" d="M1283 658l39-27 39 27v4h-78zM1340 630h8v16l-8-6z"/>` +
    `<path fill="${pane}" d="M1301 664h12v11h-12zM1332 664h12v11h-12z"/><path fill="${roof}" d="M1317 666h11v23h-11z"/>`
  );
}

function uri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%22/g, "'")}`;
}

const svg = (width: number, height: number, body: string) =>
  uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );

function paint(layer: LayerArt, dusk: boolean): string {
  const { color, mist, shade: dark, snow: white } = dusk ? layer.dusk : layer.day;
  // The same seed for day and dusk, so both pictures have the same outline.
  const { base, shades, snows, extra } = layer.draw(seededRandom(layer.top));
  const ramp = (id: string, from: string) =>
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${layer.top}" x2="0" y2="${layer.top + 260}"><stop stop-color="${from}"/><stop offset="1" stop-color="${mist}"/></linearGradient>`;
  return svg(
    W,
    H,
    `<defs>${ramp("a", color)}${ramp("b", dark)}<radialGradient id="w"><stop stop-color="#ffc56a" stop-opacity=".75"/><stop offset="1" stop-color="#ffa95a" stop-opacity="0"/></radialGradient></defs>` +
      `<path fill="url(#a)" d="${base}"/>` +
      (shades ? `<path fill="url(#b)" d="${shades}"/>` : "") +
      (snows ? `<path fill="${white}" fill-opacity=".9" d="${snows}"/>` : "") +
      (extra?.(dusk) ?? ""),
  );
}

/** The ground you walk into: grass, ferns and the tops of young pines. */
function foreground(color: string): string {
  const random = seededRandom(41);
  const ground = wave(60, 10, 0.9);
  let path = "M0 120";
  for (let x = 0; x <= W; x += 60) path += `L${at(x, ground(x))}`;
  path += "V120Z";
  for (let i = 0; i < 300; i += 1) {
    const x = random() * W;
    const y = ground(x) + 4;
    const tall = 12 + random() * 26;
    const lean = (random() - 0.5) * 22;
    path += `M${at(x - 3, y)}Q${at(x + lean * 0.3, y - tall * 0.6)} ${at(x + lean, y - tall)}Q${at(x + lean * 0.5 + 3, y - tall * 0.5)} ${at(x + 4, y)}Z`;
  }
  return svg(W, 120, `<path fill="${color}" d="${path}"/>`);
}

/** Two tall pines that frame the view and step aside. */
function frame(color: string, seed: number): string {
  const random = seededRandom(seed);
  const trees =
    pine(150, 900, 830, random) +
    pine(300, 905, 560, random) +
    pine(20, 905, 640, random) +
    pine(405, 910, 300, random);
  return svg(460, H, `<path fill="${color}" d="${trees}"/>`);
}

export interface ParallaxPicture {
  name: string;
  day: string;
  dusk: string;
}

let pictures: ParallaxPicture[] | undefined;

/** Every picture of the landscape, by day and at dusk. Drawn once, in the browser. */
export function parallaxPictures(): ParallaxPicture[] {
  pictures ??= [
    ...LAYERS.map((layer) => ({
      name: layer.name,
      day: paint(layer, false),
      dusk: paint(layer, true),
    })),
    { name: "front", day: foreground("#0b2c2b"), dusk: foreground("#0d0b24") },
    { name: "left", day: frame("#0f3a36", 7), dusk: frame("#120f2e", 7) },
    { name: "right", day: frame("#0f3a36", 23), dusk: frame("#120f2e", 23) },
  ];
  return pictures;
}

/** Stars of the evening sky as one background, in shares of the box. */
export const STARS = (() => {
  const random = seededRandom(5);
  return Array.from({ length: 46 }, () => {
    const size = 0.6 + random() ** 3 * 1.2;
    const light = 0.45 + random() * 0.5;
    return `radial-gradient(circle at ${(random() * 100).toFixed(1)}% ${(random() ** 1.4 * 100).toFixed(1)}%, rgb(255 246 226 / ${light.toFixed(2)}) ${size.toFixed(2)}px, transparent ${(size + 0.8).toFixed(2)}px)`;
  }).join(",");
})();
