"use client";

import {
  type CSSProperties,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, seededRandom, toNumber } from "../core/utils";
import { countdownTimerStyles, RING_RADIUS, RING_WIDTH } from "./CountdownTimerStyles";

export type CountdownUnit = "days" | "hours" | "minutes" | "seconds";

export interface CountdownTimerLabels {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  pause: string;
  resume: string;
  restart: string;
}

export interface CountdownTimerProps extends BaseProps {
  /** Count down to this moment. Takes the place of `duration` and has no pause or restart buttons. */
  target?: Date | string | number;
  /** Seconds to count down from. A change starts over. @default 1068330 */
  duration?: number;
  /** Rings to show. The largest one takes the rest, so `["minutes", "seconds"]` can read 90:00. */
  units?: readonly CountdownUnit[];
  /** Ring colours, in the order of the rings. */
  colors?: readonly string[];
  /** Cream paper or a deep plum night. @default "light" */
  theme?: "light" | "dark";
  /** Line above the rings. An empty text removes it. @default "Doors open in" */
  heading?: string;
  /** Takes the place of the heading at zero. @default "Doors are open!" */
  doneText?: string;
  /** Show the pause and restart buttons (only with `duration`). @default true */
  controls?: boolean;
  /** Names under the digits and on the buttons, for example in another language. */
  labels?: Partial<CountdownTimerLabels>;
  /** Called once when the countdown reaches zero, or at once for a `target` in the past. */
  onComplete?: () => void;
}

const UNIT_SECONDS: Record<CountdownUnit, number> = {
  days: 86_400,
  hours: 3_600,
  minutes: 60,
  seconds: 1,
};
const UNITS = Object.keys(UNIT_SECONDS) as CountdownUnit[];

const DEFAULT_COLORS = ["#3d7bff", "#ff4d79", "#ffa51f", "#12b886"] as const;

const DEFAULT_LABELS: CountdownTimerLabels = {
  days: "Days",
  hours: "Hours",
  minutes: "Minutes",
  seconds: "Seconds",
  pause: "Pause",
  resume: "Resume",
  restart: "Restart",
};

interface CountdownOptions {
  /** Milliseconds since 1970, or null to count `duration` down. */
  targetMs: number | null;
  duration: number;
  running: boolean;
  /** Any change starts over. */
  session: string;
  onDone: () => void;
}

/**
 * Whole seconds left (null until a `target` can be compared with the visitor's clock) and a
 * reader for the exact milliseconds. It compares clock times, so a sleeping tab stays right.
 */
function useCountdown({ targetMs, duration, running, session, onDone }: CountdownOptions) {
  const [seconds, setSeconds] = useState(targetMs === null ? duration : null);
  const live = useLatest(onDone);
  const stateRef = useRef({ session: "", left: duration * 1000, end: 0, done: false });

  useEffect(() => {
    const state = stateRef.current;
    if (state.session !== session) {
      Object.assign(state, { session, left: duration * 1000, done: false });
    }
    const measure = () => {
      state.left = Math.max(0, state.end - Date.now());
    };
    const show = () => setSeconds(Math.ceil(state.left / 1000));

    if (targetMs !== null) state.end = targetMs;
    else state.end = Date.now() + state.left;
    if (!running) {
      if (targetMs !== null) measure();
      show();
      state.end = 0;
      return undefined;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      measure();
      show();
      if (state.left > 0) {
        timer = setTimeout(tick, state.left % 1000 || 1000);
      } else if (!state.done) {
        state.done = true;
        live.current();
      }
    };
    tick();
    return () => {
      clearTimeout(timer);
      measure();
      state.end = 0;
    };
  }, [targetMs, duration, running, session, live]);

  const readMs = useCallback(() => {
    const { end, left } = stateRef.current;
    return end > 0 ? Math.max(0, end - Date.now()) : left;
  }, []);

  return { seconds, readMs };
}

/**
 * One digit. The old one drops out while the new one drops in. A change made while the motion
 * is stopped leaves no old digit behind, or it would drop once the motion goes on.
 */
const Digit = memo(function Digit({ value, rolling }: { value: string; rolling: boolean }) {
  const [digits, setDigits] = useState({ value, before: value });
  let { before } = digits;
  if (digits.value !== value) {
    before = rolling ? digits.value : value;
    setDigits({ value, before });
  }
  return (
    <span className="mxac-countdown-timer-digit" data-changed={before !== value || undefined}>
      <span key={value}>{value}</span>
      {before !== value ? <span key={`${before}-out`}>{before}</span> : null}
    </span>
  );
});

interface RingProps {
  text: string;
  name: string;
  color: string;
  index: number;
  rolling: boolean;
  onNode: (index: number, node: HTMLDivElement | null) => void;
}

