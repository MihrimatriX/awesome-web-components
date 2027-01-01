"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, toInt } from "../core/utils";
import { cardStack3DStyles } from "./CardStack3DStyles";

export interface StackCard {
  title: string;
  /** A short line under the title. About 30 characters fit. */
  text?: string;
  /** A built-in icon name, or an element of your own that is sized in `em`. */
  icon?: IconName | ReactElement;
  /** Colour of the sheet. Cards without one share out the rainbow. */
  color?: string;
}

export interface CardStack3DProps extends Omit<BaseProps, "onSelect"> {
  /** The cards, back to front. Ten to twenty look best. */
  items?: readonly StackCard[];
  /** Index of the raised card, when you control it. */
  value?: number;
  /** Index of the card that is raised first. @default 5 */
  defaultValue?: number;
  /** Called when a pointer, a tap or an arrow key raises another card. */
  onValueChange?: (index: number) => void;
  /** Called when a card is clicked, tapped or chosen with Enter. */
  onSelect?: (item: StackCard, index: number) => void;
  /** Leaf through the stack until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Colour behind the stack. @default "#e9ebf5" */
  background?: string;
}

const DEFAULT_ITEMS: readonly StackCard[] = [
  { title: "Brief", text: "What are we making?", icon: "edit" },
  { title: "Research", text: "Ask, read, listen.", icon: "search" },
  { title: "People", text: "Who is it for?", icon: "user" },
  { title: "Ideas", text: "Forty bad, one good.", icon: "bolt" },
  { title: "Layout", text: "A place for everything.", icon: "layers" },
  { title: "Colour", text: "Pick one loud hue.", icon: "palette" },
  { title: "Photos", text: "Shot in morning light.", icon: "camera" },
  { title: "Words", text: "Cut, then cut again.", icon: "chat" },
  { title: "Sound", text: "Clicks, no fanfare.", icon: "music" },
  { title: "Code", text: "Make it real.", icon: "code" },
  { title: "Details", text: "The last ten percent.", icon: "settings" },
  { title: "Review", text: "Fresh eyes on everything.", icon: "eye" },
  { title: "Launch", text: "Press the big button.", icon: "rocket" },
  { title: "Numbers", text: "Did it work?", icon: "chart" },
  { title: "World", text: "Twelve more languages.", icon: "globe" },
  { title: "Thanks", text: "To everyone who helped.", icon: "heart" },
];

const DEMO_MS = 1500;

/** From red through green and blue to pink, without closing the circle. */
const rainbow = (share: number) => `oklch(0.66 0.2 ${Math.round(20 + share * 320)})`;

/**
 * Where card `index` stands while `active` is raised. The neighbours give up the most room
 * and the far ends none, so the stack keeps its length.
 */
function place(index: number, active: number, count: number) {
  const rest = count > 1 ? index / (count - 1) - 0.5 : 0;
  const far = Math.abs(index - active);
  if (far === 0) return { rest, z: rest, up: 1, far };
  const side = index < active ? active : count - 1 - active;
  const room = Math.min(0.13, 2.4 / Math.max(1, count - 1));
  const push = room * (1 - (far - 1) / (side + 1)) * Math.sign(index - active);
  return { rest, z: rest + push, up: 0.3 * Math.exp(-((far / 2.4) ** 2)), far };
}

