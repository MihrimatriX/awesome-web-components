import { seededRandom } from "../core/utils";

/*
 * Three little landscapes, each cut into see-through layers of 360 x 480 from far to near.
 * The frame shows the middle of them; only the last layer may stick out past its edge.
 */
const n = (value: number) => value.toFixed(1).replace(/\.0$/, "");

function layer(body: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 360 480">${body}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%22/g, "'")}`;
}

/** A top-to-bottom gradient, as `[offset, colour, opacity]` stops. */
function fade(id: string, stops: ReadonlyArray<readonly [number, string, number?]>): string {
  const marks = stops.map(
    ([at, color, opacity = 1]) =>
      `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`,
  );
  return `<linearGradient id="${id}" x2="0" y2="1">${marks.join("")}</linearGradient>`;
}

function halo(id: string, color: string, opacity: number): string {
  return `<radialGradient id="${id}"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset=".45" stop-color="${color}" stop-opacity="${opacity * 0.35}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
}

/** Flat-topped rocks: `[left, right, top]` of each, standing on the same plain. */
function mesas(rocks: ReadonlyArray<readonly [number, number, number]>, plain: number): string {
  let d = `M-10 480V${plain}`;
  for (const [x0, x1, top] of rocks) {
    const drop = plain - top;
    const ledge = top + drop * 0.48;
    d +=
      `L${n(x0 - drop * 0.3)} ${plain}L${n(x0 - drop * 0.1)} ${n(ledge)}L${n(x0 - 3)} ${n(ledge - 4)}L${x0} ${n(top + 3)}` +
      `Q${x0 + 1} ${top} ${x0 + 5} ${top}L${n((x0 + x1) / 2)} ${top + 2}L${x1 - 4} ${top}Q${x1} ${top} ${x1 + 1} ${n(top + 4)}` +
      `L${n(x1 + 3)} ${n(ledge - 2)}L${n(x1 + drop * 0.12)} ${n(ledge + 3)}L${n(x1 + drop * 0.34)} ${plain}`;
  }
  return `${d}L370 ${plain}V480Z`;
}

/* ---------- Ember Mesa ---------- */

const emberSky = layer(
  `<defs>${fade("s", [
    [0, "#3b1c63"],
    [0.24, "#a8337a"],
    [0.44, "#f2626a"],
    [0.6, "#ffab5c"],
    [0.74, "#ffe2a0"],
  ])}${halo("g", "#fff0b8", 0.95)}</defs><path fill="url(#s)" d="M0 0h360v480H0z"/>` +
    `<circle cx="146" cy="246" r="176" fill="url(#g)"/><circle cx="146" cy="246" r="63" fill="#fff6d8"/>` +
    `<g fill="#ffd2a0" opacity=".5"><path d="M-10 128q60-16 128-4t122-6q-50 18-118 14T-10 128z"/><path d="M190 168q48-12 96-2t94-6q-44 18-92 13t-98-5z"/><path d="M20 196q36-8 68 0t60-4q-30 12-62 9t-66-5z"/></g>`,
);

const emberFar = layer(
  `<defs>${fade("a", [
    [0.5, "#d9566c"],
    [0.72, "#f79a6c"],
  ])}</defs><path fill="url(#a)" d="${mesas(
    [
      [14, 62, 238],
      [86, 104, 226],
      [214, 286, 218],
      [306, 322, 250],
    ],
    322,
  )}"/>`,
);

const emberMid = layer(
  `<defs>${fade("a", [
    [0.5, "#a02e5f"],
    [0.8, "#cf5560"],
  ])}</defs><path fill="url(#a)" d="${mesas(
    [
      [-30, 44, 262],
      [158, 186, 284],
      [264, 372, 256],
    ],
    362,
  )}"/><g stroke="#ff9d78" stroke-width="2" opacity=".42" fill="none"><path d="M-8 276h50M-8 290l46 1M160 297h25M266 272l100 1M264 287h104"/></g>` +
    `<path fill="#ffb27e" opacity=".55" d="M44 262l5 48 10 4-13-52zM264 260l-2 48-11 5 9-50zM158 286l-3 34-8 4 8-37z"/>`,
);

