"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { type ImageItem, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import { magicLineStyles } from "./MagicLineImagesStyles";

export interface MagicLineImage extends ImageItem {
  /** Turns the tile into a link. */
  href?: string;
}

export interface MagicLineImagesProps extends Omit<BaseProps, "onSelect"> {
  /** The pictures, left to right; two to four look best. Any picture works, also from another site. */
  images?: readonly MagicLineImage[];
  /** Colour of the glowing line and the focus ring. @default "#ff2f5b" */
  lineColor?: string;
  /** Colour the drawings are inked with. @default "#16151c" */
  ink?: string;
  /** Colour of the paper behind the drawings. @default "#fbf8f1" */
  paper?: string;
  /** Distance between the shading strokes: below 1 is finer, above 1 coarser (0.6–2). @default 1 */
  hatch?: number;
  /** Seconds the line needs to cross a tile (0.2–4). @default 1.1 */
  duration?: number;
  /** Colour the tiles in turn until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when a tile is clicked, tapped or activated by keyboard. */
  onSelect?: (image: MagicLineImage, index: number) => void;
}

const DEFAULT_IMAGES: readonly MagicLineImage[] = [
  {
    src: sceneImage("fjord", 720, 720),
    alt: "Blue mountains above a calm fjord",
    title: "Fjord",
    text: "Still water, 6 a.m.",
  },
  {
    src: sceneImage("city", 720, 720),
    alt: "City skyline at dusk",
    title: "Skyline",
    text: "Lights coming on",
  },
  {
    src: sceneImage("meadow", 720, 720),
    alt: "Green hills under a bright spring sky",
    title: "Meadow",
    text: "First warm day",
  },
];

/** Where the line of the first tile waits before the tour starts, and stays without motion. */
const STILL_AT = 0.56;

const X = "--mxac-magic-line-images-x";

type Side = "left" | "right";

const TILE = ".mxac-magic-line-images-tile";

const beamOf = (tile: HTMLElement) =>
  tile.querySelector<HTMLElement>(".mxac-magic-line-images-beam");

/** Where the line of a tile is right now, also in the middle of a sweep: 0 is left, 1 is right. */
function lineOf(tile: HTMLElement): number {
  const beam = beamOf(tile);
  if (!beam) return 0;
  return new DOMMatrixReadOnly(getComputedStyle(beam).transform).m41 / beam.offsetWidth || 0;
}

/** Lights the line up for as long as its sweep takes; at the edges of the tile it is invisible. */
function glow(tile: HTMLElement, from: string) {
  const beam = beamOf(tile);
  const sweeping = beam?.getAnimations().find((animation) => animation instanceof CSSTransition);
  if (!beam || !sweeping) return;
  for (const animation of beam.getAnimations()) {
    if (animation.id === "glow") animation.cancel();
  }
  // The offsets are the moments at which the easing of the sweep comes near the edges.
  beam.animate(
    [
      { opacity: from },
      { opacity: 1, offset: 0.14 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0, offset: 0.92 },
      { opacity: 0 },
    ],
    // A sweep that is turned around takes less time.
    { id: "glow", duration: Number(sweeping.effect?.getComputedTiming().duration) || 0 },
  );
}

/** Moves the line of a tile without an animation. Only used while that changes nothing visible. */
function place(tile: HTMLElement, side: Side, x: number) {
  tile.dataset.jump = "";
  tile.dataset.side = side;
  tile.style.setProperty(X, String(x));
  // Both reads make the browser take the new position in before transitions are back on.
  lineOf(tile);
  delete tile.dataset.jump;
  lineOf(tile);
}

/**
 * Colours a tile, or turns it back into a drawing. The line enters from, or leaves through,
 * `via`; a sweep that is interrupted half way runs back instead.
 */
function sweep(tile: HTMLElement, colored: boolean, via: Side) {
  const side: Side = tile.dataset.side === "right" ? "right" : "left";
  const x = lineOf(tile);
  const filled = side === "left" ? x : 1 - x;
  let current: Side = side;
  // A blank tile can be filled from either side, and a full one emptied towards either side.
  if (colored ? filled < 0.01 : filled > 0.99) {
    current = via;
    if (current !== side) place(tile, current, (current === "left") === colored ? 0 : 1);
  }
  tile.dataset.active = String(colored);
  const target = (current === "left") === colored ? "1" : "0";
  if (tile.style.getPropertyValue(X) === target) return;
  const beam = beamOf(tile);
  const lit = beam ? getComputedStyle(beam).opacity : "0";
  tile.style.setProperty(X, target);
  glow(tile, lit);
}

/** False for a tile that is scrolled out of the row. */
function isInView(tile: HTMLElement, list: HTMLElement): boolean {
  const box = tile.getBoundingClientRect();
  const view = list.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  return x > view.left && x < view.right && y > view.top && y < view.bottom;
}

