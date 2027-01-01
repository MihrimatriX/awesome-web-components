"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp, cx, toNumber } from "../core/utils";
import { styles } from "./SciFiCardsStyles";

export type SciFiGlyph = "blades" | "prism" | "hex";

export interface SciFiCard {
  title: string;
  /** Small status line under the title. */
  text?: string;
  /** The glowing emblem. Cards without one take turns through the three shapes. */
  glyph?: SciFiGlyph;
  /** Neon colour. Cards without one take turns through red, green and magenta. */
  color?: string;
  /** Turns the card into a link. */
  href?: string;
}

export interface SciFiCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The panels, left to right (stacked in tall boxes). Two to five look best; more scroll. */
  cards?: readonly SciFiCard[];
  /** Strength of the neon glow (0–1.5). @default 1 */
  glow?: number;
  /** Show the grid on the floor. @default true */
  grid?: boolean;
  /** Power the cards up in turn until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when a card is pressed. */
  onSelect?: (card: SciFiCard, index: number) => void;
}

const DEFAULT_CARDS: readonly SciFiCard[] = [
  { title: "Ignition", text: "Core at 940 K" },
  { title: "Orbit", text: "Window open" },
  { title: "Warp", text: "Field stable" },
];

const COLORS = ["#ff2f45", "#2cff77", "#ff35e0"];

const TURN_MS = 2600;

/** Each emblem is one part repeated around the centre, so the parts can spread on hover. */
const GLYPHS: Record<SciFiGlyph, { turns: readonly number[]; part: string; core: string }> = {
  blades: {
    turns: [0, 120, 240],
    part: "M44 3 62 15V37L50 44V23L32 11ZM68 19 79 26V38L68 31Z",
    core: "M50 42 57 46 57 54 50 58 43 54 43 46Z",
  },
  prism: {
    turns: [0, 180],
    part: "M47 4V35L36 50 47 65V96L17 50ZM33 12 20 32 12 20Z",
    core: "M50 41 56 50 50 59 44 50Z",
  },
  hex: {
    turns: [0, 120, 240],
    part: "M50 5 69 16 62 28 50 21 38 28 31 16ZM91 27V43L79 36V31Z",
    core: "M50 35 63 42.5 63 57.5 50 65 37 57.5 37 42.5Z",
  },
};

const GLYPH_NAMES = Object.keys(GLYPHS) as SciFiGlyph[];

interface FrameShape {
  name: "tall" | "wide";
  width: number;
  height: number;
  outline: string;
  inner: string;
  /** Eight lines that start at the corners and meet in the middle of each side. */
  lines: readonly string[];
  details: string;
}

const CUT = 26;

function outline(width: number, height: number, inset: number): string {
  const [l, t, r, b] = [inset, inset, width - inset, height - inset];
  const cut = CUT - inset * 0.3;
  return `M${l} ${t}H${r - cut}L${r} ${t + cut}V${b}H${l + cut}L${l} ${b - cut}Z`;
}

function frameShape(name: FrameShape["name"], width: number, height: number): FrameShape {
  const [l, t, r, b] = [3, 3, width - 3, height - 3];
  const [mx, my] = [width / 2, height / 2];
  const half = CUT / 2;
  return {
    name,
    width,
    height,
    outline: outline(width, height, 3),
    inner: outline(width, height, 11),
    lines: [
      `M${l} ${t}H${mx}`,
      `M${l} ${t}V${my}`,
      `M${r - half} ${t + half}L${r - CUT} ${t}H${mx}`,
      `M${r - half} ${t + half}L${r} ${t + CUT}V${my}`,
      `M${r} ${b}H${mx}`,
      `M${r} ${b}V${my}`,
      `M${l + half} ${b - half}L${l + CUT} ${b}H${mx}`,
      `M${l + half} ${b - half}L${l} ${b - CUT}V${my}`,
    ],
    details:
      `M${r - CUT + 11} ${t - 1}H${r + 1}V${t + CUT - 11}Z` +
      `M${l + CUT - 11} ${b + 1}H${l - 1}V${b - CUT + 11}Z` +
      `M${l + 15} ${t + 15}h22v3h-22zM${l + 41} ${t + 15}h3v3h-3zM${l + 47} ${t + 15}h3v3h-3z` +
      `M${r - 16} ${t + 37}h3v10h-3zM${r - 16} ${t + 51}h3v10h-3z`,
  };
}

// 20 units are 1em: the boxes in the stylesheet use the same numbers.
const SHAPES = [frameShape("tall", 200, 250), frameShape("wide", 380, 180)];

function Frames({ glow = false }: { glow?: boolean }) {
  return SHAPES.map((shape) => (
    <svg
      key={shape.name}
      className={cx(
        "mxac-sci-fi-cards-frame",
        `mxac-sci-fi-cards-${shape.name}`,
        glow && "mxac-sci-fi-cards-blur",
      )}
      viewBox={`0 0 ${shape.width} ${shape.height}`}
      aria-hidden="true"
      focusable="false"
    >
      {glow ? (
        <path d={shape.outline} strokeWidth="9" />
      ) : (
        <>
          <path className="mxac-sci-fi-cards-faint" d={shape.outline} />
          <path className="mxac-sci-fi-cards-inner" d={shape.inner} />
          {shape.lines.map((line) => (
            <path className="mxac-sci-fi-cards-line" key={line} d={line} pathLength={100} />
          ))}
          <path className="mxac-sci-fi-cards-detail" d={shape.details} />
        </>
      )}
    </svg>
  ));
}