const emberNear = (() => {
  const random = seededRandom(4);
  let tufts = "";
  for (let i = 0; i < 26; i += 1) {
    const x = random() * 360;
    const y = 378 + Math.sin(x * 0.021 + 0.6) * 12 + random() * 60;
    const size = 5 + random() * 7;
    tufts += `M${n(x)} ${n(y)}q-${n(size * 0.3)}-${n(size * 0.7)} -${n(size * 0.7)}-${n(size)}M${n(x)} ${n(y)}v-${n(size * 1.25)}M${n(x)} ${n(y)}q${n(size * 0.3)}-${n(size * 0.7)} ${n(size * 0.7)}-${n(size)}`;
  }
  const saguaro = (x: number, y: number, s: number) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0V-62M0-22h-11q-7 0-7-7v-16M0-30h10q7 0 7-7v-13" fill="none" stroke="#571a4b" stroke-width="10" stroke-linecap="round"/>`;
  return layer(
    `<defs>${fade("a", [
      [0.74, "#6b2150"],
      [1, "#2c0d34"],
    ])}</defs>${saguaro(70, 392, 1)}${saguaro(122, 384, 0.55)}` +
      `<path fill="url(#a)" d="M-10 372C50 360 96 392 156 384S276 352 370 374V490H-10z"/><path d="M-10 372C50 360 96 392 156 384S276 352 370 374" fill="none" stroke="#ff9470" stroke-width="2.5" opacity=".7"/>` +
      `<path d="${tufts}" fill="none" stroke="#a3406a" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`,
  );
})();

const emberFront = (() => {
  const limbs = "M268 418V176M268 322h-27q-17 0-17-17v-54M268 296h25q16 0 16-16v-48";
  return layer(
    `<g fill="none" stroke-linecap="round"><path d="${limbs}" stroke="#2b1036" stroke-width="35"/><path d="${limbs}" stroke="#4d2450" stroke-width="27"/>` +
      // Ribs, then the edge that faces the sun.
      `<path d="M260 412V180M276 412V180M218 300v-48M230 306v-54M303 276v-44M315 276v-44" stroke="#2b1036" stroke-width="2.4" opacity=".75"/>` +
      `<path d="M255 410V181M213 300v-48M298 274v-41M244 311h-4M288 285h-4" stroke="#ff8f62" stroke-width="3.6"/></g>` +
      `<g fill="#ff6f9c"><circle cx="261" cy="161" r="7"/><circle cx="275" cy="161" r="7"/><circle cx="268" cy="155" r="7.5"/><circle cx="224" cy="234" r="6"/><circle cx="309" cy="214" r="6"/></g><circle cx="268" cy="160" r="3.4" fill="#ffe3a1"/>` +
      `<path fill="#2b1036" d="M186 452l12-27 22-15 20 4 14-17 32-6 24 18 23 3 22 24 5 16q-88 14-174 0z"/><path fill="#5d2853" d="M198 425l22-15 20 4-8 20-26 6zM254 397l32-6-8 24-24 7z"/><path fill="none" stroke="#ff8f62" stroke-width="2.6" stroke-linejoin="round" d="M188 447l10-22 22-15M241 413l13-16 32-6"/>`,
  );
})();

/* ---------- Far Light ---------- */

const lightSky = (() => {
  const random = seededRandom(17);
  let stars = "";
  for (let i = 0; i < 64; i += 1) {
    stars += `<circle cx="${n(random() * 360)}" cy="${n(random() * 250)}" r="${n(0.5 + random() ** 3 * 1.7)}" opacity="${n(0.35 + random() * 0.65)}"/>`;
  }
  return layer(
    `<defs>${fade("s", [
      [0, "#0d1247"],
      [0.34, "#3b2f96"],
      [0.56, "#a84fa9"],
      [0.72, "#ff9fa6"],
    ])}${halo("g", "#dfe4ff", 0.6)}<mask id="m"><path fill="#fff" d="M0 0h360v480H0z"/><circle cx="124" cy="106" r="31"/></mask></defs><path fill="url(#s)" d="M0 0h360v480H0z"/><g fill="#fff">${stars}</g>` +
      `<circle cx="108" cy="116" r="92" fill="url(#g)"/><circle cx="108" cy="116" r="34" fill="#fdf4dc" mask="url(#m)"/>`,
  );
})();

