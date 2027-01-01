"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { observeResize } from "../core/observe";
import type { BaseProps, CssSize, InteractiveProps, SpeedProps } from "../core/types";
import { cssSize, toNumber } from "../core/utils";
import { createTrail, GRID, type Trail, type TrailOptions } from "./TextTrailMotion";

export interface TextTrailProps extends BaseProps, SpeedProps, InteractiveProps {
  /** The sentence that trails the pointer, up to 80 characters. @default "WORDS THAT FOLLOW YOU" */
  text?: string;
  /** Gradient along the trail, from the pointer to the last letter. @default ["#5eead4", "#38bdf8", "#a78bfa", "#f472b6", "#fb923c"] */
  colors?: string[];
  /** Letter size. Scales with the box by default. */
  fontSize?: CssSize;
  /** How loosely the letters hang together: 0 is a tight chain, 1 a rubber band. @default 0.45 */
  elasticity?: number;
  /** Swap the letter order when the trail points the other way, so the text never reads backwards. @default true */
  keepReadable?: boolean;
  /** Background behind the dotted grid. @default "#0c0e14" */
  background?: string;
}

const DEFAULT_COLORS = ["#5eead4", "#38bdf8", "#a78bfa", "#f472b6", "#fb923c"];
const MAX_LETTERS = 80;

const styles = {
  id: "text-trail",
  css: `
.mxac-root .mxac-text-trail {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: radial-gradient(circle, rgba(255, 255, 255, .2) 1px, transparent 1.6px) 0 0 / ${GRID}px ${GRID}px, var(--mxac-text-trail-bg);
  color: #fff;
  font-family: "Avenir Next", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  font-size: var(--mxac-text-trail-size, clamp(14px, min(4cqw, 10cqh), 42px));
  font-weight: 800;
  line-height: 1;
  cursor: crosshair;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-text-trail {
    font-size: var(--mxac-text-trail-size, clamp(14px, min(6.4cqw, 4.4cqh), 42px));
  }
}
.mxac-root .mxac-text-trail-light,
.mxac-root .mxac-text-trail-head,
.mxac-root .mxac-text-trail-letter {
  position: absolute;
  top: 0;
  left: 0;
  will-change: transform;
  pointer-events: none;
}
.mxac-root .mxac-text-trail-light {
  width: 340px;
  height: 340px;
  margin: -170px 0 0 -170px;
  overflow: hidden;
  transform: translate(50cqw, 50cqh);
  -webkit-mask-image: radial-gradient(closest-side, #000, rgba(0, 0, 0, .45) 42%, transparent);
  mask-image: radial-gradient(closest-side, #000, rgba(0, 0, 0, .45) 42%, transparent);
}
.mxac-root .mxac-text-trail-dots {
  position: absolute;
  inset: 0 -${GRID}px -${GRID}px 0;
  background: radial-gradient(circle, var(--mxac-text-trail-head-color) 1.2px, transparent 2px) 0 0 / ${GRID}px ${GRID}px;
  opacity: .75;
  will-change: transform;
}
.mxac-root .mxac-text-trail-head {
  width: .5em;
  height: .5em;
  margin: -.25em 0 0 -.25em;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 .14em color-mix(in srgb, var(--mxac-text-trail-head-color) 55%, transparent), 0 0 1.3em .3em var(--mxac-text-trail-head-color);
  transform: translate(50cqw, 50cqh);
}
.mxac-root .mxac-text-trail-letter {
  display: block;
  white-space: pre;
  text-shadow: 0 0 .7em color-mix(in srgb, currentColor 55%, transparent);
}
`,
};

function letterColor(colors: string[], index: number, count: number): string {
  const at = (index / Math.max(1, count - 1)) * (colors.length - 1);
  const from = Math.min(Math.floor(at), colors.length - 1);
  const to = Math.min(from + 1, colors.length - 1);
  return `color-mix(in oklab, ${colors[to]} ${Math.round((at - from) * 100)}%, ${colors[from]})`;
}

/** A sentence whose letters swim after the pointer like a snake, coloured along a gradient. */
export function TextTrail({
  text = "WORDS THAT FOLLOW YOU",
  colors = DEFAULT_COLORS,
  fontSize,
  elasticity = 0.45,
  keepReadable = true,
  background = "#0c0e14",
  interactive = true,
  speed,
  paused,
  respectReducedMotion,
  ...rest
}: TextTrailProps) {
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const stageRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<Trail | null>(null);
  const stoppedRef = useLatest(stopped);
  const options = useLatest<TrailOptions>({
    elasticity: toNumber(elasticity, 0.45, 0, 1),
    keepReadable: Boolean(keepReadable),
    interactive: Boolean(interactive),
  });
  const sentence = String(text ?? "");
  const letters = Array.from(sentence).slice(0, MAX_LETTERS);
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  const size = cssSize(fontSize);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const trail = createTrail(stage, options);
    trail.measure(true);
    trailRef.current = trail;

    let builtWidth = stage.clientWidth;
    let moved = false;
    const resize = () => {
      moved ||= Math.abs(stage.clientWidth - builtWidth) > 1;
      builtWidth = stage.clientWidth;
      trail.measure(moved || stoppedRef.current);
    };
    const stopResize = observeResize(stage, resize);
    // When the box changes, its observer can run before the new font size is in place. The
    // head is half an em wide, so it reports that moment.
    const head = stage.querySelector(".mxac-text-trail-head");
    const stopFont = head ? observeResize(head, resize) : undefined;
    const events = new AbortController();
    const { signal } = events;
    stage.addEventListener("pointermove", trail.move, { signal });
    stage.addEventListener("pointerdown", trail.move, { signal });
    stage.addEventListener("pointerleave", trail.release, { signal });
    stage.addEventListener("pointercancel", trail.release, { signal });
    return () => {
      stopResize();
      stopFont?.();
      events.abort();
      trailRef.current = null;
    };
  }, [options, stoppedRef]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new letters or sizes must be measured again
  useLayoutEffect(() => {
    trailRef.current?.measure(stoppedRef.current);
  }, [sentence, size, stoppedRef]);

  useVisibleLoop(stageRef, () => trailRef.current?.step(), {
    moving: !stopped,
    speed: speedValue,
  });

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label={sentence || "Text trail"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-text-trail-bg": background,
        "--mxac-text-trail-size": size,
        "--mxac-text-trail-head-color": palette[0],
      }}
    >
      <div
        ref={stageRef}
        className={interactive ? "mxac-text-trail mxac-follows-pointer" : "mxac-text-trail"}
        aria-hidden="true"
      >
        <div className="mxac-text-trail-light">
          <div className="mxac-text-trail-dots" />
        </div>
        {letters.map((letter, index) => {
          // Before the script runs the sentence waits as a gentle wave in the middle.
          const style: CSSProperties = {
            color: letterColor(palette, index, letters.length),
            zIndex: letters.length - index,
            transform: `translate(calc(50cqw + ${((index - letters.length / 2) * 0.8).toFixed(2)}em), calc(50cqh + ${(Math.sin(index * 0.5) * 0.6).toFixed(3)}em))`,
          };
          return (
            <span key={index} className="mxac-text-trail-letter" data-glyph={letter} style={style}>
              {letter}
            </span>
          );
        })}
        <div className="mxac-text-trail-head" />
      </div>
    </EffectRoot>
  );
}
