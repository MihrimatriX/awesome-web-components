"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { estimateFit, type FitBox, splitWords, useFitText } from "../core/fitText";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";

export interface WavyLoadingTextProps extends BaseProps, SpeedProps {
  /** What is going on. Screen readers announce it as a status. @default "LOADING..." */
  text?: string;
  /** Colour of the letters at rest. @default "#454d8c" */
  color?: string;
  /** Tint of the light around a jumping letter; its core is always white. @default "#7d9bff" */
  glowColor?: string;
  /** Colour of the room and its polished floor; dark colours let the white letters shine. @default "#0f1129" */
  background?: string;
  /** How high the letters jump, in letter heights (0.1–0.8). @default 0.42 */
  jump?: number;
}

const SLUG = "wavy-loading-text";
/** One trip of the wave. A letter is in the air for the first quarter of it. */
const CYCLE_SECONDS = 2.3;
const PEAK_SECONDS = CYCLE_SECONDS * 0.13;
/** The line height leaves room for the jump above and the reflection below. */
const FIT: FitBox = { wide: 84, tall: 92, largest: 44, lineHeight: 2.05 };

/** Keeps combining accents on their letter. */
const splitLetters = (word: string): string[] => word.match(/\P{M}\p{M}*/gu) ?? [];

const styles = {
  id: SLUG,
  css: `
.mxac-root .mxac-wavy-loading-text {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(ellipse 62% 58% at 50% 46%, color-mix(in srgb, var(--mxac-wavy-loading-text-glow) 20%, transparent), transparent 100%),
    var(--mxac-wavy-loading-text-room);
}
.mxac-root .mxac-wavy-loading-text-words {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 0.34em;
  max-width: 94cqw;
  font-family: Impact, Anton, "Arial Narrow", "Avenir Next Condensed", "Roboto Condensed", "Helvetica Neue", Arial, system-ui, sans-serif;
  font-size: var(--mxac-wavy-loading-text-fit);
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.mxac-root .mxac-wavy-loading-text-word {
  position: relative;
  display: flex;
  padding-block: 0.5em 0.55em;
}
.mxac-root .mxac-wavy-loading-text-letter {
  position: relative;
  display: block;
  margin-inline: 0.035em;
}
.mxac-root .mxac-wavy-loading-text-probe {
  position: absolute;
  visibility: hidden;
}
/* An empty inline block stands on the baseline: that is where the floor is. */
.mxac-root .mxac-wavy-loading-text-foot {
  display: inline-block;
  width: 0;
  height: 0;
}
.mxac-root .mxac-wavy-loading-text-hop {
  position: relative;
  display: block;
  transform-origin: 50% var(--mxac-wavy-loading-text-base, 0.9em);
  animation: mxac-wavy-loading-text-hop var(--mxac-wavy-loading-text-cycle) infinite;
  animation-delay: var(--mxac-wavy-loading-text-delay);
}
.mxac-root .mxac-wavy-loading-text-rest {
  display: block;
  color: color-mix(in srgb, var(--mxac-wavy-loading-text-color) 58%, var(--mxac-wavy-loading-text-room));
  -webkit-text-stroke: max(1px, 0.014em) var(--mxac-wavy-loading-text-color);
}
.mxac-root .mxac-wavy-loading-text-lit {
  position: absolute;
  inset: 0;
  display: block;
  color: color-mix(in srgb, var(--mxac-wavy-loading-text-glow) 76%, #fff);
  text-shadow:
    0 0 0.05em #fff,
    0 0 0.16em var(--mxac-wavy-loading-text-glow),
    0 0 0.42em var(--mxac-wavy-loading-text-glow);
  animation: mxac-wavy-loading-text-light var(--mxac-wavy-loading-text-cycle) linear infinite;
  animation-delay: var(--mxac-wavy-loading-text-delay);
}
/* Cools down before the glow does, so a letter fades through its colour and not through grey. */
.mxac-root .mxac-wavy-loading-text-core {
  position: absolute;
  inset: 0;
  display: block;
  color: #fff;
  text-shadow: none;
  animation: mxac-wavy-loading-text-core var(--mxac-wavy-loading-text-cycle) linear infinite;
  animation-delay: var(--mxac-wavy-loading-text-delay);
}
/* The same letter upside down; its own hop then goes down while the real one goes up. */
.mxac-root .mxac-wavy-loading-text-mirror {
  display: block;
  opacity: 0.6;
  transform: scaleY(-0.86);
  transform-origin: 50% calc(var(--mxac-wavy-loading-text-base, 0.9em) + 0.035em);
}
.mxac-root .mxac-wavy-loading-text-pool {
  position: absolute;
  top: var(--mxac-wavy-loading-text-base, 0.9em);
  left: 50%;
  width: 1.5em;
  height: 0.34em;
  margin: -0.12em 0 0 -0.75em;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--mxac-wavy-loading-text-glow) 72%, #fff), color-mix(in srgb, var(--mxac-wavy-loading-text-glow) 45%, transparent) 38%, transparent);
  animation: mxac-wavy-loading-text-pool var(--mxac-wavy-loading-text-cycle) linear infinite;
  animation-delay: var(--mxac-wavy-loading-text-delay);
}
/* Starts at the floor and swallows the upside-down letters with distance. */
.mxac-root .mxac-wavy-loading-text-floor {
  position: absolute;
  top: calc(0.5em + var(--mxac-wavy-loading-text-base, 0.9em));
  right: -0.6em;
  left: -0.6em;
  height: 0.9em;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(#000, rgba(0, 0, 0, 0.4) 45%, transparent);
  mask-image: linear-gradient(#000, rgba(0, 0, 0, 0.4) 45%, transparent);
}
.mxac-root .mxac-wavy-loading-text-copies {
  position: absolute;
  top: calc(var(--mxac-wavy-loading-text-base, 0.9em) * -1);
  left: 0.6em;
  display: flex;
}
.mxac-root .mxac-wavy-loading-text-spoken {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@keyframes mxac-wavy-loading-text-hop {
  0% { transform: scale(1.05, 0.9); animation-timing-function: cubic-bezier(0.15, 0.75, 0.35, 1); }
  13% { transform: translateY(calc(var(--mxac-wavy-loading-text-jump) * -1)) scale(0.98, 1.03); animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.45); }
  25% { transform: scale(1, 1.02); animation-timing-function: ease-out; }
  28.5% { transform: scale(1.07, 0.87); animation-timing-function: ease-in-out; }
  33% { transform: translateY(calc(var(--mxac-wavy-loading-text-jump) * -0.1)) scale(0.99, 1.02); animation-timing-function: ease-in-out; }
  37%, 95% { transform: none; animation-timing-function: ease-in-out; }
  100% { transform: scale(1.05, 0.9); }
}
@keyframes mxac-wavy-loading-text-light {
  0% { opacity: 0.12; }
  4.5%, 20% { opacity: 1; }
  29% { opacity: 0.75; }
  52%, 97% { opacity: 0; }
  100% { opacity: 0.12; }
}
@keyframes mxac-wavy-loading-text-core {
  0% { opacity: 0.3; }
  4.5%, 20% { opacity: 1; }
  34%, 97% { opacity: 0; }
  100% { opacity: 0.3; }
}
@keyframes mxac-wavy-loading-text-pool {
  0% { opacity: 0.25; transform: scale(0.7); }
  13% { opacity: 0.5; transform: scale(1.15); }
  26% { opacity: 1; transform: scale(0.85); }
  55%, 97% { opacity: 0; transform: scale(1.1); }
  100% { opacity: 0.25; transform: scale(0.7); }
}
`,
};