const lightFar = layer(
  `<defs>${fade("a", [
    [0.5, "#5a3d9c"],
    [0.74, "#d981b0"],
  ])}</defs><path fill="url(#a)" d="M-10 330L26 284l16 12 34-52 24 30 15-10 40 50 32-20 28 28 42-58 24 26 21-22 78 70v160H-10z"/>` +
    `<path fill="#ffc4c6" opacity=".5" d="M76 244l24 30-8 3-13-12-9 15-9-8zM247 268l24 26-8 2-12-9-9 13-8-8z"/>` +
    `<g fill="#ffd0cf" opacity=".55"><rect x="-20" y="312" width="170" height="9" rx="4.5"/><rect x="66" y="325" width="150" height="7" rx="3.5"/><rect x="220" y="316" width="170" height="8" rx="4"/></g>`,
);

const lightSea = (() => {
  const random = seededRandom(23);
  let glints = "";
  for (let i = 0; i < 46; i += 1) {
    const y = 344 + random() ** 1.5 * 110;
    const wide = 8 + random() * 34 * (0.5 + (y - 340) / 110);
    glints += `M${n(random() * 370 - 20)} ${n(y)}h${n(wide)}`;
  }
  return layer(
    `<defs>${fade("a", [
      [0.7, "#e58fb4"],
      [0.78, "#7c4cab"],
      [1, "#1d1a5c"],
    ])}</defs><path fill="url(#a)" d="M-10 338h380v150H-10z"/><path d="${glints}" stroke="#ffe0dc" stroke-width="2" stroke-linecap="round" opacity=".5"/>` +
      `<g transform="translate(112 338)"><path fill="#2a1d63" d="M-24 0q24 9 46 0l-5 11h-34z"/><path fill="#fff1e6" d="M-2-4v-44q-20 22-22 44z"/><path fill="#ffb8bd" d="M2-4v-36q16 18 17 36z"/></g>`,
  );
})();

const lightNear = layer(
  `<defs>${fade("a", [
    [0.78, "#3c2f8f"],
    [1, "#120f43"],
  ])}</defs><path fill="#5b47b4" d="M-10 392q30-16 60 0t60 0 60 0 60 0 60 0 80 0v100H-10z"/><path fill="url(#a)" d="M-10 412q36-18 72 0t72 0 72 0 72 0 92 0v80H-10z"/>` +
    `<path fill="none" stroke="#cdb8ff" stroke-width="2.4" stroke-linecap="round" opacity=".75" d="M-10 412q36-18 72 0t72 0 72 0 72 0 92 0M-10 392q30-16 60 0t60 0 60 0 60 0 60 0 80 0"/>`,
);

const lightFront = layer(
  `<defs><linearGradient id="b" x1="1" x2="0"><stop stop-color="#fff3bd" stop-opacity=".85"/><stop offset=".5" stop-color="#fff3bd" stop-opacity=".26"/><stop offset="1" stop-color="#fff3bd" stop-opacity="0"/></linearGradient><linearGradient id="t"><stop stop-color="#fff"/><stop offset=".55" stop-color="#f3e9f6"/><stop offset="1" stop-color="#a892cf"/></linearGradient><linearGradient id="r"><stop stop-color="#ff6b6f"/><stop offset=".55" stop-color="#ea3f5e"/><stop offset="1" stop-color="#9b2159"/></linearGradient>${halo("g", "#fff2b0", 1)}</defs>` +
    `<path fill="url(#b)" d="M262 186L22 112v92z"/><path fill="url(#b)" transform="matrix(-.35 0 0 .7 358 56)" d="M262 186L22 112v92z"/>` +
    // Tower with two red bands, gallery, lantern room and dome.
    `<path fill="url(#t)" d="M247 212h32l9 158h-50z"/><path fill="url(#r)" d="M245.3 242h35.400l2.2 39h-39.800zM240.8 320h44.400l2 34h-48.400z"/><path fill="#33246e" d="M258 292q5-7 10 0v13h-10zM258 222q5-7 10 0v11h-10z"/>` +
    `<path fill="#241a5c" d="M240 204h46v6l-6 6h-34l-6-6z"/><path fill="none" stroke="#241a5c" stroke-width="2" d="M242 205v-10h42v10M252 205v-10M274 205v-10"/>` +
    `<path fill="#fff6c9" d="M250 176h26v28h-26z"/><path fill="none" stroke="#241a5c" stroke-width="2" d="M250 176h26v28h-26zM259 176v28M267 176v28"/><path fill="url(#r)" d="M246 177q2-20 17-24 15 4 17 24z"/><path fill="#241a5c" d="M261 142h4v14h-4z"/><circle cx="263" cy="141" r="3.5" fill="#241a5c"/>` +
    `<circle cx="263" cy="190" r="46" fill="url(#g)"/>` +
    // Keeper's house and the rock both stand on.
    `<path fill="#e9ddf3" d="M288 344h42v34h-42z"/><path fill="#b9a3da" d="M316 344h14v34h-14z"/><path fill="#b92b57" d="M282 346l12-20h32l11 20z"/><path fill="#ffe08a" d="M297 354h10v12h-10z"/>` +
    `<path fill="#1a1450" d="M176 452l10-24 20-9 10-24 26-8 18-22 46-2 32 12 10 26 8 51q-90 16-180 0z"/><path fill="#3b2f86" d="M206 419l10-24 26-8 12 12-20 26zM260 365l46-2-10 18-34 6z"/><path fill="none" stroke="#a08be8" stroke-width="2.4" stroke-linejoin="round" d="M178 447l8-19 20-9 10-24 26-8 18-22"/>` +
    `<g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M164 246q8-8 13 0 6-8 14-1"/><path d="M196 222q6-6 10 0 5-6 11-1"/></g>`,
);

