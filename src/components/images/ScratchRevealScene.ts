import { runLoop } from "../core/loop";
import { observeResize, observeVisibility } from "../core/observe";
import { clamp, type Point, rand, renderBudget, TAU } from "../core/utils";
import { ClearedGrid, paintFoil, type Tints, tintsOf, tornStamps } from "./ScratchRevealFoil";

export interface ScratchOptions {
  foilColor: string;
  label: string;
  brush: number;
  threshold: number;
  /** False while paused or with reduced motion: everything then happens at once. */
  moving: boolean;
  /** True until someone interacts. */
  demo: boolean;
  /** Share of the foil that is gone, and whether the demo took it off. */
  onProgress: (share: number, byDemo: boolean) => void;
  /** The threshold was passed by a visitor. */
  onReveal: () => void;
}

export interface ScratchNodes {
  stage: HTMLElement;
  /** The window the foil covers. */
  pane: HTMLElement;
  foil: HTMLCanvasElement;
  dust: HTMLCanvasElement;
  coin: HTMLElement;
}

export interface ScratchScene {
  wake: () => void;
  /** Repaints the foil with the current colour and label, keeping what was scratched off. */
  repaint: () => void;
  /** Takes the rest of the foil away. */
  reveal: () => void;
  /** Lays a new foil. */
  cover: () => void;
  dispose: () => void;
}

interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  long: number;
  color: string;
}

const MAX_CRUMBS = 150;
const CLEAR_STEPS = 48;
const COVER_STEPS = 34;
const DEMO_SCRATCH = 145;
const DEMO_HOLD = 150;
const DEMO_REST = 36;

/** A quick hand scratching from the top to the bottom, in fractions of the foil. */
const demoPath = (t: number): Point => ({
  x: 0.5 - 0.39 * Math.cos(t * TAU * 3.25) + 0.02 * Math.sin(t * 37),
  y: 0.19 + 0.62 * t + 0.045 * Math.sin(t * 29),
});

