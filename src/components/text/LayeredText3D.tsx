"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { clamp, cx, toInt, toNumber } from "../core/utils";

export interface LayeredText3DProps extends BaseProps, SpeedProps {
  /** The word or words to build. @default "STACK" */
  text?: string;
  /** Colour of the front face. @default "#fff8ea" */
  color?: string;
  /** Colour of the sides; the layers fall into shade towards the back. @default "#ff3f5e" */
  depthColor?: string;
  /** Colour of the wall behind the letters. @default "#ffc64f" */
  background?: string;
  /** Layers per letter (4–28). Long texts use fewer, so the page stays fast. @default 16 */
  layers?: number;
  /** Thickness of the letters, in letter heights (0.1–1.2). @default 0.5 */
  depth?: number;
  /** How far the travelling wave bends the stacks; 0 keeps them solid (0–2). @default 1 */
  ripple?: number;
}

const SLUG = "layered-text-3d";
const FIT: FitBox = { wide: 80, tall: 62, largest: 50 };
/** Every layer is a surface of its own on the graphics card. */
const MAX_SURFACES = 120;
const RIPPLE_SECONDS = 4.6;
const SWING_SECONDS = 6.4;
/** First keyframe of the idle swing: also the still picture and where the pointer hands back. */
const REST = { yaw: 30, pitch: -19 };
/** A finger leaves at once; the effect of its tap stays this long. */
const TAP_MS = 1100;
/** Steps to wait after the pointer left before the idle motion returns. */
const IDLE_STEPS = 50;

/** Keeps combining accents on their letter. */
const splitLetters = (word: string): string[] => word.match(/\P{M}\p{M}*/gu) ?? [];

const styles = {
  id: SLUG,
  css: `
.mxac-root .mxac-layered-text-3d {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  perspective: clamp(420px, 130cqmax, 1500px);
  background:
    radial-gradient(ellipse 70% 80% at 42% 30%, rgba(255, 255, 255, 0.42), transparent 70%),
    radial-gradient(ellipse 90% 90% at 50% 45%, transparent 55%, color-mix(in srgb, var(--mxac-layered-text-3d-depth-color) 26%, transparent) 130%),
    var(--mxac-layered-text-3d-wall);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-layered-text-3d-swing,
.mxac-root .mxac-layered-text-3d-words,
.mxac-root .mxac-layered-text-3d-word,
.mxac-root .mxac-layered-text-3d-letter {
  transform-style: preserve-3d;
}
/* The turn lingers at both ends, where the depth shows, and hurries past the flat front view. */
.mxac-root .mxac-layered-text-3d-swing {
  animation:
    mxac-layered-text-3d-yaw var(--mxac-layered-text-3d-swing) cubic-bezier(0.7, 0, 0.3, 1) infinite alternate,
    mxac-layered-text-3d-pitch calc(var(--mxac-layered-text-3d-swing) * 0.77) ease-in-out infinite alternate;
}
.mxac-root .mxac-layered-text-3d-words {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  max-width: 88cqw;
  font-family: "Arial Black", "Segoe UI Black", "Avenir Next", "Helvetica Neue", Roboto, system-ui, sans-serif;
  font-size: calc(var(--mxac-layered-text-3d-fit) * var(--mxac-layered-text-3d-shrink));
  font-weight: 900;
  line-height: 1;
  white-space: nowrap;
}
.mxac-root .mxac-layered-text-3d-word {
  position: relative;
  display: inline-flex;
}
.mxac-root .mxac-layered-text-3d-letter {
  position: relative;
  display: inline-block;
}
/* --i runs from 0 at the back to 1 at the face. */
.mxac-root .mxac-layered-text-3d-layer {
  position: absolute;
  inset: 0;
  display: block;
  color: color-mix(
    in oklab,
    color-mix(in oklab, var(--mxac-layered-text-3d-depth-color), #fff var(--mxac-layered-text-3d-sheen)) calc(38% + 62% * var(--mxac-layered-text-3d-i)),
    #2a0526
  );
  transform: translateZ(calc((var(--mxac-layered-text-3d-i) - 0.5) * var(--mxac-layered-text-3d-thick) * var(--mxac-layered-text-3d-open, 1)));
  transition: transform 0.7s cubic-bezier(0.2, 1.5, 0.35, 1);
  animation: mxac-layered-text-3d-ripple var(--mxac-layered-text-3d-duration) linear infinite;
  animation-delay: calc(var(--mxac-layered-text-3d-duration) * (var(--mxac-layered-text-3d-at) * 0.08 - var(--mxac-layered-text-3d-i) * 0.17 - 0.69));
  backface-visibility: visible;
}
.mxac-root .mxac-layered-text-3d-face {
  position: relative;
  display: inline-block;
  color: transparent;
  background: linear-gradient(168deg, color-mix(in oklab, var(--mxac-layered-text-3d-color) 35%, #fff) 18%, var(--mxac-layered-text-3d-color) 52%, color-mix(in oklab, var(--mxac-layered-text-3d-color) 82%, var(--mxac-layered-text-3d-depth-color)) 92%);
  -webkit-background-clip: text;
  background-clip: text;
}
.mxac-root .mxac-layered-text-3d-open {
  --mxac-layered-text-3d-open: 2.5;
}
.mxac-root .mxac-layered-text-3d-shadow {
  position: absolute;
  inset: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  color: color-mix(in oklab, var(--mxac-layered-text-3d-wall) 35%, #5a1030);
  opacity: 0.5;
  filter: blur(0.07em);
  transform: translate3d(0.06em, 0.2em, calc(var(--mxac-layered-text-3d-thick) * -0.5 - 0.34em));
}
/* Two properties, so the two turns can keep different beats on one element. */
@keyframes mxac-layered-text-3d-yaw {
  from { transform: rotateY(${REST.yaw}deg); }
  to { transform: rotateY(-34deg); }
}
@keyframes mxac-layered-text-3d-pitch {
  from { rotate: x ${REST.pitch}deg; }
  to { rotate: x 3deg; }
}
@keyframes mxac-layered-text-3d-ripple {
  0%, 46%, 100% { translate: 0 0 0; }
  8% { translate: 0 calc(var(--mxac-layered-text-3d-ripple) * 0.03em) calc(var(--mxac-layered-text-3d-ripple) * -0.05em); animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }
  20% { translate: 0 calc(var(--mxac-layered-text-3d-ripple) * -0.2em) calc(var(--mxac-layered-text-3d-ripple) * 0.14em); animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }
  34% { translate: 0 calc(var(--mxac-layered-text-3d-ripple) * 0.06em) 0; animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }
}
`,
};

