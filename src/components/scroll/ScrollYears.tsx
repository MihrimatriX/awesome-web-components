"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { useScrollProgress } from "../core/scroll";
import type { BaseProps } from "../core/types";
import { clamp, toInt } from "../core/utils";
import { inkStyle, labelStyle, noteStyle, REACH, rulerStyle } from "./ScrollYearsDrum";
import { PREFIX, styles } from "./ScrollYearsStyles";

export interface ScrollYearsItem {
  /** The big number or word on the drum. Keep it short. */
  label: string;
  /** Headline beside it. */
  title?: string;
  text?: string;
}

export interface ScrollYearsProps extends Omit<BaseProps, "onChange"> {
  /** What is on the drum, top to bottom: a `label` with an optional `title` and `text`, or plain strings. */
  items?: (ScrollYearsItem | string)[];
  /** Index in the middle, when the parent controls it. Pair it with `onChange`. */
  index?: number;
  /** Index the component starts with when it keeps its own state. @default 2 */
  defaultIndex?: number;
  /** Called with the index that reached the middle. */
  onChange?: (index: number) => void;
  /** Colour that is written into the middle label. @default "#e9ff4f" */
  color?: string;
  /** Colour of the outlined labels and the ruler. @default "#b3bcff" */
  outlineColor?: string;
  /** @default "#2431d6" */
  backgroundColor?: string;
  /** Turn by itself until someone scrolls, clicks or uses a key. @default true */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: ScrollYearsItem[] = [
  { label: "2019", title: "A borrowed table", text: "Two friends, one lamp, a stack of paper." },
  { label: "2020", title: "The first press", text: "Bought used, repaired twice, still running." },
  { label: "2021", title: "Ink on everything", text: "Forty posters in a single winter." },
  { label: "2022", title: "A room of our own", text: "Tall windows and a floor that creaks." },
  { label: "2023", title: "Colour arrives", text: "Seven new inks, one of them by accident." },
  { label: "2024", title: "Open evenings", text: "The neighbours print their own cards." },
  { label: "2025", title: "The long book", text: "Three hundred pages, bound by hand." },
  { label: "2026", title: "Still printing", text: "The same lamp, much better chairs." },
];

/** How softly the drum trails the scroll; slow enough to see the lines run in. */
const INK_MS = 260;

const toItem = (item: ScrollYearsItem | string): ScrollYearsItem =>
  typeof item === "string" ? { label: item } : item;

/** A drum of big outlined numbers; the one in the middle is filled with colour line by line. */
export function ScrollYears({
  items = DEFAULT_ITEMS,
  index,
  defaultIndex = 2,
  onChange,
  color = "#e9ff4f",
  outlineColor = "#b3bcff",
  backgroundColor = "#2431d6",
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: ScrollYearsProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId();
  const list = items.map(toItem);
  // Compared by content: a parent that writes the list inline passes a new one on every render.
  const content = JSON.stringify(list);
  const last = Math.max(0, list.length - 1);
  const [first] = useState(() => toInt(index ?? defaultIndex, 0, 0, last));
  const [active, setActive] = useState(first);
  const current = Math.min(active, last);
  const [used, setUsed] = useState(false);
  // One render with a fixed position puts the drum there before it follows the scroll again.
  const [fixed, setFixed] = useState<number | undefined>(first / Math.max(1, last));
  useLayoutEffect(() => {
    if (fixed !== undefined) setFixed(undefined);
  }, [fixed]);

  const stageRef = useRef<HTMLDivElement>(null);
  const motion = useRef({
    reported: first,
    /** Where a jump is heading; labels passed on the way are not reported. */
    target: null as number | null,
    forward: true,
    content,
    /** Drawn position. It trails the scroll, so you can watch the lines run in. */
    shown: first,
    /** Position of the last `draw`; NaN makes the next one place every label. */
    drawn: Number.NaN,
    /** Scroll distance from the first label to the last in the box of now. */
    way: 0,
  });

  const report = (next: number) => {
    if (next === motion.current.reported) return;
    motion.current.reported = next;
    setActive(next);
    onChange?.(next);
  };

  const draw = (at: number, speed: number, deltaMs: number) => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const gap = at * last - motion.current.shown;
    const settled = stopped || Math.abs(gap) < 0.001;
    const position = at * last - (settled ? 0 : gap * Math.exp(-deltaMs / INK_MS));
    motion.current.shown = position;
    const before = motion.current.drawn;
    motion.current.drawn = position;
    const place = (name: string, style: (offset: number) => CSSProperties) => {
      stage.querySelectorAll<HTMLElement>(`.${PREFIX}-${name}`).forEach((node, i) => {
        // Hidden before and hidden now: nothing to write.
        if (Math.abs(i - position) > REACH && Math.abs(i - before) > REACH) return;
        Object.assign(node.style, style(i - position));
      });
    };
    place("label", labelStyle);
    place("ink", inkStyle);
    place("note", noteStyle);
    const ruler = stage.querySelector<HTMLElement>(`.${PREFIX}-ruler`);
    if (ruler) Object.assign(ruler.style, rulerStyle(position));
    // A parent that did not take the new index keeps its own.
    if (
      speed === 0 &&
      fixed === undefined &&
      index !== undefined &&
      motion.current.target === null
    ) {
      const own = toInt(index, 0, 0, last);
      if (own !== motion.current.reported) go(own);
    }
    return !settled;
  };

  /**
   * After a resize the browser moves the scroll position by itself, which is not a choice
   * of someone: put the same label back.
   */
  const resized = () => {
    const scroller = stageRef.current?.closest<HTMLElement>(`.${PREFIX}`);
    const way = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
    if (!scroller || way === motion.current.way) return false;
    motion.current.way = way;
    scroller.scrollTop = (motion.current.reported / Math.max(1, last)) * way;
    return true;
  };

  const { goTo, redraw, scrollerProps } = useScrollProgress({
    progress: fixed,
    autoPlay: false,
    stopped,
    glideMs: 1000,
    draw,
    onProgressChange: (at) => {
      if (resized()) return;
      const { target } = motion.current;
      const next = Math.round(at * last);
      if (target !== null) {
        if (Math.abs(at * last - target) < 0.02) motion.current.target = null;
        return;
      }
      report(next);
    },
  });

  const go = (next: number) => {
    const goal = clamp(next, 0, last);
    motion.current.target = goal === motion.current.reported ? null : goal;
    goTo(goal / Math.max(1, last));
    report(goal);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new index from outside moves the drum
  useEffect(() => {
    if (index === undefined) return;
    const next = toInt(index, 0, 0, last);
    if (next !== motion.current.reported) go(next);
  }, [index]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new labels need their places
  useLayoutEffect(() => {
    if (motion.current.content === content) return;
    motion.current.content = content;
    motion.current.drawn = Number.NaN;
    motion.current.way = 0;
    motion.current.reported = Math.min(motion.current.reported, last);
    motion.current.shown = motion.current.reported;
    setFixed(motion.current.reported / Math.max(1, last));
    resized();
    redraw();
  }, [content, last, redraw]);

  useDemoTimer(
    stageRef,
    () => {
      const state = motion.current;
      if (state.reported >= last) state.forward = false;
      if (state.reported <= 0) state.forward = true;
      go(state.reported + (state.forward ? 1 : -1));
    },
    { playing: autoPlay && !used && !stopped && last > 0, everyMs: 2300, firstMs: 900 },
  );

  /** From here on the scroll position decides, even in the middle of a jump. */
  const takeOver = () => {
    motion.current.target = null;
    setUsed(true);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      PageDown: current + 3,
      PageUp: current - 3,
      Home: 0,
      End: last,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    setUsed(true);
    // Past the ends the key goes on to scroll the page.
    if (clamp(next, 0, last) === current) return;
    event.preventDefault();
    go(next);
  };

  const onClick = (event: MouseEvent) => {
    const label = (event.target as Element).closest<HTMLElement>("[data-index]");
    if (label) go(Number(label.dataset.index));
  };

  const notes = list.some(({ title, text }) => title || text);
  const chars = Math.max(2, ...list.map(({ label }) => label.length));

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Timeline"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-color`]: color,
        [`--${PREFIX}-line`]: outlineColor,
        [`--${PREFIX}-page`]: backgroundColor,
        [`--${PREFIX}-chars`]: chars,
        [`--${PREFIX}-wide`]: notes ? 96 : 145,
      }}
    >
      <div
        {...scrollerProps}
        ref={scrollerProps.ref as RefObject<HTMLDivElement | null>}
        className={PREFIX}
        role="listbox"
        tabIndex={0}
        aria-label="Scroll or use the arrow keys to choose"
        aria-activedescendant={`${id}-${current}`}
        data-notes={notes || undefined}
        onWheel={takeOver}
        onPointerDown={takeOver}
        onKeyDown={onKeyDown}
        onClick={onClick}
      >
        <div
          className={`${PREFIX}-track`}
          role="presentation"
          style={{ height: `calc(100% + ${last} * var(--${PREFIX}-step))` }}
        >
          {list.map((_, i) => (
            <div
              key={i}
              className={`${PREFIX}-snap`}
              role="presentation"
              style={{ [`--${PREFIX}-at`]: i } as CSSProperties}
            />
          ))}
          <div className={`${PREFIX}-stage`} ref={stageRef} role="presentation">
            <div className={`${PREFIX}-drum`} role="presentation">
              {list.map(({ label, title, text }, i) => (
                <div
                  key={i}
                  id={`${id}-${i}`}
                  className={`${PREFIX}-label`}
                  data-index={i}
                  role="option"
                  tabIndex={-1}
                  aria-selected={i === current}
                  aria-label={[label, title, text].filter(Boolean).join(". ")}
                  style={labelStyle(i - first)}
                >
                  {label}
                  <span className={`${PREFIX}-ink`} style={inkStyle(i - first)} aria-hidden="true">
                    {label}
                  </span>
                </div>
              ))}
            </div>
            {notes ? <div className={`${PREFIX}-pointer`} aria-hidden="true" /> : null}
            {notes
              ? list.map(({ title, text }, i) => (
                  <div
                    key={i}
                    className={`${PREFIX}-note`}
                    style={noteStyle(i - first)}
                    aria-hidden="true"
                  >
                    <div>
                      {title ? <span className={`${PREFIX}-title`}>{title}</span> : null}
                      {text ? <span className={`${PREFIX}-text`}>{text}</span> : null}
                    </div>
                  </div>
                ))
              : null}
            <div className={`${PREFIX}-ruler`} style={rulerStyle(first)} aria-hidden="true">
              {list.map((_, i) => (
                <div key={i} className={`${PREFIX}-tick`} style={{ top: `${i * 100}%` }} />
              ))}
            </div>
            <div className={`${PREFIX}-hand`} aria-hidden="true" />
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
