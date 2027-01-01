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
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { cx } from "../core/utils";
import {
  type Cells,
  chooseCell,
  DEMO_START,
  demoCells,
  demoScore,
  EMPTY,
  findEnd,
  LINES,
  nextDemoPlace,
  otherMark,
  putMark,
  type TicTacToeLevel,
  type TicTacToeMark,
} from "./TicTacToeLogic";
import { ticTacToeStyles } from "./TicTacToeStyles";

export type { TicTacToeLevel, TicTacToeMark } from "./TicTacToeLogic";

export interface TicTacToeScore {
  x: number;
  o: number;
  draws: number;
}

export interface TicTacToeResult {
  /** `null` is a draw. */
  winner: TicTacToeMark | null;
  /** The three winning cells, counted row by row from 0. Empty for a draw. */
  line: readonly number[];
  score: TicTacToeScore;
}

export interface TicTacToeLabels {
  title: string;
  /** Names of the two sides: the person, the computer, and the two players of a shared game. */
  you: string;
  computer: string;
  playerX: string;
  playerO: string;
  /** Invitation shown while the demo plays. */
  start: string;
  yourTurn: string;
  thinking: string;
  turn: (name: string) => string;
  youWin: string;
  wins: (name: string) => string;
  draw: string;
  nextRound: string;
  /** Read by screen readers when the board gets the focus. */
  instructions: string;
  /** Name of a cell; row and column count from 1. */
  cell: (row: number, column: number, mark: TicTacToeMark | null) => string;
}

export interface TicTacToeProps extends BaseProps {
  /** Play against the computer, or pass the device between two people. @default "computer" */
  opponent?: "computer" | "friend";
  /** How well the computer plays. `"hard"` never loses. @default "normal" */
  level?: TicTacToeLevel;
  /** Colour of the X marks. @default "#ffd23f" */
  xColor?: string;
  /** Colour of the O marks. @default "#62f5d8" */
  oColor?: string;
  /** Main colour of the backdrop; it blends into a warmer tone by itself. @default "#4a25d6" */
  background?: string;
  /** Play a demo by itself until someone touches the board. @default true */
  autoPlay?: boolean;
  /** Your own texts, for example in another language. */
  labels?: Partial<TicTacToeLabels>;
  /** Called after every mark, the computer's too. Cells count row by row from 0. */
  onMove?: (cell: number, mark: TicTacToeMark) => void;
  /** Called when a round is won or drawn. */
  onRoundEnd?: (result: TicTacToeResult) => void;
}

const DEFAULT_LABELS: TicTacToeLabels = {
  title: "Tic-tac-toe",
  you: "You",
  computer: "Computer",
  playerX: "Player X",
  playerO: "Player O",
  start: "Place an X to play",
  yourTurn: "Your turn",
  thinking: "Thinking…",
  turn: (name) => `${name}'s turn`,
  youWin: "You win!",
  wins: (name) => `${name} wins!`,
  draw: "It's a draw",
  nextRound: "Next round",
  instructions: "Use the arrow keys to move on the board and Enter to place your mark.",
  cell: (row, column, mark) =>
    `Row ${row}, column ${column}, ${mark ? mark.toUpperCase() : "empty"}`,
};

