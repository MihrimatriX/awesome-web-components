"use client";

import { type CSSProperties, type MouseEvent, type PointerEvent, useRef, useState } from "react";
import { type ImageItem, sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { readableOn, toNumber } from "../core/utils";
import { styles } from "./PhotoCubeStyles";

export interface PhotoCubeImage extends ImageItem {
  /** Colour of the paper box below the lid, instead of `boxColor`. */
  color?: string;
}

export interface PhotoCubeProps extends Omit<BaseProps, "onSelect"> {
  /** The pictures, side by side (below each other in tall boxes). One to four look best. */
  images?: readonly PhotoCubeImage[];
  /** Colour of the paper box below the lid. @default "#fff4e2" */
  boxColor?: string;
  /** Height of the box, in widths of the flat picture (0.2-0.7). @default 0.46 */
  depth?: number;
  /** Colour of the table the pictures lie on. @default "#f4bd4a" */
  backdrop?: string;
  /** Fold the pictures in turn until the visitor takes over. @default true */
  autoPlay?: boolean;
  /** Called when a folded box is clicked or activated by keyboard. A first tap only folds it. */
  onSelect?: (image: PhotoCubeImage, index: number) => void;
}

const DEFAULT_IMAGES: readonly PhotoCubeImage[] = [
  {
    src: sceneImage("aurora", 720, 720),
    alt: "Green northern lights over snowy peaks",
    title: "Aurora",
    text: "Night colours",
  },
  {
    src: sceneImage("coast", 720, 720),
    alt: "Turquoise sea below soft clouds",
    title: "Coast",
    text: "Salt and sun",
  },
  {
    src: sceneImage("city", 720, 720),
    alt: "City skyline at dusk",
    title: "City",
    text: "After the last bus",
  },
];

const SIDES = ["top", "bottom", "left", "right"] as const;

const YAW = "--mxac-photo-cube-yaw";
const TILT = "--mxac-photo-cube-tilt";

/** The picture cut into a lid: its middle, four flaps and the four corners as glue tabs. */
function Lid({ src }: { src: string }) {
  const picture = <img src={src} alt="" draggable={false} />;
  return (
    <div className="mxac-photo-cube-lid">
      {SIDES.map((side) => (
        <div className="mxac-photo-cube-flap" data-side={side} key={side}>
          <div className="mxac-photo-cube-part">{picture}</div>
          {side === "top" || side === "bottom" ? (
            <>
              <div className="mxac-photo-cube-part mxac-photo-cube-tab" data-end="left">
                {picture}
              </div>
              <div className="mxac-photo-cube-part mxac-photo-cube-tab" data-end="right">
                {picture}
              </div>
            </>
          ) : null}
        </div>
      ))}
      <div className="mxac-photo-cube-part mxac-photo-cube-face">{picture}</div>
    </div>
  );
}

/** Flat pictures whose edges fold down in 3D, so each becomes the lid of a little paper box. */
export function PhotoCube({
  images = DEFAULT_IMAGES,
  boxColor = "#fff4e2",
  depth = 0.46,
  backdrop = "#f4bd4a",
  autoPlay = true,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: PhotoCubeProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const listRef = useRef<HTMLUListElement>(null);
  const press = useRef({ touch: false, wasOpen: false });
  const count = images.length;
  // A picture without a caption keeps the room for one, or it would hang lower than the others.
  const hasTitles = images.some((image) => image.title);
  const hasTexts = images.some((image) => image.text);
  // One box is folded from the start, so a page without motion shows the idea as well.
  const [open, setOpen] = useState(0);
  const [touched, setTouched] = useState(false);

  useDemoTimer(listRef, () => setOpen((current) => (current + 1) % count), {
    playing: autoPlay && !touched && !stopped && count > 0,
    everyMs: 2700,
    firstMs: 700,
  });

  const fold = (index: number) => {
    setTouched(true);
    setOpen(index);
  };
  const unfold = (index: number) => setOpen((current) => (current === index ? -1 : current));

  /** The box turns a little with the pointer, so its sides can be looked at. */
  const look = (event: PointerEvent<HTMLLIElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / Math.max(1, box.width) - 0.5;
    const y = (event.clientY - box.top) / Math.max(1, box.height) - 0.5;
    event.currentTarget.style.setProperty(YAW, `${(x * 36).toFixed(1)}deg`);
    event.currentTarget.style.setProperty(TILT, `${(y * 18).toFixed(1)}deg`);
  };

  const handleLeave = (event: PointerEvent<HTMLLIElement>, index: number) => {
    event.currentTarget.style.removeProperty(YAW);
    event.currentTarget.style.removeProperty(TILT);
    // A lifted finger leaves too; its box stays. So does one that the keyboard holds open.
    if (event.pointerType === "touch" || event.currentTarget.querySelector(":focus-visible"))
      return;
    unfold(index);
  };

  const handleClick = (event: MouseEvent, index: number) => {
    const { touch, wasOpen } = press.current;
    if (event.detail > 0 && touch) {
      if (wasOpen) unfold(index);
      else fold(index);
      if (!wasOpen) return;
    } else fold(index);
    const image = images[index];
    if (image) onSelect?.(image, index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Pictures that fold into boxes"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-photo-cube-n": Math.max(1, count) * 1.07,
        "--mxac-photo-cube-depth": toNumber(depth, 0.46, 0.2, 0.7),
        "--mxac-photo-cube-backdrop": backdrop,
        "--mxac-photo-cube-ink": readableOn(backdrop),
      }}
    >
      <div className="mxac-photo-cube">
        <ul className="mxac-photo-cube-list" ref={listRef}>
          {images.map((image, index) => (
            <li
              className="mxac-photo-cube-item"
              key={`${index}-${image.src.slice(-80)}`}
              data-open={open === index}
              style={{ "--mxac-photo-cube-paper": image.color ?? boxColor } as CSSProperties}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") fold(index);
              }}
              onPointerMove={look}
              onPointerLeave={(event) => handleLeave(event, index)}
            >
              <button
                type="button"
                className="mxac-photo-cube-hit"
                aria-label={image.title ?? image.alt ?? `Picture ${index + 1}`}
                aria-description={image.text}
                onPointerDown={(event) => {
                  press.current = {
                    touch: event.pointerType === "touch",
                    wasOpen: open === index && touched,
                  };
                }}
                onFocus={() => fold(index)}
                onBlur={() => unfold(index)}
                onClick={(event) => handleClick(event, index)}
              />
              <div className="mxac-photo-cube-view" aria-hidden="true">
                <div className="mxac-photo-cube-turn">
                  <div className="mxac-photo-cube-shadow" />
                  <div className="mxac-photo-cube-body">
                    {SIDES.map((side) => (
                      <div className="mxac-photo-cube-wall" data-side={side} key={side} />
                    ))}
                  </div>
                  <Lid src={image.src} />
                  <div className="mxac-photo-cube-flat">
                    <img src={image.src} alt="" draggable={false} />
                  </div>
                </div>
              </div>
              {hasTitles || hasTexts ? (
                <div className="mxac-photo-cube-caption" aria-hidden="true">
                  {image.title || "\u00a0"}
                  {hasTexts ? <span>{image.text || "\u00a0"}</span> : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </EffectRoot>
  );
}
