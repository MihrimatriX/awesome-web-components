"use client";

import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import { observeResize } from "../core/observe";
import type { BaseProps, InteractiveProps, SpeedProps } from "../core/types";
import { clamp, readableOn, toNumber } from "../core/utils";
import { guessWidth, packBadges, REST, roundLetters, setRound, WIDE } from "./CircleTextLayout";
import { styles } from "./CircleTextStyles";

export interface CircleTextItem {
  /** Set exactly round the badge, short texts more than once. End it with a separator such as "• ". */
  text: string;
  /** A name from the library's icon set, or your own node. */
  icon?: IconName | Exclude<ReactNode, string>;
  /** Colour of the badge. */
  color?: string;
  /** Colour of the letters. Black or white by default, whichever reads better. */
  ink?: string;
  /** Makes the badge a link. */
  href?: string;
  /** Name for screen readers. @default the text without its separators at the end */
  label?: string;
}

export interface CircleTextProps extends Omit<BaseProps, "onSelect">, SpeedProps, InteractiveProps {
  /** The badges, best one to four. They are packed edge to edge like cogs, whatever the box. */
  items?: readonly CircleTextItem[];
  /** Colour of the wall behind the badges. @default "#ffc8dd" */
  background?: string;
  /** How much the letters spread when a badge opens (0–1). @default 1 */
  spread?: number;
  /** Called when a badge is clicked or chosen with the keyboard. */
  onSelect?: (item: CircleTextItem, index: number) => void;
}

const ITEMS: readonly CircleTextItem[] = [
  { text: "SAY HELLO • ", icon: "chat", color: "#ff4322", ink: "#fff3e4" },
  { text: "SCROLL FOR MORE • ", icon: "arrowDown", color: "#2330e0", ink: "#ffd3e6" },
  { text: "MADE BY HAND • WITH LOVE • ", icon: "heart", color: "#ffcb1f", ink: "#24160a" },
];
const COLORS = ["#ff4322", "#2330e0", "#ffcb1f", "#0f8a5f", "#171310"];

/** Steps (60 per second) each badge takes its turn in the automatic demo, and stays open. */
const TURN = 150;
const OPEN = 112;
/** Degrees per step a badge turns by itself. */
const DRIFT = 0.28;
/** Degrees a badge swings round when the demo opens it. */
const SWING = 110;
const IDLE_STEPS = 80;

interface Badge {
  node: HTMLElement;
  ring: HTMLElement;
  hub: HTMLElement;
  angle: number;
  /** Degrees the pointer or a click still owes this badge. */
  owed: number;
  /** The pointer's direction as seen from the badge. */
  bearing: number | null;
  lookX: number;
  lookY: number;
  aimX: number;
  aimY: number;
  x: number;
  y: number;
}

const nameOf = (item: CircleTextItem) =>
  item.label ?? (item.text.replace(/[\s•·*|/–—-]+$/u, "").trim() || "Badge");

