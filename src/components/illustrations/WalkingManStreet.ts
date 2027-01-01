import { seededRandom } from "../core/utils";
import { STRIDE } from "./WalkingManGait";

/** Repeating pictures of the street as data URIs, so CSS can tile them to any width. */

export interface Tile {
  width: number;
  height: number;
  url: string;
}

const tile = (width: number, height: number, body: string): Tile => ({
  width,
  height,
  url: `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='none'>${body}</svg>`
    .replaceAll("#", "%23")
    .replaceAll("<", "%3C")
    .replaceAll(">", "%3E")}")`,
});

const box = (x: number, y: number, w: number, h: number, fill: string, extra = "") =>
  `<rect x='${Math.round(x)}' y='${Math.round(y)}' width='${Math.round(w)}' height='${Math.round(h)}' fill='${fill}'${extra}/>`;
const path = (d: string, fill: string, extra = "") => `<path d='${d}' fill='${fill}'${extra}/>`;

interface House {
  width: number;
  height: number;
  wall: string;
  trim: string;
  roof: "flat" | "gable" | "mansard";
  shop?: string;
  /** A garden with a tree instead of a house. */
  garden?: boolean;
}

const HOUSES: readonly House[] = [
  { width: 128, height: 142, wall: "#d98d6a", trim: "#f6dcc0", roof: "mansard", shop: "#3f7f78" },
  { width: 92, height: 112, wall: "#e6d2ae", trim: "#fff6e2", roof: "gable" },
  { width: 84, height: 0, wall: "", trim: "", roof: "flat", garden: true },
  { width: 146, height: 158, wall: "#8fa6a6", trim: "#dfe8e2", roof: "flat", shop: "#c8553d" },
  { width: 104, height: 128, wall: "#bf6f5b", trim: "#f3cfb4", roof: "gable" },
  { width: 118, height: 98, wall: "#eadcc4", trim: "#ffffff", roof: "mansard", shop: "#d79a3b" },
  { width: 70, height: 0, wall: "", trim: "", roof: "flat", garden: true },
  { width: 138, height: 148, wall: "#a9a2bd", trim: "#e6e0ef", roof: "mansard" },
  { width: 100, height: 118, wall: "#d8a77c", trim: "#fbe5c8", roof: "flat", shop: "#4d6a95" },
];

const HOUSE_TILE_H = 210;