/* ---------- Blue Giant ---------- */

const deepSea = layer(
  `<defs>${fade("s", [
    [0, "#b9fff0"],
    [0.14, "#4fdcd9"],
    [0.42, "#1695c0"],
    [0.78, "#0c4b8e"],
  ])}${fade("r", [
    [0, "#fff", 0.62],
    [1, "#fff", 0],
  ])}</defs><path fill="url(#s)" d="M0 0h360v480H0z"/><g fill="url(#r)"><path d="M92-10h30L66 380H-34zM150-10h22l8 350h-70zM206-10h40l92 380h-86zM276-10h16l104 260h-50z" opacity=".55"/></g>`,
);

const deepFar = (() => {
  const random = seededRandom(31);
  let fish = "";
  for (let i = 0; i < 34; i += 1) {
    const around = random() * Math.PI * 2;
    const out = Math.sqrt(random());
    const x = 122 + Math.cos(around) * out * 70;
    const y = 138 + Math.sin(around) * out * 30 + (x - 122) * 0.14;
    const s = 0.5 + random() * 0.55;
    fish += `<path transform="translate(${n(x)} ${n(y)}) scale(${n(s)})" d="M-9 0Q0-6 8 0l6-4v8L8 0Q0 6-9 0z"/>`;
  }
  return layer(
    `<defs>${fade("a", [
      [0.56, "#1a7fb3"],
      [0.85, "#0b4a8a"],
    ])}</defs><path fill="url(#a)" d="M-10 340C10 300 30 306 46 286s34-8 46 20 40 34 66 30 30-40 52-44 30 24 50 20 32-44 58-40 34 44 62 48v170H-10z"/><g fill="#0c5f97">${fish}</g>`,
  );
})();

const kelp = (x: number, base: number, tall: number, lean: number, size: number): string => {
  let leaves = "";
  const steps = Math.round(tall / 15);
  for (let i = 1; i <= steps; i += 1) {
    const at = i / steps;
    const px = x + Math.sin(at * 5 + x) * 7 + lean * at * at;
    const py = base - tall * at;
    const side = i % 2 === 0 ? 1 : -1;
    const long = size * (1.15 - at * 0.55);
    leaves += `M${n(px)} ${n(py + 8)}q${n(side * long * 0.5)}-${n(long * 0.75)} ${n(side * long)}-${n(long * 0.55)}q-${n(side * long * 0.2)} ${n(long * 0.6)} -${n(side * long)} ${n(long * 0.55)}z`;
  }
  return leaves;
};

const deepMid = layer(
  `<defs>${fade("a", [
    [0.45, "#1c9a9f"],
    [0.9, "#0a4570"],
  ])}</defs><path fill="url(#a)" d="${kelp(34, 430, 220, 26, 24)}${kelp(66, 436, 150, -12, 20)}${kelp(310, 430, 196, -26, 24)}${kelp(282, 436, 118, 14, 18)}${kelp(338, 440, 250, -16, 26)}"/>` +
    `<path fill="#0b4478" d="M-10 398c40-26 74-8 112-4s60-14 104-10 92 20 164-12v120H-10z"/>`,
);

