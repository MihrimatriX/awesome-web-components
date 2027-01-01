"use client";

import type { CSSProperties, FocusEvent, PointerEvent } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";

export interface BorderGlowTile {
  /** Text on the tile, or its accessible name when there is an icon. */
  label: string;
  /** Shown instead of the text. */
  icon?: IconName;
  /** Fill the icon and let it beat like a heart. */
  beat?: boolean;
  /** Turns the tile into a link. */
  href?: string;
}

export interface BorderGlowTilesProps extends Omit<BaseProps, "onSelect">, SpeedProps {
  /** The tiles. @default HTML, a beating heart, CSS */
  items?: readonly BorderGlowTile[];
  /** Colours of the running light, two or more. Every tile starts one colour further. @default pink, orange, green, blue, violet */
  colors?: readonly string[];
  /** Strength of the glow that spills out behind the tiles (0–1.5). @default 1 */
  glow?: number;
  /** Colour of a beating icon. @default "#ff2d55" */
  heartColor?: string;
  /** Called when a tile is pressed. */
  onSelect?: (item: BorderGlowTile, index: number) => void;
}

const DEFAULT_ITEMS: readonly BorderGlowTile[] = [
  { label: "HTML" },
  { label: "Love", icon: "heart", beat: true },
  { label: "CSS" },
];
const DEFAULT_COLORS = ["#ff2d78", "#ff9a1f", "#16e0a8", "#2b9dff", "#a24dff"] as const;

/** Two comets on opposite sides, each a faint tail that runs through its colours to a bright head. */
function cometGradient(colors: readonly string[], shift: number): string {
  const start = shift % colors.length;
  const ring = [...colors.slice(start), ...colors.slice(0, start)];
  const split = Math.ceil(ring.length / 2);
  const comet = (tones: readonly string[], from: number) => {
    const head = tones.at(-1);
    const stops = tones.map((tone, i) => `${tone} ${from + 14 + (i / tones.length) * 26}%`);
    return [
      `transparent ${from + 3}%`,
      ...stops,
      `${head} ${from + 40}%`,
      `color-mix(in srgb, ${head} 50%, #fff) ${from + 42.5}%`,
      `transparent ${from + 46.5}%`,
    ].join(", ");
  };
  return `conic-gradient(${comet(ring.slice(0, split), 0)}, ${comet(ring.length > 1 ? ring.slice(split) : ring, 50)})`;
}

/** Share of the full text size at which the longest word still fits on a tile; past 12 letters it wraps. */
function fitLabel(label: string): number {
  const longest = Math.max(1, ...label.split(/\s+/).map((word) => word.length));
  return Number(Math.max(0.45, Math.min(1, 5.8 / longest)).toFixed(3));
}

