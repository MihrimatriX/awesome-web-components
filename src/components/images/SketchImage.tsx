"use client";

import type { CanvasSetup } from "../core/CanvasHost";
import { clamp, type Point, rand, TAU, toInt, toNumber } from "../core/utils";
import { framePicture, loadPicture, type Picture } from "./PixelImageSource";
import {
  type PictureStageOptions,
  type PictureStageProps,
  PixelImageStage,
  stageCss,
} from "./PixelImageStage";
import {
  createSketchPlan,
  FRAME_MARGIN,
  type SketchPlan,
  type StrokePlan,
} from "./SketchImageField";

export interface SketchImageProps extends PictureStageProps {
  /** Threads in a picture, for a medium box; the quality budget scales it. @default 20000 */
  strokes?: number;
  /** Thickness multiplier for the threads. @default 1 */
  strokeWidth?: number;
  /** How curly the threads are, from 0 (they follow the shapes) to 1 (frizzy). @default 0.35 */
  curl?: number;
}

interface SketchOptions {
  strokes: number;
  strokeWidth: number;
  curl: number;
  speed: number;
}

/** A thread that is being drawn. */
interface Thread {
  x: number;
  y: number;
  heading: number;
  /** Steps left. */
  life: number;
  width: number;
  color: string | CanvasPattern;
  alpha: number;
  /** Tone laid over a pattern, whose own colour cannot vary from thread to thread. */
  shade: string | null;
  erase: boolean;
  r: number;
  g: number;
  b: number;
  /** Works from the blurred colours. */
  soft: boolean;
  /** Largest colour change the thread may cross before it is cut. */
  tolerance: number;
  /** Times it may still turn back at an outline before it is cut there. */
  turns: number;
  swing: number;
  swingSpeed: number;
  swingSize: number;
}

/** Threads drawn at the same time: it bounds the work of a frame. */
const MAX_THREADS = 840;
/** A slow device gets fewer, but a drawing should never crawl. */
const MIN_THREADS = 140;
/** Drawing time per step, in milliseconds, above which fewer threads run at once. */
const STEP_BUDGET_MS = 6;
/** Line pieces per thread and step. */
const PIECES = 3;