const PREFIX = "--mxac-tic-tac-toe";
const COMPUTER_MS = 640;
const NO_SCORE: TicTacToeScore = { x: 0, o: 0, draws: 0 };
const STROKES: Record<TicTacToeMark, readonly string[]> = {
  x: ["M27 26C40 41 58 58 74 75", "M74 25C61 42 42 58 26 75"],
  o: ["M52 23C34 22 22 34 23 51S36 78 52 77 78 65 77 49 67 23 47 23.5"],
};
const SIDES: readonly TicTacToeMark[] = ["x", "o"];
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** A brush mark in three layers: edge, colour and shine. Each stroke draws itself. */
function MarkShape({ mark }: { mark: TicTacToeMark }) {
  return (
    <svg
      className="mxac-tic-tac-toe-mark"
      data-shape={mark}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      {["edge", "body", "shine"].map((layer) => (
        <g className={`mxac-tic-tac-toe-${layer}`} key={layer}>
          {STROKES[mark].map((path, index) => (
            <path d={path} pathLength={1} key={path} data-second={index > 0} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Tic-tac-toe on glass tiles: brush marks draw themselves, pieces can be dragged in, and a bright stroke crosses the winning three. */
export function TicTacToe({
  opponent = "computer",
  level = "normal",
  xColor = "#ffd23f",
  oColor = "#62f5d8",
  background = "#4a25d6",
  autoPlay = true,
  labels,
  onMove,
  onRoundEnd,
  paused,
  respectReducedMotion,
  ...rest
}: TicTacToeProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const text = { ...DEFAULT_LABELS, ...labels };
  const helpId = useId();
  const [cells, setCells] = useState<Cells>(EMPTY);
  const [starter, setStarter] = useState<TicTacToeMark>("x");
  const [score, setScore] = useState(NO_SCORE);
  const [demo, setDemo] = useState(autoPlay);
  const [demoPlace, setDemoPlace] = useState(DEMO_START);
  const [focusCell, setFocusCell] = useState(4);
  const boardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ x: number; y: number; cell: HTMLElement | null } | null>(null);

  const board = demo ? demoCells(demoPlace) : cells;
  const first = demo ? "x" : starter;
  const turn = board.filter(Boolean).length % 2 === 0 ? first : otherMark(first);
  const end = findEnd(board);
  const solo = opponent === "computer";
  const computerTurn = !demo && !end && solo && turn === "o";
  const winLine: readonly number[] = end ? (LINES[end.line] ?? []) : [];
  const points = demo ? demoScore(demoPlace) : score;
  const names = {
    x: solo ? text.you : text.playerX,
    o: solo ? text.computer : text.playerO,
  };

  useDemoTimer(boardRef, () => setDemoPlace(nextDemoPlace), {
    playing: autoPlay && demo && !stopped,
    everyMs: 720,
    firstMs: 750,
  });

  const play = (cell: number, mark: TicTacToeMark) => {
    // The first touch ends the demo and is the first move of a real game.
    const before = demo ? EMPTY : cells;
    if (before[cell] || findEnd(before)) return;
    const next = putMark(before, cell, mark);
    const result = findEnd(next);
    setDemo(false);
    setCells(next);
    onMove?.(cell, mark);
    if (!result) return;
    const winner = result.winner ?? "draws";
    const total = { ...score, [winner]: score[winner] + 1 };
    setScore(total);
    onRoundEnd?.({ winner: result.winner, line: LINES[result.line] ?? [], score: total });
  };
  const playLatest = useLatest(play);

  const playTurn = (cell: number) => {
    if (computerTurn || (end && !demo)) return;
    play(cell, demo ? "x" : turn);
  };

  useEffect(() => {
    if (!computerTurn) return undefined;
    const timer = setTimeout(
      () => playLatest.current(chooseCell(cells, "o", level), "o"),
      COMPUTER_MS,
    );
    return () => clearTimeout(timer);
  }, [computerTurn, cells, level, playLatest]);

  // The board is done, so the keyboard goes on with the button for the next round.
  const over = Boolean(end) && !demo;
  useEffect(() => {
    if (over && boardRef.current?.contains(document.activeElement)) {
      nextRef.current?.focus({ preventScroll: true });
    }
  }, [over]);

  const focusOn = (cell: number) => {
    setFocusCell(cell);
    boardRef.current
      ?.querySelectorAll<HTMLButtonElement>("button")
      [cell]?.focus({ preventScroll: true });
  };

  const nextRound = () => {
    setCells(EMPTY);
    setStarter(otherMark(starter));
    focusOn(4);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = ARROWS[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const column = (focusCell % 3) + step[0];
    const row = Math.floor(focusCell / 3) + step[1];
    if (column >= 0 && column < 3 && row >= 0 && row < 3) focusOn(row * 3 + column);
  };

  const canDrag = (mark: TicTacToeMark) =>
    (demo ? mark === "x" : !end && mark === turn) && !computerTurn;

  const aimAt = (cell: HTMLElement | null) => {
    const drag = dragRef.current;
    if (!drag || drag.cell === cell) return;
    drag.cell?.removeAttribute("data-target");
    cell?.toggleAttribute("data-target", true);
    drag.cell = cell;
  };

  const handleDragStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.toggleAttribute("data-dragging", true);
    dragRef.current = { x: event.clientX, y: event.clientY, cell: null };
    // Clears the demo's marks out of the way before the piece arrives.
    if (demo) setDemo(false);
  };

  const handleDragMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    event.currentTarget.style.translate = `${event.clientX - drag.x}px ${event.clientY - drag.y}px`;
    const under = Array.from(
      boardRef.current?.querySelectorAll<HTMLElement>("button:not([data-mark])") ?? [],
    ).find((cell) => {
      const box = cell.getBoundingClientRect();
      const inside = event.clientX >= box.left && event.clientX <= box.right;
      return inside && event.clientY >= box.top && event.clientY <= box.bottom;
    });
    aimAt(under ?? null);
  };

  const handleDragEnd = (event: PointerEvent<HTMLDivElement>, mark: TicTacToeMark) => {
    const cell = dragRef.current?.cell;
    const dropped = event.type === "pointerup" && cell;
    aimAt(null);
    dragRef.current = null;
    const piece = event.currentTarget;
    piece.removeAttribute("data-dragging");
    piece.style.translate = "";
    if (!dropped) return;
    // A used piece is gone at once; the next one grows in its place.
    piece.toggleAttribute("data-used", true);
    piece.getBoundingClientRect();
    piece.removeAttribute("data-used");
    play(Number(cell.dataset.cell), mark);
  };

  let status = text.start;
  let announce = "";
  if (!demo) {
    status = solo ? text.yourTurn : text.turn(names[turn]);
    if (computerTurn) status = text.thinking;
    if (end) {
      status = text.draw;
      if (end.winner) {
        status = solo && end.winner === "x" ? text.youWin : text.wins(names[end.winner]);
      }
    }
    if (board.some(Boolean)) announce = status;
  }

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label={text.title}
      defaultRole="group"
      styles={ticTacToeStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`${PREFIX}-x`]: xColor,
        [`${PREFIX}-o`]: oColor,
        [`${PREFIX}-background`]: background,
      }}
    >
      <div
        className="mxac-tic-tac-toe"
        data-turn={end || computerTurn ? undefined : turn}
        data-winner={end?.winner ?? undefined}
        data-over={Boolean(end)}
      >
        <div className="mxac-tic-tac-toe-sky" aria-hidden="true">
          {SIDES.map((mark) => (
            <div className="mxac-tic-tac-toe-giant" data-giant={mark} key={mark}>
              <MarkShape mark={mark} />
            </div>
          ))}
        </div>

        {SIDES.map((mark) => (
          <div
            className="mxac-tic-tac-toe-side"
            key={mark}
            data-side={mark}
            data-on={end ? end.winner === mark : turn === mark}
          >
            {/* Dragging is a second way to play; the cells themselves take clicks and keys. */}
            <div className="mxac-tic-tac-toe-dock" aria-hidden="true">
              <div
                className="mxac-tic-tac-toe-piece"
                data-free={canDrag(mark)}
                onPointerDown={canDrag(mark) ? handleDragStart : undefined}
                onPointerMove={handleDragMove}
                onPointerUp={(event) => handleDragEnd(event, mark)}
                onPointerCancel={(event) => handleDragEnd(event, mark)}
              >
                <div className="mxac-tic-tac-toe-float">
                  <MarkShape mark={mark} />
                </div>
              </div>
            </div>
            <span className="mxac-tic-tac-toe-name">{names[mark]}</span>
            <span className="mxac-tic-tac-toe-score" key={points[mark]}>
              {points[mark]}
            </span>
          </div>
        ))}

        <div
          className="mxac-tic-tac-toe-board"
          ref={boardRef}
          role="application"
          aria-label={text.title}
          aria-describedby={helpId}
          onKeyDown={handleKeyDown}
        >
          {board.map((mark, cell) => (
            <button
              type="button"
              className="mxac-tic-tac-toe-cell"
              key={cell}
              tabIndex={cell === focusCell ? 0 : -1}
              aria-label={text.cell(Math.floor(cell / 3) + 1, (cell % 3) + 1, demo ? null : mark)}
              aria-disabled={(!demo && Boolean(mark || end)) || undefined}
              data-cell={cell}
              data-mark={mark ?? undefined}
              data-win={winLine.includes(cell)}
              onFocus={() => setFocusCell(cell)}
              style={{ [`${PREFIX}-order`]: winLine.indexOf(cell) } as CSSProperties}
              onClick={() => playTurn(cell)}
            >
              {SIDES.map((shape) => (
                <MarkShape mark={shape} key={shape} />
              ))}
            </button>
          ))}
          <svg
            className="mxac-tic-tac-toe-lines"
            viewBox="0 0 300 300"
            fill="none"
            aria-hidden="true"
          >
            {LINES.map(([from, , to], index) => {
              const at = [from, to].map((cell) => [
                50 + (cell % 3) * 100,
                50 + Math.floor(cell / 3) * 100,
              ]);
              const [x1, y1, x2, y2] = at.flat() as [number, number, number, number];
              // A little past the middle of the outer cells on both ends.
              const path = `M${x1 - (x2 - x1) * 0.15} ${y1 - (y2 - y1) * 0.15}L${x2 + (x2 - x1) * 0.15} ${y2 + (y2 - y1) * 0.15}`;
              return (
                <g key={path} data-on={end?.line === index}>
                  <path d={path} pathLength={1} className="mxac-tic-tac-toe-line-glow" />
                  <path d={path} pathLength={1} className="mxac-tic-tac-toe-line-core" />
                </g>
              );
            })}
          </svg>
        </div>

        <div className={cx("mxac-tic-tac-toe-foot", over && "mxac-tic-tac-toe-foot-over")}>
          <span className="mxac-tic-tac-toe-status">{status}</span>
          {over ? (
            <button
              type="button"
              className="mxac-tic-tac-toe-next"
              ref={nextRef}
              onClick={nextRound}
            >
              <Icon name="refresh" strokeWidth={2.4} />
              {text.nextRound}
            </button>
          ) : null}
        </div>
        <span className="mxac-tic-tac-toe-sr" id={helpId}>
          {text.instructions}
        </span>
        <span className="mxac-tic-tac-toe-sr" role="status">
          {announce}
        </span>
      </div>
    </EffectRoot>
  );
}