function houses(): { facade: Tile; lights: Tile } {
  const random = seededRandom(11);
  let facade = "";
  let lights = "";
  let x = 0;
  const base = HOUSE_TILE_H;

  for (const house of HOUSES) {
    const { width: w, height: h, wall, trim } = house;
    if (house.garden) {
      facade += `<g fill='#55806a'><circle cx='${x + w / 2}' cy='${base - 84}' r='30'/><circle cx='${x + w / 2 - 20}' cy='${base - 66}' r='22'/><circle cx='${x + w / 2 + 20}' cy='${base - 64}' r='23'/></g>`;
      facade += `<g fill='#6d9a7c'><circle cx='${x + w / 2 - 8}' cy='${base - 92}' r='18'/><circle cx='${x + w / 2 - 24}' cy='${base - 72}' r='11'/></g>`;
      facade += box(x + w / 2 - 3, base - 60, 6, 60, "#6b4d3c");
      facade += box(x, base - 20, w, 20, "#8c6f5a") + box(x, base - 23, w, 4, "#a98a70");
      x += w;
      continue;
    }
    const top = base - h;
    if (house.roof === "gable") {
      const lift = w * 0.3;
      facade += box(x + w * 0.68, top - lift, 11, lift, "#8a5a4a");
      facade += path(
        `M${x - 4} ${top + 3}L${x + w / 2} ${top - lift}L${x + w + 4} ${top + 3}z`,
        "#6b5060",
      );
    } else if (house.roof === "mansard") {
      facade += box(x + 14, top - 36, 10, 24, "#8a5a4a");
      facade += path(
        `M${x - 3} ${top + 2}L${x + 9} ${top - 26}H${x + w - 9}L${x + w + 3} ${top + 2}z`,
        "#566079",
      );
      for (let i = 0; i < 2; i += 1) {
        const dormer = x + w * (0.3 + i * 0.4) - 8;
        facade +=
          box(dormer, top - 20, 16, 18, trim) + box(dormer + 3, top - 17, 10, 15, "#7d93a8");
        if (random() < 0.6) lights += box(dormer + 3, top - 17, 10, 15, "#ffd27a");
      }
    } else {
      facade += box(x - 2, top - 7, w + 4, 9, trim);
    }
    facade += box(x, top, w, h, wall) + box(x + w - 7, top, 7, h, "#3b2a3a", " opacity='.14'");
    facade += box(x, top, w, 4, "#3b2a3a", " opacity='.16'");

    const ground = house.shop ? 50 : 44;
    const columns = Math.max(2, Math.floor(w / 31));
    const gap = w / columns;
    for (let y = top + 16; y + 26 < base - ground; y += 36) {
      for (let c = 0; c < columns; c += 1) {
        const left = x + gap * (c + 0.5) - 8;
        facade += box(left - 2, y - 2, 20, 27, trim) + box(left, y, 16, 23, "#7d93a8");
        facade += path(`M${Math.round(left)} ${y}h9l-9 13z`, "#ffffff", " opacity='.28'");
        facade += box(left - 4, y + 25, 24, 3, trim);
        if (random() < 0.5) {
          lights += box(left, y, 16, 23, random() < 0.25 ? "#ffb45e" : "#ffd88a");
          lights += box(left + 7, y, 2, 23, "#a8642c");
        }
      }
    }
    if (house.shop) {
      const shop = base - ground;
      facade += box(x + 6, shop + 8, w - 12, ground - 8, "#2f3947");
      facade += box(x + 10, shop + 12, w * 0.55, ground - 20, "#9db4bf");
      facade += box(x + w * 0.55 + 18, shop + 12, w * 0.45 - 32, ground - 12, "#9db4bf");
      lights += box(x + 10, shop + 12, w * 0.55, ground - 20, "#ffdc96");
      lights += box(x + w * 0.55 + 18, shop + 12, w * 0.45 - 32, ground - 12, "#ffcf7d");
      const stripes = Math.round(w / 12);
      for (let i = 0; i < stripes; i += 1) {
        const stripe = w / stripes;
        facade += path(
          `M${Math.round(x + i * stripe)} ${shop}h${Math.round(stripe)}v12a${(stripe / 2).toFixed(1)} 6 0 0 1 ${-Math.round(stripe)} 0z`,
          i % 2 ? "#fff4e2" : house.shop,
        );
      }
    } else {
      const door = x + w * 0.5 - 11;
      facade += box(door - 3, base - 42, 28, 42, trim) + box(door, base - 39, 22, 39, "#4b3a4a");
      facade +=
        box(door + 3, base - 35, 16, 9, "#c9b27a") + box(door + 16, base - 19, 2, 4, "#e8c66a");
      lights += box(door + 3, base - 35, 16, 9, "#ffd88a");
    }
    x += w;
  }
  return { facade: tile(x, HOUSE_TILE_H, facade), lights: tile(x, HOUSE_TILE_H, lights) };
}

/** Far towers in two flat tones, paler with distance. */
function skyline(far: string, near: string): Tile {
  const random = seededRandom(5);
  const width = 900;
  const height = 240;
  let back = "";
  let front = "";
  for (let x = 0; x < width; x += 50) {
    const h = 128 + random() * 96;
    back += `M${x + 4} ${height}v${-Math.round(h)}h${24 + Math.round(random() * 18)}v${Math.round(h)}z`;
    if (random() < 0.3) back += `M${x + 18} ${height - Math.round(h) - 20}h3v24h-3z`;
  }
  for (let x = 0; x < width; x += 60) {
    const h = 84 + random() * 74;
    front += `M${x} ${height}v${-Math.round(h)}h${40 + Math.round(random() * 20)}v${Math.round(h)}z`;
  }
  return tile(width, height, path(back, far) + path(front, near));
}

const POST_TILE_W = 740;
const POST_TILE_H = 262;
const LAMP_X = 170;
const TREE_X = 560;