/** Shows a plain tinted plate instead of the browser's broken-picture icon. */
function markBroken(event: { currentTarget: HTMLElement }) {
  event.currentTarget.closest<HTMLElement>(TILE)?.setAttribute("data-broken", "");
}

function unmarkBroken(event: { currentTarget: HTMLElement }) {
  event.currentTarget.closest<HTMLElement>(TILE)?.removeAttribute("data-broken");
}

function sideOf(event: { clientX: number }, tile: HTMLElement): Side {
  const box = tile.getBoundingClientRect();
  return event.clientX < box.left + box.width / 2 ? "left" : "right";
}

/** The side of the tile on which the element lies that focus comes from or goes to. */
function focusSide(event: FocusEvent<HTMLElement>): Side {
  const other = event.relatedTarget;
  if (!other) return "left";
  const isAhead =
    event.currentTarget.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING;
  return isAhead ? "right" : "left";
}

/**
 * Turns the encoded layers into pen strokes that swell where the picture is dark, plus the
 * outlines of its shapes. It only mixes pixels, so pictures without CORS headers work too.
 */
function PenFilter({ id }: { id: string }) {
  return (
    <svg
      className="mxac-magic-line-images-defs"
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
    >
      <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feColorMatrix values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1" result="tone" />
        <feColorMatrix
          in="SourceGraphic"
          values="0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 1"
          result="strokes"
        />
        <feColorMatrix
          in="SourceGraphic"
          values="0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 1"
          result="cross"
        />
        {/* Brightness compared with its surroundings, so dark photos do not end up black. */}
        <feGaussianBlur in="tone" stdDeviation="12" />
        <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0 1" result="around" />
        <feComposite
          in="tone"
          in2="around"
          operator="arithmetic"
          k2="1.65"
          k3="-1"
          k4="0.5"
          result="light"
        />
        <feComposite in="light" in2="strokes" operator="arithmetic" k2="4" k3="-3.5" k4="0.5" />
        <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0 1" result="inked" />
        <feComposite in="light" in2="cross" operator="arithmetic" k2="4" k3="-2.4" k4="0.5" />
        <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0 1" result="crossed" />
        <feComposite in="inked" in2="crossed" operator="arithmetic" k1="1" result="shaded" />
        {/* Outlines: where the brightest and darkest neighbour differ. */}
        <feGaussianBlur in="tone" stdDeviation="0.5" />
        <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0 1" result="soft" />
        <feMorphology in="soft" operator="dilate" radius="1" result="high" />
        <feMorphology in="soft" operator="erode" radius="1" result="low" />
        <feComposite in="high" in2="low" operator="arithmetic" k2="-7" k3="7" k4="1.35" />
        <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0 1" result="outlines" />
        <feComposite in="shaded" in2="outlines" operator="arithmetic" k1="1" />
        <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 0 0 0 1" result="pen" />
        <feFlood className="mxac-magic-line-images-flood" />
        <feComposite in2="pen" operator="in" />
      </filter>
    </svg>
  );
}

function Caption({ image }: { image: MagicLineImage }) {
  if (!image.title && !image.text) return null;
  return (
    <span className="mxac-magic-line-images-caption">
      {image.title ? <span className="mxac-magic-line-images-title">{image.title}</span> : null}
      {image.text ? <span className="mxac-magic-line-images-text">{image.text}</span> : null}
    </span>
  );
}

