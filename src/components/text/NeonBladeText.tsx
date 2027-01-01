"use client";

import { type CSSProperties, memo, type ReactNode, useEffect, useId, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, InteractiveProps, SpeedProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { drawWord } from "./NeonBladeTextGlyphs";
import { styles } from "./NeonBladeTextStyles";

export interface NeonBladeTextProps extends BaseProps, SpeedProps, InteractiveProps {
  /** The neon sign. Latin letters, digits and common accents are drawn as glass tubes, in capitals. @default "AFTER DARK" */
  text?: string;
  /** Colour of the lit letters. @default "#ff3f8e" */
  color?: string;
  /** Colour of the light blade that writes them. @default "#4fdcff" */
  bladeColor?: string;
  /** Colour of the dark room. @default "#10142a" */
  background?: string;
  /** How wet the floor is: 0 hides the reflection, 1 is a mirror. @default 0.75 */
  reflection?: number;
}

const SLUG = "neon-blade-text";
const FIT: FitBox = { wide: 84, tall: 63, largest: 38, lineHeight: 1.34 };
/** Accents reach over and under the letters, so lines that have them stand further apart. */
const ACCENTED: FitBox = { ...FIT, lineHeight: 1.64 };
/** The blade turns round just inside the box. */
const EDGE = 0.045;
/** Share of the box behind the blade where fresh letters are still white-hot. */
const FRESH = 0.22;

/** One round trip in steps (60 per second): write, rest lit, wipe, rest dark. */
const WRITE = 105;
const LIT = 150;
const WIPE = 85;
const DARK = 26;
/** The first frame, and the still picture: most of the sign written, the blade in action. */
const START = 0.7;
/** Steps to wait after the pointer left before the blade moves on by itself. */
const IDLE_STEPS = 50;

const ease = (at: number) => (1 - Math.cos(Math.PI * at)) / 2;
const unease = (value: number) => Math.acos(1 - 2 * value) / Math.PI;

function bladeAt(time: number): number {
  if (time < WRITE) return ease(time / WRITE);
  if (time < WRITE + LIT) return 1;
  return 1 - ease(Math.min(1, (time - WRITE - LIT) / WIPE));
}

/** Transforms of the moving parts with the blade at `x` (0–1 of the box). */
const MOVES = {
  /** Something as wide as the box whose left edge rides on the blade. */
  ride: (x: number) => `translate3d(${(x * 100).toFixed(3)}%, 0, 0)`,
  /** A window onto everything left of the blade... */
  open: (x: number) => `translate3d(${((x - 1) * 100).toFixed(3)}%, 0, 0)`,
  /** ...and its content, pushed back so that it stands still. */
  hold: (x: number) => `translate3d(${((1 - x) * 100).toFixed(3)}%, 0, 0)`,
  freshOpen: (x: number) => `translate3d(${((x / FRESH - 1) * 100).toFixed(3)}%, 0, 0)`,
  freshHold: (x: number) => `translate3d(${((FRESH - x) * 100).toFixed(3)}%, 0, 0)`,
} as const;
type Move = keyof typeof MOVES;

const moving = (move: Move) => ({
  "data-move": move,
  style: { transform: MOVES[move](START) } as CSSProperties,
});

function Window({ fresh, className, children }: WindowProps) {
  return (
    <div
      className={`mxac-neon-blade-text-window ${className ?? ""}`}
      {...moving(fresh ? "freshOpen" : "open")}
    >
      <div className="mxac-neon-blade-text-mover" {...moving(fresh ? "freshHold" : "hold")}>
        {children}
      </div>
    </div>
  );
}
interface WindowProps {
  fresh?: boolean;
  className?: string;
  children: ReactNode;
}

interface WordsProps {
  text: string;
  /** glass, halo, lit or hot: see the stylesheet. */
  look: string;
  width: number;
  /** Width of the bright line in the middle of each tube. */
  core?: number;
}

const Words = memo(function Words({ text, look, width, core }: WordsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const fit = /\p{M}/u.test(text.normalize("NFD")) ? ACCENTED : FIT;
  useFitText(ref, SLUG, text, fit);
  return (
    <div
      ref={ref}
      className={`mxac-neon-blade-text-words mxac-neon-blade-text-${look}`}
      style={
        {
          ...estimateFit(SLUG, text, fit),
          "--mxac-neon-blade-text-row-gap": `${((fit.lineHeight ?? 1) - 1).toFixed(2)}em`,
        } as CSSProperties
      }
    >
      {splitWords(text).map((word, index) => {
        const drawn = drawWord(word);
        const tubes = drawn.parts.map((part, at) =>
          part.path ? (
            <path key={at} d={part.path} transform={`translate(${part.x} 0)`} />
          ) : (
            <text key={at} x={part.x} y={100} textLength={64} lengthAdjust="spacingAndGlyphs">
              {part.char}
            </text>
          ),
        );
        return (
          <span className="mxac-neon-blade-text-word" data-word="" key={index}>
            <svg
              viewBox={`0 0 ${drawn.width} 100`}
              style={{ width: `${drawn.width / 100}em` }}
              aria-hidden="true"
              focusable="false"
            >
              <g strokeWidth={width}>{tubes}</g>
              {core ? (
                <g data-core="" strokeWidth={core}>
                  {tubes}
                </g>
              ) : null}
            </svg>
          </span>
        );
      })}
    </div>
  );
});

/** A blade of light sweeps through a dark room, writes a neon sign behind it and wipes it again on the way back. */
export function NeonBladeText({
  text = "AFTER DARK",
  color = "#ff3f8e",
  bladeColor = "#4fdcff",
  background = "#10142a",
  reflection = 0.75,
  interactive = true,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: NeonBladeTextProps) {
  const rippleId = `mxac-neon-blade-text-${useId().replace(/[^\w-]/g, "")}`;
  const stageRef = useRef<HTMLDivElement>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const wet = toNumber(reflection, 0.75, 0, 1);

  const blade = useRef({
    x: START,
    target: START,
    time: WRITE * unease((START - EDGE) / (1 - 2 * EDGE)),
    /** Steps left before the automatic sweep goes on; Infinity while a pointer is here. */
    hold: 0,
    parts: [] as Array<[HTMLElement, Move]>,
  });

  const paint = () => {
    const { x, parts } = blade.current;
    for (const [node, move] of parts) node.style.transform = MOVES[move](x);
  };

  const step = () => {
    const state = blade.current;
    if (state.hold > 0) {
      state.hold -= 1;
      const gap = state.target - state.x;
      if (Math.abs(gap) < 0.0001) return;
      state.x += gap * 0.16;
      // Pick the sweep up exactly where the pointer left the blade.
      state.time = WRITE * unease(clamp((state.x - EDGE) / (1 - 2 * EDGE), 0, 1));
      paint();
      return;
    }
    state.time = (state.time + speedValue) % (WRITE + LIT + WIPE + DARK);
    const next = EDGE + (1 - 2 * EDGE) * bladeAt(state.time);
    if (next === state.x) return;
    state.x = next;
    paint();
  };
  useVisibleLoop(stageRef, step, { moving: !stopped });

  const live = useLatest({ paint, jump: stopped && !paused });

  // biome-ignore lint/correctness/useExhaustiveDependencies: the reflection comes and goes with `wet`
  useEffect(() => {
    const nodes = stageRef.current?.querySelectorAll<HTMLElement>("[data-move]") ?? [];
    blade.current.parts = [...nodes].map((node) => [node, node.dataset.move as Move]);
    live.current.paint();
  }, [live, wet > 0]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !interactive) return undefined;
    const state = blade.current;

    const aim = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      state.target = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0.015, 0.985);
      state.hold = Number.POSITIVE_INFINITY;
      if (!live.current.jump) return;
      state.x = state.target;
      live.current.paint();
    };
    const leave = () => {
      if (state.hold > 0) state.hold = IDLE_STEPS;
    };

    stage.addEventListener("pointermove", aim);
    stage.addEventListener("pointerdown", aim);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      leave();
      stage.removeEventListener("pointermove", aim);
      stage.removeEventListener("pointerdown", aim);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [live, interactive]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={text.trim() || "Neon sign"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-neon-blade-text-color": color,
        "--mxac-neon-blade-text-blade": bladeColor,
        "--mxac-neon-blade-text-room": background,
        "--mxac-neon-blade-text-reflection": wet,
      }}
    >
      <div
        ref={stageRef}
        className={`mxac-neon-blade-text${interactive ? " mxac-follows-pointer" : ""}`}
      >
        <div className="mxac-neon-blade-text-wall">
          <div className="mxac-neon-blade-text-mover" {...moving("ride")}>
            <div className="mxac-neon-blade-text-glow" />
          </div>
          <Window className="mxac-neon-blade-text-soft">
            <div className="mxac-neon-blade-text-hum">
              <Words text={text} look="halo" width={34} />
            </div>
          </Window>
          <div className="mxac-neon-blade-text-bricks" />
          <Words text={text} look="glass" width={9} core={2} />
          <Window>
            <div className="mxac-neon-blade-text-hum">
              <Words text={text} look="lit" width={9.5} core={4.6} />
            </div>
          </Window>
          <Window className="mxac-neon-blade-text-fresh" fresh>
            <Words text={text} look="hot" width={8.5} />
          </Window>
        </div>
        <div className="mxac-neon-blade-text-ground">
          <div className="mxac-neon-blade-text-mover" {...moving("ride")}>
            <div className="mxac-neon-blade-text-pool" />
          </div>
          {wet > 0 ? (
            <div className="mxac-neon-blade-text-mirror">
              <svg
                className="mxac-neon-blade-text-defs"
                width="0"
                height="0"
                aria-hidden="true"
                focusable="false"
              >
                <filter id={rippleId} x="0" y="0" width="100%" height="100%">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.006 0.07"
                    numOctaves={2}
                    seed={4}
                  />
                  <feDisplacementMap in="SourceGraphic" scale={10} xChannelSelector="R" />
                </filter>
              </svg>
              <Window>
                <Words text={text} look="halo" width={40} />
                <div
                  className="mxac-neon-blade-text-ripple"
                  style={{ filter: `url(#${rippleId})` }}
                >
                  <Words text={text} look="wet" width={12} core={5} />
                </div>
              </Window>
              <div className="mxac-neon-blade-text-mover" {...moving("ride")}>
                <div className="mxac-neon-blade-text-bar" />
              </div>
            </div>
          ) : null}
          <div className="mxac-neon-blade-text-water" />
        </div>
        <div className="mxac-neon-blade-text-vignette" />
        <div className="mxac-neon-blade-text-wall">
          <div className="mxac-neon-blade-text-mover" {...moving("ride")}>
            <div className="mxac-neon-blade-text-bar" />
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
