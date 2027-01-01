"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, seededRandom, toNumber } from "../core/utils";
import {
  PLAYING_CARD_SHAPES,
  PlayingCardFigure,
  type PlayingCardShape,
} from "./PlayingCardFanFace";
import { playingCardFanStyles } from "./PlayingCardFanStyles";

export type { PlayingCardShape } from "./PlayingCardFanFace";

export interface PlayingCard {
  /** One or two characters in the corners. */
  label: string;
  /** Colour of the printed side. */
  color?: string;
  /** Figure in the middle. Cards without one take turns. */
  shape?: PlayingCardShape;
  /** Colour of the label and the figure. @default "#fff6e6" */
  ink?: string;
  /** Read out by screen readers. @default "Card" and the label */
  name?: string;
}

export interface PlayingCardFanProps extends BaseProps {
  /** The cards, left to right. Five to ten look best. */
  cards?: readonly PlayingCard[];
  /** Degrees between the first and the last card (10–100). @default 62 */
  spread?: number;
  /** Index of the card in the middle of the table, or `null`, when you control it. */
  dealt?: number | null;
  /** Index of the card that starts in the middle of the table. @default null */
  defaultDealt?: number | null;
  /** Called when a card is dealt (its index) or taken back (`null`). */
  onDealtChange?: (index: number | null) => void;
  /** Called after a shuffle with the new order, as indexes into `cards`. */
  onShuffle?: (order: readonly number[]) => void;
  /** Show the shuffle button. @default true */
  shuffleButton?: boolean;
  /** Play a round by itself until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Colour of the table. @default "#10644f" */
  background?: string;
}

const DEFAULT_CARDS: readonly PlayingCard[] = [
  { label: "1", color: "#e2452c", name: "One, eclipse" },
  { label: "2", color: "#ee7d1a", name: "Two, moons" },
  { label: "3", color: "#f6bd16", ink: "#43200a", name: "Three, trefoil" },
  { label: "4", color: "#4d9f3c", name: "Four, petals" },
  { label: "5", color: "#0f95a0", name: "Five, flower" },
  { label: "6", color: "#2a62de", name: "Six, cube" },
  { label: "7", color: "#7b43d6", name: "Seven, sun" },
  { label: "8", color: "#d72f78", name: "Eight, compass" },
];

/** Shuffling: gather face down, two riffles, then open the hand in its new order. */
const SHUFFLE_MS = [0, 720, 1020, 1320, 1620, 2000];
const HAND = 0;
const PILE = [1, 3, 5];

const DEAL_Y = "var(--mxac-playing-card-fan-deal)";
const SINK_Y = "var(--mxac-playing-card-fan-sink)";

const DEMO_MS = 780;
/** Places in the hand, "deal", "back", "shuffle" or a pause. */
const DEMO = [1, 3, 5, "deal", "", "", "back", "shuffle", "", "", "", "", 6, 4, 2, "deal", "", ""];

interface Pose {
  angle: number;
  x?: number;
  /** In em, or any CSS length. */
  y?: number | string;
  tilt?: number;
  size?: number;
  flip?: number;
  wait?: number;
}

const length = (value: number | string = 0) =>
  typeof value === "number" ? `${value.toFixed(2)}em` : value;

