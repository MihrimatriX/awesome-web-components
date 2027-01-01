import { seededRandom, TAU } from "../core/utils";

/** The map is drawn for a flight straight up: the start is at the bottom, the sea on the right. */
const W = 1000;
const H = 6000;

type Random = () => number;
const n = (value: number) => Math.round(value);

/** 1 at `at`, fading to 0 over `width`. */
const bump = (y: number, at: number, width: number) => Math.exp(-(((y - at) / width) ** 2));

/** Where land meets water at height `y`: a harbour, a wide bay and, at the end, a cape. */
function coast(y: number): number {
  return (
    420 +
    52 * Math.sin(y / 430 + 0.6) +
    26 * Math.sin(y / 171 + 2) +
    9 * Math.sin(y / 61) -
    150 * bump(y, 3680, 420) +
    205 * bump(y, 960, 250) -
    60 * bump(y, 5080, 210)
  );
}

/** Everything left of the shoreline moved by `offset`; `rough` makes the edge wander. */
function shore(offset: number, rough = 0, seed = 1, step = 50): string {
  let d = `M-20 ${H + 20}`;
  for (let y = H + 20; y >= -60; y -= step) {
    const wander = rough * (Math.sin(y / 83 + seed * 7) * 0.6 + Math.sin(y / 37 + seed * 3) * 0.4);
    d += `L${n(coast(y) + offset + wander)} ${n(y)}`;
  }
  return `${d}L-20 -60Z`;
}

/** An uneven round shape, for islands, rocks and reefs. */
function blob(x: number, y: number, r: number, seed: number, stretch = 1): string {
  const points = Math.max(7, Math.min(16, n(r / 5)));
  const at = (i: number) => {
    const a = (i / points) * TAU;
    const reach = r * (1 + 0.13 * Math.sin(a * 2 + seed) + 0.1 * Math.sin(a * 3 + seed * 2.3));
    return [x + Math.cos(a) * reach, y + Math.sin(a) * reach * stretch] as const;
  };
  let d = "";
  for (let i = 0; i < points; i += 1) {
    const [ax, ay] = at(i);
    const [bx, by] = at(i + 1);
    const mid = `${n((ax + bx) / 2)} ${n((ay + by) / 2)}`;
    d += i === 0 ? `M${mid}` : `Q${n(ax)} ${n(ay)} ${mid}`;
  }
  const [ax, ay] = at(0);
  const [bx, by] = at(1);
  return `${d}Q${n(ax)} ${n(ay)} ${n((ax + bx) / 2)} ${n((ay + by) / 2)}Z`;
}

const dot = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0-${n(r * 2)} 0`;

const fill = (color: string, d: string, extra = "") => `<path fill="${color}" d="${d}"${extra}/>`;
const line = (color: string, width: number, d: string, extra = "") =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"${extra}/>`;
const SHADOW = "#0b2b35";

/** Water from deep to shallow, as contour bands around `shape(offset)`. */
const WATER: readonly [offset: number, color: string][] = [
  [330, "#0d5580"],
  [262, "#0f638c"],
  [204, "#127598"],
  [156, "#1789a4"],
  [116, "#249fae"],
  [82, "#42b6b7"],
  [54, "#6ccbc1"],
  [30, "#9fdfcf"],
];

function house(x: number, y: number, w: number, h: number, angle: number, roof: number): string {
  const [light, dark] = [
    ["#e8764f", "#bf5036"],
    ["#f0a06a", "#cc7443"],
    ["#f4efe4", "#cfc8b8"],
    ["#d95f48", "#a8412f"],
  ][roof % 4] as [string, string];
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)})"><path fill="${SHADOW}" opacity=".32" d="M4 5h${w}v${h}h-${w}z"/><path fill="${light}" d="M0 0h${w / 2}v${h}H0z"/><path fill="${dark}" d="M${w / 2} 0h${w / 2}v${h}h-${w / 2}z"/></g>`;
}

