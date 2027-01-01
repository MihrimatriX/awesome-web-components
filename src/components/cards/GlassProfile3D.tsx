"use client";

import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { glassProfile3DStyles } from "./GlassProfile3DStyles";

export interface GlassProfileStat {
  label: string;
  value: string | number;
}

export interface GlassProfile3DProps extends BaseProps {
  /** @default "Mira Solen" */
  name?: string;
  /** Line under the name. @default "Motion Designer" */
  jobTitle?: string;
  /** Picture, drawing or initials inside the round frame. Defaults to an abstract portrait. */
  avatar?: ReactNode;
  /** Up to three numbers; an empty list hides the row. */
  stats?: readonly GlassProfileStat[];
  /** Text on the button; an empty string removes it. @default "Follow" */
  actionLabel?: string;
  /** Text once it is pressed. An empty string makes it a plain button that does not stay pressed. @default "Following" */
  actionActiveLabel?: string;
  /** Called on every press with the new state (always `true` for a plain button). */
  onAction?: (active: boolean) => void;
  /** Four colours of the gradient behind the glass. Bright ones keep the dark text readable. */
  colors?: readonly string[];
  /** Strongest lean towards the pointer in degrees (0–30). @default 18 */
  tilt?: number;
  /** Thickness of the glass (0–2.5). @default 1.6 */
  thickness?: number;
}

const DEFAULT_COLORS = ["#ff9fd2", "#8fd0ff", "#a98bff", "#ffd9a0"] as const;

const DEFAULT_STATS: readonly GlassProfileStat[] = [
  { label: "Projects", value: 128 },
  { label: "Followers", value: "24.6k" },
  { label: "Rating", value: "4.9" },
];

const SLABS = Array.from({ length: 11 }, (_, index) => 1 - index / 11);

/** Where the idle sway starts, so it continues the pose the stylesheet gives the card. */
const START_PHASE = -2.1;
const START = { x: Math.sin(START_PHASE) * 0.9, y: Math.cos(START_PHASE * 1.3) * 0.35 };

function Portrait() {
  const id = `mxac-gp3d${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffb3c7" />
          <stop offset="0.5" stopColor="#b18cff" />
          <stop offset="1" stopColor="#4b58e8" />
        </linearGradient>
        <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffe0c2" />
          <stop offset="1" stopColor="#ff9d8a" />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#5ff0d0" />
          <stop offset="1" stopColor="#1b8fd6" />
        </linearGradient>
        <linearGradient id={`${id}-hair`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#4a2a9c" />
          <stop offset="1" stopColor="#1c1250" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id}-sky)`} d="M0 0h120v120H0z" />
      <circle cx="90" cy="34" r="20" fill="#ffe59a" />
      <path fill="#fff" opacity="0.2" d="M-4 92C20 66 40 78 62 64s36-10 62-26v90H-4z" />
      <path
        fill={`url(#${id}-hair)`}
        d="M33 88c-9-22-5-58 24-64 20-4 34 8 33 27-1 14-2 22 5 33-14 10-46 14-62 4Z"
      />
      <path fill={`url(#${id}-skin)`} d="M51 68h19v24c0 7-19 7-19 0z" />
      <path fill="#c65b72" opacity="0.5" d="M51 74c6 7 13 8 19 3v7c-7 3-14 1-19-4z" />
      <path fill={`url(#${id}-top)`} d="M10 124c1-26 20-36 41-38 4 7 15 7 19 0 22 2 40 13 41 38z" />
      <path
        fill="#fff"
        opacity="0.28"
        d="M10 124c1-26 20-36 41-38 2 4 5 5 9 5.400C42 96 32 106 31 124z"
      />
      <path
        fill={`url(#${id}-skin)`}
        d="M42 49c0-13 8-20 19-20s18 8 18 21c0 15-8 27-18 27S42 64 42 49Z"
      />
      <path
        fill="#f4727e"
        opacity="0.35"
        d="M61 29c11 0 18 8 18 21 0 15-8 27-18 27 7-9 9-33 0-48Z"
      />
      <path
        fill={`url(#${id}-hair)`}
        d="M39 55c-3-20 7-32 23-32 15 0 23 11 20 29-4-7-7-11-10-15-9 8-23 6-33 18Z"
      />
      <circle cx="81" cy="62" r="3" fill="#ffe59a" />
    </svg>
  );
}

