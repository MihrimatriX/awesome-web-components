"use client";

import {
  type CSSProperties,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";
import { GlassNoticesScene } from "./GlassNoticesScene";
import { glassNoticesStyles } from "./GlassNoticesStyles";

export interface GlassNotice {
  /** Different for every notice, so it can be followed as others come and go. */
  id: string;
  title: string;
  /** What happened, in a line or two. */
  text?: string;
  /** Small note on the right, e.g. "2 min". */
  time?: string;
  /** Name of a built-in icon, or your own 1em-sized element. @default "bell" */
  icon?: IconName | ReactElement;
  /** Colour of the icon tile. Its icon is white, so pick a strong one. @default "#e0496d" */
  color?: string;
}

export interface GlassNoticesProps extends Omit<BaseProps, "onSelect"> {
  /** The notices, newest first. One you add slips in; one you remove slides away. */
  items?: readonly GlassNotice[];
  /** Called when a notice is dismissed. It hides by itself; remove it from `items` here to forget it for good. */
  onDismiss?: (item: GlassNotice) => void;
  /** Called when a notice is clicked. Without it the notices are plain text. */
  onSelect?: (item: GlassNotice) => void;
  /** Any CSS `background` (a colour, a gradient or a picture) in place of the drawn evening scene. */
  background?: string;
  /** Name of the dismiss buttons for screen readers. @default "Dismiss" */
  dismissLabel?: string;
  /** Shown when nothing is left. @default "All caught up" */
  emptyText?: string;
  /** Open and close the pile until someone points at, touches or focuses it. @default false */
  autoPlay?: boolean;
}

/** The first four lie there at the start; the demo deals the rest. */
const SAMPLES: readonly Omit<GlassNotice, "id">[] = [
  {
    title: "Mara Lindqvist",
    text: "Sent you the photos from Sunday",
    time: "now",
    icon: "image",
    color: "#e0496d",
  },
  {
    title: "Rain at six",
    text: "Take the long coat, it stays until late",
    time: "4 min",
    icon: "drop",
    color: "#2f7fe0",
  },
  {
    title: "Parcel delivered",
    text: "Left with the neighbour on the second floor",
    time: "12 min",
    icon: "home",
    color: "#14906a",
  },
  {
    title: "Battery at 20%",
    text: "About fifty minutes left",
    time: "1 h",
    icon: "bolt",
    color: "#c97a06",
  },
  {
    title: "New song added",
    text: "Jonas put one on the road trip list",
    time: "now",
    icon: "music",
    color: "#8052e0",
  },
  {
    title: "Dinner on Friday?",
    text: "Table for four, somewhere near the harbour",
    time: "now",
    icon: "chat",
    color: "#14906a",
  },
  {
    title: "Someone liked your sketch",
    text: "And two others saved it",
    time: "now",
    icon: "heart",
    color: "#e0496d",
  },
];

const START: readonly GlassNotice[] = SAMPLES.slice(0, 4).map((item, index) => ({
  ...item,
  id: `sample-${index}`,
}));

/** A little longer than a dismissed row takes to fly off. */
const LEAVE_MS = 520;
const DEMO_MS = 1700;

interface Row {
  item: GlassNotice;
  leaving: boolean;
  /** Arrived after the first render, so it makes an entrance. */
  fresh: boolean;
}

interface Pile {
  source: readonly GlassNotice[];
  dismissed: ReadonlySet<string>;
  rows: readonly Row[];
}

/** Brings the rows in line with the notices and keeps those that have just gone for their exit. */
function updatePile(
  old: Pile | undefined,
  source: readonly GlassNotice[],
  dismissed: ReadonlySet<string>,
): Pile {
  const hidden = new Set(source.filter(({ id }) => dismissed.has(id)).map(({ id }) => id));
  const rows: Row[] = source
    .filter(({ id }) => !hidden.has(id))
    .map((item) => {
      const was = old?.rows.find((row) => row.item.id === item.id && !row.leaving);
      return { item, leaving: false, fresh: was ? was.fresh : old !== undefined };
    });
  old?.rows.forEach((row, index) => {
    if (rows.some(({ item }) => item.id === row.item.id)) return;
    const above = old.rows[index - 1]?.item.id;
    const at = rows.findIndex(({ item }) => item.id === above) + 1;
    rows.splice(at, 0, { ...row, leaving: true });
  });
  return { source, dismissed: hidden, rows };
}

/** A tilted pile of frosted glass notices floating over an evening landscape; reach for it and they straighten into a readable list. */
export function GlassNotices({
  items,
  onDismiss,
  onSelect,
  background,
  dismissLabel = "Dismiss",
  emptyText = "All caught up",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: GlassNoticesProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const zoneRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  const [samples, setSamples] = useState(START);
  const source = items ?? samples;
  const [pile, setPile] = useState(() => updatePile(undefined, source, new Set()));
  if (pile.source !== source) setPile(updatePile(pile, source, pile.dismissed));

  const hide = (id: string) =>
    setPile((current) => updatePile(current, current.source, new Set([...current.dismissed, id])));

  const { rows } = pile;
  // Ids rather than the rows: a parent that renders often must not keep restarting the timer.
  const leavingIds = rows
    .filter((row) => row.leaving)
    .map((row) => row.item.id)
    .join("\n");
  useEffect(() => {
    if (!leavingIds) return undefined;
    const timer = setTimeout(
      () =>
        setPile((current) => ({
          ...current,
          rows: current.rows.filter((row) => !row.leaving),
        })),
      LEAVE_MS,
    );
    return () => clearTimeout(timer);
  }, [leavingIds]);

  const live = rows.filter((row) => !row.leaving);

  const turn = useRef(0);
  useDemoTimer(
    zoneRef,
    () => {
      const step = turn.current % 4;
      const round = Math.floor(turn.current / 4);
      turn.current += 1;
      if (step === 1) setOpen(true);
      if (step === 3) setOpen(false);
      // Only the samples come and go; real notices are not ours to touch.
      if (items !== undefined) return;
      if (step === 0) {
        const next = { ...SAMPLES[(4 + round) % SAMPLES.length]!, id: `sample-${4 + round}` };
        setSamples((current) => [next, ...current].slice(0, 9));
      }
      if (step === 2) {
        const gone = live[2];
        if (gone) hide(gone.item.id);
      }
    },
    { playing: autoPlay && !touched && !stopped, everyMs: DEMO_MS, firstMs: 700 },
  );

  // By touch the pile stays open until a tap lands somewhere else.
  useEffect(() => {
    if (!open || !touched) return undefined;
    const close = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "touch" && !zoneRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open, touched]);

  useEffect(() => {
    if (!open) zoneRef.current?.scrollTo({ top: 0, behavior: stopped ? "auto" : "smooth" });
  }, [open, stopped]);

  const reach = () => {
    setTouched(true);
    setOpen(true);
  };

  const leave = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    // Someone on the keyboard keeps the list; a button that was only clicked does not.
    if (!zoneRef.current?.querySelector(":focus-visible")) setOpen(false);
  };

  const dismiss = (item: GlassNotice) => {
    // Hand the focus on before the button it is on goes away.
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>(
        "li:not([inert]) .mxac-glass-notices-dismiss",
      ) ?? [],
    );
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    if (at >= 0) (buttons[at + 1] ?? buttons[at - 1])?.focus({ preventScroll: true });
    hide(item.id);
    onDismiss?.(item);
  };

  let place = -1;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Notifications"
      defaultRole="group"
      styles={glassNoticesStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-glass-notices-n": live.length,
        "--mxac-glass-notices-layers": clamp(live.length, 1, 4),
      }}
    >
      <div className="mxac-glass-notices" data-open={open}>
        {background ? (
          <div className="mxac-glass-notices-scene" style={{ background }} />
        ) : (
          <GlassNoticesScene />
        )}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: reaching for the pile opens it; the buttons inside do the work */}
        <div
          className="mxac-glass-notices-zone"
          ref={zoneRef}
          onPointerUp={(event) => {
            if (event.pointerType !== "touch") return;
            const hit = listRef.current?.contains(event.target as Node);
            if (hit && !open) reach();
            if (!hit) setOpen(false);
          }}
          onFocus={reach}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}
        >
          <ul
            className="mxac-glass-notices-list"
            ref={listRef}
            onPointerEnter={(event) => event.pointerType !== "touch" && reach()}
            onPointerLeave={leave}
            aria-live={items && !autoPlay ? "polite" : undefined}
          >
            {rows.map(({ item, leaving, fresh }) => {
              if (!leaving) place += 1;
              const index = Math.max(0, place);
              const body = (
                <>
                  <span className="mxac-glass-notices-title">{item.title}</span>
                  {item.text ? <span className="mxac-glass-notices-text">{item.text}</span> : null}
                </>
              );
              const icon = item.icon ?? "bell";
              return (
                <li
                  className="mxac-glass-notices-item"
                  key={item.id}
                  inert={leaving}
                  data-leaving={leaving || undefined}
                  data-deep={index > 3 || undefined}
                  style={
                    {
                      "--mxac-glass-notices-i": index,
                      "--mxac-glass-notices-layer": Math.min(index, 4),
                      "--mxac-glass-notices-color": item.color ?? "#e0496d",
                      zIndex: leaving ? 0 : 50 - Math.min(index, 49),
                    } as CSSProperties
                  }
                >
                  {/* The entrance has its own element, so it can't fight the row's transform. */}
                  <div
                    className="mxac-glass-notices-glass"
                    data-fresh={(fresh && !stopped) || undefined}
                  >
                    <span className="mxac-glass-notices-icon" aria-hidden="true">
                      {typeof icon === "string" ? <Icon name={icon} strokeWidth={2} /> : icon}
                    </span>
                    {onSelect ? (
                      <button
                        type="button"
                        className="mxac-glass-notices-body"
                        onClick={() => onSelect(item)}
                      >
                        {body}
                      </button>
                    ) : (
                      <span className="mxac-glass-notices-body">{body}</span>
                    )}
                    {item.time ? (
                      <span className="mxac-glass-notices-time">{item.time}</span>
                    ) : null}
                    <button
                      type="button"
                      className="mxac-glass-notices-dismiss"
                      aria-label={`${dismissLabel}: ${item.title}`}
                      onClick={() => dismiss(item)}
                    >
                      <Icon name="close" strokeWidth={2.2} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mxac-glass-notices-empty" data-on={live.length === 0}>
            {live.length === 0 ? (
              <>
                <Icon name="check" strokeWidth={2} />
                <span>{emptyText}</span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