/** A chunky word made of stacked slices that swings in 3D while a wave ripples through it. */
export function LayeredText3D({
  text = "STACK",
  color = "#fff8ea",
  depthColor = "#ff3f5e",
  background = "#ffc64f",
  layers = 16,
  depth = 0.5,
  ripple = 1,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: LayeredText3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  const rippleValue = toNumber(ripple, 1, 0, 2);
  const depthValue = toNumber(depth, 0.5, 0.1, 1.2);
  // Thick letters and high waves need more room around the word.
  const shrink =
    1 / (1 + Math.max(0, depthValue - 0.5) * 0.4 + Math.max(0, rippleValue - 1) * 0.18);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  useFitText(wordsRef, SLUG, text, FIT);

  const words = splitWords(text).map(splitLetters);
  const letterCount = Math.max(1, words.flat().length);
  const layerCount = Math.max(
    3,
    Math.min(toInt(layers, 16, 4, 28), Math.floor(MAX_SURFACES / letterCount)),
  );

  // Idle motion is pure CSS, which the compositor runs alone. The loop below only takes the
  // swing over while a pointer steers it, and until it has come back to the first keyframe.
  const [steered, setSteered] = useState(false);
  const pose = useRef({ ...REST, hold: 0, pointer: null as { x: number; y: number } | null });

  const show = (yaw: number, pitch: number) => {
    const swing = swingRef.current;
    if (!swing) return;
    swing.style.animation = "none";
    swing.style.transform = `rotateY(${yaw.toFixed(2)}deg)`;
    swing.style.setProperty("rotate", `x ${pitch.toFixed(2)}deg`);
  };
  const step = () => {
    const state = pose.current;
    if (!state.pointer && state.hold > 0) state.hold -= 1;
    if (!state.pointer && state.hold > 0) return;
    const yaw = state.pointer ? state.pointer.x * 44 : REST.yaw;
    const pitch = state.pointer ? state.pointer.y * -30 : REST.pitch;
    const ease = state.pointer ? 0.08 : 0.045;
    state.yaw += (yaw - state.yaw) * ease;
    state.pitch += (pitch - state.pitch) * ease;
    show(state.yaw, state.pitch);
    if (state.pointer || Math.hypot(yaw - state.yaw, pitch - state.pitch) > 0.1) return;
    const swing = swingRef.current;
    if (swing) {
      for (const name of ["animation", "transform", "rotate"]) swing.style.removeProperty(name);
    }
    setSteered(false);
  };
  useVisibleLoop(stageRef, step, { moving: steered && !stopped, speed: speedValue });

  const live = useLatest({
    /** Picks the swing up exactly where the CSS animation has it. */
    take: () => {
      const swing = swingRef.current;
      if (!swing || steered || stopped) return;
      const now = getComputedStyle(swing);
      const turn = new DOMMatrixReadOnly(now.transform);
      pose.current.yaw = (Math.atan2(-turn.m13, turn.m11) * 180) / Math.PI;
      pose.current.pitch = Number.parseFloat(now.rotate.split(" ").pop() ?? "") || 0;
      show(pose.current.yaw, pose.current.pitch);
      setSteered(true);
    },
  });

  useEffect(() => {
    const stage = stageRef.current;
    const wordsNode = wordsRef.current;
    if (!stage || !wordsNode) return undefined;

    const open = (x: number, y: number) => {
      const size = Number.parseFloat(getComputedStyle(wordsNode).fontSize) || 100;
      let nearest: Element | null = null;
      let best = size * 0.62;
      for (const letter of wordsNode.querySelectorAll<HTMLElement>("[data-letter]")) {
        const word = letter.parentElement;
        if (!word) continue;
        const dx =
          word.offsetLeft + letter.offsetLeft + (letter.offsetWidth - wordsNode.offsetWidth) / 2;
        const dy = word.offsetTop + (word.offsetHeight - wordsNode.offsetHeight) / 2;
        const distance = Math.hypot(dx - x, (dy - y) * 0.8);
        if (distance < best) {
          best = distance;
          nearest = letter;
        }
      }
      for (const letter of wordsNode.querySelectorAll("[data-letter]"))
        letter.classList.toggle("mxac-layered-text-3d-open", letter === nearest);
    };
    let tapTimer: ReturnType<typeof setTimeout> | undefined;
    const move = (event: PointerEvent) => {
      clearTimeout(tapTimer);
      const rect = stage.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      live.current.take();
      pose.current.pointer = {
        x: clamp((x / rect.width) * 2, -1, 1),
        y: clamp((y / rect.height) * 2, -1, 1),
      };
      open(x, y);
    };
    const release = () => {
      pose.current.pointer = null;
      pose.current.hold = IDLE_STEPS;
      open(Number.POSITIVE_INFINITY, 0);
    };

    const leave = (event: PointerEvent) => {
      clearTimeout(tapTimer);
      if (event.pointerType === "touch") tapTimer = setTimeout(release, TAP_MS);
      else release();
    };

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", move);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      clearTimeout(tapTimer);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [live]);

  let letterIndex = -1;
  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label={text.trim() || "Layered text"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-layered-text-3d-color": color,
        "--mxac-layered-text-3d-depth-color": depthColor,
        "--mxac-layered-text-3d-wall": background,
        "--mxac-layered-text-3d-thick": `${depthValue}em`,
        "--mxac-layered-text-3d-shrink": shrink.toFixed(3),
        "--mxac-layered-text-3d-ripple": rippleValue,
        "--mxac-layered-text-3d-swing": `${SWING_SECONDS / Math.max(speedValue, 0.05)}s`,
        "--mxac-layered-text-3d-duration": `${RIPPLE_SECONDS / Math.max(speedValue, 0.05)}s`,
      }}
    >
      <div ref={stageRef} className="mxac-layered-text-3d mxac-follows-pointer">
        <div ref={swingRef} className="mxac-layered-text-3d-swing">
          <div
            ref={wordsRef}
            className="mxac-layered-text-3d-words"
            style={estimateFit(SLUG, text, FIT) as CSSProperties}
          >
            <span className="mxac-layered-text-3d-shadow">
              {words.map((letters, word) => (
                <span key={word}>{letters.join("")}</span>
              ))}
            </span>
            {words.map((letters, word) => (
              <span className="mxac-layered-text-3d-word" data-word="" key={word}>
                {letters.map((char, index) => {
                  letterIndex += 1;
                  return (
                    <span
                      className="mxac-layered-text-3d-letter"
                      data-letter=""
                      key={index}
                      style={{ "--mxac-layered-text-3d-at": letterIndex } as CSSProperties}
                    >
                      {Array.from({ length: layerCount }, (_, layer) => (
                        <span
                          className={cx(
                            "mxac-layered-text-3d-layer",
                            layer === layerCount - 1 && "mxac-layered-text-3d-face",
                          )}
                          key={layer}
                          style={
                            {
                              "--mxac-layered-text-3d-i": (layer / (layerCount - 1)).toFixed(4),
                              // Every other slice is a touch lighter, so the cut shows.
                              "--mxac-layered-text-3d-sheen": layer % 2 ? "0%" : "16%",
                            } as CSSProperties
                          }
                        >
                          {char}
                        </span>
                      ))}
                    </span>
                  );
                })}
              </span>
            ))}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