/** The letters of one badge, each turned to its exact place on the circle. */
function Ring({ text, spread }: { text: string; spread: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const letters = roundLetters(text);
  const guess = setRound(letters.map(guessWidth));

  const vars = (type: number) => ({
    "--mxac-circle-text-type": `${type.toFixed(4)}em`,
    "--mxac-circle-text-rest": (REST / type).toFixed(3),
    "--mxac-circle-text-wide": ((REST + (WIDE - REST) * spread) / type).toFixed(3),
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has new widths
  useLayoutEffect(() => {
    const ring = ref.current;
    const nodes = [...(ring?.querySelectorAll<HTMLElement>("[data-letter]") ?? [])];
    const size = Number.parseFloat(nodes[0] ? getComputedStyle(nodes[0]).fontSize : "");
    if (!ring || !(size > 0)) return;
    const { type, places } = setRound(nodes.map((node) => node.offsetWidth / size));
    for (const [name, value] of Object.entries(vars(type))) ring.style.setProperty(name, value);
    for (const [index, node] of nodes.entries()) {
      node.style.setProperty("--mxac-circle-text-at", (places[index] ?? 0).toFixed(5));
    }
  }, [text, spread]);

  return (
    <span
      ref={ref}
      className="mxac-circle-text-layer"
      style={vars(guess.type) as CSSProperties}
      aria-hidden="true"
    >
      {letters.map((letter, index) => (
        <span
          className="mxac-circle-text-letter"
          data-letter=""
          key={index}
          style={{ "--mxac-circle-text-at": guess.places[index]?.toFixed(5) } as CSSProperties}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}

/** Round badges whose words run exactly round the rim, turn with the pointer and spread out when touched. */
export function CircleText({
  items = ITEMS,
  background = "#ffc8dd",
  spread = 1,
  interactive = true,
  speed = 1,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: CircleTextProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const speedValue = toNumber(speed, 1, 0, 4);
  const spreadValue = toNumber(spread, 1, 0, 1);
  const count = items.length;
  const stageRef = useRef<HTMLDivElement>(null);
  const patternRef = useRef<SVGPathElement>(null);
  const scene = useRef({
    badges: [] as Badge[],
    size: 1,
    /** Clock of the automatic demo. */
    time: 50,
    /** Steps left before the demo returns; Infinity while a pointer or the focus is here. */
    hold: 0,
    open: 0,
  });

  const open = (index: number) => {
    const state = scene.current;
    if (state.open === index) return;
    state.open = index;
    for (const [at, badge] of state.badges.entries()) {
      badge.node.dataset.open = String(at === index);
    }
  };

  const paint = (badge: Badge) => {
    badge.ring.style.transform = `rotate(${badge.angle.toFixed(2)}deg)`;
    badge.hub.style.transform = `translate3d(${badge.lookX.toFixed(4)}em, ${badge.lookY.toFixed(4)}em, 0)`;
  };

  const step = () => {
    const state = scene.current;
    if (state.hold > 0) {
      state.hold -= 1;
      if (state.hold === 0) state.time = TURN - 20;
    } else {
      state.time += 1;
      const turn = Math.floor(state.time / TURN) % Math.max(1, state.badges.length);
      if (state.time % TURN === 0) {
        const badge = state.badges[turn];
        if (badge) badge.owed += turn % 2 === 0 ? SWING : -SWING;
      }
      open(state.time % TURN < OPEN ? turn : -1);
    }
    for (const [index, badge] of state.badges.entries()) {
      const pay = badge.owed * 0.09;
      badge.owed -= pay;
      // Discs that touch turn against each other, like cogs.
      badge.angle += pay + (index % 2 === 0 ? 1 : -1) * DRIFT * speedValue;
      badge.lookX += (badge.aimX - badge.lookX) * 0.12;
      badge.lookY += (badge.aimY - badge.lookY) * 0.12;
      paint(badge);
    }
  };
  useVisibleLoop(stageRef, step, { moving: !stopped });

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const state = scene.current;
    const nodes = stage.querySelectorAll<HTMLElement>("[data-badge]");
    state.badges = [...nodes].map((node, index) => {
      const before = state.badges[index];
      return {
        node,
        ring: node.querySelector("[data-ring]") as HTMLElement,
        hub: node.querySelector("[data-hub]") as HTMLElement,
        angle: before?.angle ?? 0,
        owed: 0,
        bearing: null,
        lookX: 0,
        lookY: 0,
        aimX: 0,
        aimY: 0,
        x: 0,
        y: 0,
      };
    });
    const place = () => {
      const { size, spots, pattern } = packBadges(stage.clientWidth, stage.clientHeight, count);
      state.size = size;
      patternRef.current?.setAttribute("d", pattern);
      for (const [index, badge] of state.badges.entries()) {
        const spot = spots[index];
        if (!spot) continue;
        badge.x = spot.x;
        badge.y = spot.y;
        badge.node.style.setProperty("--mxac-circle-text-size", `${size.toFixed(1)}px`);
        badge.node.style.setProperty("--mxac-circle-text-x", `${spot.x.toFixed(1)}px`);
        badge.node.style.setProperty("--mxac-circle-text-y", `${spot.y.toFixed(1)}px`);
      }
    };
    place();
    return observeResize(stage, place);
  }, [count]);

  const live = useLatest({ open, paint, still: stopped });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !interactive) return undefined;
    const state = scene.current;

    const follow = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const hit = state.badges.findIndex(
        (badge) => Math.hypot(x - badge.x, y - badge.y) < state.size / 2,
      );
      state.hold = Number.POSITIVE_INFINITY;
      live.current.open(hit);
      if (live.current.still) return;
      for (const badge of state.badges) {
        const dx = x - badge.x;
        const dy = y - badge.y;
        const far = Math.hypot(dx, dy) / state.size;
        const bearing = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (badge.bearing !== null) {
          const turn = ((bearing - badge.bearing + 540) % 360) - 180;
          // Near the centre a tiny movement is a huge angle, so the grip weakens there.
          badge.owed = clamp(badge.owed + turn * Math.min(1, far * 3), -540, 540);
        }
        badge.bearing = bearing;
        const pull = (0.05 * Math.min(1, far * 2.4)) / Math.max(0.001, far);
        badge.aimX = (dx / state.size) * pull;
        badge.aimY = (dy / state.size) * pull;
      }
    };
    const leave = (event?: PointerEvent) => {
      const focused = state.badges.findIndex(({ node }) => node.matches(":focus-visible"));
      if (focused >= 0) {
        state.hold = Number.POSITIVE_INFINITY;
        live.current.open(focused);
      } else if (event?.pointerType === "touch") {
        // A finger leaves the moment it lifts; the tapped badge stays open for a while.
        state.hold = TURN;
      } else {
        state.hold = IDLE_STEPS;
        live.current.open(live.current.still ? 0 : -1);
      }
      for (const badge of state.badges) {
        badge.bearing = null;
        badge.aimX = 0;
        badge.aimY = 0;
      }
    };

    stage.addEventListener("pointermove", follow);
    stage.addEventListener("pointerdown", follow);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointercancel", leave);
    return () => {
      if (state.hold > 0) leave();
      stage.removeEventListener("pointermove", follow);
      stage.removeEventListener("pointerdown", follow);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointercancel", leave);
    };
  }, [live, interactive]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label={items.map(nameOf).join(", ") || "Badges"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ "--mxac-circle-text-paper": background }}
    >
      <div
        ref={stageRef}
        className={`mxac-circle-text${interactive ? " mxac-follows-pointer" : ""}`}
      >
        <svg className="mxac-circle-text-pattern" aria-hidden="true" focusable="false">
          <path ref={patternRef} />
        </svg>
        {items.map((item, index) => {
          const color = item.color ?? COLORS[index % COLORS.length]!;
          const shared = {
            className: "mxac-circle-text-badge",
            "data-badge": "",
            "data-open": index === 0,
            "aria-label": nameOf(item),
            style: {
              "--mxac-circle-text-disc": color,
              "--mxac-circle-text-ink": item.ink ?? readableOn(color),
              // Until the browser has worked out the packing.
              "--mxac-circle-text-size": `min(78cqh, ${(94 / count).toFixed(2)}cqw)`,
              "--mxac-circle-text-x": `${(((index + 0.5) / count) * 100).toFixed(2)}%`,
              "--mxac-circle-text-y": "50%",
            } as CSSProperties,
            onFocus: () => {
              scene.current.hold = Number.POSITIVE_INFINITY;
              open(index);
            },
            onBlur: () => {
              scene.current.hold = IDLE_STEPS;
              open(stopped ? 0 : -1);
            },
            onClick: () => {
              const badge = scene.current.badges[index];
              if (badge && !stopped) badge.owed += index % 2 === 0 ? 300 : -300;
              onSelect?.(item, index);
            },
          };
          const content = (
            <>
              <span className="mxac-circle-text-layer" data-ring="">
                <svg
                  className="mxac-circle-text-rim"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle
                    className="mxac-circle-text-ticks"
                    cx="50"
                    cy="50"
                    r="45.6"
                    pathLength="180"
                    strokeDasharray="0.7 2.3"
                    strokeWidth="2.2"
                  />
                  <circle
                    className="mxac-circle-text-guide"
                    cx="50"
                    cy="50"
                    r="25.5"
                    strokeWidth="0.5"
                  />
                </svg>
                <Ring key={item.text} text={item.text} spread={spreadValue} />
              </span>
              <span className="mxac-circle-text-hub" data-hub="" aria-hidden="true">
                <span className="mxac-circle-text-core">
                  <span className="mxac-circle-text-icon">
                    {typeof item.icon === "string" || item.icon === undefined ? (
                      <Icon name={(item.icon as IconName | undefined) ?? "star"} strokeWidth={2} />
                    ) : (
                      item.icon
                    )}
                  </span>
                </span>
              </span>
            </>
          );
          return item.href ? (
            <a {...shared} href={item.href} key={index}>
              {content}
            </a>
          ) : (
            <button {...shared} type="button" key={index}>
              {content}
            </button>
          );
        })}
      </div>
    </EffectRoot>
  );
}