/** "LOADING..." whose letters jump one by one, flash white and mirror in a polished floor. */
export function WavyLoadingText({
  text = "LOADING...",
  color = "#454d8c",
  glowColor = "#7d9bff",
  background = "#0f1129",
  jump = 0.42,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: WavyLoadingTextProps) {
  const wordsRef = useRef<HTMLSpanElement>(null);
  const speedValue = toNumber(speed, 1, 0, 4);
  // speed 0 is treated as a pause; CSS cannot run an animation at zero speed.
  const tempo = Math.max(speedValue, 0.05);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  useFitText(wordsRef, SLUG, text, FIT);

  // Where the baseline sits depends on the font the visitor has.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again with each text, like the size
  useLayoutEffect(() => {
    const words = wordsRef.current;
    const foot = words?.querySelector<HTMLElement>(".mxac-wavy-loading-text-foot");
    if (!words || !foot) return;
    const size = Number.parseFloat(getComputedStyle(words).fontSize);
    if (size > 0 && foot.offsetTop > 0) {
      words.style.setProperty(
        "--mxac-wavy-loading-text-base",
        `${(foot.offsetTop / size).toFixed(3)}em`,
      );
    }
  }, [text]);

  let count = 0;
  const words = splitWords(text).map((word) => {
    const letters = splitLetters(word);
    const start = count;
    count += letters.length;
    return { letters, start };
  });
  const stagger = Math.min(0.12, 1.45 / Math.max(1, count));
  // The first frame, also the still picture, catches the wave just past the middle.
  const lead = PEAK_SECONDS + count * 0.5 * stagger + CYCLE_SECONDS;
  const spoken = text.replace(/[.\u2026\s]+$/, "").trim() || "Loading";

  const delay = (index: number) =>
    ({
      "--mxac-wavy-loading-text-delay": `${((index * stagger - lead) / tempo).toFixed(3)}s`,
    }) as CSSProperties;
  const glyph = (char: string, mirrored = false) => (
    <span className="mxac-wavy-loading-text-hop">
      <span className="mxac-wavy-loading-text-rest">{char}</span>
      <span className="mxac-wavy-loading-text-lit">
        {char}
        {mirrored ? null : <span className="mxac-wavy-loading-text-core">{char}</span>}
      </span>
    </span>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={280}
      defaultRole="group"
      label={spoken}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-wavy-loading-text-color": color,
        "--mxac-wavy-loading-text-glow": glowColor,
        "--mxac-wavy-loading-text-room": background,
        "--mxac-wavy-loading-text-jump": `${toNumber(jump, 0.42, 0.1, 0.8)}em`,
        "--mxac-wavy-loading-text-cycle": `${CYCLE_SECONDS / tempo}s`,
      }}
    >
      <div className="mxac-wavy-loading-text">
        <span className="mxac-wavy-loading-text-spoken" role="status">
          {spoken}
        </span>
        <span
          ref={wordsRef}
          className="mxac-wavy-loading-text-words"
          aria-hidden="true"
          style={estimateFit(SLUG, text, FIT) as CSSProperties}
        >
          <span className="mxac-wavy-loading-text-probe">
            x<span className="mxac-wavy-loading-text-foot" />
          </span>
          {words.map(({ letters, start }, word) => (
            <span className="mxac-wavy-loading-text-word" data-word="" key={word}>
              <span className="mxac-wavy-loading-text-floor">
                <span className="mxac-wavy-loading-text-copies">
                  {letters.map((char, index) => (
                    <span
                      className="mxac-wavy-loading-text-letter"
                      key={index}
                      style={delay(start + index)}
                    >
                      <span className="mxac-wavy-loading-text-mirror">{glyph(char, true)}</span>
                    </span>
                  ))}
                </span>
              </span>
              {letters.map((char, index) => (
                <span
                  className="mxac-wavy-loading-text-letter"
                  key={index}
                  style={delay(start + index)}
                >
                  {char.trim() ? <span className="mxac-wavy-loading-text-pool" /> : null}
                  {glyph(char)}
                </span>
              ))}
            </span>
          ))}
        </span>
      </div>
    </EffectRoot>
  );
}
