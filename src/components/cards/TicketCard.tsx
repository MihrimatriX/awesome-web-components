"use client";

import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";
import { barcode, LAYOUTS } from "./TicketCardShape";

export interface TicketItem {
  /** The big outlined number. Keep it to two or three characters. */
  label: string;
  /** Line on the main part. */
  title?: string;
  /** Short line on the stub, above the barcode. */
  text?: string;
  /** Fill colour of the number and the outline. */
  color?: string;
}

export interface TicketCardProps extends Omit<BaseProps, "defaultValue"> {
  /** The tickets, one to four. @default three tickets */
  items?: readonly TicketItem[];
  /** Index of the chosen ticket, or `null`, when you control the choice yourself. */
  value?: number | null;
  /** Ticket that starts chosen. @default null */
  defaultValue?: number | null;
  /** Called with the chosen index, or `null` when the chosen ticket is clicked again. */
  onValueChange?: (index: number | null) => void;
  /** Colour of the paper. @default "#fffaf0" */
  paperColor?: string;
  /** Colour of the text and the outlined number. @default "#26313b" */
  inkColor?: string;
  /** Any CSS background behind the tickets. The cut corners show it, `"transparent"` works too. */
  background?: string;
  /** Lift the tickets in turn until someone points at them. @default true */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly TicketItem[] = [
  { label: "01", title: "Opening night", text: "Fri 19:30", color: "#f4502f" },
  { label: "02", title: "Main stage", text: "Sat 20:00", color: "#6a4dff" },
  { label: "03", title: "Last encore", text: "Sun 21:15", color: "#00a37a" },
];

const DEFAULT_BACKGROUND = "radial-gradient(90% 120% at 50% 0%, #3b4a58, #1a222a)";

const styles = {
  id: "ticket-card",
  css: `
.mxac-root .mxac-ticket-card {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.7em;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-ticket-card-background);
  color: var(--mxac-ticket-card-ink);
  font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  font-size: min(calc(100cqw / (var(--mxac-ticket-card-count) * 15.7 + 1.9)), calc(100cqh / 23.6), 25px);
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-ticket-card-item {
  --mxac-ticket-card-on: 0;
  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  width: 14em;
  height: 20em;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  outline: none;
  background: none;
  box-shadow: none;
  color: inherit;
  font: inherit;
  text-align: center;
  text-transform: none;
  letter-spacing: 0;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  touch-action: manipulation;
  perspective: 46em;
}

.mxac-root .mxac-ticket-card-item:is(:focus-visible, [data-active], [aria-pressed="true"]) {
  --mxac-ticket-card-on: 1;
}

@media (hover: hover) {
  .mxac-root .mxac-ticket-card-item:hover { --mxac-ticket-card-on: 1; }
}

/* Each ticket leans its own way, like a hand of cards. */
.mxac-root .mxac-ticket-card-body {
  position: absolute;
  inset: 0;
  display: block;
  transform:
    translateY(calc(var(--mxac-ticket-card-on) * -0.5em))
    rotateX(var(--mxac-ticket-card-rx, 0deg))
    rotateY(var(--mxac-ticket-card-ry, 0deg))
    rotate(calc(var(--mxac-ticket-card-on) * var(--mxac-ticket-card-lean) * var(--mxac-ticket-card-swing, 1)))
    scale(calc(1 + var(--mxac-ticket-card-on) * 0.02));
  transition: transform 0.55s cubic-bezier(0.2, 0.9, 0.25, 1.15);
}

.mxac-root .mxac-ticket-card-body > svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.mxac-root .mxac-ticket-card-body > svg[data-layout="wide"] {
  display: none;
}

.mxac-root .mxac-ticket-card-paper {
  fill: var(--mxac-ticket-card-paper);
  fill-rule: evenodd;
  filter: drop-shadow(0 0.5em 0.55em rgba(6, 12, 18, 0.34));
}

.mxac-root .mxac-ticket-card-lines {
  fill: none;
  stroke: var(--mxac-ticket-card-ink);
  stroke-width: 0.13;
}

.mxac-root .mxac-ticket-card-hairline {
  stroke-width: 0.05;
  opacity: 0.55;
}

.mxac-root .mxac-ticket-card-tear {
  stroke-width: 0.1;
  stroke-dasharray: 0.38 0.34;
  opacity: 0.7;
}

.mxac-root .mxac-ticket-card-tint {
  stroke: var(--mxac-ticket-card-color);
  stroke-width: 0.16;
  opacity: var(--mxac-ticket-card-on);
  transition: opacity 0.45s ease;
}

.mxac-root .mxac-ticket-card-item:focus-visible .mxac-ticket-card-focus {
  opacity: 1;
}

.mxac-root .mxac-ticket-card-focus {
  stroke: var(--mxac-ticket-card-color);
  stroke-width: 0.5;
  opacity: 0;
}

.mxac-root .mxac-ticket-card-sheen {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  clip-path: var(--mxac-ticket-card-clip-tall);
}

.mxac-root .mxac-ticket-card-sheen::before {
  content: "";
  position: absolute;
  inset: -20% -10%;
  background: linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.85) 50%, transparent 62%);
  transform: translateX(calc(-100% + var(--mxac-ticket-card-on) * 200%));
  transition: transform 1s cubic-bezier(0.3, 0.6, 0.3, 1);
}

.mxac-root .mxac-ticket-card-number {
  position: absolute;
  top: 8.35em;
  left: 50%;
  display: block;
  transform: translate(-50%, -50%);
  white-space: nowrap;
}

.mxac-root .mxac-ticket-card-digits {
  display: block;
  color: transparent;
  font-family: "Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif;
  font-size: calc(6.5em * var(--mxac-ticket-card-fit));
  font-weight: 900;
  line-height: 1.1;
  letter-spacing: -0.02em;
  -webkit-text-stroke: max(0.022em, 1.2px) var(--mxac-ticket-card-ink);
}

/* A second copy of the number rises inside the outline with a slanted surface. */
.mxac-root .mxac-ticket-card-fill {
  --mxac-ticket-card-level: calc(112% - var(--mxac-ticket-card-on) * 132%);
  position: absolute;
  inset: 0;
  color: var(--mxac-ticket-card-color);
  -webkit-text-stroke-color: var(--mxac-ticket-card-color);
  clip-path: polygon(
    -10% calc(var(--mxac-ticket-card-level) + 14%),
    110% var(--mxac-ticket-card-level),
    110% 120%,
    -10% 120%
  );
  transition: clip-path 0.75s cubic-bezier(0.35, 0.1, 0.2, 1);
}

.mxac-root .mxac-ticket-card-title {
  position: absolute;
  top: 2.6em;
  left: 2.4em;
  right: 2.4em;
  display: block;
  overflow: hidden;
  font-size: calc(1.1em * var(--mxac-ticket-card-line));
  font-weight: 650;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-ticket-card-stub {
  position: absolute;
  left: 50%;
  top: 15.2em;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35em;
  width: 7.6em;
  transform: translateX(-50%);
}

.mxac-root .mxac-ticket-card-text {
  display: block;
  max-width: 100%;
  overflow: hidden;
  font-size: 1em;
  font-weight: 600;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-ticket-card-bars {
  display: block;
  width: 100%;
  height: 1.3em;
  fill: var(--mxac-ticket-card-ink);
}

@container (min-aspect-ratio: 1/1) and ((max-width: 500px) or (max-height: 270px)) {
  .mxac-root .mxac-ticket-card-title { top: 1.9em; left: 1.35em; right: 1.35em; font-size: calc(1.42em * var(--mxac-ticket-card-line)); }
  .mxac-root .mxac-ticket-card-text { display: none; }
  .mxac-root .mxac-ticket-card-stub { top: 15.55em; }
  .mxac-root .mxac-ticket-card-bars { height: 2.1em; }
}

@container (min-aspect-ratio: 1/1) and ((max-width: 340px) or (max-height: 200px)) {
  .mxac-root .mxac-ticket-card-title { display: none; }
  .mxac-root .mxac-ticket-card-number { top: 7.3em; }
  .mxac-root .mxac-ticket-card-digits { font-size: calc(7.2em * var(--mxac-ticket-card-fit)); }
}

/* Tall boxes: tickets lie on their side, stacked. */
@container (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-ticket-card[data-many] {
    flex-direction: column;
    gap: 1.2em;
    font-size: min(calc(100cqw / 24), calc(100cqh / (var(--mxac-ticket-card-count) * 10.8 + 1.6)), 25px);
  }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-item { --mxac-ticket-card-swing: 0.55; width: 22em; height: 9.6em; }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-body > svg[data-layout="tall"] { display: none; }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-body > svg[data-layout="wide"] { display: block; }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-sheen { clip-path: var(--mxac-ticket-card-clip-wide); }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-number { top: 4.8em; left: 5.9em; }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-digits { font-size: calc(4.7em * var(--mxac-ticket-card-fit)); }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-title {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    top: 50%;
    left: calc(9.7em / (1.15 * var(--mxac-ticket-card-word)));
    right: auto;
    width: calc(5.5em / (1.15 * var(--mxac-ticket-card-word)));
    font-size: calc(1.15em * var(--mxac-ticket-card-word));
    line-height: 1.2;
    text-align: left;
    white-space: normal;
    transform: translateY(-50%);
  }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-stub { top: 50%; left: 18.5em; width: 4.5em; gap: 0.5em; transform: translate(-50%, -50%); }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: 0.9em; line-height: 1.2; white-space: normal; }
  .mxac-root .mxac-ticket-card[data-many] .mxac-ticket-card-bars { width: 3.9em; height: 1.9em; }
}
`,
};

/** Font scale that lets a text with more than `fits` characters shrink a little before it is cut. */
const shrink = (text = "", fits: number) => clamp(fits / Math.max(1, text.length), 0.7, 1);

const longestWord = (text = "") =>
  text.split(/\s+/).reduce((longest, word) => (word.length > longest.length ? word : longest), "");

const STEPS_PER_TICKET = 130;
const STEPS_LIFTED = 96;

/** Marks the ticket the demo is showing; -1 clears it. Set on the nodes, so nothing re-renders. */
function showActive(list: Element | null, active: number) {
  Array.from(list?.children ?? []).forEach((child, index) => {
    child.toggleAttribute("data-active", index === active);
  });
}

/** Tickets with inward-curving corners; the outlined number fills up as a ticket lifts and tilts. */
export function TicketCard({
  items = DEFAULT_ITEMS,
  value,
  defaultValue = null,
  onValueChange,
  paperColor = "#fffaf0",
  inkColor = "#26313b",
  background = DEFAULT_BACKGROUND,
  autoPlay = true,
  paused,
  respectReducedMotion,
  ...rest
}: TicketCardProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = `mxac-ticket-card-${useId().replace(/[^\w-]/g, "")}`;
  const listRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(STEPS_PER_TICKET - 50);
  const [used, setUsed] = useState(false);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const chosen = value === undefined ? ownValue : value;
  const tickets = items.slice(0, 4);
  const demo = autoPlay && !used && chosen === null && tickets.length > 0;
  const bars = useMemo(() => [0, 1, 2, 3].map((index) => barcode(index * 97 + 11)), []);

  useVisibleLoop(
    listRef,
    () => {
      stepRef.current += 1;
      const step = stepRef.current % STEPS_PER_TICKET;
      if (step === 0) {
        showActive(
          listRef.current,
          (Math.floor(stepRef.current / STEPS_PER_TICKET) - 1) % tickets.length,
        );
      } else if (step === STEPS_LIFTED) showActive(listRef.current, -1);
    },
    { moving: demo && !stopped },
  );

  useEffect(() => {
    if (!demo) showActive(listRef.current, -1);
  }, [demo]);

  const takeOver = () => setUsed(true);

  const choose = (index: number) => {
    const next = chosen === index ? null : index;
    setOwnValue(next);
    onValueChange?.(next);
  };

  const tilt = (event: PointerEvent<HTMLButtonElement>) => {
    if (stopped || event.pointerType === "touch") return;
    const ticket = event.currentTarget;
    const box = ticket.getBoundingClientRect();
    const x = clamp((event.clientX - box.left) / box.width, 0, 1) - 0.5;
    const y = clamp((event.clientY - box.top) / box.height, 0, 1) - 0.5;
    ticket.style.setProperty("--mxac-ticket-card-rx", `${(-y * 22).toFixed(1)}deg`);
    ticket.style.setProperty("--mxac-ticket-card-ry", `${(x * 26).toFixed(1)}deg`);
  };

  const level = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.style.removeProperty("--mxac-ticket-card-rx");
    event.currentTarget.style.removeProperty("--mxac-ticket-card-ry");
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Tickets"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-ticket-card-count": Math.max(1, tickets.length),
        "--mxac-ticket-card-paper": paperColor,
        "--mxac-ticket-card-ink": inkColor,
        "--mxac-ticket-card-background": background,
        "--mxac-ticket-card-clip-tall": `url(#${id}-tall)`,
        "--mxac-ticket-card-clip-wide": `url(#${id}-wide)`,
      }}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        {LAYOUTS.map(({ name, w, h, edge }) => (
          <clipPath id={`${id}-${name}`} clipPathUnits="objectBoundingBox" key={name}>
            <path d={edge} transform={`scale(${1 / w} ${1 / h})`} />
          </clipPath>
        ))}
      </svg>
      <div className="mxac-ticket-card" data-many={tickets.length > 1 || undefined} ref={listRef}>
        {tickets.map((ticket, index) => (
          <button
            type="button"
            className="mxac-ticket-card-item"
            aria-pressed={chosen === index}
            aria-label={[ticket.label, ticket.title, ticket.text].filter(Boolean).join(", ")}
            onClick={() => choose(index)}
            onPointerEnter={used ? undefined : takeOver}
            onFocus={used ? undefined : takeOver}
            onPointerMove={tilt}
            onPointerLeave={level}
            style={
              {
                "--mxac-ticket-card-color":
                  ticket.color ?? DEFAULT_ITEMS[index % DEFAULT_ITEMS.length]!.color,
                // Labels longer than two characters shrink to stay inside the frame.
                "--mxac-ticket-card-fit": Math.min(1, 2.1 / Math.max(1, ticket.label.length)),
                "--mxac-ticket-card-line": shrink(ticket.title, 13),
                // The stacked tickets break the title, so there its longest word counts.
                "--mxac-ticket-card-word": shrink(longestWord(ticket.title), 8),
                "--mxac-ticket-card-lean": `${index % 2 ? 3 : -3.5}deg`,
              } as CSSProperties
            }
            key={index}
          >
            <span className="mxac-ticket-card-body">
              {LAYOUTS.map(({ name, w, h, edge, hole }) => (
                <svg
                  className="mxac-ticket-card-paper"
                  data-layout={name}
                  viewBox={`0 0 ${w} ${h}`}
                  aria-hidden="true"
                  key={name}
                >
                  <path d={chosen === index ? edge + hole : edge} />
                </svg>
              ))}
              {LAYOUTS.map(({ name, w, h, edge, frame, hairline, tear }) => (
                <svg
                  className="mxac-ticket-card-lines"
                  data-layout={name}
                  viewBox={`0 0 ${w} ${h}`}
                  aria-hidden="true"
                  key={name}
                >
                  <path className="mxac-ticket-card-focus" d={edge} />
                  <path d={frame} />
                  <path className="mxac-ticket-card-tint" d={frame} />
                  <path className="mxac-ticket-card-hairline" d={hairline} />
                  <path className="mxac-ticket-card-tear" d={tear} />
                </svg>
              ))}
              {ticket.title ? <span className="mxac-ticket-card-title">{ticket.title}</span> : null}
              <span className="mxac-ticket-card-number">
                <span className="mxac-ticket-card-digits">{ticket.label}</span>
                <span className="mxac-ticket-card-digits mxac-ticket-card-fill" aria-hidden="true">
                  {ticket.label}
                </span>
              </span>
              <span className="mxac-ticket-card-stub">
                {ticket.text ? <span className="mxac-ticket-card-text">{ticket.text}</span> : null}
                <svg
                  className="mxac-ticket-card-bars"
                  viewBox="0 0 60 10"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d={bars[index]} />
                </svg>
              </span>
              <span className="mxac-ticket-card-sheen" />
            </span>
          </button>
        ))}
      </div>
    </EffectRoot>
  );
}