/** Pictures that wait as pen drawings until a glowing line sweeps across and fills in their colours. */
export function MagicLineImages({
  images = DEFAULT_IMAGES,
  lineColor = "#ff2f5b",
  ink = "#16151c",
  paper = "#fbf8f1",
  hatch = 1,
  duration = 1.1,
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: MagicLineImagesProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const filterId = `mxac-magic-line-images-${useId().replace(/[^\w-]/g, "")}`;
  const listRef = useRef<HTMLUListElement>(null);
  const touchRef = useRef(false);
  const [taken, setTaken] = useState(false);
  const [wasAutoPlay, setWasAutoPlay] = useState(autoPlay);
  // The picture that starts half coloured. Later pictures in its place start as drawings.
  const [posed] = useState(autoPlay ? images[0]?.src : undefined);
  const count = images.length;
  const seconds = toNumber(duration, 1.1, 0.2, 4);

  // Switching autoPlay on again starts the tour again.
  if (autoPlay !== wasAutoPlay) {
    setWasAutoPlay(autoPlay);
    if (autoPlay) setTaken(false);
  }

  const touring = autoPlay && !taken && !stopped && count > 0;
  useEffect(() => {
    const list = listRef.current;
    if (!touring || !list) return undefined;
    const tiles = () => [...list.querySelectorAll<HTMLElement>(TILE)];
    // Resumes after the tile that is coloured now; the posed first tile counts as "not yet".
    let at = tiles().findIndex((tile) => tile.dataset.active === "true");
    const next = () => {
      if (list.closest("[data-mxac-offscreen]")) return;
      const all = tiles();
      if (!all.length) return;
      const previous = all[at];
      const order = [...all.slice(at + 1), ...all.slice(0, at + 1)];
      const tile = order.find((candidate) => isInView(candidate, list));
      if (!tile) return;
      at = all.indexOf(tile);
      if (previous && previous !== tile) sweep(previous, false, "right");
      // A tile that is alone alternates between drawing and picture.
      sweep(tile, tile !== previous || tile.dataset.active !== "true", "left");
    };
    const first = setTimeout(next, 700);
    const turns = setInterval(next, seconds * 1000 + 1500);
    return () => {
      clearTimeout(first);
      clearInterval(turns);
    };
  }, [touring, seconds]);

  // Without the tour nothing else would turn its tile back into a drawing.
  useEffect(() => {
    if (autoPlay) return;
    for (const tile of listRef.current?.querySelectorAll<HTMLElement>(TILE) ?? []) {
      if (!tile.matches(":hover, :focus-visible")) sweep(tile, false, "right");
    }
  }, [autoPlay]);

  /** Hands control to the visitor: every other tile becomes a drawing again. */
  const take = (tile: HTMLElement, via: Side) => {
    setTaken(true);
    for (const other of listRef.current?.querySelectorAll<HTMLElement>(TILE) ?? []) {
      if (other !== tile) sweep(other, false, via === "left" ? "right" : "left");
    }
    sweep(tile, true, via);
  };

  const handlers = (image: MagicLineImage, index: number) => ({
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      take(event.currentTarget, sideOf(event, event.currentTarget));
    },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      const tile = event.currentTarget;
      if (event.pointerType === "touch" || tile.matches(":focus-visible")) return;
      sweep(tile, false, sideOf(event, tile));
    },
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      touchRef.current = event.pointerType === "touch";
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      // Taps and clicks focus the tile as well, and have handlers of their own.
      if (!event.currentTarget.matches(":focus-visible")) return;
      take(event.currentTarget, focusSide(event));
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      const tile = event.currentTarget;
      if (!touchRef.current && tile.matches(":hover")) return;
      sweep(tile, false, focusSide(event));
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      const tile = event.currentTarget;
      // detail is 0 when the click comes from the keyboard.
      if (touchRef.current && event.detail > 0) {
        const via = sideOf(event, tile);
        if (tile.dataset.active === "true") {
          setTaken(true);
          sweep(tile, false, via);
        } else {
          take(tile, via);
        }
      }
      onSelect?.(image, index);
    },
  });

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label="Drawings that fill with colour"
      defaultRole="group"
      styles={magicLineStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-magic-line-images-line": lineColor,
        "--mxac-magic-line-images-ink": ink,
        "--mxac-magic-line-images-paper": paper,
        "--mxac-magic-line-images-hatch": toNumber(hatch, 1, 0.6, 2),
        "--mxac-magic-line-images-duration": `${seconds}s`,
      }}
    >
      <div className="mxac-magic-line-images">
        <PenFilter id={filterId} />
        <ul className="mxac-magic-line-images-list" ref={listRef}>
          {images.map((image, index) => {
            const tile = {
              ...handlers(image, index),
              className: "mxac-magic-line-images-tile",
              style:
                index === 0 && image.src === posed
                  ? ({ [X]: STILL_AT } as CSSProperties)
                  : undefined,
              children: (
                <>
                  <span className="mxac-magic-line-images-plate">
                    <span
                      className="mxac-magic-line-images-layer mxac-magic-line-images-sketch"
                      aria-hidden="true"
                    >
                      <span
                        className="mxac-magic-line-images-drawing"
                        style={{ filter: `url(#${filterId})` }}
                      >
                        <img src={image.src} alt="" draggable={false} />
                      </span>
                      <Caption image={image} />
                    </span>
                    <span
                      className="mxac-magic-line-images-layer mxac-magic-line-images-color"
                      data-titled={Boolean(image.title || image.text)}
                    >
                      <span className="mxac-magic-line-images-layer mxac-magic-line-images-still">
                        <img
                          src={image.src}
                          alt={image.alt ?? ""}
                          draggable={false}
                          onError={markBroken}
                          onLoad={unmarkBroken}
                        />
                        <Caption image={image} />
                      </span>
                    </span>
                  </span>
                  <span className="mxac-magic-line-images-beam" aria-hidden="true" />
                </>
              ),
            };
            return (
              <li className="mxac-magic-line-images-item" key={`${index}-${image.src}`}>
                {image.href ? (
                  <a {...tile} href={image.href} />
                ) : (
                  <button type="button" {...tile} />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