/** A boat from above, pointing along `angle`; `wake` draws the trail of a moving one. */
function boat(x: number, y: number, size: number, angle: number, color: string, wake = 0): string {
  const trail = wake
    ? `<path fill="url(#w)" d="M-3 9Q-8 ${n(wake * 0.5)}-${n(wake * 0.2)} ${wake}L0 ${n(wake * 0.6)}L${n(wake * 0.2)} ${wake}Q8 ${n(wake * 0.5)} 3 9z"/><path fill="#fff" opacity=".7" d="M-2 10L0 ${n(wake * 0.42)}L2 10z"/>`
    : "";
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(${size})">${trail}<path fill="${SHADOW}" opacity=".35" d="M3-9C9-3 9 8 7 14H-1z"/><path fill="#fff" d="M0-13C6-6 6 6 4 12h-8C-6 6-6-6 0-13z"/><path fill="${color}" d="M0-6C3-2 3 4 2 8h-4C-3 4-3-2 0-6z"/></g>`;
}

function sail(x: number, y: number, size: number, angle: number, color: string): string {
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(${size})"><path fill="${SHADOW}" opacity=".3" d="M5-10C26 0 28 16 20 26L4 16z"/><path fill="#fff" opacity=".35" d="M-2 14L-8 48L0 38L8 48L2 14z"/><path fill="#f7f3ea" d="M0-18C6-8 6 8 4 16h-8C-6 8-6-8 0-18z"/><path fill="#fff" d="M1-15C17-6 20 8 15 15L1 12z"/><path fill="${color}" d="M1-15C10-11 14-4 15 2L1 0z"/></g>`;
}

function island(x: number, y: number, r: number, seed: number, random: Random): string {
  const bands = WATER.slice(3).map(([, color], i) =>
    fill(color, blob(x, y, r * (2.15 - i * 0.24), seed + i * 0.15, 1.2)),
  );
  let trees = "";
  for (let i = 0; i < r / 4; i += 1) {
    const a = random() * TAU;
    const reach = Math.sqrt(random()) * r * 0.58;
    trees += dot(x + Math.cos(a) * reach, y + Math.sin(a) * reach * 1.2, 5 + random() * 6);
  }
  return [
    ...bands,
    line(
      "#fff",
      4,
      blob(x, y, r * 1.1, seed + 0.9, 1.2),
      ' opacity=".75" stroke-dasharray="46 9 80 14"',
    ),
    fill("#f4dfb2", blob(x, y, r, seed + 0.9, 1.2)),
    fill("#8db45c", blob(x, y, r * 0.74, seed + 1.1, 1.2)),
    fill(SHADOW, trees, ' opacity=".35" transform="translate(4 5)"'),
    fill("#4b8a4a", trees),
  ].join("");
}

