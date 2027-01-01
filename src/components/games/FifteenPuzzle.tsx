"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { SCENE_NAMES, type SceneName, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, cx, seededRandom, toInt } from "../core/utils";
import {
  applySlide,
  cellForArrow,
  findSlide,
  isSolved,
  mixTiles,
  type Slide,
  type SlideDirection,
} from "./FifteenPuzzleBoard";
import { fifteenPuzzleStyles } from "./FifteenPuzzleStyles";

export interface FifteenPuzzleLabels {
  /** Name of the game beside the board. */
  title: string;
  moves: string;
  time: string;
  newGame: string;
  solved: string;
  playAgain: string;
  /** Read by screen readers when the board gets the focus. */
  instructions: string;
  /** Read after each move. */
  moved: (tile: number, direction: SlideDirection) => string;
}

export interface FifteenPuzzleResult {
  moves: number;
  seconds: number;
}

export interface FifteenPuzzleProps extends BaseProps {
  /** Tiles per side, 3 to 5. A change deals a new game. @default 4 */
  size?: number;
  /** Colour of the number tiles. @default "#ffd54a" */
  color?: string;
  /** Colour of the table around the board. @default "#9fd6b8" */
  background?: string;
  /** Put a picture on the tiles: an address, or the name of a built-in scene such as `"fjord"`. */
  image?: SceneName | (string & {});
  /** How many random slides mix the tiles. A handful makes an easy game. @default 200 */
  mix?: number;
  /** Picks the first deal. The same seed always deals the same board. @default 15 */
  seed?: number;
  /** Your own texts, for example in another language. */
  labels?: Partial<FifteenPuzzleLabels>;
  /** Called after every move with the number of moves so far. */
  onMove?: (moves: number) => void;
  /** Called when the last tile falls into place. */
  onSolve?: (result: FifteenPuzzleResult) => void;
}

const DEFAULT_LABELS: Omit<FifteenPuzzleLabels, "title"> = {
  moves: "Moves",
  time: "Time",
  newGame: "New game",
  solved: "Solved!",
  playAgain: "Play again",
  instructions: "Use the arrow keys to slide a tile into the gap.",
  moved: (tile, direction) => `${tile} ${direction}`,
};

const TITLES: Record<number, string> = {
  3: "Eight puzzle",
  4: "Fifteen puzzle",
  5: "Twenty-four puzzle",
};

const ARROWS: Record<string, SlideDirection> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

const CONFETTI_COLORS = ["#ffffff", "#ff6f61", "#2f9e78", "#4bb3fd", "#ffb703", "#9b5de5"];

/** Share of a cell a dragged tile has to travel, or the speed of a flick in cells per ms. */
const DROP_AT = 0.38;
const FLICK = 0.0035;

interface Drag {
  tile: HTMLElement;
  cell: number;
  slide: Slide;
  nodes: HTMLElement[];
  x: number;
  y: number;
  side: number;
  travel: number;
  moved: boolean;
  speed: number;
  time: number;
}

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const PREFIX = "--mxac-fifteen-puzzle";

function confettiStyle(random: () => number, index: number): CSSProperties {
  return {
    [`${PREFIX}-left`]: `${8 + random() * 84}%`,
    [`${PREFIX}-top`]: `${30 + random() * 30}%`,
    [`${PREFIX}-drift`]: `${(random() - 0.5) * 34}cqmin`,
    [`${PREFIX}-rise`]: `${12 + random() * 26}cqh`,
    [`${PREFIX}-time`]: `${1.7 + random() * 1.3}s`,
    [`${PREFIX}-wait`]: `${0.15 + random() * 0.6}s`,
    background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  } as CSSProperties;
}

