"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, seededRandom, TAU, toNumber } from "../core/utils";
import { styles } from "./DownloadButtonStyles";

export type DownloadButtonStatus = "idle" | "busy" | "done" | "error";

export interface DownloadButtonProps extends BaseProps {
  /**
   * Called on a press that starts a download, also on a retry. Return a promise and the button
   * follows it: it finishes when the promise resolves and shows the error state when it rejects.
   */
  onDownload?: () => unknown;
  /** Real progress from 0 to 100. Without it the button counts by itself. */
  progress?: number;
  /**
   * Current state, when the parent controls it. Pair it with `onStatusChange`. A `"busy"` that
   * comes from the parent, without `progress`, creeps towards the end and waits there.
   */
  status?: DownloadButtonStatus;
  /** Called when a press, a finished download or an error asks for another state. */
  onStatusChange?: (status: DownloadButtonStatus) => void;
  /** Words next to the button, one per state. An empty `idle` text hides them all. */
  labels?: Partial<Record<DownloadButtonStatus, string>>;
  /** Small line below, such as the file name and its size. */
  detail?: string;
  /** Time the built-in count takes when there is no `progress`, in seconds (0.5–60). @default 3.2 */
  duration?: number;
  /** Seconds after which a finished button is ready again; 0 waits for a press. @default 0 */
  resetAfter?: number;
  /** Disc and text colour. @default "#1b1826" */
  color?: string;
  /** Progress ring and arrow tray. Done is always green and an error red. @default "#ffd034" */
  accentColor?: string;
  /** Stage behind the button; any CSS background, `"transparent"` too. */
  background?: string;
  /** Play the whole run in a loop until someone uses the button. @default true */
  autoPlay?: boolean;
}

const STATES = ["idle", "busy", "done", "error"] as const;
const DEFAULT_LABELS: Record<DownloadButtonStatus, string> = {
  idle: "Download",
  busy: "On its way",
  done: "All yours",
  error: "Try again",
};
const DEFAULT_BACKGROUND =
  "radial-gradient(90% 120% at 30% 15%, #ffdf6b 0%, #ffcb2e 60%, #ffbe1a 100%)";
const DONE_COLOR = "#3ff0a0";
const ERROR_COLOR = "#ff6b5e";

const RADIUS = 86;
const LIQUID_LOW = 186;
const LIQUID_HIGH = 12;

/** Four wave lengths of water, 100 units each, so shifting it by one length is seamless. */
function wavePath(height: number): string {
  let path = `M-60 0`;
  for (let x = -60; x < 340; x += 50) {
    const lift = (Math.round((x + 60) / 50) % 2 ? 1 : -1) * height;
    path += `q25 ${lift} 50 0`;
  }
  return `${path}V220H-60Z`;
}
const WAVES = [wavePath(9), wavePath(-7)];

const BITS = (() => {
  const random = seededRandom(419);
  return Array.from({ length: 22 }, (_, index) => ({
    angle: (index / 22) * 360 + random() * 10,
    far: 6.3 + random() * 2.1,
    long: index % 2 ? 1 : 2.6,
    wait: Math.round(random() * 90),
    color: ["var(--mxac-download-button-ink)", "#ffffff", "#ff5a4a", "#2f6bff"][index % 4],
  }));
})();

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | undefined)?.then === "function";

/** Share of a made-up download after `t` (0–1) of its time: it hurries and hesitates a little. */
const madeUp = (t: number) => (t + 0.032 * Math.sin(t * TAU * 2.5) * (1 - t)) * 100;

