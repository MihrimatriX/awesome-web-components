"use client";

import { type FocusEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps } from "../core/types";
import { clamp, readableOn, toNumber } from "../core/utils";
import { type DripInput, setupDrip } from "./DripButtonScene";

export interface DripButtonProps extends CanvasEffectProps {
  /** Text on the button. @default "Drizzle" */
  label?: string;
  /** Colour of the liquid; its shades and highlights follow from it. @default "#ffb01f" */
  color?: string;
  /** Text colour. Picked from the liquid's colour when left out. */
  textColor?: string;
  /** Backdrop colour. @default "#fdeccb" */
  background?: string;
  /** How readily it drips and splashes (0.3–2). @default 1 */
  flow?: number;
  /** A pool along the bottom of the box that catches the drops. @default true */
  pool?: boolean;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
  /** Keep dripping gently until someone uses the button. @default true */
  autoPlay?: boolean;
}

/** A tap is over before the first drop falls, so it keeps dripping for a moment. */
const TOUCH_LINGER_MS = 1400;
const PRESS_DROPS = 20;

const styles = {
  id: "drip-button",
  css: `
.mxac-root .mxac-drip-button-stage {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
  background-color: var(--mxac-drip-button-bg);
  background-image: radial-gradient(
    58% 70% at 50% 36%,
    oklch(from var(--mxac-drip-button-bg) calc(l + 0.045) calc(c * 0.6) h),
    transparent 75%
  );
  font-size: max(14px, min(7cqw, 11cqh, 54px) * var(--mxac-drip-button-fit));
}
.mxac-root .mxac-drip-button-liquid {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
.mxac-root .mxac-drip-button-liquid .mxac-effect {
  background: none;
}
.mxac-root .mxac-drip-button {
  position: relative;
  top: -12cqh;
  display: block;
  max-width: 84cqw;
  margin: 0;
  padding: 0.86em 1.9em;
  appearance: none;
  border: 0;
  border-radius: 1.25em;
  outline: none;
  background: none;
  box-shadow: none;
  color: var(--mxac-drip-button-ink);
  cursor: pointer;
  font: 800 1em / 1.2 ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: -0.01em;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
/* Stands in for the liquid until the canvas has drawn it. */
.mxac-root .mxac-drip-button::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: var(--mxac-drip-button-color);
}
.mxac-root .mxac-drip-button-stage[data-mxac-drip-button-live] .mxac-drip-button::before {
  opacity: 0;
}
.mxac-root .mxac-drip-button-label {
  position: relative;
  z-index: 2;
  display: block;
  text-wrap: balance;
  letter-spacing: inherit;
  transition: transform 0.5s cubic-bezier(0.3, 1.9, 0.4, 1);
}
.mxac-root .mxac-drip-button:is(:hover, :focus-visible) .mxac-drip-button-label {
  transform: scale(1.05);
}
.mxac-root .mxac-drip-button:active .mxac-drip-button-label {
  transform: scale(1.03, 0.9);
  transition-duration: 0.08s;
}
.mxac-root .mxac-drip-button:focus-visible .mxac-drip-button-label {
  outline: 0.09em solid currentColor;
  outline-offset: 0.3em;
  border-radius: 0.3em;
}
/* Held still, the liquid answers by lighting up instead of moving. */
.mxac-root[data-mxac-stopped="true"] .mxac-drip-button-stage:has(.mxac-drip-button:is(:hover, :focus-visible)) .mxac-drip-button-liquid {
  filter: brightness(1.06);
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-drip-button-stage {
    font-size: max(14px, min(10.5cqw, 9cqh, 54px) * var(--mxac-drip-button-fit));
  }
}
`,
};

/** A glossy blob of a button that swells under the pointer, splashes, and drips into a pool. */
export function DripButton({
  label = "Drizzle",
  color = "#ffb01f",
  textColor,
  background = "#fdeccb",
  flow = 1,
  pool = true,
  href,
  onPress,
  autoPlay = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: DripButtonProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const buttonRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const lingerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<DripInput>({ hovered: false, focused: false, x: null, y: 0, burst: 0 });
  const [used, setUsed] = useState(false);
  // Whether anything still moves. Once all of it hangs still the canvas loop goes to sleep.
  // Starts true, so that switching `autoPlay` off lets the last drops land first.
  const [flowing, setFlowing] = useState(true);
  const demo = autoPlay && !used;
  const amount = toNumber(flow, 1, 0.3, 2);

  useEffect(() => () => clearTimeout(lingerRef.current), []);

  // A sleeping canvas draws no frames of its own, so ask for one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the picture shows
  useEffect(() => {
    inputRef.current.refresh?.();
  }, [color, label, pool]);

  /** Pointer and keyboard focus each keep it dripping on their own. */
  const hold = (by: "hovered" | "focused", on: boolean) => {
    if (by === "hovered") clearTimeout(lingerRef.current);
    inputRef.current[by] = on;
    if (!on) return;
    setUsed(true);
    setFlowing(true);
  };

  const trackPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    inputRef.current.x = event.clientX - rect.left;
    inputRef.current.y = event.clientY - rect.top;
  };

  const shared = {
    ref: buttonRef,
    className: "mxac-drip-button",
    onPointerEnter: () => hold("hovered", true),
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "mouse") hold("hovered", false);
      else lingerRef.current = setTimeout(() => hold("hovered", false), TOUCH_LINGER_MS);
    },
    // A mouse click focuses the button too; it should still calm down when the mouse leaves.
    onFocus: (event: FocusEvent) => hold("focused", event.currentTarget.matches(":focus-visible")),
    onBlur: () => hold("focused", false),
    onClick: () => {
      if (!stopped) inputRef.current.burst = PRESS_DROPS * amount;
      setUsed(true);
      setFlowing(true);
      onPress?.();
    },
    children: <span className="mxac-drip-button-label">{label}</span>,
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Button dripping with liquid"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        // Long labels get smaller letters, so the button keeps its shape.
        "--mxac-drip-button-fit": clamp(14 / Math.max(1, label.length), 0.5, 1).toFixed(3),
        "--mxac-drip-button-bg": background,
        "--mxac-drip-button-color": color,
        "--mxac-drip-button-ink":
          textColor ?? `color-mix(in oklab, ${readableOn(color)} 84%, ${color})`,
      }}
    >
      <div
        className="mxac-drip-button-stage mxac-follows-pointer"
        onPointerMove={trackPointer}
        onPointerLeave={() => {
          inputRef.current.x = null;
        }}
      >
        <div className="mxac-drip-button-liquid">
          <CanvasHost
            fill
            decorative
            defaultHeight={360}
            label=""
            setup={setupDrip}
            speed={speed}
            quality={quality}
            paused={stopped || !(demo || flowing)}
            respectReducedMotion={false}
            options={{
              input: inputRef.current,
              button: () => buttonRef.current,
              label,
              color,
              flow: amount,
              pool,
              demo,
              onSettled: () => setFlowing(false),
            }}
          />
        </div>
        {href === undefined ? <button type="button" {...shared} /> : <a href={href} {...shared} />}
      </div>
    </EffectRoot>
  );
}
