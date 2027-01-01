"use client";

import type { PointerEvent } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, CssSize } from "../core/types";
import { cssSize } from "../core/utils";

export interface GradientEdgeButtonProps extends BaseProps {
  /** Text on the button. @default "LAUNCH" */
  label?: string;
  /** Border colour at the top left. @default "#2ee6c8" */
  from?: string;
  /** Border colour at the bottom right. @default "#ff4f9a" */
  to?: string;
  /** Corner radius. @default "0.62em" */
  radius?: CssSize;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
  /** Dims the button and stops it from being pressed. @default false */
  disabled?: boolean;
  /** Backdrop colour. Boxes up to 120px high have no backdrop: the button fills them. @default "#17181c" */
  background?: string;
  /** Let a faint light travel round the border before anyone touches it. @default true */
  autoPlay?: boolean;
}

const styles = {
  id: "gradient-edge-button",
  css: `
.mxac-root .mxac-gradient-edge-button-stage {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(60% 70% at 50% 46%, rgba(255, 255, 255, 0.055), transparent 75%),
    var(--mxac-gradient-edge-button-bg);
  font-size: clamp(14px, min(4.4cqw, 8.5cqh), 27px);
}
.mxac-root .mxac-gradient-edge-button {
  position: relative;
  display: block;
  max-width: 88cqw;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  border-radius: var(--mxac-gradient-edge-button-radius);
  outline: none;
  background: none;
  box-shadow: none;
  color: #eef3f6;
  cursor: pointer;
  font: 500 1em / 1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
.mxac-root .mxac-gradient-edge-button[aria-disabled="true"],
.mxac-root .mxac-gradient-edge-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

/* The button itself stays put, so lifting its body never moves it from under the pointer. */
.mxac-root .mxac-gradient-edge-button-body {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  /* Whole pixels on a 1x screen, or the edges would differ in width. */
  padding: var(--mxac-gradient-edge-button-edge, 2px);
  border-radius: inherit;
  isolation: isolate;
  transition: transform 0.45s cubic-bezier(0.2, 1.2, 0.3, 1);
}
.mxac-root .mxac-gradient-edge-button-shadow,
.mxac-root .mxac-gradient-edge-button-aura,
.mxac-root .mxac-gradient-edge-button-trail,
.mxac-root .mxac-gradient-edge-button-ring {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  pointer-events: none;
}
.mxac-root .mxac-gradient-edge-button-shadow {
  box-shadow: 0 1.1em 1.6em -0.5em rgba(0, 0, 0, 0.75);
  opacity: 0.6;
  transition:
    opacity 0.4s ease,
    transform 0.45s cubic-bezier(0.2, 1.2, 0.3, 1);
}
.mxac-root .mxac-gradient-edge-button-aura {
  background: linear-gradient(
    115deg,
    var(--mxac-gradient-edge-button-from),
    transparent 46% 54%,
    var(--mxac-gradient-edge-button-to)
  );
  filter: blur(1.1em);
  opacity: 0.16;
  transition: opacity 0.5s ease;
}
.mxac-root .mxac-gradient-edge-button-ring {
  overflow: hidden;
  background: linear-gradient(
    115deg,
    var(--mxac-gradient-edge-button-from) 8%,
    rgba(150, 156, 172, 0.5) 50%,
    var(--mxac-gradient-edge-button-to) 92%
  );
}

/* Lights that ride the outline at a constant speed, whatever the proportions of the button. */
.mxac-root .mxac-gradient-edge-button-light {
  display: none;
}
@supports (offset-path: inset(0 round 1px)) {
  .mxac-root .mxac-gradient-edge-button-light {
    position: absolute;
    top: 0;
    left: 0;
    display: block;
    width: 5.6em;
    height: 5.6em;
    offset-path: inset(0 round var(--mxac-gradient-edge-button-radius));
    offset-rotate: 0deg;
    offset-distance: 0%;
    background: radial-gradient(
      closest-side,
      #fff 8%,
      var(--mxac-gradient-edge-button-light) 38%,
      transparent
    );
    opacity: 0;
    transition: opacity 0.5s ease;
    animation: mxac-gradient-edge-button-travel 4.2s -0.55s linear infinite;
  }
}
.mxac-root .mxac-gradient-edge-button-trail .mxac-gradient-edge-button-light {
  width: 8em;
  height: 8em;
  background: radial-gradient(
    closest-side,
    var(--mxac-gradient-edge-button-light),
    color-mix(in srgb, var(--mxac-gradient-edge-button-light) 46%, transparent) 30%,
    color-mix(in srgb, var(--mxac-gradient-edge-button-light) 13%, transparent) 64%,
    transparent
  );
}
.mxac-root .mxac-gradient-edge-button-light:nth-child(1) {
  --mxac-gradient-edge-button-light: var(--mxac-gradient-edge-button-from);
}
.mxac-root .mxac-gradient-edge-button-light:nth-child(2) {
  --mxac-gradient-edge-button-light: var(--mxac-gradient-edge-button-to);
  animation-delay: -2.65s;
}
.mxac-root .mxac-gradient-edge-button-stage[data-autoplay] .mxac-gradient-edge-button-ring .mxac-gradient-edge-button-light {
  opacity: 0.6;
}
@keyframes mxac-gradient-edge-button-travel {
  to {
    offset-distance: 100%;
  }
}

.mxac-root .mxac-gradient-edge-button-face {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  padding: 1.12em 2.5em;
  place-items: center;
  overflow: hidden;
  border-radius: calc(var(--mxac-gradient-edge-button-radius) - var(--mxac-gradient-edge-button-edge, 2px));
  background:
    radial-gradient(85% 120% at 50% -35%, rgba(255, 255, 255, 0.17), transparent 72%),
    linear-gradient(#25272d, #15161a);
  box-shadow: inset 0 -0.7em 1.1em -0.8em rgba(255, 255, 255, 0.13);
}
.mxac-root .mxac-gradient-edge-button-spot,
.mxac-root .mxac-gradient-edge-button-press {
  position: absolute;
  inset: 0;
  display: block;
  opacity: 0;
  transition: opacity 0.4s ease;
}
.mxac-root .mxac-gradient-edge-button-spot {
  background: radial-gradient(
    circle 5.5em at var(--mxac-gradient-edge-button-x, 50%) var(--mxac-gradient-edge-button-y, 0%),
    rgba(255, 255, 255, 0.12),
    transparent
  );
}
.mxac-root .mxac-gradient-edge-button-press {
  background: rgba(4, 5, 8, 0.5);
  transition-duration: 0.12s;
}
.mxac-root .mxac-gradient-edge-button-label {
  position: relative;
  display: block;
  /* Cancels the letter-spacing after the last letter, which would push the word off centre. */
  margin-right: -0.2em;
  letter-spacing: 0.2em;
}

.mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-body {
  transform: translateY(-0.16em);
}
.mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-shadow {
  opacity: 1;
  transform: translateY(0.3em);
}
.mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-aura {
  opacity: 0.42;
}
.mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-ring .mxac-gradient-edge-button-light,
.mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-spot {
  opacity: 1;
}
.mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-trail .mxac-gradient-edge-button-light {
  opacity: 0.5;
}
/* Drawn as an element: a real outline would be painted under the body's shadow and face. */
.mxac-root .mxac-gradient-edge-button:focus-visible::after {
  content: "";
  position: absolute;
  inset: -6px;
  border: 2px solid #fff;
  border-radius: calc(var(--mxac-gradient-edge-button-radius) + 6px);
  pointer-events: none;
}
.mxac-root .mxac-gradient-edge-button:focus-visible:not(:active) .mxac-gradient-edge-button-body.mxac-gradient-edge-button-body {
  transform: none;
}
.mxac-root .mxac-gradient-edge-button:active:not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-body {
  transform: scale(0.97);
  transition-duration: 0.09s;
}
.mxac-root .mxac-gradient-edge-button:active:not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-shadow {
  opacity: 0.35;
  transform: none;
  transition-duration: 0.09s;
}
.mxac-root .mxac-gradient-edge-button:active:not(:disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-press {
  opacity: 1;
}

@media (min-resolution: 1.5dppx) {
  .mxac-root .mxac-gradient-edge-button-body {
    --mxac-gradient-edge-button-edge: 1.5px;
  }
}

@container (max-width: 480px) {
  .mxac-root .mxac-gradient-edge-button-stage {
    font-size: clamp(14px, min(5.4cqw, 8.5cqh), 27px);
  }
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-gradient-edge-button-stage {
    font-size: clamp(14px, min(6.6cqw, 6cqh), 27px);
  }
}

/* A button-sized box: no stage, the button is the box. */
@container (max-height: 120px) {
  .mxac-root .mxac-gradient-edge-button-stage {
    background: none;
    font-size: clamp(11px, min(28cqh, 9cqw), 24px);
  }
  .mxac-root .mxac-gradient-edge-button {
    width: 100%;
    max-width: none;
    height: 100%;
  }
  .mxac-root .mxac-gradient-edge-button-face {
    padding: 0 1em;
  }
  .mxac-root .mxac-gradient-edge-button-label {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow-wrap: anywhere;
  }
  .mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:active) .mxac-gradient-edge-button-body.mxac-gradient-edge-button-body {
    transform: none;
  }
  .mxac-root .mxac-gradient-edge-button:is(:hover, :focus-visible):not(:active, :disabled, [aria-disabled="true"]) .mxac-gradient-edge-button-label {
    transform: translateY(-1px);
  }
  .mxac-root .mxac-gradient-edge-button:focus-visible::after {
    inset: 4px;
    border-radius: calc(var(--mxac-gradient-edge-button-radius) - 4px);
  }
}
`,
};

