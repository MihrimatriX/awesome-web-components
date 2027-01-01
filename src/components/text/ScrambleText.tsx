"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";

export interface ScrambleTextProps extends BaseProps, SpeedProps {
  /** A single phrase to show. Changing it scrambles the old one into the new one. Wins over `texts`. */
  text?: string;
  /** Phrases to cycle through. @default ["ACCESS GRANTED", "STAY CURIOUS", "HELLO WORLD"] */
  texts?: string[];
  /** Ink colour of the finished letters. @default "#14160a" */
  color?: string;
  /** Colour of the tile on a letter that is about to lock. @default "#5a2bff" */
  accent?: string;
  /** Page colour. @default "#d6f74c" */
  background?: string;
  /** Characters the undecided letters run through. @default "!<>-/[]{}=+*^?#$%0137" */
  glyphs?: string;
  /** How long a finished phrase stays, in milliseconds. @default 2400 */
  hold?: number;
}

type CellLook = "done" | "blank" | "dim" | "tile";

interface Cell {
  node: HTMLElement;
  char: string;
  /** Step at which the letter starts to run. */
  start: number;
  /** Step at which it shows `char` again. */
  lock: number;
  /** Shown as a tile the whole time instead of only just before it locks. */
  tile: boolean;
  nextSwap: number;
  look: CellLook;
}

const SLUG = "scramble-text";
const DEFAULT_TEXTS = ["ACCESS GRANTED", "STAY CURIOUS", "HELLO WORLD"];
const DEFAULT_GLYPHS = "!<>-/[]{}=+*^?#$%0137";
const FIT: FitBox = { wide: 88, tall: 70, largest: 46 };
/** Steps (60 per second) a letter spends as a tile before it locks. */
const TILE_STEPS = 17;
const OUT_TILE_STEPS = 7;

const styles = {
  id: SLUG,
  css: `
.mxac-root .mxac-scramble-text {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  padding: 0 5.5cqw 2cqh;
  background:
    radial-gradient(120% 130% at 12% 0%, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0) 55%),
    var(--mxac-scramble-text-background);
  color: var(--mxac-scramble-text-color);
  cursor: default;
  isolation: isolate;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-scramble-text-line {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.3em;
  width: 90cqw;
  font-family: ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, "Roboto Mono", "DejaVu Sans Mono", monospace;
  font-size: var(--mxac-scramble-text-fit);
  font-weight: 700;
  line-height: 1;
}
.mxac-root .mxac-scramble-text-word {
  display: inline-flex;
}
/* A slot keeps its width whatever it shows, so a running glyph never moves its neighbours. */
.mxac-root .mxac-scramble-text-cell {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: calc(0.62em * var(--mxac-scramble-text-slots, 1));
  height: 1em;
  overflow: visible;
  white-space: pre;
}
.mxac-root .mxac-scramble-text-cell::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 0.03em 0.012em;
  border-radius: 0.05em;
  background: var(--mxac-scramble-text-accent);
  opacity: 0;
  transform: scaleY(0.2);
  transition:
    opacity 180ms ease-out,
    transform 260ms cubic-bezier(0.2, 0.9, 0.25, 1);
}
.mxac-root .mxac-scramble-text-cell[data-look="dim"] {
  color: color-mix(in srgb, var(--mxac-scramble-text-color) 34%, transparent);
}
.mxac-root .mxac-scramble-text-cell[data-look="tile"] {
  color: var(--mxac-scramble-text-background);
}
.mxac-root .mxac-scramble-text-cell[data-look="tile"]::before {
  opacity: 1;
  transform: none;
  transition: none;
}
.mxac-root .mxac-scramble-text-cell[data-look="blank"] {
  color: transparent;
}
.mxac-root .mxac-scramble-text-ticks {
  position: absolute;
  bottom: max(12px, 7cqh);
  left: 5.5cqw;
  display: flex;
  gap: max(4px, 0.7cqw);
}
.mxac-root .mxac-scramble-text-tick {
  position: relative;
  display: block;
  width: clamp(18px, 6cqw, 64px);
  height: clamp(2px, 1cqh, 4px);
  overflow: hidden;
  background: color-mix(in srgb, var(--mxac-scramble-text-color) 20%, transparent);
}
.mxac-root .mxac-scramble-text-tick::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--mxac-scramble-text-color);
  transform: scaleX(var(--mxac-scramble-text-progress, 0));
  transform-origin: left;
}
`,
};

/** Keeps accents, skin tones, flags and joined emoji together. */
const splitLetters = (word: string): string[] =>
  word.match(/\p{RI}{2}|\P{M}[\p{M}\p{EMod}]*(?:\u200d\P{M}[\p{M}\p{EMod}]*)*/gu) ?? [];

