"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";
import { RankListAvatar } from "./RankListAvatar";
import { rankListStyles } from "./RankListStyles";

export interface RankListItem {
  /** Different for every row, so a row can be followed when it changes places. Falls back to `name`. */
  id?: string;
  /** Who or what is ranked. The avatar shows its initials. */
  name: string;
  /** Small second line. */
  detail?: string;
  /** Numbers get thousands separators; a string is shown as it is. */
  score?: number | string;
  /** Colour of the avatar and of the rank number. By default each row gets one from a built-in set. */
  color?: string;
}

export interface RankListProps extends Omit<BaseProps, "onSelect"> {
  /** The rows, best first. Pass a new order and the rows travel to their new places. */
  items?: readonly RankListItem[];
  /** Written small after every score that is a number. @default "pts" */
  unit?: string;
  /** Colour of the backdrop. Its light and dark tones are mixed from it. @default "#3452ff" */
  background?: string;
  /** Bring rows forward in turn until someone points at, touches or focuses the list. @default false */
  autoPlay?: boolean;
  /** Called when a row is clicked or activated with the keyboard. `rank` starts at 1. */
  onSelect?: (item: RankListItem, rank: number) => void;
}

const DEFAULT_ITEMS: readonly RankListItem[] = [
  { name: "Ines Moreau", detail: "Trail running", score: 12480, color: "#f08a00" },
  { name: "Tobias Lund", detail: "Open water", score: 11930, color: "#8a4dff" },
  { name: "Amara Diallo", detail: "Road cycling", score: 11875, color: "#00a389" },
  { name: "Kenji Arai", detail: "Bouldering", score: 10640, color: "#e0328c" },
  { name: "Lucia Ferro", detail: "Rowing", score: 9985, color: "#ff5433" },
];

const COLORS = ["#ff5d3d", "#8a4dff", "#00a389", "#e0328c", "#d98200", "#1479e8", "#4b9d23"];

/** Demo turns: which place steps forward, and whether it then overtakes the one above. */
const DEMO_TURNS = [
  { place: 2, climb: false },
  { place: 2, climb: true },
  { place: 4, climb: false },
  { place: 4, climb: true },
  { place: 0, climb: false },
  { place: 3, climb: false },
  { place: 3, climb: true },
] as const;
const DEMO_MS = 1900;

const MOVE_MS = 720;
const MOVE_EASING = "cubic-bezier(0.3, 1.25, 0.4, 1)";

const itemId = (item: RankListItem) => item.id ?? item.name;

/** A colour that stays with the row, wherever it is ranked. */
function colorOf(item: RankListItem): string {
  if (item.color) return item.color;
  let hash = 7;
  for (const char of itemId(item)) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return COLORS[hash % COLORS.length]!;
}

/** Fixed locale: the server and the browser must write the same number. */
const scoreText = (score: number | string) =>
  typeof score === "number" ? score.toLocaleString("en-US") : score;

/** The row at `place` scores just enough to pass the one above it. */
function climb(items: readonly RankListItem[], place: number): readonly RankListItem[] {
  const climber = items[place];
  const passed = items[place - 1];
  if (!climber || !passed) return items;
  const next = [...items];
  next[place - 1] = { ...climber, score: Number(passed.score) + 35 };
  next[place] = passed;
  return next;
}

