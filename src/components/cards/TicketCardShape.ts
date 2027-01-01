import { seededRandom } from "../core/utils";

/** Short and long side in em, and where the tear line crosses the long side. */
const TALL = { short: 14, long: 20, tear: 14.2, flip: false } as const;
const WIDE = { short: 9.6, long: 22, tear: 15.8, flip: true } as const;
type Shape = typeof TALL | typeof WIDE;

const SCOOP = 1.9;
const TEAR_SCOOP = 0.85;

const round = (value: number) => Number(value.toFixed(3));

/**
 * Ticket outline `inset` em inside the edge. Scoops keep their centres, so every inset is a
 * true parallel curve. `tip` rounds the points where a scoop meets a straight edge.
 * `flip` mirrors the tall ticket along its diagonal, which turns every arc around.
 */
function ticketPath({ short, long, tear, flip }: Shape, inset: number, tip: number): string {
  let d = "";
  const point = (x: number, y: number) =>
    flip ? `${round(y)} ${round(x)}` : `${round(x)} ${round(y)}`;
  const line = (x: number, y: number) => {
    d += `${d ? "L" : "M"}${point(x, y)}`;
  };
  const arc = (r: number, outward: boolean, x: number, y: number) => {
    d += `A${round(r)} ${round(r)} 0 0 ${outward === flip ? 0 : 1} ${point(x, y)}`;
  };

  const scoop = SCOOP + inset;
  const reach = Math.sqrt((scoop + tip) ** 2 - (inset + tip) ** 2);
  const far = (reach * scoop) / (scoop + tip);
  const near = ((inset + tip) * scoop) / (scoop + tip);
  const bite = TEAR_SCOOP + inset;
  const biteReach = Math.sqrt((bite + tip) ** 2 - (inset + tip) ** 2);
  const biteFar = (biteReach * bite) / (bite + tip);
  const biteNear = ((inset + tip) * bite) / (bite + tip);

  // Top left, top right, tear line, bottom right, bottom left, tear line.
  line(inset, reach);
  arc(tip, true, near, far);
  arc(scoop, false, far, near);
  arc(tip, true, reach, inset);
  line(short - reach, inset);
  arc(tip, true, short - far, near);
  arc(scoop, false, short - near, far);
  arc(tip, true, short - inset, reach);
  line(short - inset, tear - biteReach);
  arc(tip, true, short - biteNear, tear - biteFar);
  arc(bite, false, short - biteNear, tear + biteFar);
  arc(tip, true, short - inset, tear + biteReach);
  line(short - inset, long - reach);
  arc(tip, true, short - near, long - far);
  arc(scoop, false, short - far, long - near);
  arc(tip, true, short - reach, long - inset);
  line(reach, long - inset);
  arc(tip, true, far, long - near);
  arc(scoop, false, near, long - far);
  arc(tip, true, inset, long - reach);
  line(inset, tear + biteReach);
  arc(tip, true, biteNear, tear + biteFar);
  arc(bite, false, biteNear, tear - biteFar);
  arc(tip, true, inset, tear - biteReach);
  return `${d}Z`;
}

/** Both ways up, with every path in em units. */
export const LAYOUTS = (["tall", "wide"] as const).map((name) => {
  const shape = name === "tall" ? TALL : WIDE;
  const [w, h] = name === "tall" ? [TALL.short, TALL.long] : [WIDE.long, WIDE.short];
  const [hx, hy] = name === "tall" ? [11.55, 12.7] : [13.5, 7.4];
  return {
    name,
    w,
    h,
    edge: ticketPath(shape, 0, 0.22),
    frame: ticketPath(shape, 0.75, 0.16),
    hairline: ticketPath(shape, 1.08, 0.12),
    tear:
      name === "tall"
        ? `M2.3 ${TALL.tear}H${TALL.short - 2.2}`
        : `M${WIDE.tear} 2.3V${WIDE.short - 2.2}`,
    hole: `M${hx - 0.62} ${hy}a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0-1.24 0Z`,
  };
});

/** Bars of a made-up barcode on a 60 × 10 grid. */
export function barcode(seed: number): string {
  const random = seededRandom(seed);
  let d = "";
  let x = 0;
  while (x < 58.5) {
    const width = 0.7 + Math.floor(random() * 3) * 0.75;
    d += `M${round(x)} 0h${round(Math.min(width, 60 - x))}v10h-${round(Math.min(width, 60 - x))}z`;
    x += width + 0.8 + Math.floor(random() * 2) * 0.8;
  }
  return d;
}
