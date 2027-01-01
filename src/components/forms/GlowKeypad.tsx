"use client";

import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { type GlowKeypadIconName, keypadIcon } from "./GlowKeypadIcons";

export type { GlowKeypadIconName } from "./GlowKeypadIcons";

export interface GlowKeypadItem {
  /** Printed on the key and announced by screen readers. */
  label: string;
  /** An icon name, or your own element; an SVG with `width="1em"` and `currentColor` fits best. */
  icon: GlowKeypadIconName | Exclude<ReactNode, string>;
  /** Name used in `value`. Defaults to `label`. */
  id?: string;
  /** Light of this key. */
  color?: string;
  disabled?: boolean;
}

export interface GlowKeypadProps extends Omit<BaseProps, "defaultValue" | "onChange"> {
  /** The keys. */
  items?: readonly GlowKeypadItem[];
  /** Ids of the lit keys. Makes the component controlled. */
  value?: readonly string[];
  /** Ids of the keys that are lit at first. */
  defaultValue?: readonly string[];
  /** Called with the ids of all lit keys after someone presses one. */
  onChange?: (value: string[]) => void;
  /** Light of the keys. @default "#8ff0ff" */
  color?: string;
  /** Print the labels on the keys. Screen readers hear them either way. @default true */
  labels?: boolean;
  /** Surface behind the pad; any CSS background. */
  background?: string;
  /**
   * Press keys by itself until someone uses the pad. Works without `value` only, and does
   * not call `onChange`. @default false
   */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly GlowKeypadItem[] = [
  { label: "Wi-Fi", id: "wifi", icon: "wifi" },
  { label: "Bluetooth", id: "bluetooth", icon: "bluetooth" },
  { label: "Airplane", id: "airplane", icon: "airplane" },
  { label: "Focus", id: "focus", icon: "moon" },
  { label: "Mute", id: "mute", icon: "mute" },
  { label: "Torch", id: "torch", icon: "torch" },
  { label: "Camera", id: "camera", icon: "camera" },
  { label: "Saver", id: "saver", icon: "leaf" },
];
const DEFAULT_ON: readonly string[] = ["wifi", "focus", "torch"];

const itemId = (item: GlowKeypadItem) => item.id ?? item.label;

const styles = {
  id: "glow-keypad",
  css: `
.mxac-root .mxac-glow-keypad {
  --mxac-glow-keypad-cols: var(--mxac-glow-keypad-wide);
  --mxac-glow-keypad-rows: var(--mxac-glow-keypad-wide-rows);
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: grid;
  place-content: safe center;
  overflow: auto;
  scrollbar-width: none;
  background: var(--mxac-glow-keypad-background);
  color: #a3a8b8;
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(9px, min(92cqw / (var(--mxac-glow-keypad-cols) * 5 + 1.4), 90cqh / (var(--mxac-glow-keypad-rows) * 5 + 1.4)), 40px);
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-glow-keypad {
    --mxac-glow-keypad-cols: var(--mxac-glow-keypad-tall);
    --mxac-glow-keypad-rows: var(--mxac-glow-keypad-tall-rows);
  }
}
.mxac-root .mxac-glow-keypad-pad {
  display: flex;
  flex-wrap: wrap;
  /* A short last row sits in the middle. */
  justify-content: center;
  box-sizing: border-box;
  width: calc(var(--mxac-glow-keypad-cols) * 5em + 1.42em);
  padding: 0.7em;
  border-radius: 1.75em;
  background:
    radial-gradient(90% 70% at 30% 0%, rgba(160, 170, 220, 0.2), transparent),
    linear-gradient(180deg, #2c2e3a, #1b1c25 60%, #14151c);
  box-shadow:
    inset 0 0.07em 0.05em rgba(255, 255, 255, 0.35),
    inset 0 -0.14em 0.12em rgba(0, 0, 0, 0.65),
    0 0.12em 0.1em rgba(8, 4, 40, 0.5),
    0 0.7em 0.9em rgba(8, 4, 40, 0.35),
    0 1.7em 2.6em rgba(8, 4, 40, 0.45);
}
.mxac-root .mxac-glow-keypad-key {
  --mxac-glow-keypad-sink: 0em;
  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  width: 5em;
  height: 5em;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1.2em;
  background: none;
  appearance: none;
  color: inherit;
  font: inherit;
  text-align: center;
  cursor: pointer;
  outline: 0 solid transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-glow-keypad-key[aria-pressed="true"] {
  --mxac-glow-keypad-sink: 0.34em;
}
.mxac-root .mxac-glow-keypad-key:active:not(:disabled) {
  --mxac-glow-keypad-sink: 0.5em;
}
.mxac-root .mxac-glow-keypad-key:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
.mxac-root .mxac-glow-keypad-key:focus-visible {
  outline: max(2px, 0.09em) solid #fff;
  outline-offset: -0.1em;
}
/* Light that a lit key throws on the pad around it. */
.mxac-root .mxac-glow-keypad-key::before {
  content: "";
  position: absolute;
  inset: 0.24em;
  border-radius: 1.1em;
  box-shadow: 0 0 0.85em 0.05em var(--mxac-glow-keypad-color);
  opacity: 0;
  transition: opacity 260ms ease-out;
}
.mxac-root .mxac-glow-keypad-key[aria-pressed="true"]::before {
  opacity: 0.5;
}
/* The hole a key sits in, with light leaking out of its gap. */
.mxac-root .mxac-glow-keypad-well {
  position: absolute;
  inset: 0.2em;
  display: block;
  overflow: hidden;
  border-radius: 1.12em;
  background: #07070b;
  box-shadow: 0 0.06em 0.02em rgba(255, 255, 255, 0.13), inset 0 0.2em 0.3em #000;
}
.mxac-root .mxac-glow-keypad-well::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(90% 90% at 50% 62%, var(--mxac-glow-keypad-color) 40%, transparent);
  opacity: 0;
  transition: opacity 260ms ease-out;
}
.mxac-root .mxac-glow-keypad-key[aria-pressed="true"] .mxac-glow-keypad-well::after {
  opacity: 0.72;
}
.mxac-root .mxac-glow-keypad-skirt {
  position: absolute;
  inset: 0.34em 0.34em 0.32em;
  display: block;
  border-radius: 1em;
  background:
    linear-gradient(90deg, rgba(0, 0, 0, 0.55), transparent 14% 86%, rgba(0, 0, 0, 0.55)),
    linear-gradient(180deg, #3a3d4b 78%, #2a2c37 88%, #16171e);
}
.mxac-root .mxac-glow-keypad-cap {
  position: absolute;
  left: 0.34em;
  right: 0.34em;
  top: 0.2em;
  bottom: 0.88em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.22em;
  border-radius: 1em;
  background: linear-gradient(180deg, #474b5b, #343743 45%, #2b2d38);
  box-shadow:
    inset 0 0.08em 0.05em rgba(255, 255, 255, 0.42),
    inset 0.05em 0 0.06em rgba(255, 255, 255, 0.1),
    inset -0.05em 0 0.06em rgba(255, 255, 255, 0.1),
    inset 0 -0.06em 0.06em rgba(0, 0, 0, 0.35),
    0 0.05em 0.1em rgba(0, 0, 0, 0.6);
  transform: translateY(var(--mxac-glow-keypad-sink));
  transition: transform 300ms cubic-bezier(0.25, 1.9, 0.45, 1);
}
.mxac-root .mxac-glow-keypad-key:active:not(:disabled) .mxac-glow-keypad-cap {
  transition: transform 80ms ease-out;
}
/* The dish in the top of the key. It loses the room light as the key goes down. */
.mxac-root .mxac-glow-keypad-cap::before {
  content: "";
  position: absolute;
  inset: 0.24em 0.26em 0.28em;
  border-radius: 0.8em;
  background: linear-gradient(180deg, #2c2e39, #373a47 70%, #434756);
  box-shadow: inset 0 0.07em 0.14em rgba(0, 0, 0, 0.4), 0 0.04em 0 rgba(255, 255, 255, 0.07);
}
.mxac-root .mxac-glow-keypad-cap::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background:
    radial-gradient(62% 56% at 50% 42%, var(--mxac-glow-keypad-color), transparent),
    linear-gradient(rgba(6, 7, 14, 0.9), rgba(6, 7, 14, 0.9));
  opacity: 0;
  transition: opacity 260ms ease-out;
}
.mxac-root .mxac-glow-keypad-key[aria-pressed="true"] .mxac-glow-keypad-cap::after {
  opacity: 0.38;
}
.mxac-root .mxac-glow-keypad-icon {
  position: relative;
  z-index: 1;
  display: block;
  width: 1em;
  height: 1em;
  font-size: 1.74em;
  line-height: 1;
}
.mxac-root .mxac-glow-keypad[data-labels="false"] .mxac-glow-keypad-icon {
  font-size: 2.15em;
}
.mxac-root .mxac-glow-keypad-icon > span {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transition: opacity 200ms ease-out;
}
.mxac-root .mxac-glow-keypad-icon svg {
  display: block;
}
.mxac-root .mxac-glow-keypad-icon > span[data-lit="false"] {
  color: #8d92a3;
  filter: drop-shadow(0 0.04em 0 rgba(0, 0, 0, 0.55));
}
.mxac-root .mxac-glow-keypad-icon > span[data-lit="true"] {
  color: #fff;
  filter: drop-shadow(0 0 0.05em var(--mxac-glow-keypad-color)) drop-shadow(0 0 0.16em var(--mxac-glow-keypad-color)) drop-shadow(0 0 0.42em var(--mxac-glow-keypad-color));
  opacity: 0;
}
.mxac-root .mxac-glow-keypad-key[aria-pressed="true"] .mxac-glow-keypad-icon > span[data-lit="true"] {
  opacity: 1;
  transition: opacity 110ms ease-in 60ms;
}
.mxac-root .mxac-glow-keypad-key[aria-pressed="true"] .mxac-glow-keypad-icon > span[data-lit="false"] {
  opacity: 0;
}
.mxac-root .mxac-glow-keypad-label {
  position: relative;
  z-index: 1;
  display: block;
  box-sizing: border-box;
  max-width: 100%;
  padding: 0 0.1em;
  overflow: hidden;
  font-size: max(11px, 0.62em);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 220ms ease-out;
}
.mxac-root .mxac-glow-keypad-key[aria-pressed="true"] .mxac-glow-keypad-label {
  color: #f2f5ff;
}
@media (hover: hover) {
  .mxac-root .mxac-glow-keypad-key:hover:not(:disabled) .mxac-glow-keypad-label {
    color: #f2f5ff;
  }
  .mxac-root .mxac-glow-keypad-key[aria-pressed="false"]:hover:not(:disabled) .mxac-glow-keypad-icon > span[data-lit="false"] {
    color: #c9cede;
  }
}
`,
};

/** A quick-settings pad of chunky dark keys that sink when pressed and light up from inside. */
export function GlowKeypad({
  items = DEFAULT_ITEMS,
  value,
  defaultValue = items === DEFAULT_ITEMS ? DEFAULT_ON : [],
  onChange,
  color = "#8ff0ff",
  labels = true,
  background = "radial-gradient(120% 110% at 20% 0%, #a99cff, #6f5cf0 48%, #4431b4)",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: GlowKeypadProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const demo = useRef({ turnOff: false, last: 5 });
  const [inner, setInner] = useState<readonly string[]>(defaultValue);
  const [touched, setTouched] = useState(false);
  const current = value ?? inner;

  const toggled = (id: string) =>
    items.map(itemId).filter((each) => current.includes(each) !== (each === id));

  const press = (id: string) => {
    const next = toggled(id);
    setInner(next);
    onChange?.(next);
  };

  useDemoTimer(
    stageRef,
    () => {
      // On, off, on, off around the pad, so it always shows both states.
      const { turnOff, last } = demo.current;
      for (let offset = 2; offset <= items.length + 1; offset += 1) {
        const index = (last + offset) % items.length;
        const item = items[index];
        if (!item || item.disabled || current.includes(itemId(item)) !== turnOff) continue;
        demo.current.last = index;
        setInner(toggled(itemId(item)));
        break;
      }
      demo.current.turnOff = !turnOff;
    },
    {
      playing: autoPlay && value === undefined && !touched && !stopped,
      everyMs: 800,
      firstMs: 1000,
    },
  );

  const count = Math.max(1, items.length);
  const wide = count <= 3 ? count : Math.max(Math.ceil(count / 2), count > 12 ? 7 : 0);
  const tall = count <= 2 ? 1 : count <= 10 ? 2 : 3;
  const stopDemo = () => setTouched(true);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Quick settings"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-glow-keypad-color": color,
        "--mxac-glow-keypad-background": background,
        "--mxac-glow-keypad-wide": wide,
        "--mxac-glow-keypad-wide-rows": Math.ceil(count / wide),
        "--mxac-glow-keypad-tall": tall,
        "--mxac-glow-keypad-tall-rows": Math.ceil(count / tall),
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        className="mxac-glow-keypad"
        ref={stageRef}
        data-labels={labels}
        onPointerEnter={stopDemo}
        onPointerDown={stopDemo}
        onFocus={stopDemo}
      >
        {items.length ? (
          <div className="mxac-glow-keypad-pad">
            {items.map((item, index) => {
              const id = itemId(item);
              const icon = keypadIcon(item.icon);
              return (
                <button
                  type="button"
                  className="mxac-glow-keypad-key"
                  // Two items may share an id
                  key={`${index}-${id}`}
                  aria-pressed={current.includes(id)}
                  aria-label={item.label}
                  disabled={item.disabled}
                  style={
                    item.color
                      ? ({ "--mxac-glow-keypad-color": item.color } as CSSProperties)
                      : undefined
                  }
                  onClick={() => press(id)}
                >
                  <span className="mxac-glow-keypad-well" />
                  <span className="mxac-glow-keypad-skirt" />
                  <span className="mxac-glow-keypad-cap">
                    <span className="mxac-glow-keypad-icon" aria-hidden="true">
                      <span data-lit="false">{icon}</span>
                      <span data-lit="true">{icon}</span>
                    </span>
                    {labels ? <span className="mxac-glow-keypad-label">{item.label}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