function trackPointer(event: PointerEvent<HTMLElement>) {
  const target = event.currentTarget;
  const rect = target.getBoundingClientRect();
  target.style.setProperty("--mxac-gradient-edge-button-x", `${event.clientX - rect.left}px`);
  target.style.setProperty("--mxac-gradient-edge-button-y", `${event.clientY - rect.top}px`);
}

/** A dark button with a hairline gradient border that light runs around on hover. */
export function GradientEdgeButton({
  label = "LAUNCH",
  from = "#2ee6c8",
  to = "#ff4f9a",
  radius = "0.62em",
  href,
  onPress,
  disabled = false,
  background = "#17181c",
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: GradientEdgeButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const lights = (
    <>
      <span className="mxac-gradient-edge-button-light" />
      <span className="mxac-gradient-edge-button-light" />
    </>
  );
  const content = (
    <span className="mxac-gradient-edge-button-body">
      <span className="mxac-gradient-edge-button-shadow" aria-hidden="true" />
      <span className="mxac-gradient-edge-button-aura" aria-hidden="true" />
      <span className="mxac-gradient-edge-button-trail" aria-hidden="true">
        {lights}
      </span>
      <span className="mxac-gradient-edge-button-ring" aria-hidden="true">
        {lights}
      </span>
      <span className="mxac-gradient-edge-button-face">
        <span className="mxac-gradient-edge-button-spot" aria-hidden="true" />
        <span className="mxac-gradient-edge-button-press" aria-hidden="true" />
        <span className="mxac-gradient-edge-button-label">{label}</span>
      </span>
    </span>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label="Button with a travelling gradient border"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-gradient-edge-button-from": from,
        "--mxac-gradient-edge-button-to": to,
        "--mxac-gradient-edge-button-radius": cssSize(radius),
        "--mxac-gradient-edge-button-bg": background,
      }}
    >
      <div
        className="mxac-gradient-edge-button-stage"
        data-autoplay={(autoPlay && !disabled) || undefined}
      >
        {href === undefined ? (
          <button
            type="button"
            className="mxac-gradient-edge-button"
            disabled={disabled}
            onClick={onPress}
            onPointerMove={trackPointer}
          >
            {content}
          </button>
        ) : (
          <a
            className="mxac-gradient-edge-button"
            href={disabled ? undefined : href}
            aria-disabled={disabled || undefined}
            onClick={disabled ? undefined : onPress}
            onPointerMove={trackPointer}
          >
            {content}
          </a>
        )}
      </div>
    </EffectRoot>
  );
}