function Glyph({ name, className }: { name: SciFiGlyph; className?: string }) {
  const { turns, part, core } = GLYPHS[name] ?? GLYPHS.blades;
  return (
    <svg
      className={cx("mxac-sci-fi-cards-glyph", className)}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      {turns.map((turn) => (
        <g key={turn} transform={`rotate(${turn} 50 50)`}>
          <path className={`mxac-sci-fi-cards-part mxac-sci-fi-cards-part-${name}`} d={part} />
        </g>
      ))}
      <path className="mxac-sci-fi-cards-core" d={core} />
    </svg>
  );
}

/** Dark heads-up panels with neon frames that close, scan and light the floor on hover. */
export function SciFiCards({
  cards = DEFAULT_CARDS,
  glow = 1,
  grid = true,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: SciFiCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(-1);
  const [touched, setTouched] = useState(false);
  const count = cards.length;

  const touring = autoPlay && !touched && !stopped && count > 0;
  useEffect(() => {
    if (!touring) return undefined;
    const next = () => {
      if (!listRef.current?.closest("[data-mxac-offscreen]")) {
        setActive((current) => (current + 1) % count);
      }
    };
    const first = setTimeout(next, 600);
    const turns = setInterval(next, TURN_MS);
    return () => {
      clearTimeout(first);
      clearInterval(turns);
    };
  }, [touring, count]);

  const take = (index: number) => {
    setTouched(true);
    setActive(index);
  };
  const release = (index: number) => setActive((current) => (current === index ? -1 : current));

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Sci-fi panels"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-sci-fi-cards-n": Math.max(1, count),
        // A row that scrolls anyway keeps its cards at a comfortable size.
        "--mxac-sci-fi-cards-floor": count > 5 ? "14px" : "8.2px",
        "--mxac-sci-fi-cards-glow": toNumber(glow, 1, 0, 1.5),
      }}
    >
      <div className="mxac-sci-fi-cards" data-many={count > 1 || undefined}>
        {grid ? <div className="mxac-sci-fi-cards-floor" aria-hidden="true" /> : null}
        {/* Titles are uppercased in CSS: on a Turkish page "Ignition" would become "IGNİTİON". */}
        <ul
          className="mxac-sci-fi-cards-list"
          lang={cards === DEFAULT_CARDS ? "en" : undefined}
          ref={listRef}
        >
          {cards.map((card, index) => {
            const glyph = card.glyph ?? GLYPH_NAMES[index % GLYPH_NAMES.length]!;
            const content = (
              <>
                <Frames glow />
                <span className="mxac-sci-fi-cards-panel" aria-hidden="true">
                  <span className="mxac-sci-fi-cards-scan" />
                </span>
                <span className="mxac-sci-fi-cards-emblem" aria-hidden="true">
                  <span className="mxac-sci-fi-cards-ring">
                    <svg viewBox="0 0 126 126" aria-hidden="true">
                      <circle cx="63" cy="63" r="61" strokeWidth="1.2" strokeDasharray="2 7.58" />
                      <path
                        d="M63 6A57 57 0 0 1 112.4 34.5M63 120A57 57 0 0 1 13.6 91.5"
                        strokeWidth="2"
                      />
                    </svg>
                  </span>
                  <Glyph name={glyph} className="mxac-sci-fi-cards-haze" />
                  <Glyph name={glyph} />
                </span>
                <Frames />
                <span className="mxac-sci-fi-cards-copy">
                  <span className="mxac-sci-fi-cards-title">{card.title}</span>
                  {card.text ? <span className="mxac-sci-fi-cards-text">{card.text}</span> : null}
                  <span className="mxac-sci-fi-cards-meter" aria-hidden="true" />
                </span>
              </>
            );
            const shared = {
              className: "mxac-sci-fi-cards-card",
              onClick: () => {
                take(index);
                onSelect?.(card, index);
              },
              children: content,
            };
            return (
              <li
                className="mxac-sci-fi-cards-item"
                key={`${index}-${card.title}`}
                data-active={active === index}
                style={
                  {
                    "--mxac-sci-fi-cards-fit": clamp(10 / Math.max(1, card.title.length), 0.72, 1),
                    "--mxac-sci-fi-cards-color": card.color ?? COLORS[index % COLORS.length],
                  } as CSSProperties
                }
                onPointerEnter={(event) => event.pointerType !== "touch" && take(index)}
                onPointerLeave={(event) => event.pointerType !== "touch" && release(index)}
                onFocus={() => take(index)}
                onBlur={() => release(index)}
              >
                <span className="mxac-sci-fi-cards-pool" aria-hidden="true" />
                <span className="mxac-sci-fi-cards-mirror" aria-hidden="true">
                  <span className="mxac-sci-fi-cards-reflection">
                    <Frames />
                  </span>
                </span>
                {card.href ? (
                  <a {...shared} href={card.href} />
                ) : (
                  <button type="button" {...shared} />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