function build(): string {
  const random = seededRandom(91);
  const out: string[] = [
    `<defs><linearGradient id="d" x2="1" y2="0"><stop offset=".45" stop-color="#0c5079"/><stop offset="1" stop-color="#083a60"/></linearGradient><linearGradient id="w" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`,
    `<path fill="url(#d)" d="M0 0h${W}v${H}H0z"/>`,
  ];

  // Slow swells in the deep water, then the shelf along the coast.
  for (let i = 0; i < 26; i += 1) {
    out.push(
      fill(
        i % 2 ? "#0f628f" : "#06304f",
        blob(620 + random() * 420, (i + random()) * (H / 26), 70 + random() * 120, i, 1.7),
        ' opacity=".28"',
      ),
    );
  }
  WATER.forEach(([offset, color], i) => {
    out.push(fill(color, shore(offset, 6 + offset * 0.1, i + 1)));
  });

  // Reef and islands of the third leg.
  let coral = "";
  for (let i = 0; i < 46; i += 1) {
    const y = 1980 + random() * 900;
    out.push(
      fill(
        ["#2aa9b3", "#57c4bd", "#1b8ba3"][i % 3] as string,
        blob(560 + random() * 360, y, 18 + random() * 44, i * 1.7, 1.25),
        ' opacity=".62"',
      ),
    );
    coral += dot(560 + random() * 360, 1980 + random() * 900, 3 + random() * 6);
  }
  out.push(fill("#0e6f8a", coral, ' opacity=".5"'));
  for (const [x, y, r] of [
    [742, 2760, 52],
    [836, 2440, 78],
    [650, 2250, 34],
    [778, 2030, 44],
    [930, 2140, 30],
    [880, 4260, 40],
  ] as const) {
    out.push(island(x, y, r, x / 90, random));
  }

  let ripples = "";
  for (let i = 0; i < 360; i += 1) {
    const y = random() * H;
    const x = coast(y) + 90 + random() * (W - coast(y) - 90);
    const w = 8 + random() * 22;
    ripples += `M${n(x)} ${n(y)}q${n(w / 2)}-${n(3 + random() * 4)} ${n(w)} 0`;
  }
  out.push(line("#d8f6ff", 2, ripples, ' opacity=".3" stroke-linecap="round"'));

  // Surf, beach and the green behind it.
  out.push(
    fill("#fff", shore(20, 9, 4, 25), ' opacity=".35"'),
    line("#fff", 3, shore(44, 12, 9, 25), ' opacity=".5" stroke-dasharray="70 26 130 40 30 18"'),
    fill("#fff", shore(11, 5, 6, 25)),
    fill("#d8bd88", shore(3, 5, 6, 25)),
    fill("#f3ddb0", shore(-12, 6, 2, 25)),
    fill("#c6c27c", shore(-62, 14, 3, 25)),
    fill("#8fb35c", shore(-74, 16, 3, 25)),
    fill("#79a350", shore(-128, 26, 5)),
    fill("#699447", shore(-214, 34, 8)),
  );
  for (let i = 0; i < 34; i += 1) {
    const y = random() * H;
    const x = random() * (coast(y) - 210);
    out.push(
      fill(
        ["#5d8a41", "#7fa852", "#8db35a"][i % 3] as string,
        blob(x, y, 34 + random() * 74, i * 2.1, 1.3),
        ' opacity=".3"',
      ),
    );
  }

  // Fields on the plain.
  const crops = ["#b7bf5f", "#d9c56a", "#94b854", "#a9b860", "#c8ae5c"];
  for (let i = 0; i < 17; i += 1) {
    const y = [4480, 3250, 2050][i % 3]! + Math.floor(i / 3) * 74;
    const x = -14 + (i % 2) * 96;
    if (x + 100 > coast(y) - 190) continue;
    out.push(
      `<g transform="translate(${x} ${y}) rotate(-7)"><path fill="${crops[i % 5]}" d="M0 0h90v68H0z"/>${line("#4f6f2f", 2, [12, 26, 40, 54].map((row) => `M4 ${row}h82`).join(""), ' opacity=".3"')}</g>`,
    );
  }

  // The coast road, hugging the shoreline at a distance.
  let road = "";
  for (let y = H + 20; y >= 1180; y -= 60) road += `${road ? "L" : "M"}${n(coast(y) - 168)} ${y}`;
  road += `L${n(coast(1050) - 90)} 1060`;
  out.push(
    line("#54713a", 15, road, ' stroke-linejoin="round" opacity=".6"'),
    line("#efe3c6", 9, road, ' stroke-linejoin="round"'),
  );

  // Cliffs of the cape.
  for (const [offset, color] of [
    [4, "#7d6a5b"],
    [-14, "#a08a74"],
    [-34, "#79a350"],
  ] as const) {
    let d = "";
    let back = "";
    for (let y = 1290; y >= 640; y -= 32) {
      // Runs out into the sand at both ends.
      const end = Math.abs((y - 965) / 325) ** 4;
      const rough = (random() - 0.5) * (offset > -30 ? 22 : 10) * (1 - end);
      const edge = coast(y) + offset + (-42 - offset) * end + rough;
      d += `${d ? "L" : "M"}${n(edge)} ${y}`;
      back = `L${n(coast(y) - 128 + 84 * end)} ${y}${back}`;
    }
    out.push(fill(color, `${d}${back}Z`));
  }
  let rocks = "";
  for (let i = 0; i < 16; i += 1) {
    const y = 690 + random() * 560;
    rocks += blob(coast(y) + 22 + random() * 56, y, 5 + random() * 11, i, 1.1);
  }
  out.push(
    line("#fff", 7, rocks, ' opacity=".65"'),
    fill("#5f5148", rocks),
    line("#e8dcc2", 6, `M${n(coast(1050) - 90)} 1060L${n(coast(960) - 122)} 1006`),
  );

  // Woods, in groups, kept off the road, the fields and the villages.
  let crowns = "";
  let bright = "";
  for (let i = 0; i < 1500; i += 1) {
    const y = random() * H;
    const x = random() * (coast(y) - 96);
    const grove = Math.sin(x / 74 + y / 190) + Math.sin(y / 131 - x / 120);
    const nearRoad = y > 1060 && Math.abs(x - coast(y) + 168) < 26;
    const village = Math.abs(y - 5060) < 330 || Math.abs(y - 3700) < 170;
    if (nearRoad || grove < (village ? 1.3 : 0.28)) continue;
    const r = 9 + random() * 11;
    crowns += dot(x, y, r);
    bright += dot(x - r * 0.28, y - r * 0.3, r * 0.52);
  }
  out.push(
    fill(SHADOW, crowns, ' opacity=".32" transform="translate(7 9)"'),
    fill("#3f7a43", crowns),
    fill("#62a052", bright),
  );

  // Harbour: streets of houses, a mole, jetties and moored boats.
  for (let i = 0; i < 74; i += 1) {
    const row = i % 6;
    const y = 4790 + Math.floor(i / 6) * 44 + random() * 10;
    const x = coast(y) - 84 - row * 46 - (row > 1 ? 34 : 0) + random() * 8;
    if (x < -10 || random() < 0.12) continue;
    out.push(
      house(x, y, 22 + random() * 12, 24 + random() * 8, -6 + random() * 12, n(random() * 9)),
    );
  }
  const quay = coast(5080);
  out.push(
    line(
      SHADOW,
      20,
      `M${n(quay - 20)} 5330C${n(quay + 180)} 5330 ${n(quay + 268)} 5250 ${n(quay + 272)} 5108`,
      ' opacity=".28" transform="translate(7 9)"',
    ),
    line(
      "#bfb09a",
      20,
      `M${n(quay - 20)} 5330C${n(quay + 180)} 5330 ${n(quay + 268)} 5250 ${n(quay + 272)} 5108`,
      ' stroke-linecap="round"',
    ),
    line(
      "#e5d9c2",
      11,
      `M${n(quay - 20)} 5330C${n(quay + 180)} 5330 ${n(quay + 268)} 5250 ${n(quay + 272)} 5108`,
      ' stroke-linecap="round"',
    ),
    fill("#d7513c", dot(quay + 272, 5108, 9)),
    fill("#fff", dot(quay + 272, 5108, 4)),
  );
  [5230, 5150, 5070, 4990].forEach((y, row) => {
    const from = n(coast(y) - 24);
    out.push(
      line(SHADOW, 9, `M${from} ${y + 7}h150`, ' opacity=".25"'),
      line("#c9a77c", 9, `M${from} ${y}h150`),
    );
    for (let i = 0; i < 4; i += 1) {
      const color = ["#2f6fb0", "#e0533d", "#f0b23f", "#2f8f7d"][(i + row) % 4]!;
      if (random() > 0.16) out.push(boat(from + 52 + i * 27, y + 24, 1, 178 + random() * 5, color));
    }
  });

  // White Bay: cabins behind the dunes, parasols on the sand.
  for (let i = 0; i < 15; i += 1) {
    const y = 3440 + i * 36;
    out.push(house(coast(y) - 132 + (i % 2) * 12, y, 20, 24, 8, 2 + (i % 3)));
  }
  let shade = "";
  const parasols = ["", "", ""];
  for (let i = 0; i < 46; i += 1) {
    const y = 3350 + random() * 640;
    const x = coast(y) - 18 - random() * 34;
    shade += dot(x + 5, y + 6, 6);
    parasols[i % 3] += dot(x, y, 7);
  }
  out.push(
    fill(SHADOW, shade, ' opacity=".25"'),
    ...parasols.map((d, i) => fill(["#f2553f", "#ffffff", "#2c9fc0"][i]!, d)),
  );

  // Lighthouse.
  const lamp = coast(960) - 112;
  out.push(
    `<g transform="translate(${n(lamp)} 1004)"><path fill="${SHADOW}" opacity=".35" d="M-12 6L62 84L84 66L14-8z"/><circle r="21" fill="#f6f1e6"/><circle r="15" fill="#d9472f"/><circle r="9" fill="#fff"/><circle r="5" fill="#ffd257"/></g>`,
    house(lamp - 66, 976, 30, 42, 12, 0),
  );

  for (const [x, y, size, angle, color] of [
    [730, 4700, 1.5, 24, "#e9553e"],
    [560, 3890, 1.3, -18, "#f2b33d"],
    [700, 3560, 1.7, 30, "#2f79b8"],
    [520, 3420, 1.2, -30, "#e9553e"],
    [560, 1700, 1.5, 12, "#f2b33d"],
    [880, 1180, 1.8, -24, "#e9553e"],
    [760, 560, 1.4, 30, "#2f79b8"],
  ] as const) {
    out.push(sail(x, y, size, angle, color));
  }
  out.push(
    boat(840, 5250, 1.7, 14, "#e0533d", 120),
    boat(610, 4480, 1.5, -38, "#2f6fb0", 110),
    boat(900, 3180, 1.8, 20, "#f0b23f", 140),
    boat(830, 1540, 1.6, 160, "#e0533d", 120),
    boat(640, 320, 1.6, -12, "#2f8f7d", 120),
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out.join("")}</svg>`;
}

function dataUri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%2C/g, ",").replace(/%22/g, "'")}`;
}

