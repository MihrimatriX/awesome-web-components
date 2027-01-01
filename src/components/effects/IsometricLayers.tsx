"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import { observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { COS, SIN, styles } from "./IsometricLayersStyles";

export interface IsometricLayerItem {
  label: string;
  icon?: IconName;
  /** Light of this slab, instead of its place in the blend from `color` to `colorAlt`. */
  color?: string;
  /** Turns the slab into a link. */
  href?: string;
}

export interface IsometricLayersProps extends Omit<BaseProps, "defaultValue"> {
  /** `"stack"`: square layers that separate. `"menu"`: long planks with the label on the side. @default "stack" */
  variant?: "stack" | "menu";
  /** The slabs, top to bottom. Each variant has its own default list. */
  items?: readonly IsometricLayerItem[];
  /** Light of the top slab. @default "#ff3b58" */
  color?: string;
  /** Light of the bottom slab; the ones between are blended. @default "#2684ff" */
  colorAlt?: string;
  /** Slide the slabs out one after another until someone picks one. @default true */
  autoPlay?: boolean;
  /** The picked slab, which stays out. `null` for none. Makes the component controlled. */
  value?: number | null;
  /** The slab that is picked at the start. @default null */
  defaultValue?: number | null;
  /** Called when a slab is pressed. Pressing the picked slab again gives `null`. */
  onValueChange?: (value: number | null, item: IsometricLayerItem) => void;
}

const DEFAULT_ITEMS: Record<"stack" | "menu", readonly IsometricLayerItem[]> = {
  stack: [
    { label: "Interface", icon: "palette" },
    { label: "Logic", icon: "code" },
    { label: "Data", icon: "chart" },
    { label: "Network", icon: "globe" },
  ],
  menu: [
    { label: "Home", icon: "home" },
    { label: "Projects", icon: "layers" },
    { label: "Gallery", icon: "image" },
    { label: "Messages", icon: "chat" },
    { label: "Settings", icon: "settings" },
  ],
};

const AUTO_STEP_MS = 1700;

/** Slab sizes in em: width and depth on the floor, its height, and how far it slides out. */
const SLABS = {
  stack: { width: 11, depth: 11, height: 1.75, slide: 4.6 },
  menu: { width: 13.5, depth: 4.2, height: 2.7, slide: 2.6 },
} as const;

/**
 * The scene is turned by rotateX(55deg) rotateZ(-45deg) without perspective, so where a slab
 * lands on screen is plain arithmetic. Each button is a flat element cut to that outline. The
 * button of a slab that is out covers its old place as well as the new one, so a slab cannot
 * slide away from the pointer and start flickering. That shape is simply a longer slab.
 */
function project(width: number, depth: number, height: number) {
  const span = (width + depth) * Math.SQRT1_2;
  const floor = span * COS;
  const side = height * SIN;
  const total = floor + side;
  const left = (width / (width + depth)) * floor;
  const right = floor - left;
  const points: Array<[number, number]> = [
    [0, left],
    [width / (width + depth), 0],
    [1, right],
    [1, right + side],
    [depth / (width + depth), total],
    [0, left + side],
  ];
  const percent = (value: number) => `${(value * 100).toFixed(2)}%`;
  return {
    span,
    floor,
    total,
    outline: `polygon(${points.map(([x, y]) => `${percent(x)} ${percent(y / total)}`).join(", ")})`,
  };
}