const styles = {
  id: "border-glow-tiles",
  css: `
.mxac-root .mxac-border-glow-tiles {
  position: relative;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  overflow: hidden;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  background: radial-gradient(75% 90% at 50% 42%, #24252b, #17181c 62%, #101114);
  --mxac-border-glow-tiles-cols: var(--mxac-border-glow-tiles-wide);
  --mxac-border-glow-tiles-rows: var(--mxac-border-glow-tiles-wide-rows);
  /* A tile is 10em wide; the tile and its gap take 13.4em. */
  font-size: clamp(3px, min(
    100cqw / (var(--mxac-border-glow-tiles-cols) * 13.4 + 1.2),
    100cqh / (var(--mxac-border-glow-tiles-rows) * 13.4 + 3.4)
  ), 21px);
}
.mxac-root .mxac-border-glow-tiles-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 3.4em;
  width: calc(var(--mxac-border-glow-tiles-cols) * 13.4em - 3.3em);
}
.mxac-root .mxac-border-glow-tiles-item { list-style: none; margin: 0; padding: 0; }
.mxac-root .mxac-border-glow-tiles-item::before { content: none; }

.mxac-root .mxac-border-glow-tiles-tile {
  appearance: none;
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 10em;
  height: 10em;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1.7em;
  background: none;
  color: #8e92a1;
  font: inherit;
  letter-spacing: 0;
  text-decoration: none;
  cursor: pointer;
  outline: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: transform .5s cubic-bezier(.3, 1.5, .4, 1);
}
.mxac-root .mxac-border-glow-tiles-tile:is(:hover, :focus-visible) { transform: translateY(-.35em) scale(1.035); }
.mxac-root .mxac-border-glow-tiles-tile:active { transform: scale(.98); transition-duration: .12s; }

.mxac-root .mxac-border-glow-tiles-tile > span { position: absolute; display: block; }

/* ---- the light: a turning sheet, seen through a rounded window ---- */
.mxac-root .mxac-border-glow-tiles-light { overflow: hidden; }
.mxac-root .mxac-border-glow-tiles-turn {
  position: absolute;
  display: block;
  inset: -25%;
  border-radius: 50%;
  background: var(--mxac-border-glow-tiles-comets);
  animation: mxac-border-glow-tiles-turn var(--mxac-border-glow-tiles-time) linear infinite;
  animation-delay: calc(var(--mxac-border-glow-tiles-time) * var(--mxac-border-glow-tiles-phase));
}
@keyframes mxac-border-glow-tiles-turn { to { transform: rotate(1turn); } }

.mxac-root .mxac-border-glow-tiles-spill {
  inset: -.25em;
  opacity: calc(.62 * var(--mxac-border-glow-tiles-glow));
  filter: blur(1.15em);
  transition: opacity .5s ease, transform .6s cubic-bezier(.2, .8, .3, 1);
}
.mxac-root .mxac-border-glow-tiles-spill .mxac-border-glow-tiles-light {
  position: absolute;
  display: block;
  inset: 0;
  border-radius: 1.9em;
}
.mxac-root .mxac-border-glow-tiles-tile:is(:hover, :focus-visible) .mxac-border-glow-tiles-spill {
  opacity: calc(1 * var(--mxac-border-glow-tiles-glow));
  transform: scale(1.07);
}

/* ---- the tile, from outside in ---- */
.mxac-root .mxac-border-glow-tiles-bezel {
  inset: 0;
  border-radius: 1.7em;
  background: linear-gradient(145deg, #3a3c45, #202127 38%, #131418);
  box-shadow:
    0 1.1em 1.6em -.5em #000000a8,
    inset 0 .07em .05em #ffffff30,
    inset 0 -.1em .1em #00000080;
}
.mxac-root .mxac-border-glow-tiles-bezel::after {
  content: "";
  position: absolute;
  inset: .6em;
  border-radius: 1.2em;
  background: #08090b;
}
.mxac-root .mxac-border-glow-tiles-track {
  inset: .1em;
  border-radius: 1.6em;
}
/* Lets the light fade out over the bezel: cheaper than a second, blurred copy of it. */
.mxac-root .mxac-border-glow-tiles-rim {
  inset: 0;
  border-radius: 1.7em;
  box-shadow:
    inset 0 .07em .05em #ffffff38,
    inset 0 -.1em .1em #00000090,
    inset .1em .12em .3em #ffffff12,
    inset 0 0 .24em .52em #212229;
  transition: box-shadow .5s ease;
}
.mxac-root .mxac-border-glow-tiles-tile:is(:hover, :focus-visible) .mxac-border-glow-tiles-rim {
  box-shadow:
    inset 0 .07em .05em #ffffff38,
    inset 0 -.1em .1em #00000090,
    inset .1em .12em .3em #ffffff12,
    inset 0 0 .42em .4em #212229;
}
.mxac-root .mxac-border-glow-tiles-face {
  inset: .82em;
  border-radius: 1.02em;
  background:
    radial-gradient(120% 90% at 30% 0%, #ffffff14, transparent 60%),
    linear-gradient(145deg, #2b2d34, #1c1d22 55%, #17181c);
  box-shadow:
    inset .09em .09em .1em #ffffff24,
    inset -.1em -.1em .14em #00000090,
    0 0 .25em #000000b0;
  transition: transform .16s ease;
}
.mxac-root .mxac-border-glow-tiles-tile:active .mxac-border-glow-tiles-face { transform: scale(.965); }
.mxac-root .mxac-border-glow-tiles-tile:focus-visible .mxac-border-glow-tiles-face {
  outline: max(2px, .14em) solid #fff;
  outline-offset: -.5em;
}

.mxac-root .mxac-border-glow-tiles-content {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 1.72em;
  font-weight: 700;
  line-height: 1;
  letter-spacing: .06em;
}
.mxac-root .mxac-border-glow-tiles-content > span { grid-area: 1 / 1; display: block; letter-spacing: inherit; text-align: center; }
/* The longest word decides the size, so any label stays on its tile. */
.mxac-root .mxac-border-glow-tiles-content > .mxac-border-glow-tiles-word { max-width: calc(4.6em / var(--mxac-border-glow-tiles-fit)); max-height: calc(4.6em / var(--mxac-border-glow-tiles-fit)); overflow: hidden; overflow-wrap: anywhere; font-size: calc(1em * var(--mxac-border-glow-tiles-fit)); line-height: 1.15; }
.mxac-root .mxac-border-glow-tiles-lit {
  color: transparent;
  background: linear-gradient(100deg, var(--mxac-border-glow-tiles-c1), var(--mxac-border-glow-tiles-c2));
  -webkit-background-clip: text;
  background-clip: text;
  filter: brightness(1.35) saturate(.9);
  opacity: 0;
  transition: opacity .4s ease;
}
.mxac-root .mxac-border-glow-tiles-tile:is(:hover, :focus-visible) .mxac-border-glow-tiles-lit { opacity: 1; }
.mxac-root .mxac-border-glow-tiles-icon { font-size: 1.75em; transition: color .4s ease, transform .5s cubic-bezier(.3, 1.5, .4, 1); }
.mxac-root .mxac-border-glow-tiles-icon svg { display: block; overflow: visible; }
.mxac-root .mxac-border-glow-tiles-tile:is(:hover, :focus-visible) .mxac-border-glow-tiles-icon { color: #fff; transform: scale(1.14); }

/* ---- heart ---- */
.mxac-root .mxac-border-glow-tiles-heart,
.mxac-root .mxac-border-glow-tiles-tile:is(:hover, :focus-visible) .mxac-border-glow-tiles-heart { color: var(--mxac-border-glow-tiles-heart); }
.mxac-root .mxac-border-glow-tiles-heart svg { fill: currentColor; }
/* On a span, not on the svg: browsers animate svg elements on the main thread. */
.mxac-root .mxac-border-glow-tiles-beat {
  display: block;
  animation: mxac-border-glow-tiles-beat calc(1.3s * var(--mxac-border-glow-tiles-tempo)) -.2s infinite;
}
.mxac-root .mxac-border-glow-tiles-aura {
  position: absolute;
  inset: 8%;
  border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--mxac-border-glow-tiles-heart) 46%, transparent), transparent);
  animation: mxac-border-glow-tiles-aura calc(1.3s * var(--mxac-border-glow-tiles-tempo)) -.2s infinite;
}
@keyframes mxac-border-glow-tiles-beat {
  0%, 58%, 100% { transform: scale(1); animation-timing-function: cubic-bezier(.3, 0, .2, 1); }
  14% { transform: scale(1.24); animation-timing-function: cubic-bezier(.5, 0, .6, 1); }
  28% { transform: scale(1.02); animation-timing-function: cubic-bezier(.3, 0, .2, 1); }
  40% { transform: scale(1.15); animation-timing-function: cubic-bezier(.4, 0, .5, 1); }
}
@keyframes mxac-border-glow-tiles-aura {
  0%, 62%, 100% { opacity: .5; transform: scale(.86); }
  16% { opacity: 1; transform: scale(1.1); }
  30% { opacity: .7; transform: scale(.95); }
  42% { opacity: .95; transform: scale(1.05); }
}

@container (max-aspect-ratio: 9/10) {
  .mxac-root .mxac-border-glow-tiles {
    --mxac-border-glow-tiles-cols: var(--mxac-border-glow-tiles-tall);
    --mxac-border-glow-tiles-rows: var(--mxac-border-glow-tiles-tall-rows);
  }
}
`,
};