const deepNear = (() => {
  const branch = (x: number, y: number, s: number, color: string) =>
    `<path transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" d="M0 10V-44M0-10q-24-4-24-30v-14M-24-34q-14-4-15-18M0-22q22-6 23-30v-12M23-44q13-3 14-18M0-44l-8-18M0-44l9-16"/>`;
  return layer(
    `<defs>${fade("a", [
      [0.82, "#123a78"],
      [1, "#04163f"],
    ])}</defs>${branch(54, 420, 0.95, "#ff7d8f")}${branch(112, 436, 0.6, "#ffb35c")}${branch(330, 428, 0.72, "#d77bf0")}` +
      `<path fill="url(#a)" d="M-10 424c30-20 62-12 92-2s60 12 96 2 64-16 100-8 62 8 92-6v90H-10z"/><path fill="none" stroke="#5fc9e8" stroke-width="2" opacity=".5" d="M-10 424c30-20 62-12 92-2s60 12 96 2 64-16 100-8 62 8 92-6"/>`,
  );
})();

const deepFront = layer(
  `<defs><linearGradient id="w" x2=".2" y2="1"><stop stop-color="#7fd0ee"/><stop offset=".3" stop-color="#3a86c8"/><stop offset=".8" stop-color="#1d4a94"/></linearGradient><linearGradient id="f" x2=".4" y2="1"><stop stop-color="#3d8acb"/><stop offset="1" stop-color="#163a7e"/></linearGradient>${fade(
    "b",
    [
      [0, "#f5fdff"],
      [1, "#a9d6ea"],
    ],
  )}</defs><g transform="translate(-6 24) rotate(-7 200 220)">` +
    `<path fill="url(#f)" d="M214 250c22 14 36 34 40 58-22-4-46-20-58-46z" opacity=".85"/>` +
    `<path fill="url(#w)" d="M44 236c4-42 54-74 122-72 52 2 82 24 126 20 20-2 26-20 16-48 20 4 32 14 37 30 8-12 20-18 35-18-4 26-22 44-48 54-28 14-50 36-92 50-62 20-140 24-176 6-14-8-21-14-20-22z"/>` +
    `<path fill="url(#f)" d="M236 177c6-15 16-20 28-20-2 10 2 18 12 25-14 2-28 0-40-5z"/>` +
    `<path fill="url(#b)" d="M44 238c38 14 86 6 124 0 32-5 62 0 78 9-62 21-146 27-182 9-14-7-20-12-20-18z"/>` +
    `<path fill="none" stroke="#7fb4d3" stroke-width="2" stroke-linecap="round" d="M62 249c44 9 90 4 142-6M70 257c44 8 92 4 138-6M88 264c36 5 72 2 106-6"/>` +
    `<path fill="none" stroke="#153a7c" stroke-width="2.6" stroke-linecap="round" d="M45 237c34 12 68 8 96-2"/><circle cx="146" cy="222" r="5" fill="#0c2250"/><circle cx="144.5" cy="220" r="1.7" fill="#fff"/><path fill="none" stroke="#123470" stroke-width="2" stroke-linecap="round" d="M138 214q9-5 17 1"/>` +
    `<path fill="url(#f)" d="M164 246c2 34 22 64 58 78 4-30-6-60-28-82z"/><path fill="none" stroke="#8fd3ef" stroke-width="2" stroke-linecap="round" opacity=".8" d="M166 252c4 28 20 52 46 66"/>` +
    `<path fill="none" stroke="#d6f5ff" stroke-width="3" stroke-linecap="round" opacity=".8" d="M66 208c20-24 56-36 100-35 30 1 52 8 74 14"/><g fill="#c9effb" opacity=".75"><circle cx="92" cy="206" r="2.6"/><circle cx="106" cy="198" r="2"/><circle cx="80" cy="217" r="1.8"/><circle cx="118" cy="208" r="1.6"/><circle cx="222" cy="200" r="2"/><circle cx="238" cy="207" r="1.5"/></g></g>` +
    `<g fill="#fff" fill-opacity=".22" stroke="#fff" stroke-width="1.8" stroke-opacity=".85"><circle cx="58" cy="206" r="7"/><circle cx="76" cy="182" r="4.5"/><circle cx="52" cy="166" r="10"/><circle cx="72" cy="140" r="5"/><circle cx="300" cy="320" r="6"/><circle cx="316" cy="300" r="3.5"/></g>`,
);

export const EMBER_MESA = [emberSky, emberFar, emberMid, emberNear, emberFront];
export const FAR_LIGHT = [lightSky, lightFar, lightSea, lightNear, lightFront];
export const BLUE_GIANT = [deepSea, deepFar, deepMid, deepNear, deepFront];
