"use client";

import { type CSSProperties, type KeyboardEvent, type ReactElement, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, readableOn } from "../core/utils";
import { floatingMenuStyles } from "./FloatingMenuStyles";

export interface FloatingMenuItem {
  /** Value reported by the callbacks, different for every item of a pill. Falls back to `label`. */
  id?: string;
  /** Short name, shown when the capsule opens. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Colour of the capsule. */
  color?: string;
  /** Turns the item into a link. */
  href?: string;
}

export interface FloatingMenuPill {
  /** Names the pill for screen readers. */
  label: string;
  /** Its items, from top to bottom. */
  items: readonly FloatingMenuItem[];
}

export interface FloatingMenuProps extends Omit<BaseProps, "onSelect"> {
  /** The pills, from left to right. One is fine too. */
  pills?: readonly FloatingMenuPill[];
  /** Id of the chosen item of every pill, in the order of `pills`, when you control them. */
  value?: readonly string[];
  /** Ids of the items chosen at first. By default the first one of every pill. */
  defaultValue?: readonly string[];
  /** Called with the chosen ids of all pills after one of them changed. */
  onValueChange?: (value: string[]) => void;
  /** Called with the item that was pressed and the place of its pill, starting at 0. */
  onSelect?: (item: FloatingMenuItem, pill: number) => void;
  /** The side the capsules open to. @default "right" */
  side?: "left" | "right";
  /** Any CSS background, or `"transparent"` to float the pills over your own page. By default a soft pastel sky. */
  background?: string;
  /** Change the chosen items in turn until someone points at, touches or focuses a pill. @default false */
  autoPlay?: boolean;
}

const COLORS = ["#f2452a", "#1583f0", "#e8318a", "#079467", "#7a4dff"];

const DEFAULT_PILLS: readonly FloatingMenuPill[] = [
  {
    label: "Places",
    items: [
      { label: "Home", icon: "home", color: "#f2452a" },
      { label: "Search", icon: "search", color: "#1583f0" },
      { label: "Saved", icon: "heart", color: "#e8318a" },
      { label: "Inbox", icon: "mail", color: "#079467" },
      { label: "Profile", icon: "user", color: "#7a4dff" },
    ],
  },
  {
    label: "Tools",
    items: [
      { label: "Draw", icon: "edit", color: "#7a4dff" },
      { label: "Colours", icon: "palette", color: "#e8318a" },
      { label: "Layers", icon: "layers", color: "#079467" },
      { label: "Camera", icon: "camera", color: "#1583f0" },
      { label: "Photos", icon: "image", color: "#f2452a" },
    ],
  },
  {
    label: "Scenes",
    items: [
      { label: "Day", icon: "sun", color: "#ffb000" },
      { label: "Night", icon: "moon", color: "#3f4bd8" },
      { label: "Music", icon: "music", color: "#e8318a" },
      { label: "Energy", icon: "bolt", color: "#f2452a" },
      { label: "Garden", icon: "leaf", color: "#079467" },
    ],
  },
];
/** Chosen on different heights, so the sample makes a lively picture. */
const DEFAULT_CHOICE = ["Search", "Layers", "Day"];

const DEMO_MS = 1050;

const itemId = (item: FloatingMenuItem) => item.id ?? item.label;