/** A leaderboard of white cards: the row you point at steps forward with its rank in huge type while the others lean back out of focus. */
export function RankList({
  items: givenItems,
  unit = "pts",
  background = "#3452ff",
  autoPlay = false,
  onSelect,
  paused,
  respectReducedMotion,
  ...rest
}: RankListProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const tops = useRef(new Map<string, number>());
  const moves = useRef(new Map<string, Animation>());

  const [demoItems, setDemoItems] = useState(DEFAULT_ITEMS);
  const items = givenItems ?? demoItems;
  const ids = items.map(itemId);
  const order = ids.join("\n");

  const [active, setActive] = useState<string | undefined>(() => (autoPlay ? ids[2] : undefined));
  const [touched, setTouched] = useState(false);
  const turn = useRef(1);

  // Places won or lost in the last change of order, for the small arrows.
  const [last, setLast] = useState<{ order: string; trend: Record<string, number> }>({
    order,
    trend: {},
  });
  if (last.order !== order) {
    const before = last.order.split("\n");
    const trend: Record<string, number> = {};
    ids.forEach((id, index) => {
      const was = before.indexOf(id);
      if (was >= 0) trend[id] = was - index;
    });
    setLast({ order, trend });
  }

  const activeIndex = active === undefined ? -1 : ids.indexOf(active);
  // The big numeral behind the list keeps its last value, so it never rolls back to 1.
  const [numeral, setNumeral] = useState(Math.max(0, activeIndex));
  if (activeIndex >= 0 && numeral !== activeIndex) setNumeral(activeIndex);

  useDemoTimer(
    scrollerRef,
    () => {
      const step = DEMO_TURNS[turn.current % DEMO_TURNS.length]!;
      turn.current += 1;
      const place = step.place % Math.max(1, items.length);
      // Only the sample data may be reordered; real rankings are not ours to change.
      if (step.climb && givenItems === undefined) setDemoItems(climb(items, place));
      else setActive(ids[place]);
    },
    { playing: autoPlay && !touched && !stopped, everyMs: DEMO_MS, firstMs: 3000 },
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: `order` is what moves the rows
  useLayoutEffect(() => {
    const before = tops.current;
    const after = new Map<string, number>();
    for (const [id, row] of rowRefs.current) {
      const top = row.offsetTop;
      after.set(id, top);
      const was = before.get(id);
      const isNew = was === undefined && before.size > 0;
      if (stopped || (!isNew && (was === undefined || was === top))) continue;
      if (isNew) {
        row.animate(
          [
            { opacity: 0, translate: "0 1.2em" },
            { opacity: 1, translate: "0 0" },
          ],
          {
            duration: 420,
            easing: "ease-out",
          },
        );
        continue;
      }
      // A row that is still travelling sets off from where it is on screen.
      const running = Number.parseFloat(getComputedStyle(row).translate.split(" ")[1] ?? "0") || 0;
      moves.current.get(id)?.cancel();
      moves.current.set(
        id,
        row.animate([{ translate: `0 ${was! - top + running}px` }, { translate: "0 0" }], {
          duration: MOVE_MS,
          easing: MOVE_EASING,
        }),
      );
    }
    tops.current = after;
  }, [order, stopped]);

  // A resize moves the rows too, but that is no reason to travel.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => {
      for (const [id, row] of rowRefs.current) tops.current.set(id, row.offsetTop);
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  // In a box that is too low the list scrolls: keep the demo's row in sight.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const row = activeIndex < 0 ? undefined : rowRefs.current.get(ids[activeIndex]!);
    if (!scroller || !row || touched) return;
    const top = row.offsetTop - (scroller.clientHeight - row.offsetHeight) / 2;
    scroller.scrollTo({ top, behavior: stopped ? "auto" : "smooth" });
  });

  const take = (id: string) => {
    setTouched(true);
    setActive(id);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Leaderboard"
      defaultRole="group"
      styles={rankListStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-rank-list-bg": background,
        // Past eight rows the list scrolls instead of shrinking further.
        "--mxac-rank-list-n": clamp(items.length, 1, 8),
      }}
    >
      <div className="mxac-rank-list">
        <div className="mxac-rank-list-numeral" data-on={activeIndex >= 0} aria-hidden="true">
          <div style={{ transform: `translateY(${-numeral}em)` }}>
            {ids.slice(0, 99).map((id, index) => (
              <span key={id}>{index + 1}</span>
            ))}
          </div>
        </div>
        <div className="mxac-rank-list-scroll" ref={scrollerRef}>
          <ol
            className="mxac-rank-list-rows"
            data-focus={activeIndex >= 0}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch" && touched) setActive(undefined);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setActive(undefined);
            }}
          >
            {items.map((item, index) => {
              const id = ids[index]!;
              const color = colorOf(item);
              const away = activeIndex < 0 ? 0 : index - activeIndex;
              const moved = last.trend[id] ?? 0;
              return (
                <li
                  className="mxac-rank-list-item"
                  key={id}
                  ref={(node) => {
                    if (node) rowRefs.current.set(id, node);
                    return () => {
                      rowRefs.current.delete(id);
                    };
                  }}
                  data-active={index === activeIndex}
                  style={
                    {
                      "--mxac-rank-list-color": color,
                      "--mxac-rank-list-side": Math.sign(away),
                      "--mxac-rank-list-away": Math.min(3, Math.abs(away)),
                      // A row on its way up passes over the ones it beats.
                      zIndex:
                        activeIndex < 0 ? (moved > 0 ? 2 : 1) : 10 - Math.min(9, Math.abs(away)),
                    } as CSSProperties
                  }
                >
                  <button
                    type="button"
                    className="mxac-rank-list-card"
                    onPointerEnter={(event) => event.pointerType !== "touch" && take(id)}
                    onFocus={() => take(id)}
                    onClick={() => {
                      take(id);
                      onSelect?.(item, index + 1);
                    }}
                  >
                    <span className="mxac-rank-list-face">
                      <RankListAvatar name={item.name} seed={id} color={color} />
                      <span className="mxac-rank-list-crown" data-on={index === 0}>
                        <svg viewBox="0 0 24 16" aria-hidden="true" focusable="false">
                          <path d="M2 14 1 3.5 7 8l5-7 5 7 6-4.5L22 14Z" />
                        </svg>
                      </span>
                    </span>
                    <span className="mxac-rank-list-who">
                      <span className="mxac-rank-list-name">{item.name}</span>
                      {item.detail ? (
                        <span className="mxac-rank-list-detail">{item.detail}</span>
                      ) : null}
                    </span>
                    {item.score !== undefined ? (
                      <span className="mxac-rank-list-score">
                        <span
                          className="mxac-rank-list-trend"
                          data-way={moved > 0 ? "up" : moved < 0 ? "down" : undefined}
                          aria-hidden="true"
                        >
                          {moved ? clamp(Math.abs(moved), 1, 99) : ""}
                        </span>
                        <span>{scoreText(item.score)}</span>
                        {unit && typeof item.score === "number" ? (
                          <span className="mxac-rank-list-unit">{unit}</span>
                        ) : null}
                      </span>
                    ) : null}
                    {/* The ordered list already tells the place to screen readers. */}
                    <span className="mxac-rank-list-rank" aria-hidden="true">
                      <span>{index + 1}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </EffectRoot>
  );
}
