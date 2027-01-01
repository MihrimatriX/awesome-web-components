"use client";

import { type RefObject, useEffect, useRef } from "react";
import { CanvasHost, type CanvasSetup } from "../core/CanvasHost";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { seededRandom, TAU, toNumber } from "../core/utils";
import { WALLS } from "./DayNightCityHouses";
import { createSky, mix, moodAt, ramp, readColor, rgba } from "./DayNightCitySky";
import { buildTown, drawSkyline, paneLight, STREET } from "./DayNightCityTown";
import { drawTraffic, shine } from "./DayNightCityTraffic";

export interface DayNightCityProps extends CanvasEffectProps, InteractiveProps {
  /** Time of day when you control it, 0–1: 0 is midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset. */
  time?: number;
  /** Time of day to start with, 0–1. @default 0.73 */
  defaultTime?: number;
  /** Called with the new time while someone drags the sky or uses the arrow keys. */
  onTimeChange?: (time: number) => void;
  /** Seconds a whole day takes by itself; 0 stops the clock. Not used together with `time`. @default 26 */
  dayLength?: number;
  /** Wall colours of the houses, dealt out from left to right. @default nine warm and cool tones */
  colors?: string[];
  /** Let cars drive past. @default true */
  traffic?: boolean;
}

/** Shared between the component and its scene, so a rebuild keeps the time of day. */
interface Clock {
  /** Time of day on screen, 0–1. */
  shown: number;
  /** Steps until the clock runs by itself again after someone set it. */
  rest: number;
  steps: number;
  paint: (() => void) | null;
  /** Box of the scene; it is the slider for keyboards and screen readers. */
  host: HTMLDivElement | null;
}

interface CityOptions {
  time: number | undefined;
  dayLength: number;
  colors: string[];
  traffic: boolean;
  interactive: boolean;
  /** Interactive and not hidden from assistive tech. */
  usable: boolean;
  clock: RefObject<Clock>;
  setTime: (time: number) => void;
}

const wrap = (time: number) => ((time % 1) + 1) % 1;
/** Steps the clock waits after the last touch. */
const REST = 60 * 4;
const DEFAULT_TIME = 0.73;

