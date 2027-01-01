"use client";

import { type CSSProperties, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { realisticSwitchStyles } from "./RealisticSwitchStyles";

export interface RealisticSwitchItem {
  /** Printed under the switch and announced by screen readers. */
  label: string;
  /** Name used in `value`. Defaults to `label`. */
  id?: string;
  /** Colour of this switch's lamp while it is on. */
  color?: string;
  disabled?: boolean;
}

export interface RealisticSwitchProps extends Omit<BaseProps, "defaultValue"> {
  /** The switches, from left to right. */
  items?: readonly RealisticSwitchItem[];
  /** Ids of the switches that are on. Makes the component controlled. */
  value?: readonly string[];
  /** Ids of the switches that are on at first. */
  defaultValue?: readonly string[];
  /** Called with the ids that are on after someone flips a switch. */
  onValueChange?: (value: string[]) => void;
  /** Lamp colour of a switch that is on. @default "#3dff74" */
  color?: string;
  /** Colour of the ring that glows while a switch is off. @default "#ff3a2e" */
  offColor?: string;
  /** Surface behind the panel; any CSS background. */
  background?: string;
  /**
   * Flip switches by themselves until someone uses them. Works without `value` only, and
   * does not call `onValueChange`. @default false
   */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly RealisticSwitchItem[] = [
  { label: "Power", id: "power" },
  { label: "Lights", id: "lights" },
  { label: "Pump", id: "pump" },
  { label: "Heater", id: "heater", color: "#ffb02e" },
];
const DEFAULT_ON: readonly string[] = ["power", "heater"];

const itemId = (item: RealisticSwitchItem) => item.id ?? item.label;

const SCREWS: readonly CSSProperties[] = [
  { left: "0.45em", top: "0.45em" },
  { right: "0.45em", top: "0.45em" },
  { left: "0.45em", bottom: "0.45em" },
  { right: "0.45em", bottom: "0.45em" },
];
const SCREW_ANGLES = [34, -58, 112, 8];

/** A panel of black rocker switches that tip in 3D and light a lamp at the pressed end. */
export function RealisticSwitch({
  items = DEFAULT_ITEMS,
  value,
  defaultValue = items === DEFAULT_ITEMS ? DEFAULT_ON : [],
  onValueChange,
  color = "#3dff74",
  offColor = "#ff3a2e",
  background = "radial-gradient(90% 90% at 50% 20%, #3a3c42, #17181b 70%, #0e0f11)",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: RealisticSwitchProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const demo = useRef({ turnOff: false, last: 0 });
  const [inner, setInner] = useState<readonly string[]>(defaultValue);
  const [touched, setTouched] = useState(false);
  const current = value ?? inner;

  const flipped = (id: string) =>
    items.map(itemId).filter((each) => current.includes(each) !== (each === id));

  const flip = (id: string) => {
    const next = flipped(id);
    setInner(next);
    onValueChange?.(next);
  };

  useDemoTimer(
    stageRef,
    () => {
      // On, off, on, off around the panel, so it always shows both states.
      const { turnOff, last } = demo.current;
      for (let offset = 1; offset <= items.length; offset += 1) {
        const index = (last + offset) % items.length;
        const item = items[index];
        if (!item || item.disabled || current.includes(itemId(item)) !== turnOff) continue;
        demo.current.last = index;
        setInner(flipped(itemId(item)));
        break;
      }
      demo.current.turnOff = !turnOff;
    },
    {
      playing: autoPlay && value === undefined && !touched && !stopped,
      everyMs: 1300,
      firstMs: 1000,
    },
  );

  const count = Math.max(1, items.length);
  const wide = count <= 6 ? count : Math.ceil(count / 2);
  const tall = count <= 3 ? count : Math.ceil(Math.sqrt(count));
  const stopDemo = () => setTouched(true);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Rocker switches"
      defaultRole="group"
      styles={realisticSwitchStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-realistic-switch-on": color,
        "--mxac-realistic-switch-off": offColor,
        "--mxac-realistic-switch-background": background,
        "--mxac-realistic-switch-wide": wide,
        "--mxac-realistic-switch-wide-rows": Math.ceil(count / wide),
        "--mxac-realistic-switch-tall": tall,
        "--mxac-realistic-switch-tall-rows": Math.ceil(count / tall),
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        className="mxac-realistic-switch"
        ref={stageRef}
        onPointerEnter={stopDemo}
        onPointerDown={stopDemo}
        onFocus={stopDemo}
      >
        {items.length ? (
          <div className="mxac-realistic-switch-panel">
            {SCREWS.map((place, index) => (
              <span
                className="mxac-realistic-switch-screw"
                key={SCREW_ANGLES[index]}
                aria-hidden="true"
                style={
                  {
                    ...place,
                    "--mxac-realistic-switch-slot": `${SCREW_ANGLES[index]}deg`,
                  } as CSSProperties
                }
              />
            ))}
            {items.map((item, index) => {
              const id = itemId(item);
              return (
                <button
                  type="button"
                  role="switch"
                  className="mxac-realistic-switch-item"
                  // Two items may share an id
                  key={`${index}-${id}`}
                  aria-checked={current.includes(id)}
                  disabled={item.disabled}
                  style={
                    item.color
                      ? ({ "--mxac-realistic-switch-on": item.color } as CSSProperties)
                      : undefined
                  }
                  onClick={() => flip(id)}
                >
                  <span className="mxac-realistic-switch-scene" aria-hidden="true">
                    <span className="mxac-realistic-switch-unit">
                      <span className="mxac-realistic-switch-spill" data-for="on" />
                      <span className="mxac-realistic-switch-spill" data-for="off" />
                      <span className="mxac-realistic-switch-bezel" />
                      <span className="mxac-realistic-switch-shadow" />
                      <span className="mxac-realistic-switch-rocker">
                        <span className="mxac-realistic-switch-face" data-end="top">
                          <span className="mxac-realistic-switch-light" />
                          <span className="mxac-realistic-switch-sheen" />
                          <span className="mxac-realistic-switch-halo" data-for="on" />
                          <span className="mxac-realistic-switch-lamp" data-for="on" />
                        </span>
                        <span className="mxac-realistic-switch-face" data-end="bottom">
                          <span className="mxac-realistic-switch-light" />
                          <span className="mxac-realistic-switch-sheen" />
                          <span className="mxac-realistic-switch-halo" data-for="off" />
                          <span className="mxac-realistic-switch-lamp" data-for="off" />
                          <span className="mxac-realistic-switch-wall" />
                        </span>
                      </span>
                    </span>
                  </span>
                  <span className="mxac-realistic-switch-label">{item.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
