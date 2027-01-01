import { seededRandom } from "../core/utils";

const W = 1600;
const H = 900;

/** One pine as a closed silhouette: a slim crown with drooping, uneven branches. */
function pine(x: number, foot: number, height: number, random: () => number): string {
  const tiers = Math.round(6 + height / 70);
  const width = height * (0.17 + random() * 0.05);
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 1; i <= tiers; i += 1) {
    const part = i / tiers;
    const y = foot - height * (1 - part * 0.94);
    const reach = width * part ** 0.85;
    const tip = (side: number) => Math.round(x + side * reach * (0.78 + random() * 0.34));
    const notch = (side: number) => Math.round(x + side * reach * 0.42);
    const drop = Math.round(y + height * 0.012);
    const inner = Math.round(y - height * 0.022);
    right.push(`L${tip(1)} ${drop}L${notch(1)} ${inner}`);
    left.unshift(`L${notch(-1)} ${inner}L${tip(-1)} ${drop}`);
  }
  return `M${Math.round(x)} ${Math.round(foot - height)}${right.join("")}V${Math.round(foot + 40)}H${Math.round(x - width * 0.1)}${left.join("")}Z`;
}

interface Stand {
  color: string;
  /** Height of the ground line, its swing, and how tall the trees are. */
  ground: number;
  sway: number;
  tall: number;
  count: number;
  phase: number;
}

const STANDS: readonly Stand[] = [
  { color: "#4d8078", ground: 475, sway: 34, tall: 74, count: 62, phase: 0.4 },
  { color: "#2f665c", ground: 560, sway: 42, tall: 128, count: 46, phase: 2.1 },
  { color: "#1b4a41", ground: 672, sway: 36, tall: 200, count: 32, phase: 3.9 },
  { color: "#0c2b27", ground: 850, sway: 40, tall: 330, count: 19, phase: 5.2 },
];

function ridge(base: number, peaks: readonly [x: number, y: number][]): string {
  return `M0 ${base}${peaks.map(([x, y]) => `L${x} ${y}`).join("")}L${W} ${base - 20}V${H}H0Z`;
}

function build(): string {
  const random = seededRandom(17);
  const stands = STANDS.map(({ color, ground, sway, tall, count, phase }, layer) => {
    const groundAt = (x: number) =>
      ground + Math.sin(x / 260 + phase) * sway + Math.sin(x / 97 + phase * 2) * sway * 0.22;
    let trees = "";
    for (let i = 0; i < count; i += 1) {
      const x = ((i + 0.15 + random() * 0.7) / count) * (W + 80) - 40;
      // Clearings between groups keep the line from looking like a fence.
      const group = 0.66 + 0.34 * Math.sin(x / 120 + phase * 3);
      trees += pine(x, groundAt(x) + 14, tall * (0.62 + random() * 0.55) * group, random);
    }
    let floor = `M0 ${H}V${Math.round(groundAt(0))}`;
    for (let x = 80; x <= W; x += 80) floor += `L${x} ${Math.round(groundAt(x))}`;
    const fog = layer < 3 ? `<path fill="url(#f)" d="M0 ${ground - 30}h${W}v150H0z"/>` : "";
    return `<path fill="${color}" d="${floor}V${H}Z${trees}"/>${fog}`;
  });

  let rays = "";
  for (let i = 0; i < 9; i += 1) {
    const angle = 0.25 + i * 0.33;
    const reach = 1100;
    const point = (a: number) =>
      `${Math.round(1010 + Math.cos(a) * reach)} ${Math.round(372 + Math.sin(a) * reach)}`;
    rays += `M1010 372L${point(angle)}L${point(angle + 0.05 + random() * 0.09)}Z`;
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>` +
    `<linearGradient id="s" x2="0" y2="1"><stop stop-color="#0d2c43"/><stop offset=".2" stop-color="#2a5763"/><stop offset=".36" stop-color="#b9694a"/><stop offset=".47" stop-color="#e39a58"/></linearGradient>` +
    `<radialGradient id="g"><stop stop-color="#ffe2a6" stop-opacity=".95"/><stop offset=".22" stop-color="#ffc06e" stop-opacity=".55"/><stop offset="1" stop-color="#f08a4b" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="f" x2="0" y2="1"><stop stop-color="#f3c693" stop-opacity="0"/><stop offset=".55" stop-color="#e8c9a0" stop-opacity=".26"/><stop offset="1" stop-color="#e8c9a0" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="v" x2="0" y2="1"><stop offset=".6" stop-color="#061a18" stop-opacity="0"/><stop offset="1" stop-color="#061a18" stop-opacity=".75"/></linearGradient></defs>` +
    `<path fill="url(#s)" d="M0 0h${W}v${H}H0z"/>` +
    `<circle cx="1010" cy="372" r="520" fill="url(#g)"/><circle cx="1010" cy="372" r="46" fill="#fff1cf"/>` +
    `<path fill="#a2604f" d="${ridge(440, [
      [130, 372],
      [250, 408],
      [420, 318],
      [520, 366],
      [610, 342],
      [760, 430],
      [960, 404],
      [1120, 436],
      [1300, 340],
      [1390, 372],
      [1500, 316],
    ])}"/>` +
    `<path fill="#6d6a63" d="${ridge(470, [
      [180, 438],
      [330, 398],
      [470, 452],
      [700, 424],
      [880, 468],
      [1080, 440],
      [1240, 402],
      [1420, 446],
    ])}"/>` +
    stands.join("") +
    `<path fill="#ffdca0" opacity=".05" d="${rays}"/><path fill="url(#v)" d="M0 0h${W}v${H}H0z"/></svg>`
  );
}

let uri: string | undefined;

/** Pines under a low sun, drawn so that the middle stays dark enough for white letters. */
export function forestPicture(): string {
  uri ??= `data:image/svg+xml,${encodeURIComponent(build()).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%22/g, "'")}`;
  return uri;
}