/** A hand of bright cards: one lifts out under the pointer, a click deals it, a button shuffles. */
export function PlayingCardFan({
  cards = DEFAULT_CARDS,
  spread = 62,
  dealt,
  defaultDealt = null,
  onDealtChange,
  onShuffle,
  shuffleButton = true,
  autoPlay = true,
  background = "#10644f",
  paused,
  respectReducedMotion,
  ...rest
}: PlayingCardFanProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const handRef = useRef<HTMLUListElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const demoBeat = useRef(0);
  const [order, setOrder] = useState<readonly number[]>([]);
  const [lifted, setLifted] = useState<number | null>(null);
  const [ownDealt, setOwnDealt] = useState(defaultDealt);
  const [phase, setPhase] = useState(HAND);
  const [round, setRound] = useState(0);
  const [used, setUsed] = useState(false);

  const count = cards.length;
  // The list may have changed since the last shuffle.
  const sequence = order.length === count ? order : cards.map((_, index) => index);
  const wanted = dealt === undefined ? ownDealt : dealt;
  const onTable = phase === HAND && wanted !== null && cards[wanted] ? wanted : null;
  const step = toNumber(spread, 62, 10, 100) / Math.max(1, count - 1);

  const clearTimers = () => {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
  };
  useEffect(() => {
    const running = timers;
    return () => {
      for (const timer of running.current) clearTimeout(timer);
    };
  }, []);

  const deal = (index: number | null) => {
    setLifted(null);
    setOwnDealt(index);
  };

  const shuffle = (byVisitor: boolean) => {
    if (phase !== HAND || count < 2) return;
    const random = seededRandom((round + 1) * 7919 + count);
    const next = [...sequence];
    for (let index = count - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [next[index], next[other]] = [next[other] as number, next[index] as number];
    }
    deal(null);
    setRound(round + 1);
    if (byVisitor) {
      if (wanted !== null) onDealtChange?.(null);
      onShuffle?.(next);
    }
    if (stopped) {
      setOrder(next);
      return;
    }
    clearTimers();
    timers.current = SHUFFLE_MS.map((ms, index) =>
      setTimeout(() => {
        if (index === SHUFFLE_MS.length - 2) setOrder(next);
        setPhase(index === SHUFFLE_MS.length - 1 ? HAND : index + 1);
      }, ms),
    );
  };

  useDemoTimer(
    handRef,
    () => {
      const beat = DEMO[demoBeat.current % DEMO.length];
      demoBeat.current += 1;
      if (typeof beat === "number") setLifted(sequence[beat % count] ?? null);
      else if (beat === "deal") deal(lifted);
      else if (beat === "back") deal(null);
      else if (beat === "shuffle") shuffle(false);
    },
    {
      playing: autoPlay && !used && !stopped && dealt === undefined && count > 1,
      everyMs: DEMO_MS,
      firstMs: 500,
    },
  );

  const lift = (index: number | null) => {
    setUsed(true);
    setLifted(index === onTable ? null : index);
  };
  const choose = (index: number) => {
    setUsed(true);
    const next = index === onTable ? null : index;
    deal(next);
    onDealtChange?.(next);
  };

  // A finger keeps its first target, so ask the page which card is under it.
  const handlePointer = (event: PointerEvent) => {
    const hit = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>(".mxac-playing-card-fan-hit");
    lift(hit && handRef.current?.contains(hit) ? Number(hit.dataset.index) : null);
  };

  const handleKey = (event: KeyboardEvent) => {
    if (event.key === "Escape" && onTable !== null) {
      choose(onTable);
      return;
    }
    const from = sequence.indexOf(Number((event.target as HTMLElement).dataset.index));
    const next = { ArrowRight: from + 1, ArrowLeft: from - 1, Home: 0, End: count - 1 }[event.key];
    if (next === undefined || from < 0) return;
    event.preventDefault();
    const index = sequence[clamp(next, 0, count - 1)];
    handRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.focus();
  };

  const active = lifted ?? null;
  const activeAt = active === null ? -1 : sequence.indexOf(active);

  const pose = (index: number, at: number): Pose => {
    const middle = at - (count - 1) / 2;
    if (PILE.includes(phase)) {
      const wait = phase === 1 ? at * 24 : 0;
      return { angle: 0, x: middle * 0.07, y: 0.4 + at * 0.07, flip: 180, wait };
    }
    if (phase !== HAND) {
      const side = at < count / 2 ? -1 : 1;
      const rank = at < count / 2 ? at : at - count / 2;
      return { angle: 0, x: side * 5.4, y: 1 + rank * 0.3, tilt: side * 7, flip: 180 };
    }
    if (index === onTable) return { angle: 0, y: DEAL_Y, size: 1.3, flip: 360 };
    const rest = middle * step;
    const sunk = onTable === null ? 0 : SINK_Y;
    if (activeAt < 0)
      return { angle: rest, y: sunk, wait: round && onTable === null ? at * 14 : 0 };
    const far = Math.abs(at - activeAt);
    if (far === 0)
      return { angle: rest, y: onTable === null ? 3 : `calc(${SINK_Y} + 3em)`, size: 1.06 };
    // Cards on the right lie on top of the lifted one, so they give way further.
    const right = at > activeAt;
    const side = right ? count - 1 - activeAt : activeAt;
    const push = (right ? 9 : -4) * (1 - (far - 1) / (side + 1));
    return { angle: rest + push, y: sunk, wait: far * 18 };
  };

  const tabStop = active ?? onTable ?? sequence[0];

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Hand of cards"
      defaultRole="group"
      styles={playingCardFanStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-playing-card-fan-bg": background,
        "--mxac-playing-card-fan-spin": `${round * -360}deg`,
      }}
    >
      <div className="mxac-playing-card-fan mxac-follows-pointer">
        <div className="mxac-playing-card-fan-line" />
        <div className="mxac-playing-card-fan-place" />
        <ul
          ref={handRef}
          className="mxac-playing-card-fan-hand"
          style={
            {
              "--mxac-playing-card-fan-sunk": onTable === null ? "0em" : SINK_Y,
            } as CSSProperties
          }
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") lift(null);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setLifted(null);
          }}
          onKeyDown={handleKey}
        >
          {cards.map((card, index) => {
            const at = sequence.indexOf(index);
            const now = pose(index, at);
            return (
              <li
                key={index}
                className="mxac-playing-card-fan-slot"
                data-dealt={index === onTable}
                style={
                  {
                    zIndex: index === onTable ? count + 1 : at,
                    "--mxac-playing-card-fan-color": card.color ?? "#2a62de",
                    "--mxac-playing-card-fan-pale": card.ink ?? "#fff6e6",
                    "--mxac-playing-card-fan-rest": `${((at - (count - 1) / 2) * step).toFixed(2)}deg`,
                    "--mxac-playing-card-fan-angle": `${now.angle.toFixed(2)}deg`,
                    "--mxac-playing-card-fan-x": `${(now.x ?? 0).toFixed(2)}em`,
                    "--mxac-playing-card-fan-y": length(now.y),
                    "--mxac-playing-card-fan-tilt": `${now.tilt ?? 0}deg`,
                    "--mxac-playing-card-fan-size": now.size ?? 1,
                    "--mxac-playing-card-fan-flip": `${now.flip ?? 0}deg`,
                    "--mxac-playing-card-fan-wait": `${now.wait ?? 0}ms`,
                  } as CSSProperties
                }
              >
                <button
                  type="button"
                  className="mxac-playing-card-fan-hit"
                  data-index={index}
                  tabIndex={index === tabStop ? 0 : -1}
                  aria-label={card.name ?? `Card ${card.label}`}
                  aria-pressed={index === onTable}
                  onFocus={(event) => {
                    if (event.target.matches(":focus-visible")) lift(index);
                  }}
                  onClick={() => {
                    if (phase === HAND) choose(index);
                  }}
                />
                <span className="mxac-playing-card-fan-card" aria-hidden="true">
                  <span className="mxac-playing-card-fan-body">
                    <span className="mxac-playing-card-fan-face">
                      <span className="mxac-playing-card-fan-print">
                        <PlayingCardFigure
                          shape={
                            card.shape ??
                            (PLAYING_CARD_SHAPES[
                              index % PLAYING_CARD_SHAPES.length
                            ] as PlayingCardShape)
                          }
                        />
                        <span className="mxac-playing-card-fan-label">{card.label}</span>
                        <span className="mxac-playing-card-fan-label">{card.label}</span>
                      </span>
                    </span>
                    <span className="mxac-playing-card-fan-face mxac-playing-card-fan-back">
                      <span className="mxac-playing-card-fan-print" />
                    </span>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        {shuffleButton ? (
          <button
            type="button"
            className="mxac-playing-card-fan-shuffle"
            aria-label="Shuffle"
            aria-disabled={phase !== HAND}
            onClick={() => {
              setUsed(true);
              shuffle(true);
            }}
          >
            <Icon name="refresh" strokeWidth={2.4} />
            <span className="mxac-playing-card-fan-shuffle-text">Shuffle</span>
          </button>
        ) : null}
      </div>
    </EffectRoot>
  );
}
