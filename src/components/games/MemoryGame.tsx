"use client";

import { type CSSProperties, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { ICON_NAMES, Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { cx, seededRandom, toInt } from "../core/utils";
import {
  bestColumns,
  dealFaces,
  demoStart,
  demoStep,
  flipCard,
  type MemoryState,
} from "./MemoryGameBoard";
import { MEMORY_FACES, type MemoryGameFace } from "./MemoryGameFaces";
import { memoryGameStyles } from "./MemoryGameStyles";

export type { MemoryGameFace } from "./MemoryGameFaces";

export interface MemoryGameLabels {
  title: string;
  moves: string;
  time: string;
  newGame: string;
  won: string;
  playAgain: string;
  /** Read by screen readers when the cards get the focus. */
  instructions: string;
  /** Name of a covered card; `position` counts from 1. */
  covered: (position: number) => string;
  /** Name of an open card. */
  opened: (position: number, face: string, paired: boolean) => string;
  /** Read out after the second card of a pair is opened. */
  match: (face: string, found: number, pairs: number) => string;
  miss: (first: string, second: string) => string;
}

export interface MemoryGameResult {
  moves: number;
  seconds: number;
}

export interface MemoryGameProps extends BaseProps {
  /** How many pairs lie on the table, 2 to 12 (or as many as `faces` has). A change deals a new game. @default 9 */
  pairs?: number;
  /** Pictures on the cards: built-in icon names, or your own with a name for screen readers. Twelve drawings are built in. */
  faces?: readonly (IconName | MemoryGameFace)[];
  /** Colour of the card backs. @default "#e8472f" */
  color?: string;
  /** Colour of the table. @default "#ffd9b8" */
  background?: string;
  /** Picks the first shuffle. The same seed always deals the same cards. @default 7 */
  seed?: number;
  /** Play a demo by itself until someone touches the cards. @default true */
  autoPlay?: boolean;
  /** Your own texts, for example in another language. */
  labels?: Partial<MemoryGameLabels>;
  /** Called after every second card with the number of tries so far. */
  onMove?: (moves: number) => void;
  /** Called when the last pair is found. */
  onWin?: (result: MemoryGameResult) => void;
}

const DEFAULT_LABELS: MemoryGameLabels = {
  title: "Find the pairs",
  moves: "Moves",
  time: "Time",
  newGame: "New game",
  won: "All pairs found!",
  playAgain: "Play again",
  instructions: "Use the arrow keys to move between the cards and Enter to turn one over.",
  covered: (position) => `Card ${position}, face down`,
  opened: (position, face, paired) => `Card ${position}, ${face}${paired ? ", paired" : ""}`,
  match: (face, found, pairs) => `Pair found: ${face}. ${found} of ${pairs}.`,
  miss: (first, second) => `${first} and ${second}, not a pair.`,
};

const PREFIX = "--mxac-memory-game";
const ICON_TINTS = ["#ffd9d4", "#d6f0d2", "#cdeafb", "#ddd6fb", "#ffe4c4", "#c9f0ec"];
const ICON_INKS = ["#c81d37", "#2f7d4b", "#1d6a97", "#5f3fc0", "#b3531a", "#12766d"];
/** Width / height of the card area in each layout of the stylesheet. */
const RATIOS = {
  tall: 0.62,
  square: 1.1,
  normal: 1.9,
  wide: 2.35,
  wider: 2.8,
  strip: 4.6,
  side: 1.75,
};
const COVER_AFTER = 1000;
const SPARKS = 9;

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const asFace = (face: IconName | MemoryGameFace, index: number): MemoryGameFace =>
  typeof face === "string"
    ? {
        name: face,
        color: ICON_TINTS[index % ICON_TINTS.length],
        content: ICON_NAMES.includes(face) ? (
          <span style={{ color: ICON_INKS[index % ICON_INKS.length] }}>
            <Icon name={face} strokeWidth={2} />
          </span>
        ) : (
          face
        ),
      }
    : face;

/** Seeded, so the server and the browser draw the same burst. */
const SPARK_STYLES = Array.from({ length: SPARKS }, (_, index) => {
  const random = seededRandom(index + 3);
  const angle = (index / SPARKS) * Math.PI * 2 + random() * 0.5;
  const reach = 62 + random() * 38;
  return {
    [`${PREFIX}-to-x`]: `${(Math.cos(angle) * reach).toFixed(1)}cqmax`,
    [`${PREFIX}-to-y`]: `${(Math.sin(angle) * reach).toFixed(1)}cqmax`,
    [`${PREFIX}-big`]: (0.7 + random() * 0.8).toFixed(2),
    animationDelay: `${(180 + random() * 120).toFixed(0)}ms`,
  } as CSSProperties;
});

/** A table of picture cards: turn two over, remember them, and every pair you find bursts into sparks. */
export function MemoryGame({
  pairs = 9,
  faces: faceList = MEMORY_FACES,
  color = "#e8472f",
  background = "#ffd9b8",
  seed = 7,
  autoPlay = true,
  labels,
  onMove,
  onWin,
  paused,
  respectReducedMotion,
  ...rest
}: MemoryGameProps) {
  const list = (faceList.length > 0 ? faceList : MEMORY_FACES).map(asFace);
  const pairCount = Math.min(toInt(pairs, 9, 2, 12), list.length);
  const seedValue = toInt(seed, 7);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const text = { ...DEFAULT_LABELS, ...labels };
  const helpId = useId();
  const key = `${pairCount}/${seedValue}`;

  const freshDeal = (dealSeed: number): MemoryState => {
    const faces = dealFaces(pairCount, dealSeed);
    return {
      key,
      deal: 0,
      faces,
      shown: faces,
      open: [],
      matched: [],
      moves: 0,
      seconds: 0,
      demo: false,
      message: "",
    };
  };
  // The demo plays another shuffle, so it gives nothing away.
  const firstState = () =>
    autoPlay ? demoStart(freshDeal(seedValue + 1000)) : freshDeal(seedValue);
  const [stored, setGame] = useState(firstState);
  let game = stored;
  if (game.key !== key) {
    game = { ...(stored.demo ? firstState() : freshDeal(seedValue)), deal: stored.deal + 1 };
    setGame(game);
  }

  const { open, matched, moves, seconds, demo } = game;
  // Held still at any point of a deal, that deal shows its cards in place for good.
  const [stillDeal, setStillDeal] = useState(-1);
  if (stopped && stillDeal !== game.deal) setStillDeal(game.deal);
  const won = !demo && matched.length === game.faces.length;
  const missed = open.length === 2;
  const tableRef = useRef<HTMLDivElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const elapsedRef = useRef(0);
  const [focusCard, setFocusCard] = useState(0);
  const focusDealRef = useRef(false);
  const tabCard = Math.min(focusCard, game.faces.length - 1);

  useDemoTimer(tableRef, () => setGame((old) => (old.demo ? demoStep(old) : old)), {
    playing: autoPlay && demo && !stopped,
    everyMs: 820,
    firstMs: 1000,
  });

  /** The same table, covered: pictures are swapped unseen because `shown` stays as it was. */
  const covered = (): MemoryState =>
    demo ? { ...freshDeal(seedValue), deal: game.deal, shown: game.shown } : game;

  useEffect(() => {
    if (!missed || demo) return undefined;
    const timer = setTimeout(
      () => setGame((old) => (old.open.length === 2 && !old.demo ? { ...old, open: [] } : old)),
      COVER_AFTER,
    );
    return () => clearTimeout(timer);
  }, [missed, demo]);

  // The clock counts only while the cards are really in front of the player.
  const ticking = !demo && !won && !paused && (moves > 0 || open.length > 0);
  useEffect(() => {
    if (!ticking) return undefined;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const away = document.hidden || tableRef.current?.closest("[data-mxac-offscreen]");
      if (!away) elapsedRef.current += now - last;
      last = now;
      const next = Math.floor(elapsedRef.current / 1000);
      setGame((old) => (old.seconds === next || old.demo ? old : { ...old, seconds: next }));
    }, 200);
    return () => clearInterval(timer);
  }, [ticking]);

  // The cards can't be used any more, so the keyboard goes on with the next game.
  useEffect(() => {
    if (won && tableRef.current?.contains(document.activeElement)) {
      againRef.current?.focus({ preventScroll: true });
    }
  }, [won]);

  const turn = (card: number) => {
    setFocusCard(card);
    const before = covered();
    const next = flipCard(before, card);
    if (next === before) {
      if (demo) setGame(next);
      return;
    }
    const name = (at: number) => list[next.faces[at]!]?.name ?? "";
    if (before.moves === 0 && before.open.length === 0) elapsedRef.current = 0;
    const spent = Math.floor(elapsedRef.current / 1000);
    const found = next.matched.length / 2;
    const paired = next.matched.length > before.matched.length;
    const done = next.matched.length === next.faces.length;
    let message = name(card);
    if (paired) message = text.match(name(card), found, pairCount);
    if (next.open.length === 2) message = text.miss(name(next.open[0]!), name(card));
    if (done) {
      message = `${text.won} ${text.moves}: ${next.moves}, ${text.time}: ${formatTime(spent)}`;
    }
    setGame({ ...next, seconds: spent, message });
    if (next.moves > before.moves) onMove?.(next.moves);
    if (done) onWin?.({ moves: next.moves, seconds: spent });
  };

  const newGame = () => {
    elapsedRef.current = 0;
    setFocusCard(0);
    setGame({
      ...freshDeal(demo ? seedValue : Math.floor(Math.random() * 2 ** 31)),
      shown: game.shown,
      deal: game.deal + 1,
      message: text.newGame,
    });
    focusDealRef.current = true;
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once the new cards are on the table
  useEffect(() => {
    if (focusDealRef.current) {
      tableRef.current?.querySelector("button")?.focus({ preventScroll: true });
    }
    focusDealRef.current = false;
  }, [game.deal]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const cards = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
    const at = cards.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    // The stylesheet picks the number of columns, so it is read from the cards themselves.
    const columns = Math.max(1, cards.filter((c) => c.offsetTop === cards[0]!.offsetTop).length);
    const moved: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      ArrowUp: at - columns,
      ArrowDown: at + columns,
      Home: 0,
      End: cards.length - 1,
    };
    const next = moved[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (!cards[next]) return;
    setFocusCard(next);
    cards[next].focus({ preventScroll: true });
  };

  const cardCount = game.faces.length;
  const layout: Record<string, number> = {};
  for (const [name, ratio] of Object.entries(RATIOS)) {
    const columns = bestColumns(cardCount, ratio);
    layout[`${PREFIX}-${name}-columns`] = columns;
    layout[`${PREFIX}-${name}-rows`] = Math.ceil(cardCount / columns);
  }
  const ownTitle = labels?.title !== undefined;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label={text.title}
      defaultRole="group"
      styles={memoryGameStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`${PREFIX}-color`]: color,
        [`${PREFIX}-background`]: background,
        ...layout,
      }}
    >
      <div className={cx("mxac-memory-game", won && "mxac-memory-game-won")}>
        <div className="mxac-memory-game-bar">
          <span className="mxac-memory-game-title" lang={ownTitle ? undefined : "en"}>
            {text.title}
          </span>
          <div className="mxac-memory-game-pips" aria-hidden="true">
            {Array.from({ length: pairCount }, (_, index) => (
              <span
                className="mxac-memory-game-pip"
                key={index}
                data-on={index < matched.length / 2}
              />
            ))}
          </div>
          <div className="mxac-memory-game-stats">
            <span className="mxac-memory-game-stat">
              {text.moves} <b>{moves}</b>
            </span>
            <span className="mxac-memory-game-stat">
              {text.time} <b>{formatTime(seconds)}</b>
            </span>
          </div>
          <button
            type="button"
            className="mxac-memory-game-new"
            aria-label={text.newGame}
            onClick={newGame}
          >
            <Icon name="refresh" strokeWidth={2.4} />
          </button>
        </div>

        <div
          className="mxac-memory-game-table"
          ref={tableRef}
          role="application"
          aria-label={text.title}
          aria-describedby={helpId}
          inert={won}
          onKeyDown={handleKeyDown}
        >
          <div
            className="mxac-memory-game-cards"
            key={game.deal}
            data-still={stillDeal === game.deal}
          >
            {game.faces.map((_, card) => {
              const paired = matched.includes(card);
              const isOpen = paired || open.includes(card);
              const face = list[game.shown[card]!];
              let label = text.covered(card + 1);
              if (isOpen && !demo) label = text.opened(card + 1, face?.name ?? "", paired);
              return (
                <button
                  type="button"
                  className="mxac-memory-game-card"
                  key={card}
                  tabIndex={card === tabCard ? 0 : -1}
                  aria-label={label}
                  aria-disabled={(isOpen && !demo) || undefined}
                  data-open={isOpen}
                  data-paired={paired}
                  data-missed={missed && open.includes(card)}
                  style={
                    {
                      [`${PREFIX}-order`]: card,
                      [`${PREFIX}-tilt`]: `${((card * 37) % 11) - 5}deg`,
                      [`${PREFIX}-tint`]: face?.color,
                    } as CSSProperties
                  }
                  onClick={() => turn(card)}
                >
                  <span className="mxac-memory-game-flip">
                    <span className="mxac-memory-game-back">
                      <Icon name="star" strokeWidth={2} />
                    </span>
                    <span className="mxac-memory-game-front">
                      {face?.image ? (
                        <img className="mxac-memory-game-image" src={face.image} alt="" />
                      ) : (
                        <span className="mxac-memory-game-art">{face?.content}</span>
                      )}
                    </span>
                  </span>
                  {paired ? (
                    <span className="mxac-memory-game-burst">
                      {SPARK_STYLES.map((style, index) => (
                        <span className="mxac-memory-game-spark" key={index} style={style} />
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {won ? (
          <div className="mxac-memory-game-win">
            <span className="mxac-memory-game-win-title">{text.won}</span>
            <span className="mxac-memory-game-win-text">
              {text.moves} {moves} · {text.time} {formatTime(seconds)}
            </span>
            <button
              type="button"
              className="mxac-memory-game-again"
              ref={againRef}
              onClick={newGame}
            >
              {text.playAgain}
            </button>
          </div>
        ) : null}
        <span className="mxac-memory-game-sr" id={helpId}>
          {text.instructions}
        </span>
        <span className="mxac-memory-game-sr" role="status">
          {game.message}
        </span>
      </div>
    </EffectRoot>
  );
}
