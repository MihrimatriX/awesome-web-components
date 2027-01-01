"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp, toInt } from "../core/utils";
import { StickyNotesNote } from "./StickyNotesNote";
import { stickyNotesStyles } from "./StickyNotesStyles";

export interface StickyNote {
  /** Unique on the board. It also decides how the note is tilted. */
  id: string;
  text: string;
  /** Any CSS colour. */
  color: string;
  /** Place across the free part of the board, 0 (left) to 1 (right). */
  x: number;
  /** Place down the free part of the board, 0 (top) to 1 (bottom). */
  y: number;
}

export interface StickyNotesLabels {
  /** Name of a pad for screen readers; `{n}` becomes its number. */
  add: string;
  /** Name of a note for screen readers; `{text}` becomes what is written on it. */
  note: string;
  /** How to use a note with the keyboard, read out after its name. */
  help: string;
  /** Shown on a blank note. */
  placeholder: string;
  recolor: string;
  remove: string;
  /** Read out after a note was moved with the keyboard. */
  moved: string;
  /** Shown while the board has no notes. */
  empty: string;
}

export interface StickyNotesProps extends BaseProps {
  /** The notes, when you keep them yourself. Update them in `onNotesChange`. */
  notes?: readonly StickyNote[];
  /** Notes to start with when the component keeps them. Nothing is saved between visits. */
  defaultNotes?: readonly StickyNote[];
  /** Called with the new list after a note is added, moved, written on, recoloured or removed. */
  onNotesChange?: (notes: StickyNote[]) => void;
  /** Paper colours: one pad each to take new notes from. */
  colors?: readonly string[];
  /** What the notes stick to. @default "cork" */
  board?: "cork" | "paper";
  /** Longest text one note may have. @default 140 */
  maxLength?: number;
  /** Move a few notes around by itself until someone uses the board. Only without `notes`. @default false */
  autoPlay?: boolean;
  /** Any of the texts, to translate them. */
  labels?: Partial<StickyNotesLabels>;
}

const DEFAULT_COLORS = ["#ffe066", "#ff9eb5", "#8fdcc2", "#8ecbf5", "#ffb870"] as const;

/** Spread so that they lie clear of each other on a wide board and on an upright one. */
const DEFAULT_NOTES: readonly StickyNote[] = [
  { id: "basil", text: "Water the basil!", color: "#8fdcc2", x: 0.02, y: 0.04 },
  { id: "call", text: "Call Nora back before 5 pm", color: "#ff9eb5", x: 0.47, y: 0.31 },
  { id: "idea", text: "Idea: a tiny museum of lost buttons", color: "#ffe066", x: 0.97, y: 0.03 },
  { id: "market", text: "Lemons, rye bread, good olives", color: "#ffb870", x: 0.15, y: 0.96 },
  { id: "film", text: "Film night, Friday 8:30", color: "#8ecbf5", x: 0.79, y: 0.94 },
];

const DEFAULT_LABELS: StickyNotesLabels = {
  add: "New note from pad {n}",
  note: "Note: {text}",
  help: "Enter to write, arrow keys to move, Delete to remove",
  placeholder: "Write something",
  recolor: "Change colour",
  remove: "Remove note",
  moved: "{x}% across, {y}% down",
  empty: "Take a note from a pad",
};

/** Moves of the automatic demo: which note goes where, and when it changes colour. */
const DEMO_MOVES = [
  { note: 0, recolor: true },
  { note: 1, x: 0.47, y: 0.98 },
  { note: 0, x: 0.24, y: 0.07 },
  { note: 2, x: 0.73, y: 0.02 },
] as const;

/** A little longer than a removed note takes to fall. */
const FALL_MS = 420;

/** The emptiest of a grid of places, so a new note does not land on another one. */
function freePlace(notes: readonly StickyNote[]): { x: number; y: number } {
  let best = { x: 0.5, y: 0.4 };
  let widest = -1;
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 7; column++) {
      const x = 0.04 + (column / 6) * 0.9;
      const y = 0.06 + (row / 4) * 0.8;
      const room = Math.min(1, ...notes.map((note) => Math.hypot((note.x - x) * 1.6, note.y - y)));
      if (room > widest + 0.001) {
        widest = room;
        best = { x, y };
      }
    }
  }
  return best;
}

