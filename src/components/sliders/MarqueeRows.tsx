"use client";

import {
  type CSSProperties,
  isValidElement,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";
import { type ImageItem, sceneItems } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps, SpeedProps } from "../core/types";
import { cx, toNumber } from "../core/utils";
import { styles } from "./MarqueeRowsStyles";

export interface MarqueeTag {
  label: string;
  icon?: IconName;
  /** Turns the tag into a link. */
  href?: string;
}

export interface MarqueePicture extends ImageItem {
  /** Turns the picture into a link. */
  href?: string;
}

/** A word, a tag with an icon or link, a picture, or any element of your own. */
export type MarqueeItem = string | MarqueeTag | MarqueePicture | ReactElement;

export interface MarqueeRow {
  items: MarqueeItem[];
  /** Height compared with the other rows. Defaults to 1, or 2.3 for a row with pictures. */
  size?: number;
  /** Which way the row runs. Rows take turns when it is left out. */
  direction?: "left" | "right";
  /** Speed compared with the other rows. Defaults to 1. */
  pace?: number;
}

export interface MarqueeRowsProps extends Omit<BaseProps, "onSelect">, SpeedProps {
  /** The rows from top to bottom; each holds words, tags, pictures or elements. @default three rows of tags and two of pictures */
  rows?: MarqueeRow[];
  /** Background. @default "#ffd43b" */
  background?: string;
  /** Colour of tags, outlines and text. @default "#17130a" */
  inkColor?: string;
  /** Fill of the highlighted tag and frame of the highlighted picture. @default "#ff3d5a" */
  accentColor?: string;
  /** Width of the fade at both edges, in percent of the box (0-40). @default 9 */
  fade?: number;
  /** Show pictures in black and white until they are highlighted. @default true */
  monochrome?: boolean;
  /** Highlight a passing item now and then until someone interacts. @default true */
  autoHighlight?: boolean;
  /** Called when an item is clicked or chosen with Enter. Makes every item operable. */
  onSelect?: (item: MarqueeItem, row: number, index: number) => void;
}

const PREFIX = "mxac-marquee-rows";
/** Enough for a wide screen; on a wider one the group stretches to the box instead. */
const MIN_ITEMS = 12;
/** Seconds one row height of travel takes. */
const PACE = 1.15;

const PICTURES = sceneItems(8, 480, 320);
const DEFAULT_ROWS: MarqueeRow[] = [
  {
    items: [
      { label: "Typography", icon: "edit" },
      "Motion",
      { label: "Colour", icon: "palette" },
      "Prototyping",
      { label: "Front end", icon: "code" },
      "Wireframes",
      { label: "Photography", icon: "camera" },
      "Layout",
    ],
  },
  { items: [PICTURES[0]!, PICTURES[3]!, PICTURES[1]!, PICTURES[2]!], pace: 0.8 },
  {
    items: [
      "Illustration",
      { label: "Sound", icon: "music" },
      "Storyboards",
      { label: "Launch", icon: "rocket" },
      "Identity",
      { label: "Systems", icon: "layers" },
      "Packaging",
      { label: "Web", icon: "globe" },
    ],
    pace: 1.15,
  },
  { items: [PICTURES[4]!, PICTURES[6]!, PICTURES[5]!, PICTURES[7]!], pace: 0.8 },
  {
    items: [
      { label: "Research", icon: "search" },
      "Workshops",
      { label: "Metrics", icon: "chart" },
      "Editorial",
      { label: "Lighting", icon: "sun" },
      "Copywriting",
      { label: "Accessibility", icon: "eye" },
      "Exhibitions",
    ],
  },
];

type Kind = "word" | "tag" | "picture" | "custom";

function kindOf(item: MarqueeItem): Kind {
  if (typeof item === "string") return "word";
  if (isValidElement(item)) return "custom";
  return "src" in (item as object) ? "picture" : "tag";
}

function nameOf(item: MarqueeItem): string {
  if (typeof item === "string") return item;
  if (isValidElement(item)) return "";
  if ("label" in item) return item.label;
  const picture = item as MarqueePicture;
  return picture.title ?? picture.alt ?? "";
}

const sizeOf = (row: MarqueeRow) =>
  toNumber(row.size, row.items.some((item) => kindOf(item) === "picture") ? 2.3 : 1, 0.4, 8);

/** Rough width in row heights, so short and long rows run at the same pace. */
function lengthOf(item: MarqueeItem, size: number): number {
  return kindOf(item) === "picture" || kindOf(item) === "custom"
    ? size * 1.5
    : nameOf(item).length * 0.27 + 1.5;
}

const hrefOf = (item: MarqueeItem) =>
  typeof item === "object" && !isValidElement(item) ? (item as MarqueeTag).href : undefined;