const setupSketchImage: CanvasSetup<SketchOptions & PictureStageOptions> = ({
  canvas,
  ctx: screen,
  width: w,
  height: h,
  dpr,
  density,
  scale,
  options,
  pointer,
  loop,
}) => {
  let ctx = screen;
  let plan: SketchPlan | null = null;
  let strokes: StrokePlan[] = [];
  let nextStroke = 0;
  let threads: Thread[] = [];
  let painted = false;
  let request = 0;
  let rest = 0;
  let finishTimer: ReturnType<typeof setTimeout> | undefined;

  const origin = { x: w / 2, y: h / 2 };
  const touch = { x: 0, y: 0, inside: false, moved: 0, heading: 0 };
  const pieceLength = 2.3 * clamp(scale, 0.6, 1.5);
  // Threads are thinner in small boxes, but only down to a point: keep the cover the same
  // everywhere, and let a fixed quality setting thin it out.
  const autoDensity = clamp((w * h) / (900 * 420), 0.35, 1);
  const share =
    Math.min(1.3, (w * h) / 408000 / clamp(scale, 0.62, 1.5) ** 2) *
    clamp(density / autoDensity, 0.45, 1);
  const capacity = Math.round(MAX_THREADS * clamp(density, 0.7, 1));
  let crew = capacity;

  const start = (stroke: StrokePlan): Thread | null => {
    if (!plan) return null;
    const { curl, strokeWidth } = options();
    const erase = stroke.layer === 0;
    const fine = stroke.layer === 3;
    const broad = stroke.layer === 1;
    const sample = plan.colorAt(stroke.x, stroke.y, broad);
    if (!erase && !sample) return null;
    // Threads of one place differ a little in lightness, like a bundle of yarn.
    const tone = broad ? rand(0.85, 1.03) : rand(0.86, 1.24);
    const tint = broad ? () => tone : () => tone * rand(0.93, 1.08);
    const [r, g, b] = sample ?? [0, 0, 0];
    const lift = broad ? 0 : 5;
    const color = erase
      ? "#000"
      : (plan.pattern ??
        `rgb(${Math.min(255, r * tint() + lift) | 0},${Math.min(255, g * tint() + lift) | 0},${Math.min(255, b * tint() + lift) | 0})`);
    const size = clamp(scale, 0.62, 1.5) * strokeWidth;
    return {
      x: stroke.x,
      y: stroke.y,
      heading: plan.angleAt(stroke.x, stroke.y) + (Math.random() < 0.5 ? Math.PI : 0),
      life: Math.round(erase ? rand(3, 7) : broad ? rand(10, 20) : rand(7, fine ? 15 : 19)),
      width: erase
        ? rand(5, 10) * clamp(scale, 0.6, 1.5)
        : size * (broad ? rand(2.2, 3.4) : fine ? rand(0.45, 0.9) : rand(0.8, 1.5)),
      color,
      alpha: erase ? 1 : broad ? 0.9 : 0.86,
      shade:
        plan.pattern && !erase
          ? Math.random() < 0.5
            ? `rgba(0,0,0,${rand(0.05, 0.32).toFixed(2)})`
            : `rgba(255,255,255,${rand(0.03, 0.22).toFixed(2)})`
          : null,
      erase,
      soft: broad,
      r,
      g,
      b,
      tolerance: erase ? Infinity : broad ? 115 : fine ? 46 : 58,
      turns: fine ? 1 : 2,
      swing: rand(0, TAU),
      swingSpeed: rand(0.1, 0.42) * (Math.random() < 0.5 ? -1 : 1),
      swingSize: curl * (erase ? 0.8 : broad ? 0.5 : rand(0.2, 1)),
    };
  };

  /** Moves a thread on by a few line pieces. Returns false when it has ended. */
  const advance = (thread: Thread, field: SketchPlan): boolean => {
    for (let i = 0; i < PIECES; i += 1) {
      // The field has no direction, only an axis: keep going the way the thread came from.
      let turn = field.angleAt(thread.x, thread.y) - thread.heading;
      turn -= Math.PI * Math.round(turn / Math.PI);
      thread.swing += thread.swingSpeed;
      // Broad threads turn lazily, or they would leave a hole around every small detail.
      thread.heading +=
        turn * (thread.soft ? 0.1 : 0.3) + Math.sin(thread.swing) * thread.swingSize;
      thread.x += Math.cos(thread.heading) * pieceLength;
      thread.y += Math.sin(thread.heading) * pieceLength;
      ctx.lineTo(thread.x, thread.y);
    }
    thread.life -= 1;
    if (thread.erase) return thread.life > 0;

    const now = field.colorAt(thread.x, thread.y, thread.soft);
    // Past the edge of the picture threads may stick out a little.
    if (!now) thread.life = Math.min(thread.life, 2);
    else if (!field.pattern) {
      const change =
        Math.abs(now[0] - thread.r) + Math.abs(now[1] - thread.g) + Math.abs(now[2] - thread.b);
      if (change > thread.tolerance) {
        if (thread.turns <= 0) return false;
        // Turning back at an outline fills small bright spots, where cut threads leave holes.
        thread.turns -= 1;
        thread.heading += Math.PI + rand(-0.5, 0.5);
      }
    }
    return thread.life > 0;
  };

  /** Draws the next bit of a thread, or all of it. Returns false when it has ended. */
  const draw = (thread: Thread, field: SketchPlan, whole: boolean): boolean => {
    ctx.globalCompositeOperation = thread.erase ? "destination-out" : "source-over";
    ctx.globalAlpha = thread.alpha;
    ctx.strokeStyle = thread.color;
    ctx.lineWidth = thread.width;
    ctx.beginPath();
    ctx.moveTo(thread.x, thread.y);
    let alive = advance(thread, field);
    while (whole && alive) alive = advance(thread, field);
    ctx.stroke();
    if (thread.shade) {
      ctx.strokeStyle = thread.shade;
      ctx.lineWidth = thread.width * 0.6;
      ctx.stroke();
    }
    return alive;
  };

  /** One step of all threads; starts waiting ones while there is room. */
  const weave = (field: SketchPlan, whole = false) => {
    while (threads.length < (whole ? capacity : crew) && nextStroke < strokes.length) {
      const thread = start(strokes[nextStroke]!);
      nextStroke += 1;
      if (thread) threads.push(thread);
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    threads = threads.filter((thread) => draw(thread, field, whole));
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const done = () => threads.length === 0 && nextStroke >= strokes.length;

  /** Without motion the picture is drawn off screen, in slices, and then shown complete. */
  const finishUnseen = (field: SketchPlan) => {
    const buffer = document.createElement("canvas");
    buffer.width = canvas.width;
    buffer.height = canvas.height;
    const target = buffer.getContext("2d");
    if (!target) return;
    target.setTransform(dpr, 0, 0, dpr, 0, 0);
    const work = () => {
      const began = performance.now();
      ctx = target;
      while (!done() && performance.now() - began < 20) weave(field, true);
      ctx = screen;
      if (!done()) {
        finishTimer = setTimeout(work, 0);
        return;
      }
      finishTimer = undefined;
      screen.clearRect(0, 0, w, h);
      screen.drawImage(buffer, 0, 0, w, h);
    };
    work();
  };

  /** The picture as it is, so that a still scene is not empty while its threads are drawn. */
  const showPlain = (picture: Picture) => {
    const from = framePicture(picture, w, h, Math.min(w, h) * FRAME_MARGIN, options().fit);
    screen.drawImage(
      picture.source,
      from.sx,
      from.sy,
      from.sw,
      from.sh,
      from.x,
      from.y,
      from.width,
      from.height,
    );
  };

  const show = (index: number) => {
    const { images, fallbacks } = options();
    const item = images[index];
    if (!item) return;
    request += 1;
    const current = request;
    loadPicture(item.src, fallbacks[index % fallbacks.length]!.src).then(
      (picture) => {
        if (current !== request) return;
        clearTimeout(finishTimer);
        finishTimer = undefined;
        const settings = options();
        const still = !settings.moving;
        if (still && !painted) showPlain(picture);
        plan = createSketchPlan(picture, {
          ctx: screen,
          width: w,
          height: h,
          scale,
          fit: settings.fit,
          count: Math.round(settings.strokes * share),
          origin,
          eraseFirst: painted && !still,
        });
        strokes = plan.strokes;
        nextStroke = 0;
        threads = [];
        rest = 0;
        painted = true;
        if (still) finishUnseen(plan);
      },
      () => undefined,
    );
  };

  const step = () => {
    // A finish that runs off screen owns the threads until it is done.
    if (!plan || finishTimer !== undefined) return;
    const settings = options();

    if (!done()) {
      const began = performance.now();
      weave(plan);
      // At a higher speed a frame has more steps to fit in.
      const took = (performance.now() - began) * Math.max(1, settings.speed);
      if (took > STEP_BUDGET_MS) crew = Math.max(MIN_THREADS, Math.round(crew * 0.9));
      else if (took < STEP_BUDGET_MS / 2) crew = Math.min(capacity, crew + 8);
      return;
    }
    if (touch.moved > 0 && settings.interactive) {
      // A moving pointer works loose, curly threads into the finished picture.
      const reach = 34 * clamp(scale, 0.6, 1.5);
      for (let i = 0; i < 5; i += 1) {
        const angle = rand(0, TAU);
        const away = Math.sqrt(Math.random()) * reach;
        const thread = start({
          x: touch.x + Math.cos(angle) * away,
          y: touch.y + Math.sin(angle) * away,
          layer: 2,
        });
        if (!thread) continue;
        thread.heading = touch.heading + rand(-0.7, 0.7);
        thread.swingSize = rand(0.4, 0.9);
        thread.tolerance = 90;
        threads.push(thread);
      }
      touch.moved -= 1;
      strokes = [];
      nextStroke = 0;
      weave(plan);
      rest = 0;
      return;
    }
    rest += 1;
    if (settings.restSteps > 0 && rest > settings.restSteps && !touch.inside) {
      rest = 0;
      origin.x = w * rand(0.15, 0.85);
      origin.y = h * rand(0.2, 0.8);
      settings.next();
    }
  };

  const { stage, scene, index } = options();
  const events = new AbortController();
  const { signal } = events;
  const moveOrigin = (to: Point) => {
    origin.x = to.x;
    origin.y = to.y;
  };
  stage.current?.addEventListener(
    "pointermove",
    (event) => {
      const at = pointer(event);
      const dx = at.x - touch.x;
      const dy = at.y - touch.y;
      if (touch.inside && Math.abs(dx) + Math.abs(dy) > 1) {
        touch.heading = Math.atan2(dy, dx);
        touch.moved = 4;
      }
      touch.x = at.x;
      touch.y = at.y;
      touch.inside = true;
    },
    { signal },
  );
  stage.current?.addEventListener("pointerdown", (event) => moveOrigin(pointer(event)), { signal });
  for (const type of ["pointerleave", "pointercancel"] as const) {
    stage.current?.addEventListener(
      type,
      () => {
        touch.inside = false;
        touch.moved = 0;
      },
      { signal },
    );
  }
  stage.current?.addEventListener(
    "click",
    (event) => {
      // Zero clicks: it came from the keyboard, so there is no place to start from.
      if (event.detail === 0) moveOrigin({ x: w / 2, y: h / 2 });
    },
    { signal },
  );

  const handle = { show };
  scene.current = handle;
  show(index);
  const stop = loop(step, { warmup: 0 });

  return () => {
    stop();
    request = -1;
    clearTimeout(finishTimer);
    events.abort();
    if (scene.current === handle) scene.current = null;
  };
};

const styles = { id: "sketch-image", css: stageCss("sketch-image") };

/** A picture that draws itself from thousands of fine, curly coloured threads. */
export function SketchImage({
  strokes = 20000,
  strokeWidth = 1,
  curl = 0.35,
  interval = 5,
  background = "#101116",
  ...rest
}: SketchImageProps) {
  const sketch = {
    strokes: toInt(strokes, 20000, 500, 40000),
    strokeWidth: toNumber(strokeWidth, 1, 0.3, 4),
    curl: toNumber(curl, 0.35, 0, 1),
    speed: toNumber(rest.speed, 1, 0, 4),
  };
  return (
    <PixelImageStage
      {...rest}
      name="sketch-image"
      styles={styles}
      setup={setupSketchImage}
      options={sketch}
      resetKey={`${sketch.strokes}|${sketch.strokeWidth}|${sketch.curl}`}
      interval={interval}
      background={background}
      defaultHeight={420}
      label="Picture drawn with coloured threads"
    />
  );
}
