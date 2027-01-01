"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";

export interface GlowGlassButton {
  label: string;
  /** Colour of the light behind the glass: any CSS colour. Taken from the default set if left out. */
  color?: string;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
}

export interface GlowGlassButtonsProps extends BaseProps {
  /** The buttons, in reading order. They wrap to the space available. */
  buttons?: readonly GlowGlassButton[];
  /** How strongly the glass blurs the light behind it, in pixels (0–30). @default 10 */
  blur?: number;
  /** Corner style of the glass. @default "pill" */
  shape?: "pill" | "soft";
  /** Base colour of the backdrop. @default "#1a0638" */
  background?: string;
  /** Light the buttons up one after another until someone uses them. @default true */
  autoPlay?: boolean;
}

export const GLOW_GLASS_BUTTONS: readonly GlowGlassButton[] = [
  { label: "Explore", color: "#ff2d78" },
  { label: "Listen", color: "#22c8ff" },
  { label: "Launch", color: "#2bf06a" },
  { label: "Subscribe", color: "#ffa41f" },
  { label: "Download", color: "#a45cff" },
  { label: "Join us", color: "#14e8d0" },
];

const LIT_MS = 1500;

const styles = {
  id: "glow-glass-buttons",
  css: `
.mxac-root .mxac-glow-glass-buttons {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  align-items: safe center;
  justify-content: center;
  /* Scrolls once there are more rows than fit. */
  overflow: hidden auto;
  scrollbar-width: none;
  isolation: isolate;
  background:
    radial-gradient(55% 75% at 14% 8%, rgba(255, 46, 147, 0.34), transparent 70%),
    radial-gradient(60% 85% at 88% 96%, rgba(70, 96, 255, 0.36), transparent 70%),
    radial-gradient(45% 60% at 60% 30%, rgba(160, 60, 255, 0.24), transparent 72%),
    var(--mxac-glow-glass-buttons-bg);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(11px, min(2.5cqw, 100cqh / (var(--mxac-glow-glass-buttons-rows) * 5 + 2.8)), 21px);
}
.mxac-root .mxac-glow-glass-buttons-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 2em 2.4em;
  max-width: 36.5em;
  /* Room for the halo of the first and last row. */
  padding-block: 2.3em;
}
/* Two and two instead of three and one. */
.mxac-root .mxac-glow-glass-buttons-row[data-pairs] {
  max-width: 24em;
}
.mxac-root .mxac-glow-glass-buttons-item {
  position: relative;
  display: block;
  isolation: isolate;
  flex: none;
  min-width: 10em;
  max-width: 92cqw;
  --mxac-glow-glass-buttons-radius: 1.6em;
}
.mxac-root .mxac-glow-glass-buttons[data-shape="soft"] .mxac-glow-glass-buttons-item {
  --mxac-glow-glass-buttons-radius: 0.6em;
}

/* Under the lights: a shadow on the glass itself would dull the bar below it. */
.mxac-root .mxac-glow-glass-buttons-item::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: var(--mxac-glow-glass-buttons-radius);
  box-shadow: 0 1em 1.7em -0.4em rgba(4, 0, 18, 0.65);
}

/* Two plates of light, squeezed to a small bar on each edge until the button wakes up. */
.mxac-root .mxac-glow-glass-buttons-plates,
.mxac-root .mxac-glow-glass-buttons-halo {
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
}
.mxac-root .mxac-glow-glass-buttons-plates::before,
.mxac-root .mxac-glow-glass-buttons-plates::after {
  content: "";
  position: absolute;
  left: 5%;
  width: 90%;
  height: 62%;
  transition: transform 0.55s cubic-bezier(0.2, 1.1, 0.3, 1);
}
.mxac-root .mxac-glow-glass-buttons-plates::before {
  top: -0.3em;
  border-radius: var(--mxac-glow-glass-buttons-radius) var(--mxac-glow-glass-buttons-radius) 0.4em 0.4em;
  background: linear-gradient(
    var(--mxac-glow-glass-buttons-color) 16%,
    var(--mxac-glow-glass-buttons-deep) 82%
  );
  transform: scale(0.28, 0.17);
  transform-origin: 50% 0;
}
.mxac-root .mxac-glow-glass-buttons-plates::after {
  bottom: -0.3em;
  border-radius: 0.4em 0.4em var(--mxac-glow-glass-buttons-radius) var(--mxac-glow-glass-buttons-radius);
  background: linear-gradient(
    var(--mxac-glow-glass-buttons-deep) 18%,
    var(--mxac-glow-glass-buttons-color) 84%
  );
  transform: scale(0.28, 0.17);
  transform-origin: 50% 100%;
}
.mxac-root .mxac-glow-glass-buttons-halo::before,
.mxac-root .mxac-glow-glass-buttons-halo::after {
  content: "";
  position: absolute;
  left: -16%;
  width: 132%;
  height: 4.4em;
  background: radial-gradient(
    closest-side,
    var(--mxac-glow-glass-buttons-color),
    color-mix(in srgb, var(--mxac-glow-glass-buttons-color) 52%, transparent) 28%,
    color-mix(in srgb, var(--mxac-glow-glass-buttons-color) 13%, transparent) 58%,
    color-mix(in srgb, var(--mxac-glow-glass-buttons-color) 3%, transparent) 82%,
    transparent
  );
  opacity: 0.8;
  transform: scale(0.42, 0.5);
  transition:
    transform 0.6s cubic-bezier(0.2, 1, 0.3, 1),
    opacity 0.45s ease;
}
.mxac-root .mxac-glow-glass-buttons-halo::before {
  top: -2.2em;
}
.mxac-root .mxac-glow-glass-buttons-halo::after {
  bottom: -2.2em;
}

.mxac-root .mxac-glow-glass-buttons-face {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 3em;
  margin: 0;
  padding: 0.5em 1.7em;
  overflow: hidden;
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.13);
  border-top-color: rgba(255, 255, 255, 0.34);
  border-radius: var(--mxac-glow-glass-buttons-radius);
  outline: none;
  background: linear-gradient(170deg, rgba(255, 255, 255, 0.17), rgba(255, 255, 255, 0.05) 62%);
  -webkit-backdrop-filter: blur(var(--mxac-glow-glass-buttons-blur));
  backdrop-filter: blur(var(--mxac-glow-glass-buttons-blur));
  color: #fff;
  cursor: pointer;
  font: 500 1em / 1.25 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  text-shadow:
    0 1px 0.3em rgba(10, 0, 30, 0.75),
    0 0 1em rgba(10, 0, 30, 0.6);
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  transition:
    transform 0.35s cubic-bezier(0.2, 1, 0.3, 1),
    border-color 0.4s ease;
}
.mxac-root .mxac-glow-glass-buttons-face::before {
  content: "";
  position: absolute;
  inset: -1px auto -1px 0;
  width: 58%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.1) 30%,
    rgba(255, 255, 255, 0.42) 52%,
    rgba(255, 255, 255, 0.1) 62%,
    transparent
  );
  transform: translateX(-130%) skewX(-24deg);
}
.mxac-root .mxac-glow-glass-buttons-label {
  position: relative;
  letter-spacing: 0.05em;
}

.mxac-root .mxac-glow-glass-buttons-item:is(:hover, [data-lit], :has(:focus-visible)) .mxac-glow-glass-buttons-plates::before,
.mxac-root .mxac-glow-glass-buttons-item:is(:hover, [data-lit], :has(:focus-visible)) .mxac-glow-glass-buttons-plates::after {
  transform: none;
}
.mxac-root .mxac-glow-glass-buttons-item:is(:hover, [data-lit], :has(:focus-visible)) .mxac-glow-glass-buttons-halo::before,
.mxac-root .mxac-glow-glass-buttons-item:is(:hover, [data-lit], :has(:focus-visible)) .mxac-glow-glass-buttons-halo::after {
  opacity: 1;
  transform: none;
}
.mxac-root .mxac-glow-glass-buttons-item:is(:hover, [data-lit], :has(:focus-visible)) .mxac-glow-glass-buttons-face {
  border-color: rgba(255, 255, 255, 0.3);
  border-top-color: rgba(255, 255, 255, 0.62);
}
/* Only the way in is animated, so the sheen never runs backwards. */
.mxac-root .mxac-glow-glass-buttons-item:is(:hover, [data-lit], :has(:focus-visible)) .mxac-glow-glass-buttons-face::before {
  transform: translateX(230%) skewX(-24deg);
  transition: transform 0.95s cubic-bezier(0.35, 0.1, 0.25, 1) 0.06s;
}
.mxac-root .mxac-glow-glass-buttons-face:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
.mxac-root .mxac-glow-glass-buttons-face:active {
  transform: scale(0.955);
  transition-duration: 0.08s;
}

/* Little room: tighter spacing buys larger labels. */
@container (max-width: 480px) and (aspect-ratio >= 1) {
  .mxac-root .mxac-glow-glass-buttons {
    font-size: clamp(10.5px, min(3.4cqw, 100cqh / (var(--mxac-glow-glass-buttons-rows) * 5 + 2.8)), 21px);
  }
  .mxac-root .mxac-glow-glass-buttons-row {
    column-gap: 1.1em;
    max-width: 29em;
  }
  .mxac-root .mxac-glow-glass-buttons-item {
    min-width: 8.5em;
  }
  .mxac-root .mxac-glow-glass-buttons-face {
    padding-inline: 1em;
  }
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-glow-glass-buttons {
    font-size: clamp(
      11px,
      min(5cqw, 100cqh / (var(--mxac-glow-glass-buttons-rows-narrow) * 5.8 + 2.8)),
      24px
    );
  }
  .mxac-root .mxac-glow-glass-buttons-row {
    gap: 2.8em 1.3em;
    max-width: 19em;
  }
  .mxac-root .mxac-glow-glass-buttons-item {
    min-width: 8.4em;
  }
  .mxac-root .mxac-glow-glass-buttons-face {
    padding-inline: 1em;
  }
}
`,
};

