"use client";

import {
  type CSSProperties,
  type ReactElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { readableOn } from "../core/utils";
import {
  BAR_HEIGHT,
  barPath,
  barWidth,
  discTransform,
  iconTransform,
  lifted,
  restingMotion,
  stepMotion,
  UNITS_PER_EM,
} from "./MagicNavShape";
import { magicNavStyles } from "./MagicNavStyles";

export interface MagicNavItem {
  /** Value reported by `onValueChange`, different for every item. Falls back to `label`. */
  id?: string;
  /** Short name, shown under the icon while the item is open. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Colour of the disc while this item is open. */
  color?: string;
  /** Turns the item into a link. */
  href?: string;
}

export interface MagicNavProps extends BaseProps {
  /** The items, from left to right. Three to six fit best. */
  items?: readonly MagicNavItem[];
  /** Id of the open item when you control it. */
  value?: string;
  /** Id of the item that is open at first. */
  defaultValue?: string;
  /** Called with the id of the newly opened item. */
  onValueChange?: (value: string) => void;
  /** Colour of the bar. Icons and label turn light or dark to suit it. @default "#1b1830" */
  barColor?: string;
  /** Backdrop: any CSS colour, or `"transparent"` to lay the bar over your own page. By default a pale tint of the open item's colour. */
  background?: string;
  /** Write the open item's name in huge letters behind the bar. @default true */
  headline?: boolean;
  /** Step through the items until someone points at, touches or focuses them. @default false */
  autoPlay?: boolean;
}

const COLORS = ["#f2452a", "#00936f", "#7a4dff", "#f5a800", "#ec2f84", "#1583f0"];

const DEFAULT_ITEMS: readonly MagicNavItem[] = [
  { label: "Home", icon: "home" },
  { label: "Search", icon: "search" },
  { label: "Camera", icon: "camera" },
  { label: "Alerts", icon: "bell" },
  { label: "Profile", icon: "user" },
];

const DEMO_MS = 1800;

/** Rough width of a heavy word in em, so a headline fits without being measured. */
function wordWidth(word: string): number {
  let width = 0;
  for (const letter of word)
    width += /[mwMW]/.test(letter) ? 0.89 : /[fijlrtI1 .]/.test(letter) ? 0.37 : 0.61;
  return Math.max(2.2, width);
}

const itemId = (item: MagicNavItem) => item.id ?? item.label;

/** A tab bar with a liquid notch: a coloured disc carries the open icon out of the bar, leaps to the next item and drops into a fresh hollow. */
export function MagicNav({
  items = DEFAULT_ITEMS,
  value,
  defaultValue,
  onValueChange,
  barColor = "#1b1830",
  background,
  headline = true,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: MagicNavProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const discRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<Array<HTMLElement | null>>([]);

  const [inner, setInner] = useState(defaultValue);
  const [touched, setTouched] = useState(false);
  const count = items.length;
  const current = value ?? inner;
  const index = Math.max(
    0,
    items.findIndex((item) => itemId(item) === current),
  );
  const colorAt = (at: number) => items[at]?.color ?? COLORS[at % COLORS.length]!;
  const color = colorAt(index);

  // What React draws stays at the first place; from then on the loop owns these attributes.
  const [first] = useState(() => restingMotion(index));
  const motion = useRef(first);
  const [sliding, setSliding] = useState(false);

  const draw = useCallback(() => {
    const now = motion.current;
    pathRef.current?.setAttribute("d", barPath(now, count));
    if (discRef.current) discRef.current.style.transform = discTransform(now);
    for (let at = 0; at < count; at++) {
      const tab = tabRefs.current[at];
      if (!tab) continue;
      tab.style.setProperty("--mxac-magic-nav-lift", lifted(now, at).toFixed(3));
      tab.style.setProperty("--mxac-magic-nav-move", iconTransform(now, at));
    }
  }, [count]);

  useLayoutEffect(() => {
    const now = motion.current;
    // Items may have gone from under the disc; then there is nothing left to leap from.
    if (stopped || now.at > count - 0.5) motion.current = restingMotion(index);
    else if (now.at !== index || now.speed !== 0) {
      motion.current = { ...now };
      setSliding(true);
    }
    draw();
  }, [index, stopped, count, draw]);

  // A tab that React has just put in place starts out with the first drawing.
  useLayoutEffect(draw);

  useVisibleLoop(
    stageRef,
    () => {
      if (!sliding) return;
      if (!stepMotion(motion.current, index)) setSliding(false);
      draw();
    },
    { moving: sliding && !stopped },
  );

  const open = (next: number) => {
    const item = items[next];
    if (!item || next === index) return;
    setInner(itemId(item));
    onValueChange?.(itemId(item));
  };

  useDemoTimer(stageRef, () => open((index + 1) % Math.max(1, count)), {
    playing: autoPlay && !touched && !stopped,
    everyMs: DEMO_MS,
    firstMs: 500,
  });

  const width = barWidth(count);
  const stopDemo = () => setTouched(true);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Navigation"
      defaultRole="group"
      styles={magicNavStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-magic-nav-color": color,
        "--mxac-magic-nav-on-color": readableOn(color),
        "--mxac-magic-nav-bar": barColor,
        "--mxac-magic-nav-on-bar": readableOn(barColor),
        "--mxac-magic-nav-wide": width / UNITS_PER_EM,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        className="mxac-magic-nav"
        ref={stageRef}
        data-headline={headline}
        style={background ? { background } : undefined}
        onPointerEnter={stopDemo}
        onPointerDown={stopDemo}
        onFocus={stopDemo}
      >
        {headline ? (
          <div className="mxac-magic-nav-words" aria-hidden="true">
            {items.map((item, at) => (
              <span
                className="mxac-magic-nav-word"
                key={`${at}-${itemId(item)}`}
                data-side={Math.sign(at - index)}
                style={
                  {
                    "--mxac-magic-nav-length": wordWidth(item.label).toFixed(2),
                    "--mxac-magic-nav-own": colorAt(at),
                  } as CSSProperties
                }
              >
                {item.label}
              </span>
            ))}
          </div>
        ) : null}
        {count ? (
          <div className="mxac-magic-nav-bar">
            <svg
              className="mxac-magic-nav-shape"
              viewBox={`0 0 ${width} ${BAR_HEIGHT}`}
              aria-hidden="true"
              focusable="false"
            >
              <path ref={pathRef} d={barPath(first, count)} />
            </svg>
            <span
              className="mxac-magic-nav-disc"
              ref={discRef}
              style={{ transform: discTransform(first) }}
              aria-hidden="true"
            />
            <nav className="mxac-magic-nav-list" aria-label="Main">
              {items.map((item, at) => {
                const shared = {
                  className: "mxac-magic-nav-tab",
                  "aria-current": at === index ? ("page" as const) : undefined,
                  onClick: () => open(at),
                  style: {
                    "--mxac-magic-nav-lift": lifted(first, at),
                    "--mxac-magic-nav-move": iconTransform(first, at),
                  } as CSSProperties,
                  children: (
                    <>
                      <span className="mxac-magic-nav-icon" aria-hidden="true">
                        <span>
                          {typeof item.icon === "string" ? (
                            <Icon name={item.icon} strokeWidth={2} />
                          ) : (
                            item.icon
                          )}
                        </span>
                      </span>
                      <span className="mxac-magic-nav-label">{item.label}</span>
                    </>
                  ),
                };
                const key = `${at}-${itemId(item)}`;
                const keep = (node: HTMLElement | null) => {
                  tabRefs.current[at] = node;
                };
                return item.href ? (
                  <a key={key} ref={keep} href={item.href} {...shared} />
                ) : (
                  <button key={key} ref={keep} type="button" {...shared} />
                );
              })}
            </nav>
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
