"use client";

import { type CSSProperties, type MouseEvent, type PointerEvent, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { toInt } from "../core/utils";
import { stackedPaperCardsStyles } from "./StackedPaperCardsStyles";

export interface PaperCard {
  title: string;
  /** A short text under the title. About 45 characters fit. */
  text?: string;
  /** Large outlined characters, two or three at most. @default the position: "01", "02"... */
  number?: string;
  /** Colour of the number and of the sheets behind the card. */
  color?: string;
  /** Renders the card as a link. */
  href?: string;
}

export interface StackedPaperCardsProps extends Omit<BaseProps, "onSelect"> {
  /** The cards. Two to five look best. */
  items?: readonly PaperCard[];
  /** How the sheets come out: turned like a fan, or moved like a staircase. @default "fan" */
  effect?: "fan" | "stairs";
  /** Sheets behind every card (1–6). @default 4 */
  sheets?: number;
  /** Colour of the table. @default "#3bbdb1" */
  background?: string;
  /** Open the stacks in turn until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when an open stack is clicked. On touch screens the first tap opens it. */
  onSelect?: (item: PaperCard, index: number) => void;
}

const DEFAULT_ITEMS: readonly PaperCard[] = [
  { title: "Listen", text: "Ask one more question than feels polite." },
  { title: "Sketch", text: "Draw it badly, then draw it again." },
  { title: "Make", text: "Cut, fold and hand it over." },
];

const COLORS = ["#ee5a3c", "#cf8200", "#4152c9", "#c7358a", "#0b8a80"];
const DEMO_MS = 2400;

/** White paper cards with outlined numbers; a stack of tinted sheets fans out behind the open one. */
export function StackedPaperCards({
  items = DEFAULT_ITEMS,
  effect = "fan",
  sheets = 4,
  background = "#3bbdb1",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: StackedPaperCardsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const demoBeat = useRef(0);
  const openAtPress = useRef(true);
  const [open, setOpen] = useState(-1);
  const [used, setUsed] = useState(false);
  const count = items.length;
  const layers = toInt(sheets, 4, 1, 6);

  useDemoTimer(
    listRef,
    () => {
      // Every stack in turn, then one beat with all of them closed.
      const beat = demoBeat.current % (count + 1);
      demoBeat.current += 1;
      setOpen(beat === count ? -1 : beat);
    },
    { playing: autoPlay && !used && !stopped && count > 0, everyMs: DEMO_MS, firstMs: 300 },
  );

  const show = (index: number) => {
    setUsed(true);
    setOpen(index);
  };
  const hide = (index: number) => setOpen((current) => (current === index ? -1 : current));

  const handleClick = (event: MouseEvent, item: PaperCard, index: number) => {
    const revealOnly = !openAtPress.current;
    openAtPress.current = true;
    show(index);
    if (revealOnly) event.preventDefault();
    else onSelect?.(item, index);
  };

  /** The open stack keeps away from the edge of the box, its neighbours keep away from it. */
  const aside = (index: number) => {
    if (open < 0) return 0;
    if (index === open) return count > 1 ? 1 - (3.1 * index) / (count - 1) : 0;
    return index > open ? 1.7 : -1.9;
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Stacked paper cards"
      defaultRole="group"
      styles={stackedPaperCardsStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-stacked-paper-cards-bg": background,
        "--mxac-stacked-paper-cards-shadow": `color-mix(in oklab, ${background} 62%, #06302f)`,
        "--mxac-stacked-paper-cards-n": Math.max(1, count),
      }}
    >
      <div className="mxac-stacked-paper-cards">
        <div className="mxac-stacked-paper-cards-shape" />
        <div className="mxac-stacked-paper-cards-shape" />
        <ul ref={listRef} className="mxac-stacked-paper-cards-list" data-effect={effect}>
          {items.map((item, index) => {
            const number = item.number ?? String(index + 1).padStart(2, "0");
            const shared = {
              className: "mxac-stacked-paper-cards-button",
              "aria-label": item.text ? `${item.title}: ${item.text}` : item.title,
              onPointerDown: (event: PointerEvent) => {
                // A stack the demo happened to open is not the visitor's yet.
                openAtPress.current =
                  event.pointerType !== "touch" || (open === index && (used || stopped));
              },
              onPointerCancel: () => {
                openAtPress.current = true;
              },
              onClick: (event: MouseEvent) => handleClick(event, item, index),
              children: (
                <span className="mxac-stacked-paper-cards-stack" aria-hidden="true">
                  {Array.from({ length: layers }, (_, sheet) => {
                    const depth = layers - sheet;
                    return (
                      <span
                        key={depth}
                        className="mxac-stacked-paper-cards-sheet"
                        style={
                          {
                            "--mxac-stacked-paper-cards-k": depth,
                            "--mxac-stacked-paper-cards-share": (depth / layers).toFixed(3),
                            "--mxac-stacked-paper-cards-tint": `${Math.round((depth / layers) * 78)}%`,
                          } as CSSProperties
                        }
                      />
                    );
                  })}
                  <span
                    className="mxac-stacked-paper-cards-sheet mxac-stacked-paper-cards-front"
                    style={
                      {
                        "--mxac-stacked-paper-cards-k": 0,
                        "--mxac-stacked-paper-cards-share": 0,
                      } as CSSProperties
                    }
                  >
                    <span className="mxac-stacked-paper-cards-number" data-number={number}>
                      {number}
                    </span>
                    <span className="mxac-stacked-paper-cards-words">
                      <span className="mxac-stacked-paper-cards-title">{item.title}</span>
                      {item.text ? (
                        <span className="mxac-stacked-paper-cards-text">{item.text}</span>
                      ) : null}
                    </span>
                  </span>
                </span>
              ),
            };
            return (
              <li
                key={index}
                className="mxac-stacked-paper-cards-slot"
                data-open={index === open}
                style={
                  {
                    "--mxac-stacked-paper-cards-color": item.color ?? COLORS[index % COLORS.length],
                    "--mxac-stacked-paper-cards-aside": aside(index).toFixed(2),
                  } as CSSProperties
                }
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") show(index);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "touch") return;
                  if (!event.currentTarget.querySelector(":focus-visible")) hide(index);
                }}
                onFocus={(event) => {
                  if (event.target.matches(":focus-visible")) show(index);
                }}
                onBlur={() => hide(index)}
              >
                {item.href ? (
                  <a {...shared} href={item.href} draggable={false} />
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