/** A thick glass profile card over a bright gradient; it turns to face the pointer. */
export function GlassProfile3D({
  name = "Mira Solen",
  jobTitle = "Motion Designer",
  avatar,
  stats = DEFAULT_STATS,
  actionLabel = "Follow",
  actionActiveLabel = "Following",
  onAction,
  colors = DEFAULT_COLORS,
  tilt = 18,
  thickness = 1.6,
  paused,
  respectReducedMotion,
  ...rest
}: GlassProfile3DProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const sceneRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLSpanElement>(null);
  const rimRef = useRef<HTMLSpanElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const pose = useRef({ ...START, vx: 0, vy: 0, phase: START_PHASE, drawn: "" });
  const [active, setActive] = useState(false);

  const maxTilt = toNumber(tilt, 18, 0, 30);
  const toggles = actionActiveLabel !== "";
  const pressed = toggles && active;

  const draw = () => {
    const p = pose.current;
    const turn = `rotateX(${(-p.y * maxTilt).toFixed(2)}deg) rotateY(${(p.x * maxTilt).toFixed(2)}deg)`;
    if (turn === p.drawn) return;
    p.drawn = turn;
    const card = cardRef.current;
    const back = backRef.current;
    const light = lightRef.current;
    const rim = rimRef.current;
    if (!card || !back || !light || !rim) return;
    card.style.transform = turn;
    back.style.transform = `translate(${(-p.x * 1.1).toFixed(3)}em, ${(-p.y * 1.1).toFixed(3)}em)`;
    const shine = `translate(${(p.x * 9).toFixed(2)}em, ${(p.y * 9 - 3).toFixed(2)}em)`;
    light.style.transform = shine;
    rim.style.transform = shine;
  };

  // A new `tilt` also shows while the card holds still.
  useEffect(draw, [maxTilt]);

  useVisibleLoop(
    sceneRef,
    () => {
      const p = pose.current;
      const target = pointer.current;
      if (!target) p.phase += 0.011;
      const toX = target ? target.x : Math.sin(p.phase) * 0.9;
      const toY = target ? target.y : Math.cos(p.phase * 1.3) * 0.35;
      p.vx = (p.vx + (toX - p.x) * 0.028) * 0.8;
      p.vy = (p.vy + (toY - p.y) * 0.028) * 0.8;
      p.x += p.vx;
      p.y += p.vy;

      draw();
    },
    { moving: !stopped },
  );

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: clamp(((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1),
      y: clamp(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1),
    };
  };
  const release = () => {
    // Let the sway go on from where the pointer left the card.
    if (pointer.current) pose.current.phase = Math.asin(clamp(pose.current.x / 0.9, -1, 1));
    pointer.current = null;
  };

  const color = (index: number) =>
    (colors.length ? colors[index % colors.length] : undefined) ?? DEFAULT_COLORS[index % 4];
  const colorStyle = (index: number) =>
    ({ "--mxac-glass-profile-3d-c": color(index) }) as CSSProperties;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label={`Profile card of ${name}`}
      defaultRole="group"
      styles={glassProfile3DStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-glass-profile-3d-c1": color(0),
        "--mxac-glass-profile-3d-c2": color(1),
        "--mxac-glass-profile-3d-c3": color(2),
        "--mxac-glass-profile-3d-tilt": `${maxTilt}deg`,
        "--mxac-glass-profile-3d-depth": toNumber(thickness, 1.6, 0, 2.5),
      }}
    >
      <div
        className="mxac-glass-profile-3d mxac-follows-pointer"
        onPointerDown={handleMove}
        onPointerMove={handleMove}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        <div aria-hidden="true">
          {[3, 1, 2, 0].map((index) => (
            <div key={index} className="mxac-glass-profile-3d-blob" style={colorStyle(index)} />
          ))}
        </div>
        <div ref={backRef} className="mxac-glass-profile-3d-back" aria-hidden="true">
          {[3, 0, 1].map((index) => (
            <div key={index} className="mxac-glass-profile-3d-ball" style={colorStyle(index)} />
          ))}
        </div>
        <div ref={sceneRef} className="mxac-glass-profile-3d-scene">
          <div ref={cardRef} className="mxac-glass-profile-3d-card">
            <div className="mxac-glass-profile-3d-shadow" />
            {SLABS.map((depth) => (
              <div
                key={depth}
                className="mxac-glass-profile-3d-slab"
                style={{ "--mxac-glass-profile-3d-k": depth } as CSSProperties}
              />
            ))}
            <div className="mxac-glass-profile-3d-pane" />
            <div className="mxac-glass-profile-3d-bevel" />
            <div className="mxac-glass-profile-3d-light">
              <span ref={lightRef} className="mxac-glass-profile-3d-shine" />
            </div>
            <div className="mxac-glass-profile-3d-rim">
              <span ref={rimRef} className="mxac-glass-profile-3d-shine" />
            </div>
            <div
              className="mxac-glass-profile-3d-body"
              data-bare={stats.length === 0 && !actionLabel}
            >
              <div className="mxac-glass-profile-3d-avatar">
                <div className="mxac-glass-profile-3d-face">{avatar ?? <Portrait />}</div>
              </div>
              <div className="mxac-glass-profile-3d-who">
                <span className="mxac-glass-profile-3d-name">{name}</span>
                {jobTitle ? <span className="mxac-glass-profile-3d-job">{jobTitle}</span> : null}
              </div>
              {stats.length > 0 ? (
                <div className="mxac-glass-profile-3d-stats">
                  {stats.slice(0, 3).map((stat, index) => (
                    <div key={index} className="mxac-glass-profile-3d-stat">
                      <span className="mxac-glass-profile-3d-value">{stat.value}</span>
                      <span className="mxac-glass-profile-3d-label">{stat.label}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {actionLabel ? (
                <button
                  type="button"
                  className="mxac-glass-profile-3d-action"
                  aria-pressed={toggles ? pressed : undefined}
                  onClick={() => {
                    setActive(!active);
                    onAction?.(toggles ? !active : true);
                  }}
                >
                  {toggles ? <Icon name={pressed ? "check" : "plus"} strokeWidth={2.4} /> : null}
                  {pressed ? actionActiveLabel : actionLabel}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
