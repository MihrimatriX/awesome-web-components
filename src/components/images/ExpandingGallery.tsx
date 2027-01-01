"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useRef,
  useState,
} from "react";
import { type ImageItem, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { toInt } from "../core/utils";
import { styles } from "./ExpandingGalleryStyles";

export interface ExpandingGalleryImage extends ImageItem {
  /** Turns the picture into a link. */
  href?: string;
}

export interface ExpandingGalleryProps extends Omit<BaseProps, "onSelect" | "defaultValue"> {
  /** The pictures, left to right (top to bottom in tall boxes). Four to eight look best. */
  images?: readonly ExpandingGalleryImage[];
  /** Index of the open picture when you control it yourself; -1 closes all. */
  value?: number;
  /** Picture that is open at the start; -1 for none. @default 1 */
  defaultValue?: number;
  /** Called with the index when another picture opens. */
  onValueChange?: (index: number) => void;
  /** Colour of the counter and the focus ring. @default "#ffc24b" */
  accent?: string;
  /** Colour of the wall. @default "#0b0d10" */
  backdrop?: string;
  /** Open the pictures in turn until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when the open picture is clicked or activated by keyboard. A first tap only opens it. */
  onSelect?: (image: ExpandingGalleryImage, index: number) => void;
}

const DEFAULT_IMAGES: readonly ExpandingGalleryImage[] = [
  {
    src: sceneImage("aurora", 900, 760),
    alt: "Green northern lights over snowy peaks",
    title: "Aurora",
    text: "Green curtains at two in the morning.",
  },
  {
    src: sceneImage("canyon", 900, 760),
    alt: "Red canyon walls at sunset",
    title: "Canyon",
    text: "The last light stays on the high walls.",
  },
  {
    src: sceneImage("coast", 900, 760),
    alt: "Turquoise sea below soft clouds",
    title: "Coast",
    text: "Warm shallows and no plans until lunch.",
  },
  {
    src: sceneImage("city", 900, 760),
    alt: "City skyline at dusk",
    title: "City",
    text: "Ten thousand windows, one after another.",
  },
  {
    src: sceneImage("forest", 900, 760),
    alt: "Misty pine forest in the morning",
    title: "Forest",
    text: "Quiet enough to hear the needles fall.",
  },
  {
    src: sceneImage("dunes", 900, 760),
    alt: "Orange sand dunes under a pale sun",
    title: "Dunes",
    text: "Every wind draws the map again.",
  },
];

/** What a closed slice lacks at its two ends, in percent, so the row steps up and down. */
const STEPS = [
  [10, 3],
  [0, 13],
  [15, 0],
  [4, 9],
  [12, 2],
  [1, 14],
] as const;

/** Tall grey picture slices that widen to a full colour picture while the others make room. */
export function ExpandingGallery({
  images = DEFAULT_IMAGES,
  value,
  defaultValue = 1,
  onValueChange,
  accent = "#ffc24b",
  backdrop = "#0b0d10",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: ExpandingGalleryProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const press = useRef({ touch: false, wasOpen: false });
  const [own, setOwn] = useState(defaultValue);
  const [touched, setTouched] = useState(false);
  const count = images.length;
  const open = toInt(value ?? own, -1, -1, count - 1);

  const change = (index: number) => {
    if (index === open) return;
    setOwn(index);
    onValueChange?.(index);
  };

  useDemoTimer(listRef, () => change((open + 1) % count), {
    playing: autoPlay && value === undefined && !touched && !stopped && count > 1,
    everyMs: 2500,
    firstMs: 900,
  });

  const take = (index: number) => {
    setTouched(true);
    change(index);
  };

  const handleKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const slices = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(".mxac-expanding-gallery-slice"),
    ];
    const at = slices.indexOf(event.target as HTMLElement);
    const to = {
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      Home: 0,
      End: slices.length - 1,
    }[event.key];
    if (at < 0 || to === undefined) return;
    event.preventDefault();
    slices[to]?.focus();
  };

  const handleClick = (event: MouseEvent, index: number) => {
    const { touch, wasOpen } = press.current;
    take(index);
    if (event.detail > 0 && touch && !wasOpen) {
      event.preventDefault();
      return;
    }
    const image = images[index];
    if (image) onSelect?.(image, index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Picture gallery"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-expanding-gallery-n": Math.max(1, count),
        "--mxac-expanding-gallery-accent": accent,
        "--mxac-expanding-gallery-backdrop": backdrop,
      }}
    >
      <div className="mxac-expanding-gallery">
        <ul className="mxac-expanding-gallery-list" ref={listRef} onKeyDown={handleKey}>
          {images.map((image, index) => {
            const isOpen = index === open;
            const [before, after] = STEPS[index % STEPS.length]!;
            const slice = {
              className: "mxac-expanding-gallery-slice",
              "aria-label": image.title ?? image.alt ?? `Picture ${index + 1}`,
              "aria-description": image.text,
              onPointerDown: (event: PointerEvent) => {
                press.current = { touch: event.pointerType === "touch", wasOpen: isOpen };
              },
              onPointerEnter: (event: PointerEvent) => {
                if (event.pointerType !== "touch") take(index);
              },
              onFocus: () => take(index),
              onClick: (event: MouseEvent) => handleClick(event, index),
              children: (
                <>
                  <img
                    className="mxac-expanding-gallery-image"
                    src={image.src}
                    alt=""
                    draggable={false}
                  />
                  <span className="mxac-expanding-gallery-shade" />
                  {image.title ? (
                    <span className="mxac-expanding-gallery-name">{image.title}</span>
                  ) : null}
                  <span className="mxac-expanding-gallery-copy">
                    <span className="mxac-expanding-gallery-count">
                      {index + 1} / {count}
                    </span>
                    {image.title ? (
                      <span className="mxac-expanding-gallery-title">{image.title}</span>
                    ) : null}
                    {image.text ? (
                      <span className="mxac-expanding-gallery-text">{image.text}</span>
                    ) : null}
                  </span>
                </>
              ),
            };
            return (
              <li
                className="mxac-expanding-gallery-item"
                key={`${index}-${image.src.slice(-80)}`}
                data-open={isOpen}
                style={
                  {
                    "--mxac-expanding-gallery-i": index,
                    "--mxac-expanding-gallery-on": isOpen ? 1 : 0,
                    "--mxac-expanding-gallery-any": open >= 0 ? 1 : 0,
                    "--mxac-expanding-gallery-after": open >= 0 && index > open ? 1 : 0,
                    "--mxac-expanding-gallery-before-edge": `${before}%`,
                    "--mxac-expanding-gallery-after-edge": `${after}%`,
                  } as CSSProperties
                }
              >
                <div className="mxac-expanding-gallery-glow" aria-hidden="true">
                  <img src={image.src} alt="" draggable={false} />
                </div>
                {image.href ? (
                  <a {...slice} href={image.href} draggable={false} />
                ) : (
                  <button type="button" {...slice} aria-expanded={isOpen} />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </EffectRoot>
  );
}