/** Chinese, Japanese, Korean and emoji take two slots, as they do in a terminal. */
const WIDE =
  /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\p{Emoji_Presentation}\p{RI}\u3000-\u303f\uff01-\uff60]/u;
const slotsOf = (char: string) => (WIDE.test(char) ? 2 : 1);

/** One size that holds every phrase, so the headline does not change size between two of them. */
function fitAll(phrases: readonly string[]): string {
  const sizes = phrases.flatMap((phrase) => {
    const slots = splitWords(phrase).map((word) =>
      "0".repeat(splitLetters(word).reduce((sum, char) => sum + slotsOf(char), 0)),
    );
    return Object.values(estimateFit(SLUG, slots.join(" "), FIT));
  });
  return sizes.length > 1 ? `min(${sizes.join(", ")})` : (sizes[0] ?? "10cqw");
}

/** A mono headline whose letters race through symbols and lock into place from left to right. */
export function ScrambleText({
  text,
  texts = DEFAULT_TEXTS,
  color = "#14160a",
  accent = "#5a2bff",
  background = "#d6f74c",
  glyphs = DEFAULT_GLYPHS,
  hold = 2400,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: ScrambleTextProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const ticksRef = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState(0);
  const stopped = useMotionPaused(paused, respectReducedMotion);

  const given = (text?.trim() ? [text] : texts).filter((entry) => entry.trim() !== "");
  const phrases = given.length > 0 ? given : [" "];
  const index = turn % phrases.length;
  const phrase = phrases[index] ?? " ";

  const run = useRef({
    cells: [] as Cell[],
    time: 0,
    /** Step at which the last letter has locked. */
    ready: 0,
    leaving: false,
    /** Letters the previous phrase left behind, still running. */
    carried: 0,
    nextSpark: 0,
  });

  const live = useLatest({
    stopped,
    symbols: splitLetters(glyphs.replace(/\s/g, "")),
    holdSteps: (toNumber(hold, 2400, 300, 60000) * 60) / 1000,
    nextLength: splitLetters((phrases[(index + 1) % phrases.length] ?? "").replace(/\s/g, ""))
      .length,
    cycles: phrases.length > 1,
  });

  const show = (cell: Cell, look: CellLook, content: string) => {
    if (cell.node.textContent !== content) cell.node.textContent = content;
    if (cell.look === look) return;
    cell.look = look;
    cell.node.dataset.look = look;
  };

  const showProgress = (share: number) => {
    const tick = ticksRef.current?.children[index] as HTMLElement | undefined;
    tick?.style.setProperty("--mxac-scramble-text-progress", clamp(share, 0, 1).toFixed(3));
  };

  const settle = () => {
    const state = run.current;
    for (const cell of state.cells) {
      cell.start = 0;
      cell.lock = 0;
      show(cell, "done", cell.char);
    }
    state.time = Math.max(state.time, state.ready);
    state.leaving = false;
    showProgress(state.time / (state.ready + live.current.holdSteps));
  };

  const scramble = (cell: Cell, steps: number) => {
    const { time, ready, leaving } = run.current;
    if (leaving || time < cell.lock || cell.look !== "done") return;
    cell.start = time;
    cell.lock = time + steps;
    cell.tile = true;
    run.current.ready = Math.max(ready, Math.min(cell.lock, ready + steps));
  };

  const drawCell = (cell: Cell, time: number) => {
    const { symbols } = live.current;
    if (time >= cell.lock) return show(cell, "done", cell.char);
    if (time < cell.start) return undefined;
    const fresh = time >= cell.nextSwap;
    const symbol = fresh
      ? (symbols[Math.floor(Math.random() * symbols.length)] ?? cell.char)
      : (cell.node.textContent ?? cell.char);
    if (fresh) cell.nextSwap = time + 3 + Math.random() * 3;
    const tile = cell.tile || cell.lock - time < TILE_STEPS;
    return show(cell, tile ? "tile" : "dim", symbol);
  };

  /** The old phrase dissolves in the same direction; its letters keep running into the next one. */
  const leave = (time: number) => {
    const { cells } = run.current;
    const { nextLength } = live.current;
    for (const [at, cell] of cells.entries()) {
      cell.tile = time < cell.start + OUT_TILE_STEPS;
      if (at >= nextLength && time > cell.start + OUT_TILE_STEPS) show(cell, "blank", " ");
      else drawCell(cell, time);
    }
    if (time <= cells.length * 1.3 + OUT_TILE_STEPS + 4) return;
    run.current.carried = nextLength;
    setTurn((current) => current + 1);
  };

  const step = () => {
    const state = run.current;
    const { holdSteps, cycles } = live.current;
    const last = state.cells.length * 1.3 + OUT_TILE_STEPS + 4;
    if (state.leaving && state.time > last) return;
    state.time += 1;
    if (state.leaving) {
      leave(state.time);
      return;
    }

    for (const cell of state.cells) drawCell(cell, state.time);
    const end = state.ready + holdSteps;
    if (cycles) showProgress(state.time / end);
    if (state.time > state.ready && state.time >= state.nextSpark) {
      // A finished phrase keeps flickering a little, one letter at a time.
      const cell = state.cells[Math.floor(Math.random() * state.cells.length)];
      if (cell) scramble(cell, 16 + Math.random() * 14);
      state.nextSpark = state.time + 22 + Math.random() * 30;
    }
    if (!cycles || state.time < end) return;
    state.leaving = true;
    state.time = 0;
    for (const [at, cell] of state.cells.entries()) {
      cell.start = at * 1.3;
      cell.lock = Number.POSITIVE_INFINITY;
      cell.nextSwap = 0;
    }
  };

  // Before the first paint, so the finished phrase does not flash up ahead of its entrance.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new turn or phrase starts a new run
  useLayoutEffect(() => {
    const state = run.current;
    const nodes = [...(lineRef.current?.querySelectorAll<HTMLElement>("[data-char]") ?? [])].filter(
      (node) => node.dataset.char?.trim(),
    );
    const pace = clamp(96 / Math.max(1, nodes.length), 2, 7);
    const { carried } = state;
    state.cells = nodes.map((node, at) => ({
      node,
      char: node.dataset.char ?? "",
      start: at < carried ? 0 : at * 0.8,
      lock: 20 + at * pace + Math.random() * 9,
      tile: false,
      nextSwap: 0,
      look: "done",
    }));
    state.time = 0;
    state.ready = Math.max(0, ...state.cells.map((cell) => cell.lock));
    state.nextSpark = state.ready + 20;
    state.leaving = false;
    state.carried = nodes.length;
    for (const tick of ticksRef.current?.children ?? []) {
      (tick as HTMLElement).style.removeProperty("--mxac-scramble-text-progress");
    }
    if (live.current.stopped) {
      settle();
      return;
    }
    for (const cell of state.cells) {
      if (cell.start === 0) drawCell(cell, 0);
      else show(cell, "blank", " ");
    }
  }, [phrase, turn]);

  // Reduced motion switched on in the middle of a run: show the words, not the noise.
  const still = stopped && !paused;
  // biome-ignore lint/correctness/useExhaustiveDependencies: settle only touches refs
  useEffect(() => {
    if (still) settle();
  }, [still]);

  useVisibleLoop(stageRef, step, { moving: !stopped, speed: toNumber(speed, 1, 0, 4) });

  const touch = useLatest((target: EventTarget | null, all: boolean) => {
    if (stopped) return;
    const { cells } = run.current;
    const hit = cells.findIndex((cell) => cell.node === target);
    if (all) {
      for (const [at, cell] of cells.entries()) {
        scramble(cell, 14 + Math.abs(at - Math.max(0, hit)) * 4 + Math.random() * 8);
      }
    } else if (hit >= 0) {
      for (const at of [hit - 1, hit, hit + 1]) {
        const cell = cells[at];
        if (cell && (at === hit || Math.random() < 0.35)) scramble(cell, 18 + Math.random() * 20);
      }
    }
  });
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const over = (event: PointerEvent) => touch.current(event.target, false);
    const press = (event: PointerEvent) => touch.current(event.target, true);
    stage.addEventListener("pointerover", over);
    stage.addEventListener("click", press as EventListener);
    return () => {
      stage.removeEventListener("pointerover", over);
      stage.removeEventListener("click", press as EventListener);
    };
  }, [touch]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label={given.join(". ") || "Text"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-scramble-text-color": color,
        "--mxac-scramble-text-accent": accent,
        "--mxac-scramble-text-background": background,
        "--mxac-scramble-text-fit": fitAll(phrases),
      }}
    >
      <div ref={stageRef} className="mxac-scramble-text">
        <div ref={lineRef} key={phrase} className="mxac-scramble-text-line">
          {splitWords(phrase).map((word, at) => (
            <span className="mxac-scramble-text-word" key={at}>
              {splitLetters(word).map((char, position) => (
                <span
                  className="mxac-scramble-text-cell"
                  data-char={char}
                  data-look="done"
                  key={position}
                  style={
                    slotsOf(char) > 1
                      ? ({ "--mxac-scramble-text-slots": slotsOf(char) } as CSSProperties)
                      : undefined
                  }
                >
                  {char}
                </span>
              ))}
            </span>
          ))}
        </div>
        {phrases.length > 1 ? (
          <div ref={ticksRef} className="mxac-scramble-text-ticks">
            {phrases.map((entry, at) => (
              <span className="mxac-scramble-text-tick" key={`${at}-${entry}`} />
            ))}
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
