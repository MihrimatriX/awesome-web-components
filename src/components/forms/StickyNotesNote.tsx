import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { Icon } from "../core/icons";
import { clamp, seededRandom } from "../core/utils";
import type { StickyNote, StickyNotesLabels } from "./StickyNotes";

export interface StickyNotesNoteProps {
  note: StickyNote;
  /** Place in the pile; a higher one lies on top. */
  level: number;
  editing: boolean;
  /** Just taken from a pad: it flies in. */
  fresh: boolean;
  /** Removed: it falls off the board. */
  falling: boolean;
  maxLength: number;
  helpId: string;
  labels: StickyNotesLabels;
  onTouch: () => void;
  onEdit: () => void;
  onEditEnd: (text: string) => void;
  onMove: (x: number, y: number, byKey: boolean) => void;
  onRecolor: () => void;
  onRemove: () => void;
}

/** Less than this many pixels is a click. */
const SLOP = 5;
const KEY_STEP = 0.04;

interface Drag {
  pointer: number;
  /** Pointer position minus note position, in pixels. */
  grabX: number;
  grabY: number;
  startX: number;
  startY: number;
  roomX: number;
  roomY: number;
  x: number;
  y: number;
  lastX: number;
  moving: boolean;
}

/** The same small tilt for the same id, on the server and in the browser. */
function tiltOf(id: string): number {
  let seed = 7;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) | 0;
  const next = seededRandom(seed);
  next();
  const tilt = next() * 2 - 1;
  return Math.sign(tilt) * (1 + Math.abs(tilt) * 2.6);
}

/** Letter size as a share of the note, so that short notes are written large. */
function letterSize(text: string): number {
  const words = text.split(/\s+/);
  const longest = Math.max(1, ...words.map((word) => word.length));
  const byArea = Math.sqrt(0.5 / Math.max(6, text.length + 4));
  return clamp(Math.min(byArea, 1.25 / longest), 0.05, 0.145);
}

