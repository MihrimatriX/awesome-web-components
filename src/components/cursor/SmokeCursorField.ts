import { clamp } from "../core/utils";

/** Fine density cells per coarse velocity cell. */
const RATIO = 3;
const PRESSURE_ROUNDS = 12;

/** Steps move cells by fractions; smoke this fast still resolves without tearing. */
const MAX_FLOW = 2.4;
const REACH = Math.ceil(MAX_FLOW) + 1;

export interface SmokeField {
  /** Size of the density grid. */
  columns: number;
  rows: number;
  /** Smoke per cell, row by row. */
  smoke: Float32Array;
  /** 0–1, how freshly the smoke left the tip. Travels with it. */
  heat: Float32Array;
  /**
   * Blows a soft round puff in at a cell of the density grid. `pushX` / `pushY` are in
   * density cells per step.
   */
  puff: (
    x: number,
    y: number,
    radius: number,
    amount: number,
    pushX: number,
    pushY: number,
  ) => void;
  step: (rise: number, swirl: number) => void;
}

/**
 * A small fluid solver: a coarse velocity grid kept free of divergence carries a fine
 * density grid. The cost depends on the grid only, never on how much smoke there is.
 */
export function createSmokeField(columns: number, rows: number): SmokeField {
  // One cell of margin on every side keeps the sampling inside the arrays.
  const vw = Math.ceil(columns / RATIO) + 3;
  const vh = Math.ceil(rows / RATIO) + 3;
  const cells = vw * vh;
  let u = new Float32Array(cells);
  let v = new Float32Array(cells);
  let nextU = new Float32Array(cells);
  let nextV = new Float32Array(cells);
  let pressure = new Float32Array(cells);
  let nextPressure = new Float32Array(cells);
  const divergence = new Float32Array(cells);
  const curl = new Float32Array(cells);
  const rowU = new Float32Array(vw);
  const rowV = new Float32Array(vw);
  /** First and last smoky column of every row: clear air is skipped. */
  let first = new Int32Array(rows).fill(columns);
  let last = new Int32Array(rows).fill(-1);
  let nextFirst = new Int32Array(rows);
  let nextLast = new Int32Array(rows);
  let time = 0;

  const field: SmokeField = {
    columns,
    rows,
    smoke: new Float32Array(columns * rows),
    heat: new Float32Array(columns * rows),
    puff,
    step,
  };
  let nextSmoke: Float32Array = new Float32Array(columns * rows);
  let nextHeat: Float32Array = new Float32Array(columns * rows);

  function puff(
    x: number,
    y: number,
    radius: number,
    amount: number,
    pushX: number,
    pushY: number,
  ) {
    const { smoke, heat } = field;
    const reach = radius * 2.2;
    const left = Math.max(1, Math.floor(x - reach));
    const right = Math.min(columns - 2, Math.ceil(x + reach));
    const top = Math.max(1, Math.floor(y - reach));
    const bottom = Math.min(rows - 2, Math.ceil(y + reach));
    for (let row = top; row <= bottom; row += 1) {
      first[row] = Math.min(first[row]!, left);
      last[row] = Math.max(last[row]!, right);
      for (let column = left; column <= right; column += 1) {
        const far = ((column - x) ** 2 + (row - y) ** 2) / (radius * radius);
        const add = amount * Math.exp(-far * 1.6);
        const at = row * columns + column;
        smoke[at] = Math.min(4, smoke[at]! + add);
        heat[at] = Math.min(1, heat[at]! + add * 1.4);
      }
    }

    const cx = x / RATIO + 1;
    const cy = y / RATIO + 1;
    const wide = Math.max(1.3, (radius / RATIO) * 1.5);
    for (
      let row = Math.max(1, Math.floor(cy - wide * 2));
      row <= Math.min(vh - 2, cy + wide * 2);
      row += 1
    ) {
      for (
        let column = Math.max(1, Math.floor(cx - wide * 2));
        column <= Math.min(vw - 2, cx + wide * 2);
        column += 1
      ) {
        const near = Math.exp(-((column - cx) ** 2 + (row - cy) ** 2) / (wide * wide));
        const at = row * vw + column;
        u[at] = u[at]! + pushX * near;
        v[at] = v[at]! + pushY * near;
      }
    }
  }

  function applyForces(rise: number, swirl: number) {
    const { smoke } = field;
    for (let row = 1; row < vh - 1; row += 1) {
      for (let column = 1; column < vw - 1; column += 1) {
        const at = row * vw + column;
        curl[at] = (v[at + 1]! - v[at - 1]! - u[at + vw]! + u[at - vw]!) * 0.5;
      }
    }
    for (let row = 1; row < vh - 2; row += 1) {
      const y = Math.min(rows - 1, (row - 1) * RATIO);
      for (let column = 2; column < vw - 2; column += 1) {
        const at = row * vw + column;
        const here = smoke[y * columns + Math.min(columns - 1, (column - 1) * RATIO)]!;
        // Vorticity confinement: feeds the whirls that the coarse grid would smear away.
        const gx = (Math.abs(curl[at + 1]!) - Math.abs(curl[at - 1]!)) * 0.5;
        const gy = (Math.abs(curl[at + vw]!) - Math.abs(curl[at - vw]!)) * 0.5;
        const length = Math.hypot(gx, gy) + 1e-4;
        const spin = (curl[at]! * swirl * 0.5) / length;
        let fx = gy * spin;
        let fy = -gx * spin;
        if (here > 0.01) {
          const lift = Math.min(1, here);
          // Slow drifting eddies, so even a resting tip makes smoke that wanders.
          fx +=
            lift *
            swirl *
            0.034 *
            (Math.sin(row * 0.31 + time * 0.021) +
              Math.sin(row * 0.13 - column * 0.19 + time * 0.013));
          fy +=
            lift * swirl * 0.012 * Math.sin(column * 0.27 - time * 0.017 + row * 0.11) -
            lift * rise * 0.05;
        }
        u[at] = clamp((u[at]! + fx) * 0.988, -MAX_FLOW, MAX_FLOW);
        v[at] = clamp((v[at]! + fy) * 0.988, -MAX_FLOW, MAX_FLOW);
      }
    }
  }

  function project() {
    for (let row = 1; row < vh - 1; row += 1) {
      for (let column = 1; column < vw - 1; column += 1) {
        const at = row * vw + column;
        divergence[at] = (u[at + 1]! - u[at - 1]! + v[at + vw]! - v[at - vw]!) * 0.5;
      }
    }
    // Starting from the last solution: it hardly changes between steps.
    for (let round = 0; round < PRESSURE_ROUNDS; round += 1) {
      for (let row = 1; row < vh - 1; row += 1) {
        for (let at = row * vw + 1, end = at + vw - 2; at < end; at += 1) {
          nextPressure[at] =
            (pressure[at - 1]! +
              pressure[at + 1]! +
              pressure[at - vw]! +
              pressure[at + vw]! -
              divergence[at]!) *
            0.25;
        }
      }
      [pressure, nextPressure] = [nextPressure, pressure];
    }
    for (let row = 1; row < vh - 1; row += 1) {
      for (let column = 1; column < vw - 1; column += 1) {
        const at = row * vw + column;
        u[at] = u[at]! - (pressure[at + 1]! - pressure[at - 1]!) * 0.5;
        v[at] = v[at]! - (pressure[at + vw]! - pressure[at - vw]!) * 0.5;
      }
    }
  }

  function carryFlow() {
    for (let row = 1; row < vh - 1; row += 1) {
      for (let column = 1; column < vw - 1; column += 1) {
        const at = row * vw + column;
        // Flow is in density cells, this grid is coarser.
        const x = clamp(column - u[at]! / RATIO, 0.5, vw - 1.5);
        const y = clamp(row - v[at]! / RATIO, 0.5, vh - 1.5);
        const x0 = x | 0;
        const y0 = y | 0;
        const fx = x - x0;
        const fy = y - y0;
        const from = y0 * vw + x0;
        const a = (1 - fx) * (1 - fy);
        const b = fx * (1 - fy);
        const c = (1 - fx) * fy;
        const d = fx * fy;
        nextU[at] = u[from]! * a + u[from + 1]! * b + u[from + vw]! * c + u[from + vw + 1]! * d;
        nextV[at] = v[from]! * a + v[from + 1]! * b + v[from + vw]! * c + v[from + vw + 1]! * d;
      }
    }
    [u, nextU] = [nextU, u];
    [v, nextV] = [nextV, v];
    // The box has no walls: whatever reaches an edge flows on out of the picture.
    for (const flow of [u, v]) {
      flow.copyWithin(0, vw, vw * 2);
      flow.copyWithin((vh - 1) * vw, (vh - 2) * vw, (vh - 1) * vw);
      for (let row = 0; row < vh; row += 1) {
        flow[row * vw] = flow[row * vw + 1]!;
        flow[row * vw + vw - 1] = flow[row * vw + vw - 2]!;
      }
    }
  }

  function carrySmoke() {
    const { smoke, heat } = field;
    const maxX = columns - 1.01;
    const maxY = rows - 1.01;
    nextSmoke.fill(0);
    nextHeat.fill(0);
    for (let row = 0; row < rows; row += 1) {
      let from = columns;
      let to = -1;
      for (
        let near = Math.max(0, row - REACH);
        near <= Math.min(rows - 1, row + REACH);
        near += 1
      ) {
        if (first[near]! < from) from = first[near]!;
        if (last[near]! > to) to = last[near]!;
      }
      from = Math.max(0, from - REACH);
      to = Math.min(columns - 1, to + REACH);
      let smokyFrom = columns;
      let smokyTo = -1;
      const vy = row / RATIO + 1;
      const v0 = vy | 0;
      const fv = vy - v0;
      for (let column = 0; to >= from && column < vw; column += 1) {
        const at = v0 * vw + column;
        rowU[column] = u[at]! * (1 - fv) + u[at + vw]! * fv;
        rowV[column] = v[at]! * (1 - fv) + v[at + vw]! * fv;
      }
      for (let column = from; column <= to; column += 1) {
        const vx = column / RATIO + 1;
        const c0 = vx | 0;
        const fc = vx - c0;
        const x = column - (rowU[c0]! + (rowU[c0 + 1]! - rowU[c0]!) * fc);
        const y = row - (rowV[c0]! + (rowV[c0 + 1]! - rowV[c0]!) * fc);
        // What blows in from outside is clear air. Repeating the edge instead would feed
        // the picture endless columns of smoke from below.
        if (x < 0 || y < 0 || x > maxX || y > maxY) continue;
        const x0 = x | 0;
        const y0 = y | 0;
        const source = y0 * columns + x0;
        const at = row * columns + column;
        const s00 = smoke[source]!;
        const s10 = smoke[source + 1]!;
        const s01 = smoke[source + columns]!;
        const s11 = smoke[source + columns + 1]!;
        if (s00 + s10 + s01 + s11 < 0.002) continue;
        const fx = x - x0;
        const fy = y - y0;
        const a = (1 - fx) * (1 - fy);
        const b = fx * (1 - fy);
        const c = (1 - fx) * fy;
        const d = fx * fy;
        const thin = (s00 * a + s10 * b + s01 * c + s11 * d) * 0.998 - 0.0003;
        if (thin <= 0) continue;
        if (smokyTo < 0) smokyFrom = column;
        smokyTo = column;
        nextSmoke[at] = thin;
        nextHeat[at] =
          (heat[source]! * a +
            heat[source + 1]! * b +
            heat[source + columns]! * c +
            heat[source + columns + 1]! * d) *
          0.965;
      }
      nextFirst[row] = smokyFrom;
      nextLast[row] = smokyTo;
    }
    [first, nextFirst] = [nextFirst, first];
    [last, nextLast] = [nextLast, last];
    field.smoke = nextSmoke;
    nextSmoke = smoke;
    field.heat = nextHeat;
    nextHeat = heat;
  }

  function step(rise: number, swirl: number) {
    time += 1;
    applyForces(rise, swirl);
    project();
    carryFlow();
    carrySmoke();
  }

  return field;
}