const clockText = (time: number) => {
  const minutes = Math.round(wrap(time) * 96) * 15;
  const hour = Math.floor(minutes / 60) % 24;
  return `${String(hour).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

/** The canvas host draws no markup of its own, so the slider's attributes are set from here. */
function equip({ host, shown }: Clock, usable: boolean) {
  if (!host) return;
  if (!usable) {
    for (const name of ["role", "tabindex", "aria-label", "aria-valuemin", "aria-valuemax"])
      host.removeAttribute(name);
    host.removeAttribute("aria-valuenow");
    host.removeAttribute("aria-valuetext");
    return;
  }
  host.setAttribute("role", "slider");
  host.setAttribute("aria-label", "Time of day");
  host.setAttribute("aria-valuemin", "0");
  host.setAttribute("aria-valuemax", "24");
  host.setAttribute("aria-valuenow", String(Math.round(shown * 96) / 4));
  host.setAttribute("aria-valuetext", clockText(shown));
  host.tabIndex = 0;
}

/** A light and a dark line, inside the box because the root clips everything outside it. */
function drawRing(host: HTMLElement, canvas: HTMLElement) {
  const shown = host.matches(":focus-visible");
  Object.assign(host.style, { outline: shown ? "3px solid #fff" : "none", outlineOffset: "-3px" });
  Object.assign(canvas.style, {
    outline: shown ? "2px solid #17153c" : "none",
    outlineOffset: "-5px",
    // A box paints its outline below its positioned children, but above those behind it.
    zIndex: "-1",
  });
}

const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1 / 48,
  ArrowUp: 1 / 48,
  ArrowLeft: -1 / 48,
  ArrowDown: -1 / 48,
  PageUp: 1 / 8,
  PageDown: -1 / 8,
};

const setupCity: CanvasSetup<CityOptions> = ({
  loop,
  canvas,
  ctx,
  width: w,
  height: h,
  dpr,
  options,
  host,
}) => {
  const u = Math.min(h / 100, w / 52);
  const base = h - STREET * u;
  const walls = options().colors.map((color, index) =>
    readColor(color, WALLS[index % WALLS.length]!),
  );
  const town = buildTown(w, h, u, dpr, walls);
  const horizon = base - 17 * u;
  const drawSky = createSky(ctx, w, horizon, u, dpr);
  const far = drawSkyline(w, base, u, 3, 46);
  const near = drawSkyline(w, base, u, 8, 33);
  const random = seededRandom(9);
  const specks = Array.from({ length: Math.round(w / (u * 2.6)) }, () => ({
    x: random() * w,
    y: base - u * (18 + random() * 18),
    from: 0.22 + random() * 0.1,
  }));
  const clock = options().clock.current;

  const drawBirds = (light: number) => {
    if (light <= 0.02) return;
    const along = ((clock.steps * 0.0011) % 1.5) - 0.2;
    ctx.globalAlpha = light * 0.7;
    ctx.strokeStyle = "#3e4a72";
    ctx.lineWidth = u * 0.32;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = w * (1 - along) + Math.ceil(i / 2) * u * 4;
      const y = u * 27 + side * Math.ceil(i / 2) * u * 1.9 + Math.sin(along * 20 + i) * u;
      const flap = Math.sin(clock.steps * 0.16 + i * 1.3) * u * 0.8;
      ctx.moveTo(x - u * 1.5, y - flap);
      ctx.quadraticCurveTo(x - u * 0.6, y - u * 0.5, x, y);
      ctx.quadraticCurveTo(x + u * 0.6, y - u * 0.5, x + u * 1.5, y - flap);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  const step = () => {
    clock.steps += 1;
    const { time, dayLength } = options();
    if (time !== undefined) {
      // The short way round, so 0.95 to 0.05 passes midnight.
      const way = wrap(time - clock.shown + 0.5) - 0.5;
      clock.shown = Math.abs(way) < 0.0001 ? time : wrap(clock.shown + way * 0.09);
    } else if (clock.rest > 0) clock.rest -= 1;
    else if (dayLength > 0) clock.shown = wrap(clock.shown + 1 / (60 * dayLength));
  };

  const render = () => {
    const time = clock.shown;
    const mood = moodAt(time);
    const { night, gold } = mood;
    const sinceNoon = wrap(time - 0.5);

    drawSky(time, mood, clock.steps);
    drawBirds(1 - ramp(Math.max(night, gold * 0.8), 0.1, 0.6));

    const mist = mood.sky[2];
    const distance = mix([116, 142, 184], [34, 34, 88], night);
    ctx.fillStyle = rgba(mix(mist, distance, 0.32));
    ctx.fill(far);
    ctx.fillStyle = rgba(mix(mist, distance, 0.62));
    ctx.fill(near);
    if (night > 0.3) {
      ctx.fillStyle = "#ffcf85";
      for (const speck of specks) {
        ctx.globalAlpha = ramp(sinceNoon, speck.from, speck.from + 0.01) * 0.75 * night;
        ctx.fillRect(speck.x, speck.y, u * 0.6, u * 0.8);
      }
      ctx.globalAlpha = 1;
    }

    const smoke = mix([255, 255, 255], [92, 96, 150], night);
    for (const { x, y } of town.chimneys) {
      for (let i = 0; i < 4; i += 1) {
        const life = wrap(clock.steps * 0.0035 + i / 4 + x);
        ctx.fillStyle = rgba(smoke, 0.5 * Math.sin(life * Math.PI) ** 0.8);
        ctx.beginPath();
        ctx.arc(
          x + u * (life * 5 + Math.sin(life * 6 + i) * 0.6),
          y - life * u * 9,
          u * (0.5 + life * 1.7),
          0,
          TAU,
        );
        ctx.fill();
      }
    }

    const place = (picture: HTMLCanvasElement, alpha: number) => {
      if (alpha <= 0) return;
      ctx.globalAlpha = alpha;
      ctx.drawImage(picture, 0, town.top, w, h - town.top);
      ctx.globalAlpha = 1;
    };
    if (night < 1) place(town.day, 1);
    place(town.gold, gold);
    place(town.night, night);

    for (const pane of town.panes) {
      const light = paneLight(pane, sinceNoon);
      if (light <= 0) continue;
      // Whole device pixels keep the crop from bleeding into the wall.
      const x = Math.floor(pane.x * dpr);
      const y = Math.floor((pane.y - town.top) * dpr);
      const wide = Math.ceil(pane.width * dpr) + 1;
      const tall = Math.ceil(pane.height * dpr) + 1;
      ctx.globalAlpha = light * (0.78 + 0.22 * ramp(night, 0, 0.5));
      ctx.drawImage(
        town.lit,
        x,
        y,
        wide,
        tall,
        x / dpr,
        y / dpr + town.top,
        wide / dpr,
        tall / dpr,
      );
      ctx.globalAlpha = 1;
      const spread = pane.shop ? pane.width * 0.9 : pane.height * 1.25;
      shine(
        ctx,
        pane.x + pane.width / 2,
        pane.y + pane.height / 2,
        spread,
        pane.shop ? pane.height * 1.5 : spread,
        [255, 186, 92],
        light * night * (pane.shop ? 0.42 : 0.34),
      );
      if (pane.shop) {
        shine(
          ctx,
          pane.x + pane.width / 2,
          base + u * 1.7,
          pane.width,
          u * 2.4,
          [255, 190, 104],
          light * night * 0.5,
        );
      }
    }

    const lamp = ramp(sinceNoon, 0.222, 0.235) * (1 - ramp(sinceNoon, 0.765, 0.78));
    if (lamp > 0) {
      for (const { x, y } of town.lamps) {
        const cone = ctx.createLinearGradient(0, y, 0, base + u * 2);
        cone.addColorStop(0, rgba([255, 226, 158], 0.3 * lamp * night));
        cone.addColorStop(1, rgba([255, 226, 158], 0.04 * lamp * night));
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(x - u * 0.8, y);
        ctx.lineTo(x + u * 0.8, y);
        ctx.lineTo(x + u * 7, base + u * 2);
        ctx.lineTo(x - u * 7, base + u * 2);
        ctx.fill();
        shine(ctx, x, base + u * 2.2, u * 10, u * 2.6, [255, 218, 146], 0.55 * lamp * night);
        shine(ctx, x, y, u * 7, u * 7, [255, 220, 150], 0.85 * lamp);
        ctx.fillStyle = `rgba(255,250,226,${lamp})`;
        ctx.beginPath();
        ctx.roundRect(x - u * 0.75, y - u * 1.3, u * 1.5, u * 2.4, u * 0.3);
        ctx.fill();
      }
    }

    if (options().traffic) drawTraffic(ctx, mood, clock.steps, w / u, base, u);
  };

  clock.paint = render;
  clock.host = host;
  equip(clock, options().usable);

  let grip: { id: number; x: number; time: number } | null = null;
  const events = new AbortController();
  const { signal } = events;
  const letGo = (event: PointerEvent) => {
    if (grip?.id !== event.pointerId) return;
    grip = null;
    clock.rest = REST;
  };
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (!options().interactive || event.button !== 0) return;
      grip = { id: event.pointerId, x: event.clientX, time: clock.shown };
      canvas.setPointerCapture(event.pointerId);
      clock.rest = Number.POSITIVE_INFINITY;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (grip?.id !== event.pointerId) return;
      // Half a day per sweep: the sun or the moon stays right under the finger.
      const moved = (event.clientX - grip.x) / Math.max(1, canvas.clientWidth * 0.86);
      if (moved !== 0) options().setTime(wrap(grip.time + moved * 0.5));
    },
    { signal },
  );
  canvas.addEventListener("pointerup", letGo, { signal });
  canvas.addEventListener("pointercancel", letGo, { signal });

  drawRing(host, canvas);
  host.addEventListener(
    "focus",
    () => {
      equip(clock, options().usable);
      drawRing(host, canvas);
    },
    { signal },
  );
  host.addEventListener("blur", () => drawRing(host, canvas), { signal });
  host.addEventListener(
    "keydown",
    (event) => {
      if (!options().usable || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const now = options().time ?? clock.shown;
      const by = KEY_STEPS[event.key];
      if (by !== undefined) options().setTime(wrap(now + by));
      else if (event.key === "Home") options().setTime(0);
      else if (event.key === "End") options().setTime(1 - 1 / 96);
      else return;
      event.preventDefault();
    },
    { signal },
  );

  const stop = loop(step, { render });
  return () => {
    stop();
    events.abort();
    clock.rest = Math.min(clock.rest, REST);
    if (clock.paint === render) clock.paint = null;
  };
};

/** A street of painted houses living through a whole day, from sunrise to lamplight and back. */
export function DayNightCity({
  time,
  defaultTime = DEFAULT_TIME,
  onTimeChange,
  dayLength = 26,
  colors = WALLS,
  traffic = true,
  interactive = true,
  ...rest
}: DayNightCityProps) {
  const start = wrap(toNumber(time ?? defaultTime, DEFAULT_TIME));
  const clock = useRef<Clock>({ shown: start, rest: 0, steps: 0, paint: null, host: null });
  const controlled = time === undefined ? undefined : start;

  const { paused, respectReducedMotion, speed, decorative } = rest;
  const stopped = useMotionPaused(paused, respectReducedMotion) || toNumber(speed, 1, 0, 4) === 0;
  const usable = Boolean(interactive) && !decorative;

  const setTime = (next: number) => {
    if (controlled === undefined) {
      clock.current.shown = next;
      clock.current.rest = Math.max(clock.current.rest, REST);
      clock.current.paint?.();
      equip(clock.current, usable);
    }
    onTimeChange?.(next);
  };

  // A paused canvas has no loop that would pick these up.
  useEffect(() => {
    if (controlled === undefined) return;
    if (stopped) clock.current.shown = controlled;
    clock.current.paint?.();
  }, [controlled, stopped]);
  useEffect(() => {
    equip({ ...clock.current, shown: controlled ?? clock.current.shown }, usable);
  }, [controlled, usable]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: repaints when the cars come or go
  useEffect(() => {
    clock.current.paint?.();
  }, [traffic]);

  const options: CityOptions = {
    time: controlled,
    dayLength: toNumber(dayLength, 26, 0, 3600),
    colors: colors.length > 0 ? colors : WALLS,
    traffic: Boolean(traffic),
    interactive: Boolean(interactive),
    usable,
    clock,
    setTime,
  };

  return (
    <CanvasHost
      role={usable ? "group" : undefined}
      {...rest}
      setup={setupCity}
      options={options}
      resetKey={options.colors.join("|")}
      followsPointer={options.interactive}
      defaultHeight={380}
      label="A street of houses going from day to night"
    />
  );
}