/** Glass buttons with a neon bar on each edge that swells into a full glow behind the glass. */
export function GlowGlassButtons({
  buttons = GLOW_GLASS_BUTTONS,
  blur = 10,
  shape = "pill",
  background = "#1a0638",
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: GlowGlassButtonsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const [used, setUsed] = useState(false);
  const [lit, setLit] = useState(0);
  const count = buttons.length;
  const touring = autoPlay && !used;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !touring || stopped || count < 2) return undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stopVisibility = observeVisibility(stage, (visible) => {
      clearInterval(timer);
      if (visible) timer = setInterval(() => setLit((index) => (index + 1) % count), LIT_MS);
    });
    return () => {
      stopVisibility();
      clearInterval(timer);
    };
  }, [touring, stopped, count]);

  const endTour = () => setUsed(true);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label="Glowing glass buttons"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-glow-glass-buttons-bg": background,
        "--mxac-glow-glass-buttons-blur": `${toNumber(blur, 10, 0, 30)}px`,
        "--mxac-glow-glass-buttons-rows": Math.max(1, Math.ceil(count / 3)),
        "--mxac-glow-glass-buttons-rows-narrow": Math.max(1, Math.ceil(count / 2)),
      }}
    >
      <div className="mxac-glow-glass-buttons" data-shape={shape} ref={stageRef}>
        <div className="mxac-glow-glass-buttons-row" data-pairs={count === 4 || undefined}>
          {buttons.map((button, index) => {
            const color =
              button.color ?? GLOW_GLASS_BUTTONS[index % GLOW_GLASS_BUTTONS.length]!.color;
            const face = {
              className: "mxac-glow-glass-buttons-face",
              onClick: button.onPress,
              onFocus: endTour,
              children: <span className="mxac-glow-glass-buttons-label">{button.label}</span>,
            };
            return (
              <div
                className="mxac-glow-glass-buttons-item"
                key={index}
                data-lit={(touring && lit % count === index) || undefined}
                onPointerEnter={endTour}
                style={
                  {
                    "--mxac-glow-glass-buttons-color": color,
                    // The middle stays dark enough for the white label on any colour.
                    "--mxac-glow-glass-buttons-deep": `color-mix(in srgb, ${color} 26%, #16002e)`,
                  } as CSSProperties
                }
              >
                <span className="mxac-glow-glass-buttons-halo" aria-hidden="true" />
                <span className="mxac-glow-glass-buttons-plates" aria-hidden="true" />
                {button.href === undefined ? (
                  <button type="button" {...face} />
                ) : (
                  <a href={button.href} {...face} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </EffectRoot>
  );
}