/** A pin board with sticky notes you can take from a pad, write on, drag about, recolour and peel off. */
export function StickyNotes({
  notes: controlledNotes,
  defaultNotes = DEFAULT_NOTES,
  onNotesChange,
  colors = DEFAULT_COLORS,
  board = "cork",
  maxLength = 140,
  autoPlay = false,
  labels,
  paused,
  respectReducedMotion,
  ...rest
}: StickyNotesProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const helpId = useId();
  const text = { ...DEFAULT_LABELS, ...labels };
  const longest = toInt(maxLength, 140, 1, 2000);
  const pads = colors.length ? colors : DEFAULT_COLORS;

  const [ownNotes, setOwnNotes] = useState<readonly StickyNote[]>(defaultNotes);
  const notes = controlledNotes ?? ownNotes;
  const [editing, setEditing] = useState<string>();
  /** Notes in the order they were last touched, the topmost last. */
  const [order, setOrder] = useState<readonly string[]>([]);
  const [fallen, setFallen] = useState<readonly StickyNote[]>([]);
  const [fresh, setFresh] = useState<string>();
  const [used, setUsed] = useState(false);
  const [message, setMessage] = useState("");

  const areaRef = useRef<HTMLUListElement>(null);
  const padsRef = useRef<HTMLDivElement>(null);
  const counter = useRef(0);
  const demoStep = useRef(0);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const running = timers.current;
    return () => {
      for (const timer of running) window.clearTimeout(timer);
      running.clear();
    };
  }, []);

  const raise = (id: string) =>
    setOrder((current) =>
      current[current.length - 1] === id ? current : [...current.filter((one) => one !== id), id],
    );

  useDemoTimer(
    areaRef,
    () => {
      // The second time round the notes go home, the last one first so that none is in the way.
      const back = Math.floor(demoStep.current / DEMO_MOVES.length) % 2 === 1;
      const at = demoStep.current % DEMO_MOVES.length;
      const move = DEMO_MOVES[back ? DEMO_MOVES.length - 1 - at : at]!;
      demoStep.current++;
      const target = notes[move.note];
      if (!target) return;
      raise(target.id);
      const home = defaultNotes.find((note) => note.id === target.id);
      let change: Partial<StickyNote>;
      if ("recolor" in move)
        change = {
          color: back && home ? home.color : pads[(pads.indexOf(target.color) + 1) % pads.length],
        };
      else change = back && home ? { x: home.x, y: home.y } : { x: move.x, y: move.y };
      setOwnNotes((current) =>
        current.map((note) => (note.id === target.id ? { ...note, ...change } : note)),
      );
    },
    {
      playing: autoPlay && !used && !stopped && controlledNotes === undefined,
      everyMs: 1500,
      firstMs: 900,
    },
  );

  const commit = (next: StickyNote[]) => {
    setUsed(true);
    if (controlledNotes === undefined) setOwnNotes(next);
    onNotesChange?.(next);
  };

  const patch = (id: string, change: Partial<StickyNote>) =>
    commit(notes.map((note) => (note.id === id ? { ...note, ...change } : note)));

  const add = (color: string) => {
    // The time keeps ids apart from those of an earlier visit, should the page save the notes.
    counter.current += 1;
    const id = `${Date.now().toString(36)}-${counter.current}`;
    setFresh(id);
    setEditing(id);
    raise(id);
    commit([...notes, { id, text: "", color, ...freePlace(notes) }]);
  };

  const remove = (note: StickyNote) => {
    const at = notes.findIndex((one) => one.id === note.id);
    const neighbour = notes[at + 1] ?? notes[at - 1];
    // Hand the focus on before the note it is in goes away.
    const grips = areaRef.current?.querySelectorAll<HTMLElement>("[data-grip]") ?? [];
    const next = Array.from(grips).find((grip) => grip.dataset.grip === neighbour?.id);
    (next ?? padsRef.current?.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });

    setFallen((current) => [...current.filter((one) => one.id !== note.id), note]);
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setFallen((current) => current.filter((one) => one.id !== note.id));
    }, FALL_MS);
    timers.current.add(timer);
    commit(notes.filter((one) => one.id !== note.id));
  };

  const moveTo = (note: StickyNote, x: number, y: number, byKey: boolean) => {
    const place = { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
    patch(note.id, place);
    if (!byKey) return;
    setMessage(
      text.moved
        .replace("{x}", String(Math.round(place.x * 100)))
        .replace("{y}", String(Math.round(place.y * 100))),
    );
  };

  const shown = [
    ...notes.map((note) => ({ note, falling: false })),
    // Still on the board: whoever keeps the notes turned the removal down.
    ...fallen
      .filter((gone) => !notes.some((note) => note.id === gone.id))
      .map((note) => ({ note, falling: true })),
  ];

  return (
    <EffectRoot
      {...rest}
      defaultHeight={480}
      label="Sticky notes"
      defaultRole="group"
      styles={stickyNotesStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
    >
      <div className="mxac-sticky-notes" data-board={board === "paper" ? "paper" : "cork"}>
        <span id={helpId} className="mxac-sticky-notes-sr">
          {text.help}
        </span>
        <ul ref={areaRef} className="mxac-sticky-notes-area">
          {shown.map(({ note, falling }) => (
            <StickyNotesNote
              key={note.id}
              note={note}
              level={order.indexOf(note.id) + 1}
              editing={editing === note.id && !falling}
              fresh={fresh === note.id}
              falling={falling}
              maxLength={longest}
              helpId={helpId}
              labels={text}
              onTouch={() => {
                setUsed(true);
                raise(note.id);
              }}
              onEdit={() => {
                setUsed(true);
                setEditing(note.id);
              }}
              onEditEnd={(next) => {
                setEditing((current) => (current === note.id ? undefined : current));
                if (next !== note.text) patch(note.id, { text: next });
              }}
              onMove={(x, y, byKey) => moveTo(note, x, y, byKey)}
              onRecolor={() =>
                patch(note.id, { color: pads[(pads.indexOf(note.color) + 1) % pads.length] })
              }
              onRemove={() => remove(note)}
            />
          ))}
        </ul>
        {notes.length === 0 ? <div className="mxac-sticky-notes-empty">{text.empty}</div> : null}
        <div ref={padsRef} className="mxac-sticky-notes-pads">
          {pads.map((color, index) => (
            <button
              key={index}
              type="button"
              className="mxac-sticky-notes-pad"
              style={{ "--mxac-sticky-notes-paper": color } as CSSProperties}
              aria-label={text.add.replace("{n}", String(index + 1))}
              onClick={() => add(color)}
            >
              <Icon name="plus" strokeWidth={2.2} />
            </button>
          ))}
        </div>
        <span className="mxac-sticky-notes-sr" role="status">
          {message}
        </span>
      </div>
    </EffectRoot>
  );
}
