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
import { SIDEBAR_TABS_ITEMS } from "./SidebarTabsDemo";
import { STRIP_HALF, STRIP_PATH, sidebarTabsStyles } from "./SidebarTabsStyles";

export interface SidebarTabsItem {
  /** Value reported by `onValueChange`, different for every tab. Falls back to `label`. */
  id?: string;
  /** Name of the tab, read by screen readers and shown in the hover chip and the panel. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Panel heading. */
  title?: string;
  /** Panel paragraph. */
  text?: string;
  /** Anything else for the panel, below the heading and paragraph. */
  content?: ReactNode;
}

export interface SidebarTabsProps extends BaseProps {
  /** The tabs, from top to bottom. */
  items?: readonly SidebarTabsItem[];
  /** Id of the open tab when you control it. */
  value?: string;
  /** Id of the tab that is open at first. */
  defaultValue?: string;
  /** Called with the id of the newly opened tab. */
  onValueChange?: (value: string) => void;
  /** Bar colour, also used for accents. @default "#1f7bff" */
  color?: string;
  /** Colour of the gliding disc and the panel. @default "#ffffff" */
  surface?: string;
  /** Panel text colour. @default "#12263a" */
  textColor?: string;
  /** Colour behind the bar and the panel. @default "#14303f" */
  background?: string;
  /** Which side of the panel the bar stands on. @default "left" */
  side?: "left" | "right";
  /** Step through the tabs until someone points at, touches or focuses them. @default false */
  autoPlay?: boolean;
}

const AUTO_PLAY_MS = 2600;

const itemId = (item: SidebarTabsItem) => item.id ?? item.label;

function renderIcon(icon: SidebarTabsItem["icon"]) {
  return typeof icon === "string" ? <Icon name={icon} /> : icon;
}

/** A pill-shaped sidebar whose white disc bites into the bar with outward curves as it glides to the open tab. */
export function SidebarTabs({
  items = SIDEBAR_TABS_ITEMS,
  value,
  defaultValue,
  onValueChange,
  color = "#1f7bff",
  surface = "#ffffff",
  textColor = "#12263a",
  background = "#14303f",
  side = "left",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: SidebarTabsProps) {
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
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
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

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Sidebar tabs"
      defaultRole="group"
      styles={sidebarTabsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-sidebar-tabs-color": color,
        "--mxac-sidebar-tabs-surface": surface,
        "--mxac-sidebar-tabs-text": textColor,
        "--mxac-sidebar-tabs-background": background,
        "--mxac-sidebar-tabs-count": Math.max(1, items.length),
        "--mxac-sidebar-tabs-index": index,
        "--mxac-sidebar-tabs-dir": side === "right" ? -1 : 1,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        className="mxac-sidebar-tabs"
        data-side={side}
        ref={stageRef}
        onPointerEnter={stopAutoPlay}
        onPointerDown={stopAutoPlay}
        onFocus={stopAutoPlay}
      >
        {items.length ? (
          <>
            <div className="mxac-sidebar-tabs-bar">
              <div className="mxac-sidebar-tabs-clip" aria-hidden="true">
                <svg
                  className="mxac-sidebar-tabs-strip"
                  viewBox={`0 ${-STRIP_HALF} 3.9 ${STRIP_HALF * 2}`}
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d={STRIP_PATH} />
                </svg>
              </div>
              <div className="mxac-sidebar-tabs-window">
                <div
                  className="mxac-sidebar-tabs-list"
                  role="tablist"
                  aria-orientation="vertical"
                  aria-label="Sections"
                  onKeyDown={handleKeyDown}
                >
                  {items.map((item, itemIndex) => (
                    <button
                      type="button"
                      role="tab"
                      className="mxac-sidebar-tabs-tab"
                      key={`${itemIndex}-${itemId(item)}`}
                      id={`${baseId}-tab-${itemIndex}`}
                      aria-controls={`${baseId}-panel-${itemIndex}`}
                      aria-selected={itemIndex === index}
                      aria-label={item.label}
                      tabIndex={itemIndex === index ? 0 : -1}
                      ref={(node) => {
                        tabRefs.current[itemIndex] = node;
                      }}
                      onClick={() => open(itemIndex)}
                    >
                      <span className="mxac-sidebar-tabs-icon" aria-hidden="true">
                        {renderIcon(item.icon)}
                      </span>
                      <span className="mxac-sidebar-tabs-chip" aria-hidden="true">
                        {item.label}
                      </span>
                    </button>
                  ))}
                  <div className="mxac-sidebar-tabs-disc" aria-hidden="true">
                    <div className="mxac-sidebar-tabs-lens">
                      <div className="mxac-sidebar-tabs-lens-column">
                        {items.map((item, itemIndex) => (
                          <div
                            className="mxac-sidebar-tabs-lens-icon"
                            key={`${itemIndex}-${itemId(item)}`}
                          >
                            {renderIcon(item.icon)}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mxac-sidebar-tabs-panels">
              {items.map((item, itemIndex) => (
                <div
                  className="mxac-sidebar-tabs-panel"
                  role="tabpanel"
                  key={`${itemIndex}-${itemId(item)}`}
                  id={`${baseId}-panel-${itemIndex}`}
                  aria-labelledby={`${baseId}-tab-${itemIndex}`}
                  data-active={itemIndex === index}
                  // biome-ignore lint/a11y/noNoninteractiveTabindex: the panel may scroll, so keys must reach it
                  tabIndex={0}
                  style={
                    { "--mxac-sidebar-tabs-from": Math.sign(itemIndex - index) } as CSSProperties
                  }
                >
                  <div className="mxac-sidebar-tabs-label">{item.label}</div>
                  {item.title ? <div className="mxac-sidebar-tabs-title">{item.title}</div> : null}
                  {item.text ? <div className="mxac-sidebar-tabs-text">{item.text}</div> : null}
                  {item.content ? (
                    <div className="mxac-sidebar-tabs-content">{item.content}</div>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </EffectRoot>
  );
}
