/** Card width and height in em. CSS shows the layout that suits the box. */
export const LAYOUTS = { wide: [32, 19], tall: [19, 26], small: [24, 13.6] } as const;
type LayoutName = keyof typeof LAYOUTS;
export const LAYOUT_NAMES = Object.keys(LAYOUTS) as LayoutName[];

const GAP = 0.55;
export const BUTTON = 3.9;
export const BADGE = 2.3;

type Corner = readonly [x: number, y: number, radius: number];

/**
 * Outline through right-angled corners (clockwise), moved `inset` em inwards. Left turns
 * become inverted curves.
 */
function outline(corners: readonly Corner[], inset = 0): string {
  const at = (value: number) => Number(value.toFixed(3));
  const count = corners.length;
  let d = "";
  corners.forEach(([cornerX, cornerY, radius], index) => {
    const [px, py] = corners[(index + count - 1) % count]!;
    const [nx, ny] = corners[(index + 1) % count]!;
    const inX = Math.sign(cornerX - px);
    const inY = Math.sign(cornerY - py);
    const outX = Math.sign(nx - cornerX);
    const outY = Math.sign(ny - cornerY);
    const convex = inX * outY - inY * outX > 0;
    const x = cornerX - (inY + outY) * inset;
    const y = cornerY + (inX + outX) * inset;
    const r = Math.max(0, convex ? radius - inset : radius + inset);
    d += `${index ? "L" : "M"}${at(x - inX * r)} ${at(y - inY * r)}`;
    d += `A${at(r)} ${at(r)} 0 0 ${convex ? 1 : 0} ${at(x + outX * r)} ${at(y + outY * r)}`;
  });
  return `${d}Z`;
}

/** The card shape, and the thin band along its edge that catches the light. */
export function cardPaths(layout: LayoutName, radius: number, badgeWidth: number) {
  const [w, h] = LAYOUTS[layout];
  const notch = BUTTON + GAP;
  // Concentric with the button, so the gap around it is the same everywhere.
  const inner = BUTTON / 2 + GAP;
  const lip = Math.min(radius, notch - inner);
  const corners: Corner[] = [
    [w, 0, radius],
    [w, h - notch, lip],
    [w - notch, h - notch, inner],
    [w - notch, h, lip],
    [0, h, radius],
  ];
  if (badgeWidth > 0) {
    const bx = badgeWidth + GAP;
    const by = BADGE + GAP;
    const badgeInner = BADGE / 2 + GAP;
    const badgeLip = Math.min(radius, by - badgeInner);
    corners.push([0, by, badgeLip], [bx, by, badgeInner], [bx, 0, badgeLip]);
  } else {
    corners.push([0, 0, radius]);
  }
  const card = outline(corners);
  return { layout, card, rim: card + outline(corners, 0.1) };
}