const Ring = memo(function Ring({ text, name, color, index, rolling, onNode }: RingProps) {
  return (
    <div
      className="mxac-countdown-timer-unit"
      ref={(node) => onNode(index, node)}
      style={
        {
          "--mxac-countdown-timer-color": color,
          "--mxac-countdown-timer-wait": `${index * 0.12}s`,
          "--mxac-countdown-timer-length": Math.max(3, text.length),
        } as CSSProperties
      }
    >
      <svg className="mxac-countdown-timer-ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={RING_RADIUS}
          stroke="var(--mxac-countdown-timer-track)"
          strokeWidth={RING_WIDTH}
        />
      </svg>
      <div className="mxac-countdown-timer-arc" />
      <div className="mxac-countdown-timer-bead" />
      <div
        className="mxac-countdown-timer-digits"
        data-long={text.length > 2 || undefined}
        aria-hidden="true"
      >
        {/* Keyed from the right, so the seconds stay the seconds when a digit is added. */}
        {text.split("").map((digit, place) => (
          <Digit key={text.length - place} value={digit} rolling={rolling} />
        ))}
      </div>
      <div className="mxac-countdown-timer-name" aria-hidden="true">
        {name}
      </div>
    </div>
  );
});

function Party({ colors, count }: { colors: readonly string[]; count: number }) {
  const pieces = useMemo(() => {
    const random = seededRandom(7);
    return Array.from({ length: 64 }, (_, index) => {
      const from = index % count;
      const side = random() < 0.5 ? -1 : 1;
      return {
        round: random() < 0.3,
        style: {
          "--mxac-countdown-timer-color": colors[Math.floor(random() * colors.length)]!,
          "--mxac-countdown-timer-left": `${(((from + 0.5) / count) * 84 + 8).toFixed(1)}%`,
          "--mxac-countdown-timer-wide": `${(0.5 + random() * 0.55).toFixed(2)}em`,
          "--mxac-countdown-timer-x": `${(side * (3 + random() * 17)).toFixed(1)}cqw`,
          "--mxac-countdown-timer-y": `${(14 - random() * 60).toFixed(1)}cqh`,
          "--mxac-countdown-timer-turn": `${Math.round((random() - 0.5) * 720)}deg`,
          "--mxac-countdown-timer-wait": `${(from * 0.12 + random() * 0.12).toFixed(2)}s`,
        } as CSSProperties,
      };
    });
  }, [colors, count]);
  return (
    <div className="mxac-countdown-timer-party" aria-hidden="true">
      {pieces.map((piece, index) => (
        <span
          className="mxac-countdown-timer-paper"
          data-round={piece.round || undefined}
          key={index}
          style={piece.style}
        />
      ))}
    </div>
  );
}

