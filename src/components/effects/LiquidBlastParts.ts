import { seededRandom } from "../core/utils";

/**
 * One blur feeds everything: its alpha is sharpened into the liquid outline, and compared
 * with a shifted copy of itself it gives the light and dark rim and the drop shadow.
 */
export function gooFilter(id: string, blur: number): string {
  const shift = (blur * 0.75).toFixed(2);
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceGraphic" stdDeviation="${blur.toFixed(2)}" result="soft"/>
<feColorMatrix in="soft" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -9" result="goo"/>
<feColorMatrix in="soft" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" result="lit"/>
<feOffset in="lit" dx="${shift}" dy="${shift}" result="litShift"/>
<feComposite in="lit" in2="litShift" operator="arithmetic" k2="1.15" k3="-1.15" result="light"/>
<feColorMatrix in="soft" values="0 0 0 0 .2  0 0 0 0 .02  0 0 0 0 .32  0 0 0 1 0" result="dim"/>
<feOffset in="dim" dx="${shift}" dy="${shift}" result="dimShift"/>
<feComposite in="dimShift" in2="dim" operator="arithmetic" k2=".95" k3="-.95" result="shade"/>
<feMerge result="rim"><feMergeNode in="shade"/><feMergeNode in="light"/></feMerge>
<feComposite in="rim" in2="goo" operator="in" result="rimIn"/>
<feColorMatrix in="soft" values="0 0 0 0 .02  0 0 0 0 .03  0 0 0 0 .08  0 0 0 .42 0" result="dark"/>
<feOffset in="dark" dx="0" dy="${(blur * 1.9).toFixed(2)}" result="shadow"/>
<feMerge><feMergeNode in="shadow"/><feMergeNode in="goo"/><feMergeNode in="rimIn"/></feMerge>
</filter>`;
}

/**
 * Spreads the blobs evenly: each one takes the candidate furthest from the others. The edge
 * of the box counts as a neighbour too, or they would all gather in the corners.
 */
export function spreadAnchors(count: number, unit: number, w: number, h: number) {
  const random = seededRandom(count * 31 + 4);
  const anchors: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i += 1) {
    let best = { x: w / 2, y: h / 2 };
    let bestGap = -Infinity;
    for (let j = 0; j < 60; j += 1) {
      const spot = { x: w * (0.08 + random() * 0.84), y: h * (0.16 + random() * 0.68) };
      const edge = Math.min(spot.x, w - spot.x, spot.y, h - spot.y);
      const gap = Math.min(
        (edge + unit * 0.3) * 1.7,
        ...anchors.map((a) => Math.hypot(a.x - spot.x, a.y - spot.y)),
      );
      if (gap > bestGap) {
        best = spot;
        bestGap = gap;
      }
    }
    anchors.push(best);
  }
  // The group as a whole sits in the middle of the box.
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const shiftX = w / 2 - middle(anchors.map((a) => a.x));
  const shiftY = h / 2 - middle(anchors.map((a) => a.y));
  return anchors.map((a) => ({ x: a.x + shiftX, y: a.y + shiftY }));
}