/** A long file of translucent colour sheets; one rises out while the others make room in a wave. */
export function CardStack3D({
  items = DEFAULT_ITEMS,
  value,
  defaultValue = 5,
  onValueChange,
  onSelect,
  autoPlay = true,
  background = "#e9ebf5",
  paused,
  respectReducedMotion,
  ...rest
}: CardStack3DProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const sceneRef = useRef<HTMLUListElement>(null);
  const demoStep = useRef(1);
  const [own, setOwn] = useState(defaultValue);
  const [used, setUsed] = useState(false);

  const count = items.length;
  const last = Math.max(0, count - 1);
  const active = toInt(value ?? own, 0, 0, last);
  const colors = items.map((item, index) => item.color ?? rainbow(index / Math.max(1, last)));

  useDemoTimer(
    sceneRef,
    () => {
      if (active >= last) demoStep.current = -1;
      else if (active <= 0) demoStep.current = 1;
      setOwn(clamp(active + demoStep.current, 0, last));
    },
    {
      playing: autoPlay && !used && !stopped && value === undefined && count > 1,
      everyMs: DEMO_MS,
    },
  );

  const raise = (index: number) => {
    setUsed(true);
    if (index === active) return;
    setOwn(index);
    onValueChange?.(index);
  };

  // A finger keeps its first target, so ask the page which card is under it.
  const handlePointer = (event: PointerEvent) => {
    const hit = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>(".mxac-card-stack-3d-hit");
    if (hit && sceneRef.current?.contains(hit)) raise(Number(hit.dataset.index));
  };

  const handleKey = (event: KeyboardEvent) => {
    const next = {
      ArrowRight: active + 1,
      ArrowDown: active + 1,
      ArrowLeft: active - 1,
      ArrowUp: active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = clamp(next, 0, last);
    raise(index);
    sceneRef.current
      ?.querySelectorAll<HTMLElement>(".mxac-card-stack-3d-hit")
      [index]?.focus({ preventScroll: true });
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Stack of cards"
      defaultRole="group"
      styles={cardStack3DStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-card-stack-3d-bg": background,
        "--mxac-card-stack-3d-rainbow": `linear-gradient(180deg, ${[...colors, colors[last] ?? "#fff"].join(", ")})`,
      }}
    >
      <div className="mxac-card-stack-3d mxac-follows-pointer">
        <div className="mxac-card-stack-3d-view">
          <ul
            ref={sceneRef}
            className="mxac-card-stack-3d-scene"
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            onKeyDown={handleKey}
          >
            <li className="mxac-card-stack-3d-floor" role="presentation" />
            {items.map((item, index) => {
              const at = place(index, active, count);
              return (
                <li
                  key={index}
                  className="mxac-card-stack-3d-slot"
                  style={
                    {
                      "--mxac-card-stack-3d-color": colors[index],
                      "--mxac-card-stack-3d-rest": at.rest.toFixed(4),
                      "--mxac-card-stack-3d-z": at.z.toFixed(4),
                      "--mxac-card-stack-3d-up": at.up.toFixed(3),
                      "--mxac-card-stack-3d-far": at.far,
                      "--mxac-card-stack-3d-on": index === active ? 1 : 0,
                    } as CSSProperties
                  }
                >
                  <button
                    type="button"
                    className="mxac-card-stack-3d-hit"
                    data-index={index}
                    tabIndex={index === active ? 0 : -1}
                    aria-current={index === active ? "true" : undefined}
                    aria-label={item.text ? `${item.title}: ${item.text}` : item.title}
                    onFocus={() => {
                      if (index !== active) raise(index);
                    }}
                    onClick={() => {
                      raise(index);
                      onSelect?.(item, index);
                    }}
                  />
                  <span className="mxac-card-stack-3d-card" aria-hidden="true">
                    <span className="mxac-card-stack-3d-side" />
                    <span className="mxac-card-stack-3d-top" />
                    <span className="mxac-card-stack-3d-face">
                      <span className="mxac-card-stack-3d-fill" />
                      <span className="mxac-card-stack-3d-number">{index + 1}</span>
                      <span className="mxac-card-stack-3d-copy">
                        {item.icon === undefined ? null : (
                          <span className="mxac-card-stack-3d-icon">
                            {typeof item.icon === "string" ? (
                              <Icon name={item.icon} strokeWidth={1.7} />
                            ) : (
                              item.icon
                            )}
                          </span>
                        )}
                        <span className="mxac-card-stack-3d-title">{item.title}</span>
                        {item.text ? (
                          <span className="mxac-card-stack-3d-text">{item.text}</span>
                        ) : null}
                      </span>
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </EffectRoot>
  );
}