/** A sliding number puzzle: bevelled tiles in a soft tray, whole rows slide at once, and the solved board celebrates. */
export function FifteenPuzzle({
  size = 4,
  color = "#ffd54a",
  background = "#9fd6b8",
  image,
  mix = 200,
  seed = 15,
  labels,
  onMove,
  onSolve,
  paused,
  respectReducedMotion,
  ...rest
}: FifteenPuzzleProps) {
  const side = toInt(size, 4, 3, 5);
  const mixCount = toInt(mix, 200, 1, 1000);
  const seedValue = toInt(seed, 15);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const text = { title: TITLES[side]!, ...DEFAULT_LABELS, ...labels };
  const helpId = useId();
  const rowsId = useId();

  const deal = (dealSeed: number) => ({
    key: `${side}/${mixCount}/${seedValue}`,
    tiles: mixTiles(side, dealSeed, mixCount),
    moves: 0,
    seconds: 0,
    /** Nobody has touched this deal yet: the tiles fly to their cells and show the way. */
    fresh: true,
    message: "",
  });
  const [stored, setGame] = useState(() => deal(seedValue));
  let game = stored;
  // Dealt while rendering, so no frame shows a 4 × 4 board in a 5 × 5 tray.
  if (game.key !== `${side}/${mixCount}/${seedValue}`) {
    game = deal(seedValue);
    setGame(game);
  }

  const { tiles, moves, fresh, seconds } = game;
  const solved = isSolved(tiles);
  const boardRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const handledRef = useRef(false);
  const elapsedRef = useRef(0);

  // The clock counts only while the game is really in front of the player.
  const ticking = moves > 0 && !solved && !paused;
  useEffect(() => {
    if (!ticking) return undefined;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const away = document.hidden || boardRef.current?.closest("[data-mxac-offscreen]");
      if (!away) elapsedRef.current += now - last;
      last = now;
      const next = Math.floor(elapsedRef.current / 1000);
      setGame((old) => (old.seconds === next ? old : { ...old, seconds: next }));
    }, 200);
    return () => clearInterval(timer);
  }, [ticking]);

  const play = (slide: Slide) => {
    const next = applySlide(tiles, side, slide);
    const done = isSolved(next);
    const count = moves + 1;
    if (moves === 0) elapsedRef.current = 0;
    const spent = Math.floor(elapsedRef.current / 1000);
    const direction = slide.dx ? (slide.dx > 0 ? "right" : "left") : slide.dy > 0 ? "down" : "up";
    const pushed = tiles[slide.cells[slide.cells.length - 1]!]!;
    setGame({
      ...game,
      tiles: next,
      moves: count,
      seconds: spent,
      fresh: false,
      message: done
        ? `${text.solved} ${text.moves}: ${count}, ${text.time}: ${formatTime(spent)}`
        : text.moved(pushed, direction),
    });
    onMove?.(count);
    if (done) onSolve?.({ moves: count, seconds: spent });
  };

  const newGame = () => {
    elapsedRef.current = 0;
    setGame({ ...deal(Math.floor(Math.random() * 2 ** 31)), message: text.newGame });
  };

  /** A tile with no way to go answers with a small shake instead of nothing. */
  const refuse = (tile: HTMLElement) => {
    if (stopped || solved) return;
    tile.firstElementChild?.animate(
      { transform: ["none", "translateX(-4%)", "translateX(4%)", "translateX(-2%)", "none"] },
      { duration: 260, easing: "ease-out" },
    );
  };

  const pushCell = (cell: number, tile: HTMLElement) => {
    const slide = solved ? null : findSlide(tiles, side, cell);
    if (slide) play(slide);
    else refuse(tile);
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>, cell: number) => {
    if (event.button !== 0 || !event.isPrimary || dragRef.current) return;
    handledRef.current = false;
    // Browsers draw a focus ring for focus moved by a script, so a press is marked as one.
    boardRef.current?.toggleAttribute("data-pointer", true);
    boardRef.current?.focus({ preventScroll: true });
    const slide = solved ? null : findSlide(tiles, side, cell);
    const field = fieldRef.current;
    if (!slide || !field) return;
    if (fresh) setGame({ ...game, fresh: false });
    const ids = slide.cells.map((at) => tiles[at]);
    const nodes = Array.from(field.querySelectorAll<HTMLElement>("[data-tile]")).filter((node) =>
      ids.includes(Number(node.dataset.tile)),
    );
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      tile: event.currentTarget,
      cell,
      slide,
      nodes,
      x: event.clientX,
      y: event.clientY,
      side: Math.max(1, field.getBoundingClientRect().width / side),
      travel: 0,
      moved: false,
      speed: 0,
      time: event.timeStamp,
    };
  };

  const handlePointerMove = (event: PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const along =
      (event.clientX - drag.x) * drag.slide.dx + (event.clientY - drag.y) * drag.slide.dy;
    if (!drag.moved) {
      if (Math.abs(along) < 4) return;
      drag.moved = true;
      for (const node of drag.nodes) node.toggleAttribute("data-dragging", true);
    }
    const travel = clamp(along / drag.side, 0, 1);
    const ms = Math.max(1, event.timeStamp - drag.time);
    drag.speed = drag.speed * 0.5 + ((travel - drag.travel) / ms) * 0.5;
    drag.time = event.timeStamp;
    drag.travel = travel;
    for (const node of drag.nodes) node.style.setProperty(`${PREFIX}-drag`, travel.toFixed(4));
  };

  const endDrag = (commit: boolean) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    for (const node of drag.nodes) {
      node.removeAttribute("data-dragging");
      node.style.removeProperty(`${PREFIX}-drag`);
    }
    if (!commit) return;
    handledRef.current = true;
    // The board may have been dealt again while the finger was down.
    if (tiles[drag.cell] !== Number(drag.tile.dataset.tile)) return;
    if (!drag.moved || drag.travel > DROP_AT || (drag.travel > 0.04 && drag.speed > FLICK)) {
      play(drag.slide);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const direction = ARROWS[event.key];
    if (!direction || solved || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    boardRef.current?.removeAttribute("data-pointer");
    if (dragRef.current) return;
    const slide = findSlide(tiles, side, cellForArrow(tiles, side, direction));
    if (slide) play(slide);
  };

  const picture = SCENE_NAMES.includes(image as SceneName)
    ? sceneImage(image as SceneName, 720, 720)
    : image;
  const random = seededRandom(seedValue + moves);
  const last = side * side - 1;
  const crop = (place: number) => ({
    [`${PREFIX}-crop-x`]: `${((place % side) / (side - 1)) * 100}%`,
    [`${PREFIX}-crop-y`]: `${(Math.floor(place / side) / (side - 1)) * 100}%`,
  });

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={text.title}
      defaultRole="group"
      styles={fifteenPuzzleStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`${PREFIX}-size`]: side,
        [`${PREFIX}-color`]: color,
        [`${PREFIX}-background`]: background,
        [`${PREFIX}-image`]: picture ? `url(${JSON.stringify(picture)})` : undefined,
      }}
    >
      <div
        className={cx(
          "mxac-fifteen-puzzle",
          Boolean(picture) && "mxac-fifteen-puzzle-picture",
          solved && "mxac-fifteen-puzzle-solved",
        )}
      >
        <div className="mxac-fifteen-puzzle-panel">
          <span className="mxac-fifteen-puzzle-count" aria-hidden="true">
            {last}
          </span>
          <span className="mxac-fifteen-puzzle-title">{solved ? text.solved : text.title}</span>
          <div className="mxac-fifteen-puzzle-stats">
            {[
              [text.moves, String(moves)],
              [text.time, formatTime(seconds)],
            ].map(([name, value]) => (
              <div className="mxac-fifteen-puzzle-stat" key={name}>
                <span className="mxac-fifteen-puzzle-stat-name">{name}</span>
                <span className="mxac-fifteen-puzzle-stat-value">{value}</span>
              </div>
            ))}
          </div>
          <button type="button" className="mxac-fifteen-puzzle-button" onClick={newGame}>
            <Icon name="refresh" strokeWidth={2.4} />
            {solved ? text.playAgain : text.newGame}
          </button>
        </div>

        <div
          className="mxac-fifteen-puzzle-board"
          ref={boardRef}
          role="application"
          aria-label={text.title}
          aria-describedby={`${helpId} ${rowsId}`}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the board takes the arrow keys
          tabIndex={0}
          data-dealing={fresh}
          data-hint={fresh && !solved}
          onKeyDown={handleKeyDown}
          onBlur={() => boardRef.current?.removeAttribute("data-pointer")}
          // The focus stays on the board, where the arrow keys work.
          onMouseDown={(event) => event.preventDefault()}
        >
          <div className="mxac-fifteen-puzzle-field" ref={fieldRef}>
            {Array.from({ length: last }, (_, index) => {
              const tile = index + 1;
              const cell = tiles.indexOf(tile);
              const slide = solved ? null : findSlide(tiles, side, cell);
              const column = cell % side;
              const row = Math.floor(cell / side);
              return (
                <button
                  type="button"
                  className="mxac-fifteen-puzzle-tile"
                  key={tile}
                  tabIndex={-1}
                  aria-label={String(tile)}
                  data-tile={tile}
                  data-slide={slide ? (slide.dx ? "x" : "y") : undefined}
                  data-near={slide?.cells.length === 1 ? "" : undefined}
                  style={
                    {
                      [`${PREFIX}-x`]: column,
                      [`${PREFIX}-y`]: row,
                      [`${PREFIX}-dx`]: slide?.dx ?? 0,
                      [`${PREFIX}-dy`]: slide?.dy ?? 0,
                      [`${PREFIX}-near`]: slide ? 1 + slide.dx + 2 * slide.dy : 0,
                      [`${PREFIX}-order`]: cell,
                      [`${PREFIX}-wave`]: row + column,
                      ...crop(index),
                    } as CSSProperties
                  }
                  onPointerDown={(event) => handlePointerDown(event, cell)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={() => endDrag(true)}
                  onPointerCancel={() => endDrag(false)}
                  onClick={(event) => {
                    // Assistive tech clicks without pointer events; the rest is done already.
                    if (handledRef.current) handledRef.current = false;
                    else pushCell(cell, event.currentTarget);
                  }}
                >
                  <span className="mxac-fifteen-puzzle-face">
                    <span className="mxac-fifteen-puzzle-number">{tile}</span>
                  </span>
                </button>
              );
            })}
            <div
              className="mxac-fifteen-puzzle-last"
              aria-hidden="true"
              style={{ [`${PREFIX}-wave`]: 2 * side - 2, ...crop(last) } as CSSProperties}
            >
              <div className="mxac-fifteen-puzzle-face">
                <Icon name="star" strokeWidth={2} />
              </div>
            </div>
          </div>
        </div>

        {/* Stays mounted while paused: held before it starts it is invisible, and it never plays twice. */}
        {solved ? (
          <div className="mxac-fifteen-puzzle-confetti" aria-hidden="true">
            {Array.from({ length: 46 }, (_, index) => (
              <span
                className="mxac-fifteen-puzzle-bit"
                key={index}
                style={confettiStyle(random, index)}
              />
            ))}
          </div>
        ) : null}
        <span className="mxac-fifteen-puzzle-sr" id={helpId}>
          {text.instructions}
        </span>
        {/* The board row by row, as the tiles sit in the page in another order. */}
        <span className="mxac-fifteen-puzzle-sr" id={rowsId}>
          {Array.from({ length: side }, (_, row) =>
            tiles
              .slice(row * side, (row + 1) * side)
              .map((tile) => tile || "–")
              .join(", "),
          ).join("; ")}
        </span>
        <span className="mxac-fifteen-puzzle-sr" role="status">
          {game.message}
        </span>
      </div>
    </EffectRoot>
  );
}