let map: string | undefined;

/** The coastline from above, 1000 × 6000. Drawn once, on first use. */
export function coastMap(): string {
  map ??= dataUri(build());
  return map;
}

/** Soft cumulus clouds, 420 × 300. `tint` is the colour of their shaded side. */
function cloud(seed: number, core: string, tint: string): string {
  const random = seededRandom(seed);
  let under = "";
  let puffs = "";
  for (let i = 0; i < 26; i += 1) {
    const a = random() * TAU;
    const reach = Math.sqrt(random());
    const x = 210 + Math.cos(a) * reach * 128;
    const y = 150 + Math.sin(a) * reach * 66;
    const r = 24 + (1 - reach) * 46 + random() * 16;
    under += `<circle cx="${n(x + 9)}" cy="${n(y + 12)}" r="${n(r)}" fill="url(#b)"/>`;
    puffs += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.9)}" fill="url(#a)"/>`;
  }
  const stops = (color: string, strength: number) =>
    `<stop stop-color="${color}" stop-opacity="${strength}"/><stop offset=".55" stop-color="${color}" stop-opacity="${strength * 0.7}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>`;
  return dataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="300" viewBox="0 0 420 300"><defs><radialGradient id="a">${stops(core, 0.8)}</radialGradient><radialGradient id="b">${stops(tint, 0.4)}</radialGradient><filter id="f" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox"><feTurbulence type="fractalNoise" baseFrequency=".021" numOctaves="4" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="62" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#f)"><path fill="none" d="M0 0h420v300H0z"/>${under}${puffs}</g></svg>`,
  );
}

const CLOUD_SEEDS = [5, 12, 31];
export const CLOUDS = CLOUD_SEEDS.map((seed) => cloud(seed, "#ffffff", "#9fbdd0"));
export const CLOUD_SHADOWS = CLOUD_SEEDS.map((seed) => cloud(seed, "#062a3c", "#062a3c"));