/** Isometric slabs with real side faces that slide out of the pile and light up. */
export function IsometricLayers({
  variant = "stack",
  items,
  color = "#ff3b58",
  colorAlt = "#2684ff",
  autoPlay = true,
  value,
  defaultValue = null,
  onValueChange,
  paused,
  respectReducedMotion,
  ...rest
}: IsometricLayersProps) {
  const kind = variant === "menu" ? "menu" : "stack";
  const layers = items ?? DEFAULT_ITEMS[kind];
  const last = Math.max(0, layers.length - 1);
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const sceneRef = useRef<HTMLDivElement>(null);

  const [ownValue, setOwnValue] = useState(defaultValue);
  const picked = value !== undefined ? value : ownValue;
  const [pointed, setPointed] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  // Starts on a slab, so a still component shows the effect too.
  const [auto, setAuto] = useState<number | null>(Math.min(1, last));

  const showing = autoPlay && picked === null;
  const running = showing && !stopped && pointed === null && focused === null;
  const active = pointed ?? focused ?? picked ?? (showing ? auto : null);

  const advance = useLatest(() =>
    setAuto((index) => (index === null ? 0 : index >= last ? null : index + 1)),
  );
  useEffect(() => {
    const scene = sceneRef.current;
    if (!running || !scene) return undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stopVisibility = observeVisibility(scene, (visible) => {
      clearInterval(timer);
      if (visible) timer = setInterval(() => advance.current(), AUTO_STEP_MS);
    });
    return () => {
      clearInterval(timer);
      stopVisibility();
    };
  }, [running, advance]);

  const pick = (index: number) => {
    const next = picked === index ? null : index;
    if (value === undefined) setOwnValue(next);
    onValueChange?.(next, layers[index]!);
  };

  const size = SLABS[kind];
  const shape = project(size.width, size.depth, size.height);
  const outShape = project(size.width + size.slide, size.depth, size.height);
  const tone = (item: IsometricLayerItem, index: number) =>
    item.color ??
    `color-mix(in oklch, ${color} ${Math.round(100 - (index / Math.max(1, last)) * 100)}%, ${colorAlt})`;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={kind === "menu" ? "Isometric menu" : "Isometric layers"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-isometric-layers-w": size.width,
        "--mxac-isometric-layers-d": size.depth,
        "--mxac-isometric-layers-h": size.height,
        "--mxac-isometric-layers-span": shape.span.toFixed(3),
        "--mxac-isometric-layers-floor": shape.floor.toFixed(3),
        "--mxac-isometric-layers-total": shape.total.toFixed(3),
        "--mxac-isometric-layers-outline": shape.outline,
        "--mxac-isometric-layers-slide": size.slide,
        "--mxac-isometric-layers-out-span": outShape.span.toFixed(3),
        "--mxac-isometric-layers-out-total": outShape.total.toFixed(3),
        "--mxac-isometric-layers-out-outline": outShape.outline,
        "--mxac-isometric-layers-last": last,
      }}
    >
      <div className="mxac-isometric-layers" data-variant={kind}>
        <div
          className="mxac-isometric-layers-scene"
          data-open={active !== null}
          ref={sceneRef}
          onPointerLeave={(event) => {
            if (event.pointerType !== "touch") setPointed(null);
          }}
        >
          <div className="mxac-isometric-layers-anchor" aria-hidden="true">
            <div className="mxac-isometric-layers-world">
              <div className="mxac-isometric-layers-ground" />
              <div className="mxac-isometric-layers-shade" />
              {layers.map((item, index) => (
                <div
                  className="mxac-isometric-layers-level"
                  key={index}
                  data-active={active === index}
                  data-above={active !== null && index < active}
                  data-focus={focused === index}
                  style={
                    {
                      "--mxac-isometric-layers-level": last - index,
                      "--mxac-isometric-layers-tone": tone(item, index),
                    } as CSSProperties
                  }
                >
                  <div className="mxac-isometric-layers-pool" />
                  <div className="mxac-isometric-layers-bob">
                    <div className="mxac-isometric-layers-slab">
                      <div className="mxac-isometric-layers-glow" />
                      <div className="mxac-isometric-layers-face mxac-isometric-layers-side" />
                      <div className="mxac-isometric-layers-face mxac-isometric-layers-front">
                        <div className="mxac-isometric-layers-print">
                          {kind === "menu" && item.icon ? <Icon name={item.icon} /> : null}
                          <span className="mxac-isometric-layers-word">{item.label}</span>
                          <span className="mxac-isometric-layers-note">
                            {kind === "menu" ? (
                              <Icon name="arrowRight" strokeWidth={2.2} />
                            ) : (
                              String(index + 1).padStart(2, "0")
                            )}
                          </span>
                        </div>
                      </div>
                      <div className="mxac-isometric-layers-face mxac-isometric-layers-top">
                        {kind === "stack" ? (
                          <div className="mxac-isometric-layers-emblem">
                            {item.icon ? <Icon name={item.icon} strokeWidth={1.3} /> : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <ul className="mxac-isometric-layers-anchor">
            {layers.map((item, index) => {
              const shared = {
                className: "mxac-isometric-layers-hit",
                "aria-label": item.label,
                "data-above": active !== null && index < active,
                "data-active": active === index,
                style: { "--mxac-isometric-layers-level": last - index } as CSSProperties,
                // A finger picks a slab; it does not hover over one.
                onPointerEnter: (event: PointerEvent) => {
                  if (event.pointerType !== "touch") setPointed(index);
                },
                onClick: () => pick(index),
                onFocus: (event: FocusEvent<HTMLElement>) => {
                  if (event.currentTarget.matches(":focus-visible")) setFocused(index);
                },
                onBlur: () => setFocused(null),
              };
              return (
                <li className="mxac-isometric-layers-item" key={index}>
                  {item.href ? (
                    <a
                      {...shared}
                      href={item.href}
                      aria-current={picked === index ? "page" : undefined}
                    >
                      {item.label}
                    </a>
                  ) : (
                    <button {...shared} type="button" aria-pressed={picked === index}>
                      {item.label}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </EffectRoot>
  );
}