/** A round button whose arrow drops into a progress ring that ends in a drawn check mark. */
export function DownloadButton({
  onDownload,
  progress,
  status,
  onStatusChange,
  labels,
  detail = "field-notes.zip, 24 MB",
  duration = 3.2,
  resetAfter = 0,
  color = "#1b1826",
  accentColor = "#ffd034",
  background = DEFAULT_BACKGROUND,
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: DownloadButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const clipId = `mxac-download-button-${useId().replace(/[^\w-]/g, "")}`;
  const stageRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const liquidRef = useRef<SVGGElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);

  const [inner, setInner] = useState<DownloadButtonStatus>("idle");
  const [used, setUsed] = useState(false);
  const measured = progress !== undefined && progress !== null;
  const given = clamp(toNumber(progress, 0), 0, 100);
  const demo = autoPlay && !used && !measured && status === undefined;

  let view: DownloadButtonStatus = inner;
  if (measured && inner !== "error") {
    if (given >= 100) view = "done";
    else view = given > 0 || inner === "busy" ? "busy" : "idle";
  }
  if (status) view = status;

  // Numbers the loop works with. `run` tells a late promise that its download is over;
  // `begun` is set by whatever starts a run in here, as opposed to a `status` from outside.
  const count = useRef({
    shown: 0,
    steps: 0,
    mode: "timer" as "timer" | "open",
    run: 0,
    begun: false,
  });
  const seconds = toNumber(duration, 3.2, 0.5, 60);
  const live = useLatest({ measured, given, seconds, demo, onStatusChange });

  const change = (next: DownloadButtonStatus) => {
    setInner(next);
    if (!live.current.demo) live.current.onStatusChange?.(next);
  };

  const paint = (value: number) => {
    count.current.shown = value;
    const whole = String(Math.floor(value + 0.01));
    arcRef.current?.style.setProperty("stroke-dashoffset", (100 - value).toFixed(2));
    // A round line cap would leave a dot on an empty ring.
    arcRef.current?.toggleAttribute("data-empty", value < 0.5);
    liquidRef.current?.setAttribute(
      "transform",
      `translate(0 ${(LIQUID_LOW + ((LIQUID_HIGH - LIQUID_LOW) * value) / 100).toFixed(1)})`,
    );
    const number = numberRef.current;
    if (!number || number.textContent === whole) return;
    number.textContent = whole;
    meterRef.current?.setAttribute("aria-valuenow", whole);
  };

  const step = () => {
    const now = count.current;
    now.steps += 1;
    const { measured: real, given: target, seconds: total } = live.current;
    let aim = target;
    if (!real && now.mode === "timer") aim = madeUp(Math.min(1, now.steps / (total * 60)));
    // Nobody knows when an open run ends, so the ring slows down but never fills before it does.
    else if (!real) aim = 94 * (1 - Math.exp(-now.steps / (total * 30)));
    const shown = now.shown + (aim - now.shown) * 0.16;
    // A made-up count never runs backwards; a real one may, after a restart for example.
    paint(Math.abs(aim - shown) < 0.15 ? aim : real ? shown : Math.max(now.shown, shown));
    if (!real && now.mode === "timer" && now.shown >= 100) {
      // Asked once; a parent that holds `status` may take its time.
      now.mode = "open";
      change("done");
    }
  };
  // The count is the function, not decoration: only the demo stops for reduced motion.
  useVisibleLoop(stageRef, step, { moving: view === "busy" && !(demo && stopped) });

  // Rest positions of the other states; the stylesheet eases the ring there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: paint only writes to refs
  useEffect(() => {
    if (view === "idle") paint(0);
    if (view === "done") paint(100);
    if (view === "busy" && stopped && measured) paint(given);
  }, [view, stopped, measured, given]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: paint only writes to refs
  useEffect(() => {
    const now = count.current;
    if (view !== "busy") return;
    if (!now.begun) {
      now.steps = 0;
      now.mode = "open";
      paint(0);
    }
    now.begun = false;
  }, [view]);

  // A press that led to a full ring is answered; after a reset to 0 the button is idle again.
  useEffect(() => {
    if (measured && given >= 100) setInner("idle");
  }, [measured, given]);

  useEffect(() => {
    const now = count.current;
    return () => {
      now.run += 1;
    };
  }, []);

  // The demo: a short look at the arrow, a run, a longer look at the check mark.
  useEffect(() => {
    if (!demo || stopped || (inner !== "idle" && inner !== "done")) return undefined;
    const timer = setTimeout(
      () => {
        count.current.steps = 0;
        count.current.mode = "timer";
        count.current.begun = inner === "idle";
        setInner(inner === "idle" ? "busy" : "idle");
      },
      inner === "done" ? 2300 : 650,
    );
    return () => clearTimeout(timer);
  }, [demo, stopped, inner]);

  // Switched off half way, by `autoPlay` or by real values: nothing of the show may stay.
  useEffect(() => {
    if (!demo && !used) setInner("idle");
  }, [demo, used]);

  const resetMs = toNumber(resetAfter, 0, 0, 3600) * 1000;
  // biome-ignore lint/correctness/useExhaustiveDependencies: change reads live values
  useEffect(() => {
    if (demo || resetMs === 0 || view !== "done") return undefined;
    const timer = setTimeout(() => change("idle"), resetMs);
    return () => clearTimeout(timer);
  }, [demo, resetMs, view]);

  /** Ends the demo with a fresh button, so the first press starts a real run. */
  const takeOver = () => {
    if (used) return;
    setUsed(true);
    if (demo) setInner("idle");
  };

  const press = () => {
    const current = demo ? "idle" : view;
    setUsed(true);
    if (current === "busy") return;
    live.current.demo = false;
    if (current === "done") {
      change("idle");
      return;
    }
    const now = count.current;
    now.run += 1;
    now.steps = 0;
    now.mode = "timer";
    now.begun = true;
    paint(0);
    const { run } = now;
    change("busy");
    const result = onDownload?.();
    if (!isPromise(result)) return;
    now.mode = "open";
    result.then(
      () => {
        if (now.run === run && !live.current.measured) change("done");
      },
      () => {
        if (now.run === run) change("error");
      },
    );
  };

  const words = { ...DEFAULT_LABELS, ...labels };
  const captioned = words.idle !== "";
  const lang = labels ? undefined : "en";
  // Busy and done of the demo are only a show: assistive tech meets a plain idle button.
  const spoken = demo ? "idle" : view;
  const name = [words[spoken] || DEFAULT_LABELS[spoken], detail].filter(Boolean).join(", ");
  const unit = Math.max(
    // Past these lengths the words wrap or end in dots instead of shrinking further.
    ...STATES.map((state) => Math.min(words[state].length, 24) * 0.56),
    Math.min(detail.length, 32) * 0.235,
    3,
  );
  const tone = { idle: accentColor, busy: accentColor, done: DONE_COLOR, error: ERROR_COLOR }[view];

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label="Download button with progress"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-download-button-ink": color,
        "--mxac-download-button-tone": tone,
        "--mxac-download-button-background": background,
        "--mxac-download-button-unit": unit,
      }}
    >
      <div
        className="mxac-download-button"
        data-state={view}
        data-caption={captioned ? "on" : "off"}
        ref={stageRef}
      >
        <div className="mxac-download-button-dial">
          <span className="mxac-download-button-halo" />
          <span className="mxac-download-button-halo" />
          <span className="mxac-download-button-burst" aria-hidden="true">
            <span className="mxac-download-button-shock" />
            {BITS.map((bit, index) => (
              <span
                className="mxac-download-button-bit"
                key={index}
                style={
                  {
                    "--mxac-download-button-angle": `${bit.angle.toFixed(1)}deg`,
                    "--mxac-download-button-far": `${bit.far.toFixed(2)}em`,
                    "--mxac-download-button-long": bit.long,
                    "--mxac-download-button-wait": `${bit.wait}ms`,
                    "--mxac-download-button-bit": bit.color,
                  } as CSSProperties
                }
              />
            ))}
          </span>
          <button
            type="button"
            className="mxac-download-button-disc"
            aria-label={name}
            aria-disabled={spoken === "busy" || undefined}
            lang={lang}
            onPointerEnter={takeOver}
            onFocus={takeOver}
            onClick={press}
          >
            <span className="mxac-download-button-face" aria-hidden="true">
              <svg className="mxac-download-button-art" viewBox="0 0 200 200" aria-hidden="true">
                <clipPath id={clipId}>
                  <circle cx="100" cy="100" r="76" />
                </clipPath>
                <g clipPath={`url(#${clipId})`}>
                  <g ref={liquidRef} transform={`translate(0 ${LIQUID_LOW})`}>
                    <g className="mxac-download-button-liquid">
                      {WAVES.map((wave) => (
                        <path className="mxac-download-button-wave" d={wave} key={wave} />
                      ))}
                    </g>
                  </g>
                  <g className="mxac-download-button-arrow mxac-download-button-sign">
                    <path
                      className="mxac-download-button-bob"
                      d="M100 54V112M76 89 100 113 124 89"
                    />
                  </g>
                  <path
                    className="mxac-download-button-sign mxac-download-button-tray"
                    d="M70 138H130"
                  />
                </g>
                <circle className="mxac-download-button-track" cx="100" cy="100" r={RADIUS} />
                <circle
                  className="mxac-download-button-arc"
                  data-empty=""
                  ref={arcRef}
                  cx="100"
                  cy="100"
                  r={RADIUS}
                  pathLength="100"
                  transform="rotate(-90 100 100)"
                />
                <path
                  className="mxac-download-button-check"
                  d="M64 103 89 128 138 76"
                  pathLength="1"
                />
                <path
                  className="mxac-download-button-sign mxac-download-button-cross"
                  d="M76 76 124 124"
                  pathLength="1"
                />
                <path
                  className="mxac-download-button-sign mxac-download-button-cross"
                  d="M124 76 76 124"
                  pathLength="1"
                />
              </svg>
              <span className="mxac-download-button-number">
                <span ref={numberRef}>0</span>
                <span>%</span>
              </span>
            </span>
          </button>
          {spoken === "busy" ? (
            <div
              ref={meterRef}
              className="mxac-download-button-sr"
              role="progressbar"
              aria-label={name}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.floor(given)}
              lang={lang}
            />
          ) : null}
        </div>
        {captioned ? (
          <div className="mxac-download-button-caption" aria-hidden="true" lang={lang}>
            {STATES.map((state) => (
              <span
                className="mxac-download-button-status"
                data-shown={state === view ? "" : undefined}
                key={state}
              >
                {words[state]}
              </span>
            ))}
            {detail ? <span className="mxac-download-button-detail">{detail}</span> : null}
          </div>
        ) : null}
        <div className="mxac-download-button-sr" role="status" lang={lang}>
          {spoken === "done" || spoken === "error" ? words[spoken] : ""}
        </div>
      </div>
    </EffectRoot>
  );
}
