"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";
import { spotlightTabsStyles } from "./SpotlightTabsStyles";

export interface SpotlightTabsItem {
  /** Value reported by `onValueChange`, different for every tab. Falls back to `label`. */
  id?: string;
  /** Name of the tab. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Shown below the bar while the tab is open. Without any content the bar stands alone. */
  content?: ReactNode;
}

export interface SpotlightTabsProps extends BaseProps {
  /** The tabs, from left to right. */
  items?: readonly SpotlightTabsItem[];
  /** Id of the open tab when you control it. */
  value?: string;
  /** Id of the tab that is open at first. */
  defaultValue?: string;
  /** Called with the id of the newly opened tab. */
  onValueChange?: (value: string) => void;
  /** Colour of the light. @default "#e9f4ff" */
  color?: string;
  /** Colour of the dark room behind the bar. @default "#0d1d27" */
  background?: string;
  /** Write the tab names under the icons. @default false */
  labels?: boolean;
  /** Step through the tabs until someone points at, touches or focuses them. @default false */
  autoPlay?: boolean;
}

const caption = (title: string, text: string) => (
  <>
    <span className="mxac-spotlight-tabs-title">{title}</span>
    <span className="mxac-spotlight-tabs-text">{text}</span>
  </>
);

const DEFAULT_ITEMS: readonly SpotlightTabsItem[] = [
  { label: "Home", icon: "home", content: caption("Home", "Pick up where you left off.") },
  {
    label: "Search",
    icon: "search",
    content: caption("Search", "Find a track, a room or a friend."),
  },
  {
    label: "Music",
    icon: "music",
    content: caption("Music", "Late set, recorded live last night."),
  },
  {
    label: "Alerts",
    icon: "bell",
    content: caption("Alerts", "Three things happened while you were out."),
  },
  {
    label: "Profile",
    icon: "user",
    content: caption("Profile", "Your shows, your people, your settings."),
  },
];

const AUTO_PLAY_MS = 2400;

/** Dust in the beam: horizontal place (%), size (em), seconds per rise, start offset. */
const MOTES = [
  [34, 0.1, 7, 0.1],
  [46, 0.07, 9, 0.55],
  [57, 0.12, 8, 0.35],
  [66, 0.08, 6.5, 0.8],
  [41, 0.06, 10, 0.25],
  [52, 0.08, 7.5, 0.7],
] as const;

const itemId = (item: SpotlightTabsItem) => item.id ?? item.label;

function renderIcon(icon: SpotlightTabsItem["icon"]) {
  return typeof icon === "string" ? <Icon name={icon} /> : icon;
}