const HOVER_RATE = 3.2;
const light = <span className="mxac-border-glow-tiles-turn" />;

/**
 * Speeds the light and the heartbeat up from where they are. A shorter duration in CSS would
 * make them jump, and a second, paused animation would keep the main thread busy.
 */
function setRate(tile: Element, fast: boolean): void {
  for (const animation of tile.getAnimations({ subtree: true })) {
    if (!(animation instanceof CSSAnimation)) continue;
    const isLight = animation.animationName === "mxac-border-glow-tiles-turn";
    animation.updatePlaybackRate(fast ? (isLight ? HOVER_RATE : 1.6) : 1);
  }
}

/** Dark bevelled tiles with a multi-colour light that runs round their edges and glows behind them. */
export function BorderGlowTiles({
  items = DEFAULT_ITEMS,
  colors = DEFAULT_COLORS,
  glow = 1,
  heartColor = "#ff2d55",
  speed = 1,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: BorderGlowTilesProps) {
  const speedValue = toNumber(speed, 1, 0, 6);
  // speed 0 is a pause; CSS cannot run an animation at zero speed.
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const tempo = 1 / Math.max(speedValue, 0.05);
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  const count = Math.max(1, items.length);
  const wide = count <= 4 ? count : Math.ceil(count / 2);
  const tall = count <= 3 ? 1 : count <= 8 ? 2 : 3;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={360}
      label="Tiles with a light running round their edges"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-border-glow-tiles-time": `${7 * tempo}s`,
        "--mxac-border-glow-tiles-tempo": tempo,
        "--mxac-border-glow-tiles-glow": toNumber(glow, 1, 0, 1.5),
        "--mxac-border-glow-tiles-heart": heartColor,
        "--mxac-border-glow-tiles-wide": wide,
        "--mxac-border-glow-tiles-wide-rows": Math.ceil(count / wide),
        "--mxac-border-glow-tiles-tall": tall,
        "--mxac-border-glow-tiles-tall-rows": Math.ceil(count / tall),
      }}
    >
      <div className="mxac-border-glow-tiles">
        <ul className="mxac-border-glow-tiles-list">
          {items.map((item, index) => {
            const { label, icon, beat, href } = item;
            const content = (
              <>
                <span className="mxac-border-glow-tiles-spill" aria-hidden="true">
                  <span className="mxac-border-glow-tiles-light">{light}</span>
                </span>
                <span className="mxac-border-glow-tiles-bezel" />
                <span
                  className="mxac-border-glow-tiles-track mxac-border-glow-tiles-light"
                  aria-hidden="true"
                >
                  {light}
                </span>
                <span className="mxac-border-glow-tiles-rim" />
                <span className="mxac-border-glow-tiles-face">
                  {beat ? <span className="mxac-border-glow-tiles-aura" /> : null}
                  <span className="mxac-border-glow-tiles-content">
                    {icon ? (
                      <span
                        className={`mxac-border-glow-tiles-icon${beat ? " mxac-border-glow-tiles-heart" : ""}`}
                      >
                        {beat ? (
                          <span className="mxac-border-glow-tiles-beat">
                            <Icon name={icon} />
                          </span>
                        ) : (
                          <Icon name={icon} />
                        )}
                      </span>
                    ) : (
                      <>
                        <span className="mxac-border-glow-tiles-word">{label}</span>
                        <span
                          className="mxac-border-glow-tiles-word mxac-border-glow-tiles-lit"
                          aria-hidden="true"
                        >
                          {label}
                        </span>
                      </>
                    )}
                  </span>
                </span>
              </>
            );
            const shared = {
              className: "mxac-border-glow-tiles-tile",
              "aria-label": icon ? label : undefined,
              onClick: () => onSelect?.(item, index),
              onPointerEnter: (event: PointerEvent<HTMLElement>) =>
                setRate(event.currentTarget, true),
              onPointerLeave: (event: PointerEvent<HTMLElement>) =>
                setRate(event.currentTarget, event.currentTarget.matches(":focus-visible")),
              onFocus: (event: FocusEvent<HTMLElement>) => {
                if (event.currentTarget.matches(":focus-visible"))
                  setRate(event.currentTarget, true);
              },
              onBlur: (event: FocusEvent<HTMLElement>) =>
                setRate(event.currentTarget, event.currentTarget.matches(":hover")),
              style: {
                "--mxac-border-glow-tiles-comets": cometGradient(palette, index),
                "--mxac-border-glow-tiles-c1": palette[index % palette.length],
                "--mxac-border-glow-tiles-c2": palette[(index + 1) % palette.length],
                "--mxac-border-glow-tiles-fit": fitLabel(label),
                "--mxac-border-glow-tiles-phase": -((index * 0.17 + 0.06) % 1),
              } as CSSProperties,
            };
            return (
              <li className="mxac-border-glow-tiles-item" key={index}>
                {href ? (
                  <a {...shared} href={href}>
                    {content}
                  </a>
                ) : (
                  <button {...shared} type="button">
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
