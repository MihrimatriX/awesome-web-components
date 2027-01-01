"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, usePrefersReducedMotion, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { CounterPreloaderWelcome, counterPreloaderStyles } from "./CounterPreloaderParts";

export interface CounterPreloaderProps extends BaseProps {
  /** Real progress from 0 to 100. Without it the counter runs by itself. The curtain opens at 100. */
  progress?: number;
  /** Seconds the automatic count takes (1–20). @default 3.2 */
  duration?: number;
  /** Close the curtain again and count anew, for demos. Not used with `progress`. @default false */
  loop?: boolean;
  /** Small text under the hairline. @default "Loading" */
  label?: string;
  /** Colour of the number and the hairline. @default "#ffffff" */
  color?: string;
  /** Colour of the curtain. @default "#1d33e0" */
  curtain?: string;
  /** Called once the curtain is fully open. */
  onComplete?: () => void;
  /** The content behind the curtain. @default a welcome picture */
  children?: ReactNode;
}

const ROLL = "0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0";
/** Hundreds, tens, ones. */
const PLACES = [100, 10, 1] as const;
/** Height of one digit on the wheel in em, as in the stylesheet. */
const LINE = 1.24;
const HALVES = ["upper", "lower"] as const;

/** When (share of the duration) the automatic count reaches which number: like a real load, in gulps. */
const CHECKPOINTS = [
  [0.05, 4],
  [0.17, 19],
  [0.29, 27],
  [0.41, 46],
  [0.53, 58],
  [0.65, 73],
  [0.76, 85],
  [0.86, 94],
  [0.94, 100],
] as const;

const HOLD = 0.5;
const RISE = 0.62;
const PART = 1.25;
const SHOW = 2.6;
const CLOSE = 0.9;

const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 4;

interface Wheel {
  position: number;
  velocity: number;
  target: number;
}

interface Run {
  stage: "count" | "leave" | "open" | "close";
  /** Seconds since the stage began. */
  clock: number;
  value: number;
  fill: number;
  wheels: Wheel[];
}

const newRun = (): Run => ({
  stage: "count",
  clock: 0,
  value: 0,
  fill: 0,
  wheels: PLACES.map(() => ({ position: 0, velocity: 0, target: 0 })),
});

/** Turns every wheel forwards to its digit of `value`; a big jump gives the ones an extra turn. */
function aimWheels(run: Run, value: number): void {
  const jump = Math.abs(value - run.value);
  PLACES.forEach((place, index) => {
    const wheel = run.wheels[index]!;
    const digit = Math.floor(value / place) % 10;
    const ahead = (digit - (wheel.target % 10) + 10) % 10;
    wheel.target += ahead + (place === 1 && jump > 9 && ahead < 5 ? 10 : 0);
  });
  run.value = value;
}

/** Puts a run into the middle of its count: the still picture of a preloader that starts paused. */
function settle(run: Run, goal: number | undefined, seconds: number): void {
  const [share, reached] = CHECKPOINTS[4];
  aimWheels(run, goal ?? reached);
  for (const wheel of run.wheels) wheel.position = wheel.target;
  run.fill = run.value / 100;
  if (goal === undefined) run.clock = share * seconds;
}