/** A dark glass tab bar with a small lamp that glides to the open tab and swings its cone of light onto the icon. */
export function SpotlightTabs({
  items = DEFAULT_ITEMS,
  value,
  defaultValue,
  onValueChange,
  color = "#e9f4ff",
  background = "#0d1d27",
  labels = false,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: SpotlightTabsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const baseId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [inner, setInner] = useState(defaultValue);
  const [touched, setTouched] = useState(false);

  const current = value ?? inner;
  const index = Math.max(
    0,
    items.findIndex((item) => itemId(item) === current),
  );

  // Two identical keyframes take turns, so every move starts a fresh swing.
  const [move, setMove] = useState({ index, swing: 0, name: "none" });
  if (move.index !== index) {
    setMove({
      index,
      // The cone lags behind the lamp, further on longer trips.
      swing: clamp((index - move.index) * 5 + Math.sign(index - move.index) * 7, -20, 20),
      name: move.name === "a" ? "b" : "a",
    });
  }

  const open = (next: number) => {
    const item = items[next];
    if (!item || next === index) return;
    setInner(itemId(item));
    onValueChange?.(itemId(item));
  };

  const openNext = useLatest(() => open((index + 1) % items.length));
  const playing = autoPlay && !touched && !stopped;
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      if (!stageRef.current?.closest("[data-mxac-offscreen]")) openNext.current();
    }, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [playing, openNext]);

  const handleKeyDown = (event: KeyboardEvent) => {
    const last = items.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    open(next);
    // The bar moves the tab into view itself; the browser must not scroll the box for it.
    tabRefs.current[next]?.focus({ preventScroll: true });
  };

  const stopAutoPlay = () => setTouched(true);
  const hasPanels = items.some((item) => item.content !== undefined);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={320}
      label="Spotlight tabs"
      defaultRole="group"
      styles={spotlightTabsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-spotlight-tabs-color": color,
        "--mxac-spotlight-tabs-background": background,
        "--mxac-spotlight-tabs-count": Math.max(1, items.length),
        "--mxac-spotlight-tabs-index": index,
        "--mxac-spotlight-tabs-swing": move.swing,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        className="mxac-spotlight-tabs"
        data-labels={labels}
        ref={stageRef}
        onPointerEnter={stopAutoPlay}
        onPointerDown={stopAutoPlay}
        onFocus={stopAutoPlay}
      >
        {items.length ? (
          <div className="mxac-spotlight-tabs-bar">
            <div className="mxac-spotlight-tabs-window">
              <div className="mxac-spotlight-tabs-row">
                <div className="mxac-spotlight-tabs-light" aria-hidden="true">
                  <div className="mxac-spotlight-tabs-spill" />
                  <div className="mxac-spotlight-tabs-halo" />
                  <div className="mxac-spotlight-tabs-beam-clip">
                    <div className="mxac-spotlight-tabs-swing" data-swing={move.name}>
                      <div className="mxac-spotlight-tabs-cone" />
                      <div className="mxac-spotlight-tabs-cone" data-core="" />
                      {MOTES.map(([left, size, duration, offset]) => (
                        <span
                          className="mxac-spotlight-tabs-mote"
                          key={left}
                          style={{
                            left: `${left}%`,
                            width: `${size}em`,
                            height: `${size}em`,
                            animationDuration: `${duration}s`,
                            animationDelay: `${-duration * offset}s`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <div
                  className="mxac-spotlight-tabs-list"
                  role="tablist"
                  aria-label="Sections"
                  onKeyDown={handleKeyDown}
                >
                  {items.map((item, itemIndex) => (
                    <button
                      type="button"
                      role="tab"
                      className="mxac-spotlight-tabs-tab"
                      key={`${itemIndex}-${itemId(item)}`}
                      id={`${baseId}-tab-${itemIndex}`}
                      aria-controls={hasPanels ? `${baseId}-panel-${itemIndex}` : undefined}
                      aria-selected={itemIndex === index}
                      aria-label={item.label}
                      tabIndex={itemIndex === index ? 0 : -1}
                      ref={(node) => {
                        tabRefs.current[itemIndex] = node;
                      }}
                      onClick={() => open(itemIndex)}
                    >
                      <span className="mxac-spotlight-tabs-icon" aria-hidden="true">
                        {renderIcon(item.icon)}
                      </span>
                      {labels ? (
                        <span className="mxac-spotlight-tabs-name">{item.label}</span>
                      ) : null}
                    </button>
                  ))}
                </div>
                <div className="mxac-spotlight-tabs-light" aria-hidden="true">
                  <div className="mxac-spotlight-tabs-lens">
                    <div className="mxac-spotlight-tabs-lens-row">
                      {items.map((item, itemIndex) => (
                        <div
                          className="mxac-spotlight-tabs-copy"
                          key={`${itemIndex}-${itemId(item)}`}
                        >
                          {renderIcon(item.icon)}
                          {labels ? (
                            <span className="mxac-spotlight-tabs-name">{item.label}</span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mxac-spotlight-tabs-lamp" />
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {hasPanels ? (
          <div className="mxac-spotlight-tabs-panels">
            {items.map((item, itemIndex) => (
              <div
                className="mxac-spotlight-tabs-panel"
                role="tabpanel"
                key={`${itemIndex}-${itemId(item)}`}
                id={`${baseId}-panel-${itemIndex}`}
                aria-labelledby={`${baseId}-tab-${itemIndex}`}
                data-active={itemIndex === index}
                // biome-ignore lint/a11y/noNoninteractiveTabindex: the panel may scroll, so keys must reach it
                tabIndex={0}
                style={
                  { "--mxac-spotlight-tabs-from": Math.sign(itemIndex - index) } as CSSProperties
                }
              >
                {item.content}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </EffectRoot>
  );
}