export function StickyNotesNote({
  note,
  level,
  editing,
  fresh,
  falling,
  maxLength,
  helpId,
  labels,
  onTouch,
  onEdit,
  onEditEnd,
  onMove,
  onRecolor,
  onRemove,
}: StickyNotesNoteProps) {
  const ref = useRef<HTMLLIElement>(null);
  const gripRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const drag = useRef<Drag | null>(null);
  /** A drag ends with a click event too, which must not open the note. */
  const skipClick = useRef(false);
  /** Set while the note is written on, so that Escape and the blur after it do not both end it. */
  const open = useRef(false);
  const refocus = useRef(false);

  const x = clamp(Number(note.x) || 0, 0, 1);
  const y = clamp(Number(note.y) || 0, 0, 1);

  const place = (toX: number, toY: number) => {
    ref.current?.style.setProperty("--mxac-sticky-notes-x", String(toX));
    ref.current?.style.setProperty("--mxac-sticky-notes-y", String(toY));
  };

  // A drag writes to the element directly, so the values React last set may not be the ones there.
  useLayoutEffect(() => {
    if (!drag.current) place(x, y);
  });

  useEffect(() => {
    const area = textRef.current;
    if (!editing || !area) {
      // Only now is the grip visible again and able to take the focus.
      if (refocus.current) gripRef.current?.focus({ preventScroll: true });
      refocus.current = false;
      return;
    }
    open.current = true;
    area.focus({ preventScroll: true });
    area.setSelectionRange(area.value.length, area.value.length);
  }, [editing]);

  const finish = (returnFocus: boolean) => {
    if (!open.current) return;
    open.current = false;
    const value = textRef.current?.value.trim() ?? note.text;
    refocus.current = returnFocus;
    onEditEnd(value);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    onTouch();
    skipClick.current = false;
    const element = ref.current;
    const area = element?.parentElement;
    if (!element || !area || event.button !== 0 || !event.isPrimary) return;
    // From the start: a quick pull from the edge of a note has left it before the first move event.
    event.currentTarget.setPointerCapture(event.pointerId);
    const roomX = Math.max(0, area.clientWidth - element.offsetWidth);
    const roomY = Math.max(0, area.clientHeight - element.offsetHeight);
    drag.current = {
      pointer: event.pointerId,
      grabX: event.clientX - x * roomX,
      grabY: event.clientY - y * roomY,
      startX: event.clientX,
      startY: event.clientY,
      roomX,
      roomY,
      x,
      y,
      lastX: event.clientX,
      moving: false,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const now = drag.current;
    const element = ref.current;
    if (!now || !element || event.pointerId !== now.pointer) return;
    if (!now.moving) {
      if (Math.hypot(event.clientX - now.startX, event.clientY - now.startY) < SLOP) return;
      now.moving = true;
      element.dataset.dragging = "";
    }
    now.x = now.roomX ? clamp((event.clientX - now.grabX) / now.roomX, 0, 1) : now.x;
    now.y = now.roomY ? clamp((event.clientY - now.grabY) / now.roomY, 0, 1) : now.y;
    place(now.x, now.y);
    // The paper hangs behind the hand.
    const swing = clamp((event.clientX - now.lastX) * 0.9, -9, 9);
    element.style.setProperty("--mxac-sticky-notes-swing", `${swing.toFixed(1)}deg`);
    now.lastX = event.clientX;
  };

  const endDrag = (event: PointerEvent<HTMLButtonElement>, drop: boolean) => {
    const now = drag.current;
    if (!now || event.pointerId !== now.pointer) return;
    drag.current = null;
    ref.current?.removeAttribute("data-dragging");
    ref.current?.style.removeProperty("--mxac-sticky-notes-swing");
    if (!now.moving) return;
    // Back to the place in the props: an accepted move replaces it before the next frame, and a
    // controlled board that refuses the move needs the note back where it was.
    place(x, y);
    if (!drop) return;
    skipClick.current = true;
    onMove(now.x, now.y, false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? KEY_STEP * 4 : KEY_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      onTouch();
      onMove(x + move[0], y + move[1], true);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove();
    }
  };

  return (
    <li
      ref={ref}
      className="mxac-sticky-notes-note"
      data-editing={editing || undefined}
      data-fresh={fresh || undefined}
      data-falling={falling || undefined}
      inert={falling}
      style={
        {
          "--mxac-sticky-notes-x": x,
          "--mxac-sticky-notes-y": y,
          "--mxac-sticky-notes-tilt": `${tiltOf(note.id).toFixed(2)}deg`,
          "--mxac-sticky-notes-paper": note.color,
          "--mxac-sticky-notes-letter": letterSize(note.text || labels.placeholder).toFixed(4),
          zIndex: falling ? 999 : level,
        } as CSSProperties
      }
    >
      <div className="mxac-sticky-notes-sheet">
        <div className="mxac-sticky-notes-paper" aria-hidden="true" />
        <button
          ref={gripRef}
          type="button"
          className="mxac-sticky-notes-grip"
          data-grip={note.id}
          data-blank={!note.text || undefined}
          aria-label={labels.note.replace("{text}", () => note.text || labels.placeholder)}
          aria-describedby={helpId}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => endDrag(event, true)}
          onPointerCancel={(event) => endDrag(event, false)}
          onLostPointerCapture={(event) => endDrag(event, false)}
          onKeyDown={onKeyDown}
          onClick={() => {
            if (skipClick.current) skipClick.current = false;
            else onEdit();
          }}
        >
          <span>{note.text || labels.placeholder}</span>
        </button>
        {editing ? (
          <textarea
            ref={textRef}
            className="mxac-sticky-notes-text"
            defaultValue={note.text}
            maxLength={maxLength}
            placeholder={labels.placeholder}
            aria-label={labels.note.replace("{text}", () => note.text || labels.placeholder)}
            onInput={(event) =>
              ref.current?.style.setProperty(
                "--mxac-sticky-notes-letter",
                letterSize(event.currentTarget.value || labels.placeholder).toFixed(4),
              )
            }
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.nativeEvent.isComposing) return;
              const done = event.key === "Enter" && (event.ctrlKey || event.metaKey);
              if (event.key !== "Escape" && !done) return;
              event.preventDefault();
              finish(true);
            }}
            onBlur={() => finish(false)}
          />
        ) : null}
        <div className="mxac-sticky-notes-tools">
          <button
            type="button"
            className="mxac-sticky-notes-tool"
            aria-label={`${labels.recolor}: ${note.text || labels.placeholder}`}
            onPointerDown={onTouch}
            onClick={onRecolor}
          >
            <Icon name="palette" />
          </button>
          <button
            type="button"
            className="mxac-sticky-notes-tool"
            aria-label={`${labels.remove}: ${note.text || labels.placeholder}`}
            onClick={onRemove}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>
    </li>
  );
}