const isHex = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i;
/** Black or white, whichever reads better on a colour. */
function textOn(color: string): string {
  const parts = isHex.exec(color.trim());
  // The browser knows every other notation.
  if (!parts) return `oklch(from ${color} clamp(0.18, (0.7 - l) * 1000, 1) 0 0)`;
  const [r = 0, g = 0, b = 0] = parts
    .slice(1)
    .map((part) => (Number.parseInt(part, 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? "#14110b" : "#fff";
}

function Content({ item }: { item: MarqueeItem }) {
  if (typeof item === "string") return item;
  if (isValidElement(item)) return item;
  if ("label" in item) {
    return (
      <>
        {item.icon ? <Icon name={item.icon} strokeWidth={2.1} /> : null}
        {item.label}
      </>
    );
  }
  const picture = item as MarqueePicture;
  return (
    <>
      <img src={picture.src} alt={picture.alt ?? ""} draggable={false} decoding="async" />
      {picture.title ? <span aria-hidden="true">{picture.title}</span> : null}
    </>
  );
}

/** Rows of tags and pictures that run past each other without end and light up under the pointer. */
export function MarqueeRows({
  rows = DEFAULT_ROWS,
  background = "#ffd43b",
  inkColor = "#17130a",
  accentColor = "#ff3d5a",
  fade = 9,
  monochrome = true,
  autoHighlight = true,
  onSelect,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: MarqueeRowsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const [used, setUsed] = useState(false);
  const beat = useRef(0);
  const rate = toNumber(speed, 1, 0, 10);

  const shown = rows.filter((row) => row.items.length > 0);
  const units = (some: MarqueeRow[]) => some.reduce((sum, row) => sum + sizeOf(row), 0) || 1;
  const gaps = (some: MarqueeRow[]) => 0.34 * (some.length + 1);

  // The rate goes straight to the running animations: another duration would make them jump.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new rows bring new animations
  useEffect(() => {
    for (const track of stageRef.current?.querySelectorAll(`.${PREFIX}-track`) ?? []) {
      for (const animation of track.getAnimations()) animation.playbackRate = rate;
    }
  }, [rate, rows]);

  /** `hold` stops the item's row as well. */
  const light = (next: Element | null, hold = false) => {
    const stage = stageRef.current;
    stage?.querySelector("[data-lit]")?.removeAttribute("data-lit");
    next?.setAttribute("data-lit", hold ? "hold" : "");
  };

  /** Items of one row that can be seen whole, from left to right; cut ones when there is none. */
  const visibleItems = (rowNode: Element) => {
    const box = stageRef.current!.getBoundingClientRect();
    const seen = [...rowNode.querySelectorAll<HTMLElement>(`.${PREFIX}-item`)]
      .map((node) => ({ node, rect: node.getBoundingClientRect() }))
      .filter(({ rect }) => rect.right > box.left && rect.left < box.right);
    const whole = seen.filter(({ rect }) => rect.left >= box.left && rect.right <= box.right);
    return whole.length > 0 ? whole : seen;
  };
  const nearest = (rowNode: Element, x: number) => {
    let best: HTMLElement | null = null;
    let least = Number.POSITIVE_INFINITY;
    for (const { node, rect } of visibleItems(rowNode)) {
      const far = Math.abs((rect.left + rect.right) / 2 - x);
      if (far < least) {
        least = far;
        best = node;
      }
    }
    return best;
  };
  const visibleRows = () =>
    [...(stageRef.current?.children ?? [])].filter(
      (node) => (node as HTMLElement).offsetHeight > 0,
    );

  useDemoTimer(
    stageRef,
    () => {
      const lanes = visibleRows();
      const box = stageRef.current?.getBoundingClientRect();
      // Every other row, so the light travels all over the box.
      const lane = lanes[(beat.current * 2 + 1) % Math.max(1, lanes.length)];
      if (!lane || !box) return;
      const side = [0.5, 0.36, 0.64][beat.current % 3]!;
      light(nearest(lane, box.left + box.width * side));
      beat.current += 1;
    },
    { playing: autoHighlight && !used && !stopped, everyMs: 1900, firstMs: 500 },
  );

  const take = () => {
    if (used) return;
    setUsed(true);
    light(null);
  };

  const choose = (node: Element) => {
    const { row, index } = (node as HTMLElement).dataset;
    const item = shown[Number(row)]?.items[Number(index)];
    if (item !== undefined) onSelect?.(item, Number(row), Number(index));
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    const node = (event.target as Element).closest(`.${PREFIX}-item`);
    // A second tap on the same item lets its row run on.
    light(node?.hasAttribute("data-lit") ? null : node, true);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const lit = stage?.querySelector<HTMLElement>("[data-lit]");
    const lanes = visibleRows();
    if (!stage || event.target !== stage || lanes.length === 0) return;
    if (event.key === "Enter" || event.key === " ") {
      if (!lit) return;
      event.preventDefault();
      lit.click();
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const lane = lit?.closest(`.${PREFIX}-row`) ?? lanes[0]!;
    const box = stage.getBoundingClientRect();
    const at = lit?.getBoundingClientRect();
    const x = at ? (at.left + at.right) / 2 : box.left + box.width / 2;
    let next: HTMLElement | null = null;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const row = lanes[(lanes.indexOf(lane) + step + lanes.length) % lanes.length]!;
      next = nearest(row, x);
    } else {
      const line = visibleItems(lane).map(({ node }) => node);
      const from = lit ? line.indexOf(lit) : -1;
      next = lit ? (line[(from + step + line.length) % line.length] ?? null) : nearest(lane, x);
    }
    light(next);
    if (statusRef.current) statusRef.current.textContent = next?.dataset.name ?? "";
  };

  const renderItem = (item: MarqueeItem, r: number, i: number, key: number, copy: boolean) => {
    const kind = kindOf(item);
    const href = hrefOf(item);
    const shared = {
      key,
      className: cx(`${PREFIX}-item`, `${PREFIX}-${kind === "word" ? "tag" : kind}`),
      "data-row": r,
      "data-index": i,
      "data-name": nameOf(item) || undefined,
      "data-look": (i * 2 + r) % 3,
      "data-live": href || onSelect ? true : undefined,
      // The stage is the one tab stop; its arrow keys walk over the items.
      tabIndex: href || onSelect ? -1 : undefined,
      "aria-hidden": copy || undefined,
    };
    const { key: _, ...props } = shared;
    const pick = onSelect ? (node: Element) => choose(node) : undefined;
    if (href) {
      return (
        <a
          key={key}
          {...props}
          href={href}
          draggable={false}
          onClick={(e) => pick?.(e.currentTarget)}
        >
          <Content item={item} />
        </a>
      );
    }
    if (pick) {
      return (
        <button key={key} {...props} type="button" onClick={(e) => pick(e.currentTarget)}>
          <Content item={item} />
        </button>
      );
    }
    return (
      <span key={key} {...props}>
        <Content item={item} />
      </span>
    );
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={460}
      label="Rows of scrolling tags and pictures"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-bg`]: background,
        [`--${PREFIX}-ink`]: inkColor,
        [`--${PREFIX}-on-ink`]: textOn(inkColor),
        [`--${PREFIX}-accent`]: accentColor,
        [`--${PREFIX}-on-accent`]: textOn(accentColor),
        [`--${PREFIX}-fade`]: `${toNumber(fade, 9, 0, 40)}cqw`,
      }}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for form fields */}
      <div
        ref={stageRef}
        className={PREFIX}
        role="group"
        aria-roledescription="marquee"
        aria-label="Scrolling rows, arrow keys move between items"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: focus stops the rows and the arrow keys walk over them
        tabIndex={0}
        data-mono={monochrome || undefined}
        style={
          {
            [`--${PREFIX}-units`]: (units(shown) + gaps(shown)).toFixed(2),
            [`--${PREFIX}-units-short`]: (
              units(shown.slice(0, 3)) + gaps(shown.slice(0, 3))
            ).toFixed(2),
          } as CSSProperties
        }
        onPointerEnter={take}
        onAnimationStart={(event) => {
          // A row that was hidden in a low box comes back with a new animation at normal speed.
          const track = event.target as Element;
          if (!track.classList.contains(`${PREFIX}-track`)) return;
          for (const animation of track.getAnimations()) animation.playbackRate = rate;
        }}
        onPointerUp={onPointerUp}
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          if (!event.currentTarget.matches(":focus-visible")) return;
          take();
          const lane = visibleRows()[0];
          const box = event.currentTarget.getBoundingClientRect();
          if (lane) light(nearest(lane, box.left + box.width / 2));
        }}
        onBlur={() => light(null)}
      >
        {shown.map((row, r) => {
          const size = sizeOf(row);
          const repeats = Math.ceil(MIN_ITEMS / row.items.length);
          const group = Array.from({ length: repeats }, () => row.items).flat();
          const length = group.reduce((sum, item) => sum + lengthOf(item, size) + 0.3, 0);
          const seconds = (length * PACE) / toNumber(row.pace, 1, 0.05, 20);
          const right = (row.direction ?? (r % 2 ? "right" : "left")) === "right";
          return (
            <div
              key={r}
              className={`${PREFIX}-row`}
              style={{ [`--${PREFIX}-size`]: size } as CSSProperties}
            >
              <div
                className={`${PREFIX}-track`}
                style={{
                  animationDuration: `${seconds.toFixed(2)}s`,
                  animationDelay: `${(-seconds * ((r * 0.37 + 0.06) % 1)).toFixed(2)}s`,
                  animationDirection: right ? "reverse" : "normal",
                }}
              >
                {[0, 1].map((copy) => (
                  <div
                    key={copy}
                    className={`${PREFIX}-group`}
                    aria-hidden={copy ? true : undefined}
                  >
                    {group.map((item, i) =>
                      renderItem(
                        item,
                        r,
                        i % row.items.length,
                        i,
                        copy > 0 || i >= row.items.length,
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div ref={statusRef} className={`${PREFIX}-status`} aria-live="polite" />
    </EffectRoot>
  );
}
