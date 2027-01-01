"use client";

import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { cx, readableOn, seededRandom, toNumber } from "../core/utils";
import { type DiscItem, SpinWheelDisc, type SpinWheelItem } from "./SpinWheelDisc";
import {
  angleFor,
  contactZone,
  modulo,
  pickWeighted,
  planSpin,
  type Spin,
  spinAngle,
} from "./SpinWheelMotion";
import { spinWheelStyles } from "./SpinWheelStyles";

export type { SpinWheelItem } from "./SpinWheelDisc";

export interface SpinWheelLabels {
  title: string;
  hint: string;
  /** On the button in the middle. */
  spin: string;
  spinning: string;
  /** Small line above the winner. */
  result: string;
}

export interface SpinWheelProps extends BaseProps {
  /** The segments, clockwise: plain texts, or objects with a colour, an icon and a weight. 2 to 24 of them. */
  items?: readonly (string | SpinWheelItem)[];
  /** Seconds a pressed spin takes. A flick takes as long as its speed asks for. @default 6 */
  duration?: number;
  /** Colour of the rim and the pointer. @default "#b3203f" */
  rimColor?: string;
  /** Colour behind the wheel. @default "#2cc4b3" */
  background?: string;
  /** Spin by itself now and then until someone takes over. These spins call no callbacks. @default true */
  autoPlay?: boolean;
  /** Your own texts, for example in another language. */
  labels?: Partial<SpinWheelLabels>;
  /** Called when a spin starts. */
  onSpin?: () => void;
  /** Called when the wheel has stopped, with the winning entry of `items`. */
  onResult?: (item: string | SpinWheelItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly SpinWheelItem[] = [
  { label: "Movie night", icon: "play" },
  { label: "Long walk", icon: "leaf" },
  { label: "Karaoke", icon: "music" },
  { label: "Call a friend", icon: "chat" },
  { label: "Bake a cake", icon: "heart" },
  { label: "Stargazing", icon: "star" },
  { label: "Photo tour", icon: "camera" },
  { label: "Early bed", icon: "moon" },
];

const DEFAULT_LABELS: SpinWheelLabels = {
  title: "What's the plan tonight?",
  hint: "Press the button or flick the wheel.",
  spin: "Spin",
  spinning: "Where will it stop?",
  result: "Tonight it's",
};

const PALETTE = [
  "#ff6647",
  "#fff0d2",
  "#ffb52e",
  "#7a5cf0",
  "#ff8fab",
  "#fff0d2",
  "#3b82f6",
  "#ffd262",
];
const PREFIX = "--mxac-spin-wheel";
const BULBS = 24;
/** Furthest the pointer is bent by a peg, in degrees. */
const BEND = 27;
const MAX_ITEMS = 24;

interface Grab {
  /** Finger angle around the hub at the last move, in degrees. */
  at: number;
  time: number;
  speed: number;
  moved: number;
  /** Wheel angle when it was touched. */
  from: number;
}

const bulbs = (odd: boolean) =>
  Array.from({ length: BULBS / 2 }, (_, index) => {
    const angle = ((index * 2 + (odd ? 1 : 0)) / BULBS) * Math.PI * 2;
    return (
      <circle
        key={index}
        cx={(Math.sin(angle) * 94).toFixed(2)}
        cy={(Math.cos(angle) * 94).toFixed(2)}
        r={2.5}
      />
    );
  });

/**
 * A fairground wheel: press or flick it, the pointer bends and snaps at every peg, and the
 * winning segment lights up. The winner is drawn by weight before the wheel starts to turn.
 *
 * Made for fun, like choosing dinner. `Math.random()` in the browser is neither auditable nor
 * tamper-proof, so don't use it for gambling, paid draws or real prizes.
 */
export function SpinWheel({
  items: itemList = DEFAULT_ITEMS,
  duration = 6,
  rimColor = "#b3203f",
  background = "#2cc4b3",
  autoPlay = true,
  labels,
  onSpin,
  onResult,
  paused,
  respectReducedMotion,
  ...rest
}: SpinWheelProps) {
  const source = (itemList.length > 1 ? itemList : DEFAULT_ITEMS).slice(0, MAX_ITEMS);
  const items = source.map((entry, index): DiscItem => {
    const item = typeof entry === "string" ? { label: entry } : entry;
    // With a palette as long as the list leaves a remainder of 1, equal colours would meet.
    const last = index === source.length - 1 && source.length % PALETTE.length === 1;
    const color = item.color ?? PALETTE[last ? 3 : index % PALETTE.length]!;
    return { ...item, color, ink: readableOn(color) };
  });
  const count = items.length;
  const segment = 360 / count;
  const seconds = toNumber(duration, 6, 1.5, 20);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const text = { ...DEFAULT_LABELS, ...labels };
  const id = useId().replace(/[^\w-]/g, "");

  // The first picture is a wheel about to stop, so the demo has a winner soon after loading.
  const restIndex = Math.min(2, count - 1);
  const startAngle = angleFor(restIndex, count, 0.66) - Math.round(290 / segment) * segment;
  const [demo, setDemo] = useState(autoPlay);
  const [spinning, setSpinning] = useState<Spin | null>(null);
  const [moving, setMoving] = useState(false);
  const [winner, setWinner] = useState<number | null>(null);

  const wheelRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(startAngle);
  const needleRef = useRef({ bend: 0, speed: 0 });
  const grabRef = useRef<Grab | null>(null);
  const demoRef = useRef({ beat: 0, random: seededRandom(11) });

  // Another number of segments: the running spin has no target any more, and no result counts.
  const [shownCount, setShownCount] = useState(count);
  if (shownCount !== count) {
    setShownCount(count);
    setSpinning(null);
    setWinner(null);
  }

  const turnTo = useCallback((angle: number) => {
    angleRef.current = angle;
    if (discRef.current) discRef.current.style.transform = `rotate(${angle.toFixed(3)}deg)`;
  }, []);

  const finish = (spin: Spin) => {
    turnTo(modulo(spinAngle(spin, spin.seconds), 360));
    if (stopped) {
      needleRef.current = { bend: 0, speed: 0 };
      pointerRef.current?.style.removeProperty("transform");
    }
    setSpinning(null);
    setWinner(spin.index);
    const entry = source[spin.index];
    if (!demo && entry !== undefined) onResult?.(entry, spin.index);
  };
  const finishLatest = useLatest(finish);

  const spinTo = (index: number, place: number, flick: number, time: number) => {
    const spin = planSpin({
      index,
      from: angleRef.current,
      target: angleFor(index, count, place),
      duration: time,
      flick,
      now: performance.now(),
    });
    setWinner(null);
    setSpinning(spin);
    setMoving(true);
  };

  const start = (flick = 0) => {
    if (spinning && !demo) return;
    setDemo(false);
    onSpin?.();
    const index = pickWeighted(
      items.map((item) => toNumber(item.weight, 1, 0)),
      Math.random(),
    );
    spinTo(index, Math.random(), flick, seconds);
  };

  useDemoTimer(
    wheelRef,
    () => {
      const { beat, random } = demoRef.current;
      demoRef.current.beat += 1;
      if (beat === 0) spinTo(restIndex, 0.66, 400, 1.3);
      else if (beat % 11 === 6) spinTo(Math.floor(random() * count), random(), 0, 5);
    },
    { playing: autoPlay && demo && !stopped, everyMs: 900, firstMs: 30 },
  );

  // Pausing ends a spin at once: the result was already drawn.
  // The timer is the safety net for a wheel that is scrolled away while it turns.
  useEffect(() => {
    if (!spinning) return undefined;
    const left = stopped ? 0 : spinning.seconds * 1000 - (performance.now() - spinning.startedAt);
    const timer = setTimeout(() => finishLatest.current(spinning), Math.max(0, left + 60));
    return () => clearTimeout(timer);
  }, [spinning, stopped, finishLatest]);

  const bendNeedle = (before: number) => {
    const needle = needleRef.current;
    const angle = angleRef.current;
    const way = angle < before ? -1 : 1;
    const zone = contactZone(segment);
    // How far the nearest peg has gone past the tip, in the direction of travel.
    const past = modulo(angle * way + segment / 2, segment);
    const crossed =
      Math.floor((angle + segment / 2) / segment) !== Math.floor((before + segment / 2) / segment);
    needle.speed = (needle.speed - needle.bend * 0.34) * 0.72;
    needle.bend += needle.speed;
    let push = past < zone ? (past / zone) * BEND : 0;
    if (crossed && push === 0) push = BEND * 0.85;
    if (push > needle.bend * way) {
      needle.bend = push * way;
      needle.speed = 0;
    }
    if (pointerRef.current) {
      const bend = needle.bend.toFixed(2);
      pointerRef.current.style.transform = `rotate(${-needle.bend}deg) skewX(${bend}deg)`;
    }
  };

  const step = () => {
    const before = angleRef.current;
    if (spinning) turnTo(spinAngle(spinning, (performance.now() - spinning.startedAt) / 1000));
    bendNeedle(before);
    const { bend, speed } = needleRef.current;
    const still = Math.abs(bend) < 0.05 && Math.abs(speed) < 0.05;
    if (!spinning && !grabRef.current && still) setMoving(false);
  };
  useVisibleLoop(wheelRef, step, { moving: moving && !stopped });

  const fingerAngle = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    return (Math.atan2(x, -y) * 180) / Math.PI;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || (spinning && !demo)) return;
    if ((event.target as Element).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // The last result stays until the wheel is really turned: a page swipe may start here too.
    setSpinning(null);
    grabRef.current = {
      at: fingerAngle(event),
      time: event.timeStamp,
      speed: 0,
      moved: 0,
      from: angleRef.current,
    };
    setMoving(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const grab = grabRef.current;
    if (!grab) return;
    const at = fingerAngle(event);
    const delta = modulo(at - grab.at + 180, 360) - 180;
    const ms = Math.max(4, event.timeStamp - grab.time);
    grab.at = at;
    grab.time = event.timeStamp;
    grab.speed = grab.speed * 0.6 + (delta / ms) * 1000 * 0.4;
    grab.moved += Math.abs(delta);
    // A finger travels a little before the browser takes it for a page swipe.
    if (grab.moved >= (event.pointerType === "touch" ? 10 : 3)) {
      setDemo(false);
      setWinner(null);
    }
    turnTo(angleRef.current + delta);
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const grab = grabRef.current;
    if (!grab) return;
    grabRef.current = null;
    if (event.type !== "pointerup") {
      if (winner !== null) turnTo(grab.from);
      return;
    }
    // A finger that rested before letting go put the wheel down; it didn't flick it.
    const flick = event.timeStamp - grab.time > 120 ? 0 : grab.speed;
    if (grab.moved < 3) start();
    else if (Math.abs(flick) > 60) start(flick);
  };

  const won = winner === null ? undefined : items[winner];
  const headline = won?.label ?? (spinning && !demo ? text.spinning : text.title);
  const longest = Math.max(...headline.split(/\s+/).map((word) => word.length));

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label={text.title}
      defaultRole="group"
      styles={spinWheelStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ [`${PREFIX}-rim`]: rimColor, [`${PREFIX}-background`]: background }}
    >
      <div
        className={cx(
          "mxac-spin-wheel",
          won && "mxac-spin-wheel-done",
          items.every((item) => item.icon) && "mxac-spin-wheel-icons",
        )}
      >
        <div className="mxac-spin-wheel-rays" aria-hidden="true" />
        <div
          className="mxac-spin-wheel-wheel mxac-follows-pointer"
          ref={wheelRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <div className="mxac-spin-wheel-rim" aria-hidden="true">
            <svg className="mxac-spin-wheel-svg" viewBox="-100 -100 200 200" aria-hidden="true">
              <g fill="#ffe9b8" opacity={0.42}>
                {bulbs(false)}
                {bulbs(true)}
              </g>
            </svg>
            {[false, true].map((odd) => (
              <div className="mxac-spin-wheel-bulbs" data-odd={odd} key={String(odd)}>
                <svg className="mxac-spin-wheel-svg" viewBox="-100 -100 200 200" aria-hidden="true">
                  <g fill="#fffbe8">{bulbs(odd)}</g>
                </svg>
              </div>
            ))}
          </div>
          <div
            className="mxac-spin-wheel-disc"
            ref={discRef}
            style={{ transform: `rotate(${startAngle.toFixed(3)}deg)` }}
          >
            <SpinWheelDisc items={items} winner={winner} id={id} />
          </div>
          <div className="mxac-spin-wheel-gloss" aria-hidden="true" />
          <button
            type="button"
            className="mxac-spin-wheel-hub"
            aria-disabled={(Boolean(spinning) && !demo) || undefined}
            lang={labels?.spin === undefined ? "en" : undefined}
            onClick={() => start()}
          >
            {text.spin}
          </button>
          <div className="mxac-spin-wheel-mount" aria-hidden="true">
            <div className="mxac-spin-wheel-pointer" ref={pointerRef} />
          </div>
        </div>

        <div
          className="mxac-spin-wheel-panel"
          key={winner === null ? "open" : `won-${winner}`}
          style={{ [`${PREFIX}-longest`]: Math.max(7, longest) } as CSSProperties}
        >
          {won ? (
            <>
              <span className="mxac-spin-wheel-over">{text.result}</span>
              <span className="mxac-spin-wheel-headline">{won.label}</span>
              {won.icon ? (
                <span
                  className="mxac-spin-wheel-badge"
                  style={{ background: won.color, color: won.ink }}
                >
                  <Icon name={won.icon} strokeWidth={2} />
                </span>
              ) : null}
            </>
          ) : (
            <>
              <span className="mxac-spin-wheel-headline">{headline}</span>
              <span
                className="mxac-spin-wheel-hint"
                style={{ visibility: spinning && !demo ? "hidden" : undefined }}
              >
                {text.hint}
              </span>
            </>
          )}
        </div>
        <span className="mxac-spin-wheel-sr" role="status">
          {won && !demo ? `${text.result} ${won.label}` : ""}
        </span>
      </div>
    </EffectRoot>
  );
}
