"use client";

import { type CSSProperties, useEffect, useId, useLayoutEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { type ScrollProgressProps, smooth, useScrollProgress } from "../core/scroll";
import type { BaseProps } from "../core/types";
import { clamp, toNumber } from "../core/utils";
import { coastMap } from "./ScrollFlyoverScene";
import { PREFIX, styles } from "./ScrollFlyoverStyles";

export interface ScrollFlyoverLeg {
  title: string;
  text?: string;
  /** Height of the plane over this leg in metres; it moves the shadow too. */
  altitude?: number;
}

export interface ScrollFlyoverProps extends BaseProps, ScrollProgressProps {
  /** Captions in flight order, spread evenly over the way. @default four legs along a coast */
  legs?: ScrollFlyoverLeg[];
  /** Colour of the stripes on the plane and of the progress rail. @default "#ff5a36" */
  accentColor?: string;
  /** How far the plane leans into its turns; 0 keeps the wings level, 2 is daring. @default 1 */
  banking?: number;
  /** Draw the clouds. @default true */
  clouds?: boolean;
}

const DEFAULT_LEGS: ScrollFlyoverLeg[] = [
  { title: "Old Harbour", text: "Wheels up over red roofs and moored boats.", altitude: 320 },
  { title: "White Bay", text: "Slow surf, warm sand and a road along the dunes.", altitude: 900 },
  { title: "Coral Reef", text: "Small green islands in turquoise shallows.", altitude: 2400 },
  {
    title: "Lighthouse Cape",
    text: "The cliffs end here. Ahead is only open water.",
    altitude: 1100,
  },
];

/** How much faster than the ground each layer passes, and its clouds: where, x, size, shape, turn. */
const LAYERS: readonly {
  name: string;
  speed: number;
  opacity: number;
  clouds: readonly (readonly [number, number, number, number, number])[];
}[] = [
  {
    name: "low",
    speed: 1.3,
    opacity: 0.94,
    clouds: [
      [0.02, 84, 46, 0, 20],
      [0.2, 22, 38, 1, 190],
      [0.36, 88, 54, 2, -24],
      [0.56, 16, 44, 0, 160],
      [0.72, 40, 30, 1, 40],
      [0.86, 90, 50, 2, 200],
      [1.05, 24, 48, 1, -12],
    ],
  },
  {
    name: "high",
    speed: 2.1,
    opacity: 0.88,
    clouds: [
      [0.14, 96, 82, 1, 200],
      [0.45, 4, 92, 2, 14],
      [0.62, 98, 70, 0, 100],
      [0.93, 6, 86, 1, 170],
    ],
  },
];

/** Share of the map a layer has moved by; every layer lines up half way. */
const layerShift = (progress: number, speed: number) => 0.5 + (progress - 0.5) * speed;
const layerStyle = (progress: number, speed: number): CSSProperties => ({
  transform: `translate3d(0, calc(var(--${PREFIX}-travel) * ${layerShift(progress, speed).toFixed(5)}), 0)`,
});

/** The plane weaves along the shore: sideways position, in map widths, and its derivatives. */
const SWAY = 0.085;
const WAVES = 7.4;
const sway = (p: number) => SWAY * Math.sin(p * WAVES + 0.5) + 0.05 * smooth(p, 0.75, 1);
const swaySlope = (p: number) => SWAY * WAVES * Math.cos(p * WAVES + 0.5);

function altitudeAt(legs: readonly ScrollFlyoverLeg[], progress: number): number {
  const at = progress * Math.max(1, legs.length - 1);
  const from = Math.min(Math.floor(at), legs.length - 1);
  const height = (i: number) => toNumber(legs[clamp(i, 0, legs.length - 1)]?.altitude, 800, 0);
  return height(from) + (height(from + 1) - height(from)) * smooth(at - from, 0, 1);
}

interface Attitude {
  /** Degrees around the nose-to-tail axis. */
  bank: number;
  /** 0 flies on, 1 flies back. */
  turn: number;
  /** 0–1, for the vapour trails. */
  rush: number;
}

const LEVEL: Attitude = { bank: 0, turn: 0, rush: 0 };

/** Styles of everything that flies. */
function flightStyles(progress: number, altitude: number, { bank, turn, rush }: Attitude) {
  // The map is about 4.5 widths longer than the box: that makes the slope an angle.
  const heading = Math.atan2(swaySlope(progress), 4.5) * (180 / Math.PI) + turn * 180;
  const lift = altitude / (altitude + 1500);
  const size = 0.84 + lift * 0.3;
  const wings = `rotate(${heading.toFixed(2)}deg) scale(${size.toFixed(3)}) rotateY(${bank.toFixed(2)}deg)`;
  const fall = `calc(var(--${PREFIX}-span) * ${(0.08 + lift * 0.62).toFixed(3)})`;
  return {
    point: {
      transform: `translate3d(calc(var(--${PREFIX}-map) * ${sway(progress).toFixed(4)}), 0, 0)`,
    },
    plane: { transform: wings },
    shadow: {
      transform: `translate(${fall}, ${fall}) ${wings} scale(${(1 - lift * 0.28).toFixed(3)})`,
      opacity: (0.46 - lift * 0.2).toFixed(3),
    },
    trails: { opacity: rush.toFixed(3) },
    left: { opacity: clamp(-bank / 70, 0, 0.5).toFixed(3) },
    right: { opacity: clamp(bank / 70, 0, 0.5).toFixed(3) },
  } satisfies Record<string, CSSProperties>;
}

function legStyle(distance: number): CSSProperties {
  const shown = 1 - smooth(Math.abs(distance), 0.34, 0.5);
  return {
    opacity: shown.toFixed(3),
    transform: `translate3d(0, ${(clamp(distance, -1, 1) * 2.4).toFixed(3)}em, 0)`,
    visibility: shown > 0 ? "visible" : "hidden",
  };
}

const WING = "M182 150L30 190C18 193 12 201 12 211L14 219L182 212Z";
const WING_R = "M218 150L370 190C382 193 388 201 388 211L386 219L218 212Z";
const TAIL =
  "M192 332L138 350C132 352 130 357 131 363L192 364ZM208 332L262 350C268 352 270 357 269 363L208 364Z";
const BODY =
  "M200 30C213 34 222 62 223 98L223 206C222 262 213 322 205 372L195 372C187 322 178 262 177 206L177 98C178 62 187 34 200 30Z";
const ENGINE = (x: number) =>
  `M${x - 11} 138C${x - 11} 128 ${x - 5} 122 ${x} 122S${x + 11} 128 ${x + 11} 138L${x + 9} 216L${x} 232L${x - 9} 216Z`;

/** A small twin-propeller plane from above, nose up, 400 × 400. */
function Plane({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-body`}>
          <stop stopColor="#c9d6de" />
          <stop offset="0.34" stopColor="#ffffff" />
          <stop offset="0.66" stopColor="#f1f5f7" />
          <stop offset="1" stopColor="#9fb1bd" />
        </linearGradient>
        <linearGradient id={`${id}-wing`} x2="0" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#cdd9e0" />
        </linearGradient>
        <linearGradient id={`${id}-trail`} x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className={`${PREFIX}-trails`}>
        <path fill={`url(#${id}-trail)`} d="M12 218H20L18 470H14ZM380 218H388L386 470H382Z" />
      </g>
      <path fill={`url(#${id}-wing)`} d={TAIL} />
      <path
        fill={`var(--${PREFIX}-accent)`}
        d="M138 350L151 346L153 363L131 363C130 357 132 352 138 350ZM262 350L249 346L247 363L269 363C270 357 268 352 262 350Z"
      />
      <path fill={`url(#${id}-wing)`} d={`${WING}${WING_R}`} />
      <path
        fill={`var(--${PREFIX}-accent)`}
        d="M30 190L64 181L66 217L14 219L12 211C12 201 18 193 30 190ZM370 190L336 181L334 217L386 219L388 211C388 201 382 193 370 190Z"
      />
      <path
        fill="none"
        stroke="#8fa3b0"
        strokeWidth="1.6"
        d="M70 206L172 201L172 212M330 206L228 201L228 212M76 217L75 206M324 217L325 206"
      />
      <path fill={`url(#${id}-body)`} d={`${ENGINE(122)}${ENGINE(278)}`} />
      <path fill="#2b3a45" d="M116 125L122 114L128 125ZM272 125L278 114L284 125Z" />
      <path fill={`url(#${id}-body)`} d={BODY} />
      <path fill={`var(--${PREFIX}-accent)`} d="M196.500 150H203.500L204 300H196Z" />
      <path fill="#17303f" d="M184 88C189 79 211 79 216 88L214 106C207 101 193 101 186 106Z" />
      <path fill="#7fb4cf" d="M187 89C191 83 198 82 199 82L198 99C194 99 190 100 188 102Z" />
      <path fill="#dbe4e9" d="M197 296L200 284L203 296L203 384H197Z" />
      <path fill={`var(--${PREFIX}-accent)`} d="M197 346H203V386H197Z" />
      <path className={`${PREFIX}-left`} fill="#0b2b3d" d={WING} />
      <path className={`${PREFIX}-right`} fill="#0b2b3d" d={WING_R} />
    </>
  );
}

/** Scrolling flies a small plane along an illustrated coast, over drifting clouds and its own shadow. */
export function ScrollFlyover({
  legs = DEFAULT_LEGS,
  accentColor = "#ff5a36",
  banking = 1,
  clouds = true,
  progress,
  onProgressChange,
  autoPlay,
  paused,
  respectReducedMotion,
  ...rest
}: ScrollFlyoverProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const lean = toNumber(banking, 1, 0, 2);
  const last = Math.max(0, legs.length - 1);
  const id = useId().replace(/[^\w-]/g, "");
  const stageRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLImageElement>(null);
  const flight = useRef({ ...LEVEL, back: false, mark: 0 });

  const draw = (at: number, speed: number, deltaMs: number) => {
    const stage = stageRef.current;
    if (!stage) return false;
    const state = flight.current;

    // Turn round only after a real stretch in the other direction, not on a tiny nudge.
    if (stopped) Object.assign(state, LEVEL, { back: false, mark: at });
    else if (state.back ? at < state.mark : at > state.mark) state.mark = at;
    else if (Math.abs(at - state.mark) > 0.015) {
      state.back = !state.back;
      state.mark = at;
    }
    const ease = (ms: number) => 1 - Math.exp(-deltaMs / ms);
    const goal = state.back ? 1 : 0;
    state.turn += (goal - state.turn) * ease(260);
    const turning = Math.abs(goal - state.turn) > 0.002;
    if (!turning) state.turn = goal;

    const curve = -SWAY * WAVES * WAVES * Math.sin(at * WAVES + 0.5);
    const swing = Math.sin(Math.PI * state.turn) * (state.back ? 1 : -1) * 34;
    const roll = clamp(curve * Math.abs(speed) * 26, -36, 36) * Math.cos(Math.PI * state.turn);
    state.bank += (clamp((roll + swing) * lean, -62, 62) - state.bank) * ease(150);
    if (Math.abs(state.bank) < 0.05 && !turning) state.bank = 0;
    state.rush += (clamp(Math.abs(speed) * 4 - 0.15, 0, 0.85) - state.rush) * ease(220);

    const apply = (name: string, style: CSSProperties) => {
      const node = stage.querySelector<HTMLElement | SVGElement>(`.${PREFIX}-${name}`);
      if (node) Object.assign(node.style, style);
    };
    const altitude = altitudeAt(legs, at);
    apply("ground", layerStyle(at, 1));
    for (const { name, speed: pace } of LAYERS) apply(name, layerStyle(at, pace));
    for (const [name, style] of Object.entries(flightStyles(at, altitude, state))) {
      apply(name, style);
    }
    apply("fill", { transform: `scaleY(${at.toFixed(4)})` });

    const where = at * last;
    for (const [i, node] of stage.querySelectorAll<HTMLElement>(`.${PREFIX}-leg`).entries()) {
      Object.assign(node.style, legStyle(i - where));
    }
    for (const [i, node] of stage.querySelectorAll(`.${PREFIX}-stop`).entries()) {
      if (i === Math.round(where)) node.setAttribute("aria-current", "true");
      else node.removeAttribute("aria-current");
    }
    const readout = stage.querySelector(`.${PREFIX}-altitude`);
    const text = metres(altitude);
    if (readout && readout.textContent !== text) readout.textContent = text;
    return !stopped && (turning || state.bank !== 0);
  };

  const { driven, goTo, redraw, scrollerProps } = useScrollProgress({
    progress,
    onProgressChange,
    autoPlay,
    stopped,
    glideMs: 15000,
    draw,
  });
  const first = useRef(driven ? toNumber(progress, 0, 0, 1) : 0).current;
  const still = flightStyles(first, altitudeAt(legs, first), LEVEL);

  // Too large for the server's HTML, and quick to draw here.
  useEffect(() => {
    if (mapRef.current) mapRef.current.src = coastMap();
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new legs move the captions of the current position
  useLayoutEffect(redraw, [legs, redraw]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={460}
      label="Flight along a coast"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ [`--${PREFIX}-accent`]: accentColor }}
    >
      <section
        className={PREFIX}
        aria-label={driven ? undefined : "Scroll to fly along the coast"}
        {...scrollerProps}
      >
        <div className={`${PREFIX}-track`}>
          <div className={`${PREFIX}-stage`} ref={stageRef}>
            <div className={`${PREFIX}-deck`} aria-hidden="true">
              <div className={`${PREFIX}-layer ${PREFIX}-ground`} style={layerStyle(first, 1)}>
                <img ref={mapRef} alt="" draggable={false} decoding="async" />
                {clouds
                  ? LAYERS[0]?.clouds.map(([at, x, size, shape, turn]) => (
                      <div
                        key={at}
                        className={`${PREFIX}-cloud`}
                        data-shape={shape}
                        data-shadow=""
                        style={cloudStyle(at, x + 9, size * 0.9, turn, 1, 0.34)}
                      />
                    ))
                  : null}
              </div>
              <div className={`${PREFIX}-point`} style={still.point}>
                <div className={`${PREFIX}-craft ${PREFIX}-shadow`} style={still.shadow}>
                  <svg viewBox="0 0 400 400" aria-hidden="true">
                    <path
                      fill="#04202f"
                      d={`${BODY}${WING}${WING_R}${TAIL}${ENGINE(122)}${ENGINE(278)}`}
                    />
                  </svg>
                </div>
              </div>
              {LAYERS.map((layer) => (
                <div
                  key={layer.name}
                  className={`${PREFIX}-layer ${PREFIX}-${layer.name}`}
                  style={layerStyle(first, layer.speed)}
                >
                  <div className={`${PREFIX}-drift`}>
                    {clouds
                      ? layer.clouds.map(([at, x, size, shape, turn]) => (
                          <div
                            key={at}
                            className={`${PREFIX}-cloud`}
                            data-shape={shape}
                            style={cloudStyle(at, x, size, turn, layer.speed, layer.opacity)}
                          />
                        ))
                      : null}
                  </div>
                </div>
              ))}
              <div className={`${PREFIX}-point`} style={still.point}>
                <div className={`${PREFIX}-craft ${PREFIX}-plane`} style={still.plane}>
                  <svg viewBox="0 0 400 400" aria-hidden="true">
                    <Plane id={id} />
                  </svg>
                  <span className={`${PREFIX}-prop`} />
                  <span className={`${PREFIX}-prop`} />
                  <span className={`${PREFIX}-lamp`} />
                  <span className={`${PREFIX}-lamp`} />
                </div>
              </div>
            </div>

            {legs.length ? <div className={`${PREFIX}-scrim`} aria-hidden="true" /> : null}
            <div className={`${PREFIX}-legs`}>
              {legs.map((leg, i) => (
                <div key={i} className={`${PREFIX}-leg`} style={legStyle(i - first * last)}>
                  <span className={`${PREFIX}-title`}>{leg.title}</span>
                  {leg.text ? <span className={`${PREFIX}-text`}>{leg.text}</span> : null}
                </div>
              ))}
            </div>

            <div className={`${PREFIX}-rail`}>
              <span className={`${PREFIX}-altitude`} aria-hidden="true">
                {metres(altitudeAt(legs, first))}
              </span>
              <div className={`${PREFIX}-gauge`}>
                <span
                  className={`${PREFIX}-fill`}
                  style={{ transform: `scaleY(${first.toFixed(4)})` }}
                />
                {driven || last === 0
                  ? null
                  : legs.map((leg, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`${PREFIX}-stop`}
                        style={{ top: `${(i / last) * 100}%` }}
                        aria-label={`Fly to ${leg.title}`}
                        aria-current={i === Math.round(first * last) || undefined}
                        onClick={() => goTo(i / last)}
                      />
                    ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </EffectRoot>
  );
}

/** Written without the locale, which may differ between server and browser. */
function metres(altitude: number): string {
  const text = String(Math.round(altitude / 10) * 10);
  return `${text.length > 3 ? `${text.slice(0, -3)},${text.slice(-3)}` : text} m`;
}

function cloudStyle(
  at: number,
  x: number,
  size: number,
  turn: number,
  speed: number,
  opacity: number,
): CSSProperties {
  return {
    [`--${PREFIX}-at`]: layerShift(at, speed).toFixed(4),
    [`--${PREFIX}-x`]: `${x}%`,
    [`--${PREFIX}-size`]: `${size}%`,
    [`--${PREFIX}-turn`]: `${turn}deg`,
    opacity,
  } as CSSProperties;
}