/** A lamp post, a bench and a tree on the walker's own pavement. */
const posts = tile(
  POST_TILE_W,
  POST_TILE_H,
  [
    box(LAMP_X - 2, 34, 5, 228, "#2c3344"),
    box(LAMP_X - 8, 236, 17, 26, "#2c3344"),
    box(LAMP_X - 5, 150, 11, 4, "#2c3344"),
    path(`M${LAMP_X - 2} 38c0 -24 16 -30 32 -28v5c-15 -1 -27 5 -27 23z`, "#2c3344"),
    path(`M${LAMP_X + 20} 12h22l5 12h-32z`, "#2c3344"),
    path(
      `M${TREE_X - 7} 262C${TREE_X - 3} 210 ${TREE_X - 4} 180 ${TREE_X - 5} 120H${TREE_X + 6}C${TREE_X + 5} 180 ${TREE_X + 4} 210 ${TREE_X + 9} 262z`,
      "#5b4034",
    ),
    path(`M${TREE_X - 1} 172L${TREE_X - 30} 132l5 -4L${TREE_X + 2} 158z`, "#5b4034"),
    `<g fill='#3f6f5b'><circle cx='${TREE_X}' cy='66' r='54'/><circle cx='${TREE_X - 44}' cy='98' r='36'/><circle cx='${TREE_X + 44}' cy='100' r='38'/><circle cx='${TREE_X}' cy='116' r='34'/></g>`,
    `<g fill='#578a6e'><circle cx='${TREE_X - 16}' cy='48' r='33'/><circle cx='${TREE_X - 50}' cy='88' r='21'/><circle cx='${TREE_X + 36}' cy='82' r='23'/></g>`,
    `<g fill='#74a683' opacity='.7'><circle cx='${TREE_X - 24}' cy='38' r='17'/><circle cx='${TREE_X - 54}' cy='82' r='10'/></g>`,
    box(TREE_X - 34, 255, 70, 7, "#8c7a68"),
    // Bench
    path("M318 212h5v50h-5zM404 212h5v50h-5zM322 176h4v40h-4zM401 176h4v40h-4z", "#2c3344"),
    box(312, 178, 103, 8, "#a8734b") + box(312, 190, 103, 8, "#9a6a45"),
    box(309, 208, 109, 7, "#a8734b") + box(309, 215, 109, 3, "#744b31"),
  ].join(""),
);

/** The lamp's halo and the cone of light under it. */
const lampLight = tile(
  POST_TILE_W,
  POST_TILE_H,
  `<defs><radialGradient id='a'><stop stop-color='#ffe2a0'/><stop offset='.25' stop-color='#ffcf7a' stop-opacity='.5'/><stop offset='1' stop-color='#ffb95a' stop-opacity='0'/></radialGradient><linearGradient id='b' x2='0' y2='1'><stop stop-color='#ffdc94' stop-opacity='.5'/><stop offset='1' stop-color='#ffc870' stop-opacity='.1'/></linearGradient></defs>${path(`M${LAMP_X + 17} 25h28l56 237h-140z`, "url(#b)")}<circle cx='${LAMP_X + 31}' cy='26' r='26' fill='url(#a)'/>${box(LAMP_X + 18, 23, 26, 4, "#fff3cf")}`,
);

/** Paving slabs. One is half a stride wide, so every step lands at the same place on a slab. */
const pavement = tile(
  STRIDE,
  34,
  box(0, 0, 148, 34, "#c9bda9") +
    box(0, 0, 148, 2, "#a89a86") +
    path("M73 2L62 34h2L75 2zM147 2L136 34h2L148 4V2z", "#a89a86") +
    path("M0 15h148v1.5H0z", "#b5a894"),
);

const road = tile(
  260,
  40,
  box(0, 0, 260, 40, "#4a4d5c") +
    box(0, 0, 260, 6, "#e4dac8") +
    box(0, 6, 260, 5, "#8d8577") +
    path("M130 2V11H131V2z", "#8d8577") +
    path("M40 24H150L142 31H30z", "#e9e2d2", " opacity='.85'"),
);

const { facade, lights } = houses();

export const STREET = {
  // One city per hour, because tinting a single picture turns it grey against the sky.
  city: {
    night: skyline("#26316a", "#303d7c"),
    day: skyline("#a5cbe3", "#8fbad8"),
    dawn: skyline("#b196bd", "#c5a3b8"),
    dusk: skyline("#8a5788", "#a3647f"),
  },
  facade,
  lights,
  posts,
  lampLight,
  pavement,
  road,
} as const;
