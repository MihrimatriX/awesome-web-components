"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import { radialMenuStyles } from "./RadialMenuStyles";

export interface RadialMenuItem {
  /** Written along the rim while the item is lit, and its accessible name. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Glow colour of this item. Wins over `colors`. */
  color?: string;
  /** Makes the item a link; without it the item is a button. */
  href?: string;
}

export interface RadialMenuProps extends Omit<BaseProps, "onSelect"> {
  /** The items, clockwise from the top. Four to ten look best. */
  items?: readonly RadialMenuItem[];
  /** Called when an item is chosen. The menu then closes. */
  onSelect?: (item: RadialMenuItem, index: number) => void;
  /** Whether the menu is open, when you control it. */
  open?: boolean;
  /** Start opened. @default false */
  defaultOpen?: boolean;
  /** Called when the visitor opens or closes the menu. */
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the plus button. @default "Menu" */
  label?: string;
  /** Glow colours, used in turn. */
  colors?: readonly string[];
  /** Backdrop colour. @default "#ffd9c4" */
  background?: string;
  /** How far the items travel round the centre on their way out, in degrees (0-540). @default 230 */
  twist?: number;
  /** Open, light the items in turn and close, until someone uses the menu. @default false */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly RadialMenuItem[] = [
  { label: "Home", icon: "home" },
  { label: "Messages", icon: "mail" },
  { label: "Camera", icon: "camera" },
  { label: "Music", icon: "music" },
  { label: "Favourites", icon: "heart" },
  { label: "Explore", icon: "globe" },
  { label: "Profile", icon: "user" },
  { label: "Settings", icon: "settings" },
];

const DEFAULT_COLORS = [
  "#ec3a5c",
  "#e85d1f",
  "#b97a00",
  "#2f9247",
  "#0b8f95",
  "#2a76e0",
  "#7350e6",
  "#c238b4",
] as const;

const INK = "#2a1426";
const DEMO_MS = 820;
/** Beats of the demo that light an item; the others open and close the menu. */
const DEMO_LIT = 5;
const CHOSEN_MS = 1100;
const GHOSTS = [2, 1] as const;
const RIPPLES = [1.34, 1.78, 2.3] as const;

/** Letters that fit on the half circle a name is written along. */
const RIM_LETTERS = 32;
const onRim = (label: string) =>
  label.length > RIM_LETTERS ? `${label.slice(0, RIM_LETTERS - 1).trimEnd()}…` : label;

/** A plus button that throws a ring of icons out on a spiral; the lit one glows and is named along the rim. */
export function RadialMenu({
  items = DEFAULT_ITEMS,
  onSelect,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  label = "Menu",
  colors = DEFAULT_COLORS,
  background = "#ffd9c4",
  twist = 230,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: RadialMenuProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId().replace(/[^\w-]/g, "");
  const stageRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const focusItem = useRef(-1);
  const beat = useRef(0);
  const [own, setOwn] = useState(defaultOpen);
  // `turn` keeps counting past 360 so the beam always swings the short way round. `last` keeps
  // its colour while it fades out.
  const [light, setLight] = useState({ index: -1, last: 0, turn: 0 });
  const [chosen, setChosen] = useState(-1);
  const [used, setUsed] = useState(false);

  const count = items.length;
  const step = 360 / Math.max(1, count);
  const demo = autoPlay && !used && controlledOpen === undefined;
  const open = demo && stopped ? true : (controlledOpen ?? own);
  const current = demo && stopped ? 0 : light.index;
  const lit = open && current < count ? current : -1;
  const spin = toNumber(twist, 230, 0, 540);
  const colorOf = (index: number) =>
    items[index]?.color ?? colors[index % Math.max(1, colors.length)] ?? DEFAULT_COLORS[0];

  const lightUp = (index: number) =>
    setLight((current) => {
      if (index < 0) return { ...current, index };
      const ahead = (((index * step - current.turn) % 360) + 540) % 360;
      return { index, last: index, turn: current.turn + ahead - 180 };
    });

  useDemoTimer(
    stageRef,
    () => {
      const at = beat.current % (DEMO_LIT + 3);
      beat.current += 1;
      if (at === 0) setOwn(true);
      else if (at <= DEMO_LIT) {
        const round = Math.floor(beat.current / (DEMO_LIT + 3)) * DEMO_LIT;
        lightUp((round + at - 1) % Math.max(1, count));
      } else if (at === DEMO_LIT + 1) {
        setOwn(false);
        lightUp(-1);
      }
    },
    { playing: demo && !stopped, everyMs: DEMO_MS, firstMs: 300 },
  );

  useEffect(() => {
    if (chosen < 0) return undefined;
    const timer = setTimeout(() => setChosen(-1), CHOSEN_MS);
    return () => clearTimeout(timer);
  }, [chosen]);

  // An item can only take the focus once the menu is open.
  useEffect(() => {
    if (!open || focusItem.current < 0) return;
    itemRefs.current[focusItem.current]?.focus({ preventScroll: true });
    focusItem.current = -1;
  }, [open]);

  /** The light goes back to the item the keyboard is on when the pointer leaves another one. */
  const focusedItem = () =>
    itemRefs.current.findIndex((node) => node?.matches(":focus-visible") ?? false);

  /** Ends the demo and keeps the menu as it is at that moment. */
  const takeOver = () => {
    if (!demo) return;
    setOwn(open);
    setUsed(true);
  };

  const change = (next: boolean) => {
    takeOver();
    setOwn(next);
    setChosen(-1);
    lightUp(-1);
    if (next !== open) onOpenChange?.(next);
  };

  const closeToHub = () => {
    hubRef.current?.focus({ preventScroll: true });
    change(false);
  };

  const choose = (item: RadialMenuItem, index: number) => {
    onSelect?.(item, index);
    closeToHub();
    setChosen(index);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      closeToHub();
      return;
    }
    const at = itemRefs.current.indexOf(document.activeElement as HTMLElement | null);
    const last = count - 1;
    const forward = at >= last ? 0 : at + 1;
    const back = at <= 0 ? last : at - 1;
    const targets: Record<string, number> = {
      ArrowRight: forward,
      ArrowDown: forward,
      ArrowLeft: back,
      ArrowUp: back,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined || !count) return;
    event.preventDefault();
    if (open) {
      itemRefs.current[next]?.focus({ preventScroll: true });
    } else {
      focusItem.current = next;
      change(true);
    }
  };

  const handlePointerDown = (event: PointerEvent) => {
    takeOver();
    if (open && !(event.target as Element).closest("button, a")) change(false);
  };

  const armStyle = (index: number, lag: number) =>
    ({
      "--mxac-radial-menu-angle": `${(index * step).toFixed(2)}deg`,
      "--mxac-radial-menu-shut": `${(index * step - spin).toFixed(2)}deg`,
      "--mxac-radial-menu-i": index,
      "--mxac-radial-menu-back": count - 1 - index,
      "--mxac-radial-menu-lag": lag,
      "--mxac-radial-menu-color": colorOf(index),
    }) as CSSProperties;

  // Discs shrink once the ring gets crowded.
  const size = Math.min(0.17, 0.3825 * 2 * Math.sin(Math.PI / Math.max(3, count)) * 0.8);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Radial menu"
      defaultRole="group"
      styles={radialMenuStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-radial-menu-bg": background,
        "--mxac-radial-menu-ratio": size.toFixed(4),
        "--mxac-radial-menu-lit": colorOf(demo && stopped ? 0 : light.last),
        "--mxac-radial-menu-turn": Number(light.turn.toFixed(2)),
        "--mxac-radial-menu-hub": chosen >= 0 ? colorOf(chosen) : INK,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: keys and outside clicks add to the buttons inside */}
      <div
        ref={stageRef}
        className="mxac-radial-menu"
        data-open={open}
        data-lit={lit >= 0}
        data-chosen={chosen >= 0 || undefined}
        onPointerEnter={takeOver}
        onPointerDown={handlePointerDown}
        onFocus={takeOver}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (open && !demo && next && !event.currentTarget.contains(next)) change(false);
        }}
        onKeyDown={handleKeyDown}
      >
        {RIPPLES.map((ripple) => (
          <div
            key={ripple}
            className="mxac-radial-menu-ripple"
            aria-hidden="true"
            style={{ "--mxac-radial-menu-k": ripple } as CSSProperties}
          />
        ))}

        <div className="mxac-radial-menu-dial" aria-hidden="true">
          <div className="mxac-radial-menu-plate" />
          <div className="mxac-radial-menu-beam" />
          {GHOSTS.map((lag) =>
            items.map((item, index) => (
              <div
                key={`${lag}-${index}-${item.label}`}
                className="mxac-radial-menu-arm"
                style={armStyle(index, lag)}
              >
                <div className="mxac-radial-menu-ghost" />
              </div>
            )),
          )}
        </div>

        <div
          id={`${id}-menu`}
          className="mxac-radial-menu-dial"
          role="menu"
          aria-label={label}
          inert={!open}
        >
          {items.map((item, index) => {
            const shared = {
              className: "mxac-radial-menu-item",
              role: "menuitem",
              tabIndex: -1,
              "aria-label": item.label,
              ref: (node: HTMLElement | null) => {
                itemRefs.current[index] = node;
              },
              onPointerEnter: () => lightUp(index),
              onPointerLeave: () => lightUp(focusedItem()),
              onFocus: () => lightUp(index),
              onBlur: () => lightUp(-1),
              onClick: () => choose(item, index),
              children: (
                <span className="mxac-radial-menu-disc">
                  {typeof item.icon === "string" ? <Icon name={item.icon} /> : item.icon}
                </span>
              ),
            };
            return (
              <div
                key={`${index}-${item.label}`}
                className="mxac-radial-menu-arm"
                role="none"
                data-lit={lit === index || undefined}
                style={armStyle(index, 0)}
              >
                {item.href ? (
                  <a {...shared} href={item.href} draggable={false} />
                ) : (
                  <button {...shared} type="button" />
                )}
              </div>
            );
          })}
        </div>

        <div className="mxac-radial-menu-dial" aria-hidden="true">
          <svg className="mxac-radial-menu-names" viewBox="-50 -50 100 100" aria-hidden="true">
            <path id={`${id}-top`} d="M-54.6 0A54.6 54.6 0 0 1 54.6 0" />
            <path id={`${id}-bottom`} d="M-59 0A59 59 0 0 0 59 0" />
            {items.map((item, index) => {
              const angle = index * step;
              // Names on the lower half run the other way, so none stands on its head.
              const below = angle > 91 && angle < 269;
              return (
                <g
                  key={`${index}-${item.label}`}
                  data-lit={lit === index || undefined}
                  style={
                    {
                      "--mxac-radial-menu-at": (below ? angle - 180 : angle).toFixed(2),
                    } as CSSProperties
                  }
                >
                  <text>
                    <textPath href={`#${id}-${below ? "bottom" : "top"}`} startOffset="50%">
                      {onRim(item.label)}
                    </textPath>
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <button
          ref={hubRef}
          type="button"
          className="mxac-radial-menu-hub"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={`${id}-menu`}
          onClick={(event) => {
            // A click without a pointer comes from the keyboard, which goes on to the items.
            focusItem.current = !open && event.detail === 0 ? 0 : -1;
            change(!open);
          }}
        >
          <span className="mxac-radial-menu-pulse" />
          <span className="mxac-radial-menu-sign">
            <Icon name="plus" strokeWidth={2.2} />
          </span>
          <span className="mxac-radial-menu-sign mxac-radial-menu-chosen">
            {chosen >= 0 &&
              (typeof items[chosen]?.icon === "string" ? (
                <Icon name={items[chosen].icon as IconName} />
              ) : (
                items[chosen]?.icon
              ))}
          </span>
        </button>
      </div>
    </EffectRoot>
  );
}
