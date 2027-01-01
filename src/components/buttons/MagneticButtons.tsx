"use client";

import { type CSSProperties, type FocusEvent, type PointerEvent, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { type Point, readableOn, toNumber } from "../core/utils";
import {
  closeTo,
  covers,
  type MagneticBody,
  magnetPose,
  measureBodies,
  openFrom,
  settle,
  stepBody,
} from "./MagneticButtonsField";
import { styles } from "./MagneticButtonsStyles";

export interface MagneticButtonsItem {
  /** Text of the button; for a round one the name screen readers announce. */
  label: string;
  /** Icon before the label, or the whole content of a round button. */
  icon?: IconName;
  /** A round button that shows only its icon. Round buttons share a row of their own. */
  round?: boolean;
  /** Colour that flows in from the side the pointer comes from. */
  color?: string;
  /** Text on that colour. Dark or white by default, whichever reads better on a hex `color`. */
  hoverTextColor?: string;
  /** Renders a link instead of a button. */
  href?: string;
}

export interface MagneticButtonsProps extends Omit<BaseProps, "onSelect"> {
  /** The buttons. Pass one item for a single button. */
  items?: readonly MagneticButtonsItem[];
  /** How far a button follows the pointer, from 0 (not at all) to 1. @default 0.42 */
  strength?: number;
  /** Distance at which the pull begins, in button heights (0.2–4). @default 1.1 */
  reach?: number;
  /** Colour of the resting buttons, their rings and threads. @default "#1c1338" */
  color?: string;
  /** Text and icons of a resting button. @default "#ffffff" */
  textColor?: string;
  /** Stage behind the buttons; any CSS background, `"transparent"` too. */
  background?: string;
  /** Show a magnet that pulls the buttons until someone uses them. @default true */
  autoPlay?: boolean;
  /** Called when a button is pressed. */
  onSelect?: (item: MagneticButtonsItem, index: number) => void;
}

const DEFAULT_ITEMS: readonly MagneticButtonsItem[] = [
  { label: "Come closer", color: "#ff5f4a" },
  { label: "Stay a while", color: "#3d9bff" },
  { label: "Like", icon: "heart", round: true, color: "#ff8fc7" },
  { label: "Message", icon: "chat", round: true, color: "#ffc93d" },
  { label: "Call the rocket", icon: "rocket", round: true, color: "#3ddcae" },
];

const DEFAULT_BACKGROUND = "radial-gradient(110% 130% at 50% 0%, #dcd5ff 0%, #c3b6ff 100%)";
const HEIGHT_EM = 3.2;
/** A tap is over at once; its colour stays long enough to be seen. */
const TAP_HOLD_MS = 480;

interface Leaving {
  body: MagneticBody;
  at: Point;
  timer: number;
}

/** Buttons that hang in elastic threads, lean towards a nearby pointer and fill from its side. */
export function MagneticButtons({
  items = DEFAULT_ITEMS,
  strength = 0.42,
  reach = 1.1,
  color = "#1c1338",
  textColor = "#ffffff",
  background = DEFAULT_BACKGROUND,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: MagneticButtonsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const magnetRef = useRef<SVGSVGElement>(null);
  const field = useRef({
    bodies: [] as MagneticBody[],
    pointer: null as Point | null,
    used: false,
    time: 0,
    height: 0,
    leaving: undefined as Leaving | undefined,
  });
  const live = useLatest({
    strength: toNumber(strength, 0.42, 0, 1),
    reach: toNumber(reach, 1.1, 0.2, 4) * HEIGHT_EM,
    autoPlay,
  });

  const entries = items.map((item, index) => ({ item, index }));
  // Widths in em, estimated from the text, so the type is as large as the box allows.
  const widthOf = (item: MagneticButtonsItem) =>
    item.round ? 3.6 : item.label.length * 0.6 + 3.5 + (item.icon ? 2 : 0);
  const rowWidth = (row: typeof entries) =>
    row.reduce((sum, { item }) => sum + widthOf(item) + 2.4, 0);
  const pills = entries.filter(({ item }) => !item.round);
  const rounds = entries.filter(({ item }) => item.round);
  /** Breaks each kind into rows of at most `limit` em. */
  const pack = (limit: number) =>
    [pills, rounds].flatMap((kind) => {
      const packed: (typeof entries)[] = [];
      for (const entry of kind) {
        const last = packed.at(-1);
        if (last && rowWidth([...last, entry]) <= limit) last.push(entry);
        else packed.push([entry]);
      }
      return packed;
    });
  // Of the sensible breaks, the one that leaves the largest type in an ordinary box.
  let rows = pack(Number.POSITIVE_INFINITY);
  let best = 0;
  for (const limit of [Number.POSITIVE_INFINITY, 72, 60, 50, 42, 34, 28, 22]) {
    const tried = pack(limit);
    const size = Math.min(1.6 / Math.max(8, ...tried.map(rowWidth)), 1 / (tried.length * 6 + 3.6));
    if (size > best * 1.05) {
      best = size;
      rows = tried;
    }
  }
  const wide = Math.max(8, ...rows.map(rowWidth));
  const roundRows = rows.filter((row) => row[0]?.item.round);
  const line = entries.length ? rowWidth(entries) : 0;
  const tall = Math.max(
    8,
    ...roundRows.map((row) => row.length * 5.3 - 0.3),
    ...pills.map(({ item }) => widthOf(item) + 1.4),
  );
  const shape = items.map((item) => `${item.label}|${item.icon}|${item.round}`).join("\n");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `shape` stands for the measured content
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const measure = () => {
      field.current.bodies = measureBodies(stage, field.current.bodies);
      field.current.height = stage.offsetHeight;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => {
      observer.disconnect();
      window.clearTimeout(field.current.leaving?.timer);
    };
  }, [shape]);

  const step = () => {
    const now = field.current;
    const { strength: pull, reach: range, autoPlay: playing } = live.current;
    let pointer = now.pointer;
    if (playing && !now.used) {
      now.time += 1;
      const pose = magnetPose(now.bodies, now.time, now.height);
      if (pose) {
        pointer = pose.lift > 0.2 ? null : pose;
        const magnet = magnetRef.current;
        if (magnet) {
          magnet.style.transform = `translate(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px) rotate(${pose.angle.toFixed(1)}deg) scale(${(1 + pose.lift * 0.2).toFixed(3)})`;
        }
      }
    }
    for (const body of now.bodies) {
      stepBody(body, pointer, pull, range);
      if (!playing || now.used || !pointer) continue;
      // The magnet opens the buttons it touches, like a pointer would.
      const inside = covers(body, pointer);
      if (inside === body.held) continue;
      body.held = inside;
      const at = { x: pointer.x - body.cx - body.x, y: pointer.y - body.cy - body.y };
      if (inside) openFrom(body, at);
      else closeTo(body, at);
    }
  };
  useVisibleLoop(stageRef, step, { moving: !stopped, warmup: autoPlay ? 30 : 1 });

  /** The first real pointer or focus sends the magnet away for good. */
  const takeOver = () => {
    const now = field.current;
    if (now.used) return;
    now.used = true;
    magnetRef.current?.setAttribute("data-gone", "");
    for (const body of now.bodies) {
      if (body.held) closeTo(body, { x: body.halfW, y: 0 });
      body.held = false;
      if (stopped) settle(body);
    }
  };

  useEffect(() => {
    if (autoPlay) return;
    magnetRef.current?.setAttribute("data-gone", "");
    for (const body of field.current.bodies) {
      if (body.held) closeTo(body, { x: body.halfW, y: 0 });
      body.held = false;
    }
  }, [autoPlay]);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    takeOver();
    const box = event.currentTarget.getBoundingClientRect();
    const scale = event.currentTarget.offsetWidth / Math.max(1, box.width);
    field.current.pointer = {
      x: (event.clientX - box.left) * scale,
      y: (event.clientY - box.top) * scale,
    };
  };
  const letGo = () => {
    field.current.pointer = null;
  };

  const bodyOf = (button: HTMLElement) =>
    field.current.bodies.find((body) => body.button === button);
  const fromCentre = (button: HTMLElement, x: number, y: number): Point => {
    const box = button.getBoundingClientRect();
    const scale = button.offsetWidth / Math.max(1, box.width);
    return {
      x: (x - box.left - box.width / 2) * scale,
      y: (y - box.top - box.height / 2) * scale,
    };
  };
  const finishLeaving = () => {
    const { leaving } = field.current;
    if (!leaving) return;
    window.clearTimeout(leaving.timer);
    field.current.leaving = undefined;
    closeTo(leaving.body, leaving.at);
  };
  const onEnter = (event: PointerEvent<HTMLElement>) => {
    takeOver();
    finishLeaving();
    const body = bodyOf(event.currentTarget);
    if (body) openFrom(body, fromCentre(event.currentTarget, event.clientX, event.clientY));
  };
  const onLeave = (event: PointerEvent<HTMLElement>) => {
    const body = bodyOf(event.currentTarget);
    if (!body || event.currentTarget.matches(":focus-visible")) return;
    const at = fromCentre(event.currentTarget, event.clientX, event.clientY);
    if (event.pointerType === "mouse") closeTo(body, at);
    else {
      finishLeaving();
      field.current.leaving = {
        body,
        at,
        timer: window.setTimeout(finishLeaving, TAP_HOLD_MS),
      };
    }
  };
  /** With the keyboard the colour comes from the button the focus was on before. */
  const onFocusChange = (event: FocusEvent<HTMLElement>) => {
    const button = event.currentTarget;
    const body = bodyOf(button);
    if (!body) return;
    const other = event.relatedTarget as HTMLElement | null;
    const box = other && stageRef.current?.contains(other) ? other.getBoundingClientRect() : null;
    const at = box
      ? fromCentre(button, box.left + box.width / 2, box.top + box.height / 2)
      : { x: event.type === "focus" ? -body.halfW : body.halfW, y: 0 };
    if (event.type === "blur") {
      if (!button.matches(":hover")) closeTo(body, at);
    } else if (button.matches(":focus-visible")) {
      takeOver();
      openFrom(body, at);
    }
  };

  const renderButton = ({ item, index }: (typeof entries)[number]) => {
    const fill = item.color ?? "#ff5f4a";
    const shared = {
      className: "mxac-magnetic-buttons-body",
      "aria-label": item.round ? item.label : undefined,
      lang: items === DEFAULT_ITEMS ? "en" : undefined,
      onPointerEnter: onEnter,
      onPointerLeave: onLeave,
      onFocus: onFocusChange,
      onBlur: onFocusChange,
      onClick: () => onSelect?.(item, index),
    };
    const face = (
      <span className="mxac-magnetic-buttons-face">
        <span className="mxac-magnetic-buttons-fill" aria-hidden="true" />
        <span className="mxac-magnetic-buttons-label">
          {item.icon || item.round ? <Icon name={item.icon ?? "star"} strokeWidth={2} /> : null}
          {item.round ? null : item.label}
        </span>
      </span>
    );
    return (
      <div
        className="mxac-magnetic-buttons-cell"
        data-magnetic-cell=""
        data-round={item.round ? "" : undefined}
        key={index}
        style={
          {
            "--mxac-magnetic-buttons-fill": fill,
            "--mxac-magnetic-buttons-on-fill": item.hoverTextColor ?? readableOn(fill),
          } as CSSProperties
        }
      >
        <svg className="mxac-magnetic-buttons-threads" aria-hidden="true">
          <path />
        </svg>
        {item.href ? (
          <a {...shared} href={item.href} draggable={false}>
            {face}
          </a>
        ) : (
          <button {...shared} type="button">
            {face}
          </button>
        )}
      </div>
    );
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={items.length > 1 ? "Magnetic buttons" : "Magnetic button"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-magnetic-buttons-ink": color,
        "--mxac-magnetic-buttons-text": textColor,
        "--mxac-magnetic-buttons-background": background,
        "--mxac-magnetic-buttons-wide": wide,
        "--mxac-magnetic-buttons-line": line,
        "--mxac-magnetic-buttons-rows": Math.max(1, rows.length),
        "--mxac-magnetic-buttons-tall": tall,
        "--mxac-magnetic-buttons-tall-rows": Math.max(1, pills.length + roundRows.length),
      }}
    >
      <div
        className="mxac-magnetic-buttons mxac-follows-pointer"
        data-line={line <= 84 ? "" : undefined}
        ref={stageRef}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={letGo}
        onPointerCancel={letGo}
      >
        {rows.map((row) => (
          // The first button names its row.
          <div
            className="mxac-magnetic-buttons-row"
            data-pills={row[0]?.item.round ? undefined : ""}
            key={row[0]?.index}
          >
            {row.map(renderButton)}
          </div>
        ))}
        <svg
          className="mxac-magnetic-buttons-magnet"
          ref={magnetRef}
          viewBox="0 0 60 68"
          aria-hidden="true"
        >
          <g fill="none" strokeWidth="15">
            <path d="M13.5 20V38A16.5 16.5 0 0 0 30 54.5" stroke="#ff4a3d" />
            <path d="M46.5 20V38A16.5 16.5 0 0 1 30 54.5" stroke="#2f7dff" />
            <path d="M13.5 7V20M46.5 7V20" stroke="#fffaf0" />
          </g>
          <path
            d="M6 7H21V38A9 9 0 0 0 39 38V7H54V38A24 24 0 0 1 6 38ZM6 20H21M39 20H54"
            fill="none"
            stroke="var(--mxac-magnetic-buttons-ink)"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </EffectRoot>
  );
}