/** A full-box preloader: a huge thin number rolls to 100, then a hairline cuts it in two and the curtain opens. */
export function CounterPreloader({
  progress,
  duration = 3.2,
  loop = false,
  label = "Loading",
  color = "#ffffff",
  curtain = "#1d33e0",
  onComplete,
  children,
  paused,
  respectReducedMotion,
  ...rest
}: CounterPreloaderProps) {
  const calm = usePrefersReducedMotion() && respectReducedMotion !== false;
  const controlled = progress !== undefined;
  const stageRef = useRef<HTMLDivElement>(null);
  const curtainsRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const runRef = useRef<Run>(null);
  const [open, setOpen] = useState(false);
  const goalValue = controlled ? Math.floor(toNumber(progress, 0, 0, 100)) : undefined;
  // Without motion the content stays once it is there.
  const again = loop && !controlled && !calm;
  const live = useLatest({
    goal: goalValue,
    seconds: toNumber(duration, 3.2, 1, 20),
    loop: again,
    calm,
    paused,
    onComplete,
  });

  const show = (run: Run) => {
    const { calm: still } = live.current;
    const { stage, clock } = run;

    curtainsRef.current?.querySelectorAll<HTMLElement>("[data-place]").forEach((strip) => {
      const place = Number(strip.dataset.place);
      const wheel = run.wheels[place]!;
      const at = ((wheel.position % 10) + 10) % 10;
      strip.style.transform = `translateY(${(-at * LINE).toFixed(3)}em)`;
      // Zeros in front of the number stay faint until their wheel has turned.
      const leads = place < PLACES.length - 1 && run.value < PLACES[place]!;
      const turned = leads ? wheel.target - wheel.position : wheel.position;
      const used = place === PLACES.length - 1 ? 1 : clamp(turned, 0, 1);
      strip.style.opacity = (0.28 + 0.72 * used).toFixed(2);
    });
    if (barRef.current) barRef.current.style.transform = `scaleX(${run.fill.toFixed(4)})`;
    const meter = meterRef.current;
    if (meter && meter.ariaValueNow !== `${run.value}`) meter.ariaValueNow = `${run.value}`;

    let rise = 0;
    let part = 0;
    if (stage === "leave") {
      rise = easeInOut(clamp((clock - HOLD) / RISE, 0, 1));
      part = easeInOut(clamp((clock - HOLD - RISE + 0.06) / PART, 0, 1));
    } else if (stage === "open") {
      rise = 1;
      part = 1;
    } else if (stage === "close") part = 1 - easeOut(clamp(clock / CLOSE, 0, 1));

    const root = stageRef.current;
    const box = curtainsRef.current;
    const line = lineRef.current;
    if (!root || !box || !line) return;
    root.style.setProperty("--mxac-counter-preloader-open", still ? "1" : part.toFixed(4));
    // Without motion the curtain fades instead of moving.
    box.style.opacity = still ? `${1 - part}` : "";
    const shift = still ? 0 : part * 101;
    (box.children[0] as HTMLElement).style.transform = `translateY(${-shift}%)`;
    (box.children[1] as HTMLElement).style.transform = `translateY(${shift}%)`;
    // From its place under the number to the middle; then it widens and dissolves in the gap.
    const way = still ? 0 : rise;
    line.style.transform = `translate(-50%, calc(var(--mxac-counter-preloader-size) * ${(-0.47 * way).toFixed(4)})) scaleX(${(1 + way * 1.4).toFixed(3)})`;
    line.style.opacity = stage === "close" ? `${1 - part}` : `${1 - clamp(part * 5, 0, 1)}`;
  };

  const step = () => {
    const { goal, seconds, loop: repeats, calm: still, paused: frozen } = live.current;
    if (!runRef.current) {
      runRef.current = newRun();
      if (frozen) settle(runRef.current, goal, seconds);
    }
    const run = runRef.current;
    run.clock += 1 / 60;

    if (run.stage === "count") {
      let value = goal;
      if (value === undefined) {
        const share = run.clock / seconds;
        value = 0;
        for (const [at, reached] of CHECKPOINTS) if (share >= at) value = reached;
      }
      if (value !== run.value) aimWheels(run, value);
      const settled = run.wheels.every(
        (wheel) =>
          Math.abs(wheel.target - wheel.position) < 0.02 && Math.abs(wheel.velocity) < 0.02,
      );
      if (run.value >= 100 && settled && run.fill > 0.995) {
        run.stage = "leave";
        run.clock = 0;
      }
    } else if (run.stage === "leave" && run.clock >= HOLD + RISE + PART) {
      run.stage = "open";
      run.clock = 0;
      setOpen(true);
      live.current.onComplete?.();
    } else if (run.stage === "open" && (repeats ? run.clock >= SHOW : (goal ?? 100) < 100)) {
      // A progress that falls back to a lower value starts a new load.
      runRef.current = { ...newRun(), stage: "close" };
      setOpen(false);
      show(runRef.current);
      return;
    } else if (run.stage === "close" && run.clock >= CLOSE) {
      run.stage = "count";
      run.clock = 0;
    }

    if (run.stage === "open") return;

    for (const wheel of run.wheels) {
      if (still) {
        wheel.position = wheel.target;
        wheel.velocity = 0;
      } else {
        wheel.velocity += (wheel.target - wheel.position) * 0.05 - wheel.velocity * 0.38;
        wheel.position += wheel.velocity;
      }
    }
    const fill = run.value / 100;
    run.fill += (fill - run.fill) * (still ? 1 : 0.1);
    show(run);
  };

  // Reduced motion keeps the clock: the number changes without rolling and the curtain fades.
  // Once the curtain is open for good the loop sleeps.
  const finished = open && !again && (goalValue ?? 100) >= 100;
  useVisibleLoop(curtainsRef, step, { moving: !paused && !finished, warmup: 1 });

  // Nobody should tab into a page that is still covered.
  useEffect(() => {
    if (open) return undefined;
    const content = stageRef.current?.firstElementChild;
    content?.setAttribute("inert", "");
    return () => content?.removeAttribute("inert");
  }, [open]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Content with a loading screen"
      defaultRole="group"
      styles={counterPreloaderStyles}
      stopped={Boolean(paused) || calm}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-counter-preloader-color": color,
        "--mxac-counter-preloader-curtain": curtain,
      }}
    >
      <div className="mxac-counter-preloader" data-state={open ? "open" : "loading"} ref={stageRef}>
        <div className="mxac-counter-preloader-content">
          {children ?? <CounterPreloaderWelcome />}
        </div>
        <div className="mxac-counter-preloader-curtains" ref={curtainsRef}>
          {HALVES.map((half) => (
            <div
              className="mxac-counter-preloader-half"
              data-half={half}
              key={half}
              aria-hidden="true"
            >
              <div className="mxac-counter-preloader-sheet">
                <div className="mxac-counter-preloader-number">
                  {PLACES.map((place, index) => (
                    <span className="mxac-counter-preloader-digit" key={place}>
                      <span className="mxac-counter-preloader-strip" data-place={index}>
                        {ROLL}
                      </span>
                    </span>
                  ))}
                  <span className="mxac-counter-preloader-sign">%</span>
                </div>
                <div className="mxac-counter-preloader-foot">
                  <span>{label}</span>
                  <span>100</span>
                </div>
              </div>
            </div>
          ))}
          <div className="mxac-counter-preloader-line" ref={lineRef}>
            <div className="mxac-counter-preloader-track" />
            <div className="mxac-counter-preloader-bar" ref={barRef} />
          </div>
          <div
            ref={meterRef}
            role="progressbar"
            aria-label={label || "Loading"}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>
    </EffectRoot>
  );
}