/** Slim white pills of icons that hover over a pastel sky. The icon you reach for opens sideways into a coloured capsule with its name while its neighbours make room. */
export function FloatingMenu({
  pills = DEFAULT_PILLS,
  value,
  defaultValue,
  onValueChange,
  onSelect,
  side = "right",
  background,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: FloatingMenuProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState<readonly string[]>(
    () => defaultValue ?? (pills === DEFAULT_PILLS ? DEFAULT_CHOICE : []),
  );
  const [reached, setReached] = useState<{ pill: number; at: number }>();
  const [touched, setTouched] = useState(false);

  const chosen = pills.map((pill, index) => {
    const id = (value ?? inner)[index];
    return Math.max(
      0,
      pill.items.findIndex((item) => itemId(item) === id),
    );
  });

  const choose = (pill: number, at: number) => {
    if (chosen[pill] === at) return;
    const next = pills.map(({ items }, index) => {
      const item = items[index === pill ? at : chosen[index]!];
      return item ? itemId(item) : "";
    });
    setInner(next);
    onValueChange?.(next);
  };

  const turn = useRef(0);
  useDemoTimer(
    stageRef,
    () => {
      const pill = turn.current % Math.max(1, pills.length);
      turn.current += 1;
      const length = pills[pill]?.items.length ?? 0;
      if (length > 1) choose(pill, (chosen[pill]! + (length > 3 ? 2 : 1)) % length);
    },
    { playing: autoPlay && !touched && !stopped, everyMs: DEMO_MS, firstMs: 900 },
  );

  const reach = (pill: number, at: number) => {
    setTouched(true);
    setReached({ pill, at });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button, a"));
    const last = buttons.length - 1;
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const targets: Record<string, number> = {
      ArrowDown: at === last ? 0 : at + 1,
      ArrowUp: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[next]?.focus();
  };

  const count = Math.max(1, pills.length);
  const rows = count > 1 ? 2 : 1;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Floating menus"
      defaultRole="group"
      styles={floatingMenuStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-floating-menu-columns": count,
        "--mxac-floating-menu-tall-columns": Math.ceil(count / rows),
        "--mxac-floating-menu-tall-rows": rows,
        "--mxac-floating-menu-items": Math.max(1, ...pills.map((pill) => pill.items.length)),
        "--mxac-floating-menu-way": side === "left" ? -1 : 1,
      }}
    >
      <div
        className="mxac-floating-menu"
        data-side={side}
        ref={stageRef}
        style={background ? { background } : undefined}
      >
        <div className="mxac-floating-menu-row">
          {pills.map((pill, index) => {
            if (!pill.items.length) return null;
            const choice = chosen[index]!;
            const openAt = reached?.pill === index && pill.items[reached.at] ? reached.at : choice;
            const colorAt = (at: number) => pill.items[at]?.color ?? COLORS[at % COLORS.length]!;
            return (
              <div
                className="mxac-floating-menu-column"
                key={`${index}-${pill.label}`}
                style={
                  {
                    "--mxac-floating-menu-open": openAt,
                    "--mxac-floating-menu-phase": `${-2.3 * index}s`,
                    "--mxac-floating-menu-glow": colorAt(openAt),
                    zIndex: reached?.pill === index ? 2 : 1,
                  } as CSSProperties
                }
              >
                <span className="mxac-floating-menu-glow" aria-hidden="true" />
                <div
                  className="mxac-floating-menu-pill"
                  role="toolbar"
                  aria-orientation="vertical"
                  aria-label={pill.label}
                  onKeyDown={handleKeyDown}
                  onPointerLeave={(event) => {
                    if (event.pointerType !== "touch") setReached(undefined);
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setReached(undefined);
                  }}
                >
                  {pill.items.map((item, at) => {
                    const color = colorAt(at);
                    const away = at - openAt;
                    const shared = {
                      className: "mxac-floating-menu-item",
                      "data-open": at === openAt,
                      "data-chosen": at === choice,
                      "aria-current": at === choice ? ("true" as const) : undefined,
                      tabIndex: at === openAt ? 0 : -1,
                      style: {
                        "--mxac-floating-menu-color": color,
                        "--mxac-floating-menu-on": readableOn(color),
                        // Neighbours give way, those further off less and less.
                        "--mxac-floating-menu-shift":
                          Math.sign(away) * clamp(1.25 - Math.abs(away) * 0.3, 0, 1),
                        "--mxac-floating-menu-near": clamp(1 - Math.abs(away) / 3, 0, 1),
                      } as CSSProperties,
                      onPointerEnter: (event: { pointerType: string }) => {
                        if (event.pointerType !== "touch") reach(index, at);
                      },
                      onFocus: () => reach(index, at),
                      onClick: () => {
                        reach(index, at);
                        choose(index, at);
                        onSelect?.(item, index);
                      },
                      children: (
                        <>
                          <span className="mxac-floating-menu-shade">
                            <span className="mxac-floating-menu-capsule">
                              <span className="mxac-floating-menu-label">{item.label}</span>
                            </span>
                          </span>
                          <span className="mxac-floating-menu-icon" aria-hidden="true">
                            <span>
                              {typeof item.icon === "string" ? (
                                <Icon name={item.icon} strokeWidth={2} />
                              ) : (
                                item.icon
                              )}
                            </span>
                          </span>
                        </>
                      ),
                    };
                    const key = `${at}-${itemId(item)}`;
                    return item.href ? (
                      <a key={key} href={item.href} {...shared} />
                    ) : (
                      <button key={key} type="button" {...shared} />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </EffectRoot>
  );
}