/** Coloured rings for days, hours, minutes and seconds: beads run as they empty, digits drop in, and zero ends in confetti. */
export function CountdownTimer({
  target,
  duration = 1_068_330,
  units = UNITS,
  colors: givenColors,
  theme = "light",
  heading = "Doors open in",
  doneText = "Doors are open!",
  controls = true,
  labels,
  onComplete,
  paused,
  respectReducedMotion,
  ...rest
}: CountdownTimerProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const reduced = useMotionPaused(false, respectReducedMotion);
  const mainRef = useRef<HTMLButtonElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const [held, setHeld] = useState(false);
  const [round, setRound] = useState(0);
  const names = { ...DEFAULT_LABELS, ...labels };
  const colors = givenColors?.length ? givenColors : DEFAULT_COLORS;

  const from = Math.ceil(toNumber(duration, 1_068_330, 1, 86_400 * 9999));
  const moment = target === undefined || target === "" ? null : new Date(target).getTime();
  const targetMs = moment === null || Number.isNaN(moment) ? null : moment;
  const { seconds, readMs } = useCountdown({
    targetMs,
    duration: from,
    running: !paused && !held,
    session: `${targetMs}/${from}/${round}`,
    onDone: () => {
      // This button is about to go: hand its focus to the one that stays.
      if (againRef.current && againRef.current === document.activeElement) mainRef.current?.focus();
      onComplete?.();
    },
  });
  const done = seconds === 0;
  // The celebration belongs to one ending: pausing holds it where it is, going on does not
  // repeat it, and an ending that is reached without motion gets the still picture.
  const [party, setParty] = useState({ done, lively: !stopped });
  if (party.done !== done || (!party.lively && !stopped)) setParty({ done, lively: !stopped });

  const wanted = UNITS.filter((unit) => units.includes(unit));
  const shown = wanted.length > 0 ? wanted : UNITS;
  const left = seconds ?? 0;
  const rings = shown.map((unit, index) => {
    const larger = shown[index - 1];
    const value = larger ? left % UNIT_SECONDS[larger] : left;
    return { unit, value: Math.floor(value / UNIT_SECONDS[unit]) };
  });

  const nodesRef = useRef<Array<HTMLDivElement | null>>([]);
  const fillsRef = useRef<number[]>([]);
  const setNode = useCallback((index: number, node: HTMLDivElement | null) => {
    nodesRef.current[index] = node;
  }, []);

  /** How full ring `index` is. The largest unit empties over the whole countdown. */
  const fillOf = (index: number, ms: number): number => {
    const larger = shown[index - 1];
    if (larger) {
      const span = UNIT_SECONDS[larger] * 1000;
      return (ms % span) / span;
    }
    if (targetMs === null) return ms / (from * 1000);
    const unit = shown[index]!;
    const days = ms / 86_400_000;
    const span =
      unit === "days"
        ? (days > 30 ? 365 : 30) * 86_400
        : unit === "hours"
          ? 86_400
          : 60 * UNIT_SECONDS[unit];
    return clamp(ms / 1000 / span, 0, 1);
  };

  const paint = (glide: boolean) => {
    if (seconds === null) return;
    const ms = readMs();
    for (let index = 0; index < shown.length; index += 1) {
      const node = nodesRef.current[index];
      // At zero the stylesheet fills the rings; a restart then empties them from full.
      const goal = done ? 1 : fillOf(index, ms);
      const last = fillsRef.current[index] ?? 0;
      const gap = goal - last;
      const next = glide && !done && Math.abs(gap) > 0.004 ? last + gap * 0.13 : goal;
      fillsRef.current[index] = next;
      // A fifth of a degree is less than a pixel, so most frames touch only the seconds.
      const text = String(Math.round(next * 1800) / 1800);
      if (node && node.dataset.fill !== text) {
        node.dataset.fill = text;
        node.style.setProperty("--mxac-countdown-timer-fill", text);
      }
    }
  };

  const moving = !stopped && !done && seconds !== null;
  const ringsRef = useRef<HTMLDivElement>(null);
  useVisibleLoop(ringsRef, () => paint(true), { moving: moving && !held });
  useLayoutEffect(() => {
    if (!moving || held) paint(false);
  });

  const restart = () => {
    setHeld(false);
    setRound((count) => count + 1);
  };
  const hasControls = controls && targetMs === null;
  const mainIcon = done ? "refresh" : held ? "play" : "pause";

  const spoken = rings.map(({ unit, value }) => `${value} ${names[unit]}`).join(", ");

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label={heading || "Countdown"}
      defaultRole="group"
      styles={countdownTimerStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-countdown-timer-count": shown.length,
        "--mxac-countdown-timer-rows": Math.ceil(shown.length / 2),
      }}
    >
      <div
        className="mxac-countdown-timer"
        data-theme={theme}
        data-blank={seconds === null || undefined}
        data-done={done || undefined}
        data-lively={(party.lively && !reduced) || undefined}
        data-controls={hasControls || undefined}
      >
        {done ? <Party colors={colors} count={shown.length} /> : null}
        {heading || (done && doneText) ? (
          <div className="mxac-countdown-timer-heading" aria-hidden="true">
            <span className="mxac-countdown-timer-title">{heading}</span>
            <span className="mxac-countdown-timer-finale">{doneText}</span>
          </div>
        ) : null}
        <div
          className="mxac-countdown-timer-rings"
          ref={ringsRef}
          role="timer"
          aria-label={seconds === null ? undefined : spoken}
        >
          {rings.map(({ unit, value }, index) => (
            <Ring
              key={unit}
              index={index}
              text={String(value).padStart(2, "0")}
              name={names[unit]}
              color={colors[index % colors.length]!}
              rolling={!stopped}
              onNode={setNode}
            />
          ))}
        </div>
        {hasControls ? (
          <div className="mxac-countdown-timer-controls">
            {paused && !done ? null : (
              <button
                type="button"
                className="mxac-countdown-timer-button"
                data-main
                ref={mainRef}
                onClick={done ? restart : () => setHeld(!held)}
              >
                <Icon name={mainIcon} strokeWidth={2.4} />
                {done ? names.restart : held ? names.resume : names.pause}
              </button>
            )}
            {done ? null : (
              <button
                type="button"
                className="mxac-countdown-timer-button"
                data-again
                ref={againRef}
                onClick={restart}
              >
                <Icon name="refresh" strokeWidth={2.4} />
                {names.restart}
              </button>
            )}
          </div>
        ) : null}
        <span className="mxac-countdown-timer-status" role="status">
          {done ? doneText : ""}
        </span>
      </div>
    </EffectRoot>
  );
}