export function createScratchScene(
  { stage, pane, foil, dust, coin }: ScratchNodes,
  options: () => ScratchOptions,
): ScratchScene {
  const foilCtx = foil.getContext("2d");
  const dustCtx = dust.getContext("2d");
  /** An untouched copy, used to lay the foil again. */
  const fresh = document.createElement("canvas");
  const freshCtx = fresh.getContext("2d");
  const grid = new ClearedGrid();
  const events = new AbortController();

  let w = 0;
  let h = 0;
  let dpr = 1;
  let stageW = 0;
  let stageH = 0;
  let paneAt: Point = { x: 0, y: 0 };
  let radius = 20;
  let tints: Tints | null = null;
  let stamps: HTMLCanvasElement[] = [];
  let strokes: Array<[Point, Point]> = [];
  let crumbs: Crumb[] = [];
  let mode: "foil" | "clearing" | "clear" | "covering" = "foil";
  let time = 0;
  let centre: Point = { x: 0.5, y: 0.5 };
  let demoTime = 0;
  let demoing = options().demo;
  let visible = false;
  let dustDrawn = false;
  let scratching: number | null = null;
  let last: Point = { x: 0.5, y: 0.5 };

  const addCrumbs = (at: Point, count: number, push: Point, burst = 1) => {
    if (!tints || !options().moving) return;
    const scale = clamp(radius / 30, 0.55, 1.5);
    const colors = [tints.dark, tints.mid, tints.light, tints.bright];
    for (let i = 0; i < count && crumbs.length < MAX_CRUMBS; i += 1) {
      const angle = rand(0, TAU);
      crumbs.push({
        x: paneAt.x + at.x * w + Math.cos(angle) * radius * rand(0.3, 1),
        y: paneAt.y + at.y * h + Math.sin(angle) * radius * rand(0.3, 1),
        vx: (push.x * 0.16 + rand(-1.5, 1.5) * burst) * scale,
        vy: (push.y * 0.1 - rand(0.4, 2.6) * burst) * scale,
        angle: rand(0, TAU),
        spin: rand(-0.2, 0.2),
        size: rand(1, 3.1) * scale,
        long: rand(0.5, 2.1),
        color: colors[Math.floor(Math.random() * colors.length)]!,
      });
    }
  };

  /** Cuts one straight piece of a scratch out of the foil. */
  const cut = (from: Point, to: Point, dusty = true) => {
    if (!foilCtx || !tints) return;
    const ax = from.x * w;
    const ay = from.y * h;
    const dx = to.x * w - ax;
    const dy = to.y * h - ay;
    const length = Math.hypot(dx, dy);
    const count = Math.max(1, Math.ceil(length / (radius * 0.34)));
    const size = radius * 2.5;
    let removed = 0;

    foilCtx.globalCompositeOperation = "destination-out";
    for (let i = 1; i <= count; i += 1) {
      const x = ax + (dx * i) / count;
      const y = ay + (dy * i) / count;
      const angle = rand(0, TAU);
      const cos = Math.cos(angle) * dpr;
      const sin = Math.sin(angle) * dpr;
      foilCtx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
      const stamp = stamps[Math.floor(Math.random() * stamps.length)]!;
      foilCtx.drawImage(stamp, -size / 2, -size / 2, size, size);
      removed += grid.clear(x / w, y / h, (radius * 0.96) / w, (radius * 0.96) / h);
    }
    foilCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (length > 1) {
      // Fine lines along the edges, where the coin only just touches.
      const nx = -dy / length;
      const ny = dx / length;
      foilCtx.lineCap = "round";
      for (let i = 0; i < 4; i += 1) {
        const away = radius * rand(0.95, 1.32) * (i % 2 ? 1 : -1);
        const start = rand(-0.1, 0.5);
        const end = start + rand(0.3, 0.8);
        foilCtx.lineWidth = rand(0.5, 1.8);
        foilCtx.beginPath();
        foilCtx.moveTo(ax + dx * start + nx * away, ay + dy * start + ny * away);
        foilCtx.lineTo(ax + dx * end + nx * away, ay + dy * end + ny * away);
        foilCtx.stroke();
      }
    }

    // Rolled up crumbs stay behind on the picture until they are brushed away.
    foilCtx.globalCompositeOperation = "source-over";
    if (Math.random() < removed * 90) {
      const spread = radius * 0.95;
      const x = to.x * w + rand(-spread, spread);
      const y = to.y * h + rand(-spread, spread);
      const size2 = clamp(radius * 0.07, 1, 3.2) * rand(0.6, 1.3);
      foilCtx.fillStyle = Math.random() < 0.5 ? tints.mid : tints.light;
      foilCtx.beginPath();
      foilCtx.ellipse(x, y, size2 * rand(1, 2), size2 * 0.75, rand(0, TAU), 0, TAU);
      foilCtx.fill();
    }
    if (dusty && removed > 0) {
      addCrumbs(to, Math.min(9, Math.ceil(removed * 420)), {
        x: clamp(dx, -14, 14),
        y: clamp(dy, -14, 14),
      });
    }
  };

  const report = () => options().onProgress(mode === "foil" ? grid.share : 1, demoing);

  const showCoin = (at: Point | null, pressed = false) => {
    coin.dataset.shown = String(Boolean(at));
    coin.dataset.pressed = String(pressed);
    if (!at) return;
    coin.style.transform = `translate(${(paneAt.x + at.x * w).toFixed(1)}px, ${(paneAt.y + at.y * h).toFixed(1)}px)`;
  };

  const layFoil = () => {
    if (!foilCtx) return;
    foilCtx.setTransform(1, 0, 0, 1, 0, 0);
    foilCtx.globalCompositeOperation = "copy";
    foilCtx.drawImage(fresh, 0, 0);
    foilCtx.globalCompositeOperation = "source-over";
    foilCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const wipeFoil = () => {
    foilCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    foilCtx?.clearRect(0, 0, w, h);
  };

  const startFresh = () => {
    mode = "foil";
    strokes = [];
    grid.reset();
    layFoil();
    report();
  };

  const startClearing = (from: Point) => {
    mode = "clearing";
    time = 0;
    centre = from;
    report();
    if (options().moving) return;
    mode = "clear";
    wipeFoil();
  };

  const startCovering = () => {
    mode = "covering";
    time = 0;
    strokes = [];
    grid.reset();
    options().onProgress(0, demoing);
    if (!options().moving) startFresh();
  };

  const scratch = (to: Point) => {
    if (mode !== "foil") return;
    const from = last;
    last = to;
    if (strokes.length < 3000) strokes.push([from, to]);
    cut(from, to);
    report();
  };

  /** The state of the demo for a box that holds still: half scratched, coin in place. */
  const stillDemo = () => {
    startFresh();
    last = demoPath(0);
    for (let i = 1; i <= 70; i += 1) scratch(demoPath((i / 70) * 0.66));
    showCoin(demoPath(0.66), true);
    demoTime = Math.round(DEMO_SCRATCH * 0.66);
  };

  const stepDemo = () => {
    demoTime += 1;
    if (demoTime <= DEMO_SCRATCH) {
      if (demoTime === 1) {
        if (mode !== "foil") startFresh();
        last = demoPath(0);
      }
      const to = demoPath(demoTime / DEMO_SCRATCH);
      scratch(to);
      showCoin(to, true);
    } else if (demoTime === DEMO_SCRATCH + 8) {
      showCoin(null);
      startClearing(last);
    } else if (demoTime === DEMO_SCRATCH + DEMO_HOLD) {
      startCovering();
    } else if (demoTime > DEMO_SCRATCH + DEMO_HOLD + COVER_STEPS + DEMO_REST) {
      demoTime = 0;
    }
  };

  const stepClearing = () => {
    if (!foilCtx) return;
    time += 1;
    const t = time / CLEAR_STEPS;
    const cx = centre.x * w;
    const cy = centre.y * h;
    const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
    const reach = (far + radius) * t * t * (3 - 2 * t);
    foilCtx.globalCompositeOperation = "destination-out";
    foilCtx.beginPath();
    // Torn like a scratch: bumps of the same size however wide the hole already is.
    const pieces = Math.ceil(clamp((reach * TAU) / (radius * 0.3), 24, 260));
    let bump = Math.random();
    for (let i = 0; i < pieces; i += 1) {
      if (Math.random() < 0.4) bump = Math.random();
      const angle = ((i + rand(-0.35, 0.35)) / pieces) * TAU;
      const edge = Math.max(0, reach - radius * (bump * 0.5 + rand(0, 0.12)));
      foilCtx.lineTo(cx + Math.cos(angle) * edge, cy + Math.sin(angle) * edge);
    }
    foilCtx.fill();
    foilCtx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 5; i += 1) {
      const angle = rand(0, TAU);
      const at = {
        x: centre.x + (Math.cos(angle) * reach) / w,
        y: centre.y + (Math.sin(angle) * reach) / h,
      };
      if (at.x > 0 && at.x < 1 && at.y > 0 && at.y < 1) {
        addCrumbs(at, 1, { x: Math.cos(angle) * 12, y: Math.sin(angle) * 12 }, 1.5);
      }
    }
    if (time < CLEAR_STEPS) return;
    mode = "clear";
    wipeFoil();
  };

  const stepCovering = () => {
    if (!foilCtx) return;
    time += 1;
    const t = time / COVER_STEPS;
    const edge = (w + h * 0.3) * t * t * (3 - 2 * t);
    foilCtx.save();
    foilCtx.beginPath();
    foilCtx.moveTo(0, 0);
    foilCtx.lineTo(edge, 0);
    foilCtx.lineTo(edge - h * 0.3, h);
    foilCtx.lineTo(0, h);
    foilCtx.clip();
    foilCtx.drawImage(fresh, 0, 0, w, h);
    foilCtx.restore();
    if (time < COVER_STEPS) return;
    startFresh();
  };

  const step = () => {
    if (w === 0) return;
    if (demoing) stepDemo();
    if (mode === "clearing") stepClearing();
    else if (mode === "covering") stepCovering();
    const scale = clamp(radius / 30, 0.55, 1.5);
    for (const crumb of crumbs) {
      crumb.vy += 0.2 * scale;
      crumb.vx *= 0.985;
      crumb.x += crumb.vx;
      crumb.y += crumb.vy;
      crumb.angle += crumb.spin;
    }
    crumbs = crumbs.filter((crumb) => crumb.y < stageH + 8);
  };

  const render = () => {
    if (!dustCtx || (crumbs.length === 0 && !dustDrawn)) return;
    dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dustCtx.clearRect(0, 0, stageW, stageH);
    dustDrawn = crumbs.length > 0;
    for (const { x, y, angle, size, long, color } of crumbs) {
      // A flake turning in the air shows its thin side now and then.
      const flat = Math.abs(Math.sin(angle * 1.7)) * 0.8 + 0.2;
      const cos = Math.cos(angle) * dpr;
      const sin = Math.sin(angle) * dpr;
      dustCtx.setTransform(cos, sin, -sin * flat, cos * flat, x * dpr, y * dpr);
      dustCtx.fillStyle = color;
      dustCtx.beginPath();
      dustCtx.moveTo(-size * long, -size * 0.5);
      dustCtx.lineTo(size * 0.4 * long, -size);
      dustCtx.lineTo(size * long, size * 0.3);
      dustCtx.lineTo(-size * 0.3, size);
      dustCtx.fill();
    }
  };

  const loop = runLoop(step, {
    isActive: () =>
      visible &&
      options().moving &&
      (demoing || crumbs.length > 0 || dustDrawn || mode === "clearing" || mode === "covering"),
    render,
    warmup: 0,
  });

  const paintFresh = () => {
    if (!freshCtx) return;
    const { foilColor, label } = options();
    tints = tintsOf(foilColor);
    fresh.width = foil.width;
    fresh.height = foil.height;
    freshCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintFoil(freshCtx, w, h, tints, label);
  };

  const measureBrush = () => {
    radius = clamp(Math.min(w, h) * 0.125, 11, 54) * options().brush;
    stamps = tornStamps(radius, dpr);
    stage.style.setProperty("--mxac-scratch-reveal-coin", `${(radius * 2.5).toFixed(1)}px`);
  };

  const repaint = () => {
    if (w === 0) return;
    measureBrush();
    paintFresh();
    if (mode === "covering") startFresh();
    else if (mode === "foil") {
      // The same scratches again, at the new size.
      grid.reset();
      layFoil();
      for (const [from, to] of strokes) cut(from, to, false);
      report();
    } else {
      mode = "clear";
      wipeFoil();
    }
  };

  const build = () => {
    // Layout sizes: a dialog that scales in must not leave the canvas at a passing size.
    const width = pane.clientWidth;
    const height = pane.clientHeight;
    if (width === 0 || height === 0) return;
    const budget = renderBudget("auto", stage.clientWidth, stage.clientHeight);
    if (width === w && height === h && budget.dpr === dpr && stage.clientWidth === stageW) return;
    const first = w === 0;
    w = width;
    h = height;
    dpr = budget.dpr;
    stageW = stage.clientWidth;
    stageH = stage.clientHeight;
    let x = pane.clientLeft;
    let y = pane.clientTop;
    for (let node: HTMLElement | null = pane; node && node !== stage; ) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    paneAt = { x, y };
    foil.width = Math.round(w * dpr);
    foil.height = Math.round(h * dpr);
    dust.width = Math.round(stageW * dpr);
    dust.height = Math.round(stageH * dpr);
    crumbs = [];
    repaint();
    if (demoing && !options().moving) stillDemo();
    if (first) pane.dataset.ready = "true";
  };

  const pointOf = (event: PointerEvent): Point => {
    const box = foil.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) / Math.max(1, box.width),
      y: (event.clientY - box.top) / Math.max(1, box.height),
    };
  };

  /** The visitor takes the coin: whatever the demo scratched off is covered again. */
  const takeOver = (atOnce: boolean) => {
    if (!demoing) return;
    demoing = false;
    showCoin(null);
    if (atOnce) startFresh();
    else startCovering();
  };

  const checkReveal = () => {
    if (mode !== "foil" || grid.share < options().threshold) return;
    startClearing(last);
    options().onReveal();
  };

  const on = <K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
  ) => pane.addEventListener(type, listener, { signal: events.signal });

  on("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    takeOver(false);
    loop.wake();
  });
  on("pointerdown", (event) => {
    if (event.button !== 0 || w === 0) return;
    takeOver(true);
    if (mode === "covering") startFresh();
    if (mode !== "foil") return;
    scratching = event.pointerId;
    pane.setPointerCapture(event.pointerId);
    last = pointOf(event);
    scratch(last);
    showCoin(last, true);
    checkReveal();
    loop.wake();
  });
  on("pointermove", (event) => {
    if (w === 0) return;
    const at = pointOf(event);
    if (scratching === event.pointerId) {
      for (const part of event.getCoalescedEvents?.() ?? []) scratch(pointOf(part));
      scratch(at);
      checkReveal();
      if (mode !== "foil") scratching = null;
      loop.wake();
    }
    if (event.pointerType !== "touch" || scratching !== null) {
      showCoin(mode === "foil" || mode === "covering" ? at : null, scratching !== null);
    }
  });
  for (const type of ["pointerup", "pointercancel"] as const) {
    on(type, (event) => {
      if (scratching !== event.pointerId) return;
      scratching = null;
      if (event.pointerType === "touch") showCoin(null);
      else coin.dataset.pressed = "false";
    });
  }
  on("pointerleave", () => {
    if (scratching === null && !demoing) showCoin(null);
  });

  const stopVisibility = observeVisibility(pane, (isVisible) => {
    visible = isVisible;
    if (!visible) return;
    build();
    loop.wake();
  });
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  const stopResize = observeResize(pane, () => {
    if (!visible) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      build();
      loop.wake();
    }, 120);
  });

  return {
    wake: () => {
      // Without motion nothing may be left half way.
      if (!options().moving && w > 0) {
        if (mode === "clearing") {
          mode = "clear";
          wipeFoil();
        } else if (mode === "covering") startFresh();
      }
      if (demoing && !options().demo) {
        demoing = false;
        showCoin(null);
        startCovering();
      }
      loop.wake();
    },
    repaint,
    reveal: () => {
      demoing = false;
      showCoin(null);
      if (mode === "covering") startFresh();
      if (mode === "foil") startClearing(grid.share > 0 ? last : { x: 0.5, y: 0.5 });
      loop.wake();
    },
    cover: () => {
      demoing = false;
      if (mode !== "foil") startCovering();
      loop.wake();
    },
    dispose: () => {
      events.abort();
      stopVisibility();
      stopResize();
      clearTimeout(resizeTimer);
      loop.stop();
    },
  };
}
