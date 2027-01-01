"use client";

import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { toInt } from "../core/utils";
import { TodoListRow } from "./TodoListRow";
import { todoListStyles } from "./TodoListStyles";

export interface TodoListItem {
  /** Unique within the list. */
  id: string;
  text: string;
  done?: boolean;
}

export type TodoListFilter = "all" | "active" | "done";

export interface TodoListLabels {
  placeholder: string;
  add: string;
  all: string;
  active: string;
  done: string;
  /** `{n}` becomes the number of open items. */
  left: string;
  clear: string;
  edit: string;
  save: string;
  cancel: string;
  remove: string;
  /** Shown when the chosen filter has nothing to show. */
  empty: string;
}

export interface TodoListProps extends Omit<BaseProps, "title"> {
  /** The items, when you keep them yourself. Update them in `onItemsChange`. */
  items?: readonly TodoListItem[];
  /** Items to start with when the component keeps them. Nothing is saved between visits. */
  defaultItems?: readonly TodoListItem[];
  /** Called with the new list after an item is added, ticked, edited or deleted. */
  onItemsChange?: (items: TodoListItem[]) => void;
  /** Heading of the panel. @default "To do" */
  title?: string;
  /** Accent colour. @default "#4aa3ff" */
  color?: string;
  /** Backdrop colour behind the panel. @default "#1b202c" */
  background?: string;
  /** Longest text one item may have. @default 120 */
  maxLength?: number;
  /** Any of the texts, to translate or reword them. */
  labels?: Partial<TodoListLabels>;
}

const DEFAULT_ITEMS: readonly TodoListItem[] = [
  { id: "sketch", text: "Sketch the landing page", done: true },
  { id: "mira", text: "Send Mira the new colours" },
  { id: "tickets", text: "Book the train tickets" },
  { id: "plants", text: "Water the plants", done: true },
  { id: "read", text: "Read two chapters" },
];

const DEFAULT_LABELS: TodoListLabels = {
  placeholder: "Add something to do",
  add: "Add",
  all: "All",
  active: "Open",
  done: "Done",
  left: "{n} left",
  clear: "Clear done",
  edit: "Edit",
  save: "Save",
  cancel: "Cancel",
  remove: "Delete",
  empty: "Nothing here",
};

const FILTERS = ["all", "active", "done"] as const satisfies readonly TodoListFilter[];
/** A little longer than the row takes to close. */
const CLOSE_MS = 420;

/** A deleted item that stays on screen while its row closes. */
interface Ghost {
  item: TodoListItem;
  /** The item it stood under. */
  after?: string;
}

interface Shown {
  item: TodoListItem;
  ghost: boolean;
}

/** Puts the deleted rows back where they stood. */
function withGhosts(items: readonly TodoListItem[], ghosts: readonly Ghost[]): Shown[] {
  const shown: Shown[] = items.map((item) => ({ item, ghost: false }));
  for (const { item, after } of ghosts) {
    // Still in the list: whoever keeps the items turned the deletion down.
    if (shown.some((row) => row.item.id === item.id)) continue;
    const at = shown.findIndex((row) => row.item.id === after) + 1;
    shown.splice(at, 0, { item, ghost: true });
  }
  return shown;
}

/** A dark to-do panel: ticks that draw themselves, a line that strikes the text through, and rows that fold in and out. */
export function TodoList({
  items: controlledItems,
  defaultItems = DEFAULT_ITEMS,
  onItemsChange,
  title = "To do",
  color = "#4aa3ff",
  background = "#1b202c",
  maxLength = 120,
  labels,
  paused,
  respectReducedMotion,
  ...rest
}: TodoListProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const titleId = useId();
  const text = { ...DEFAULT_LABELS, ...labels };
  const longest = toInt(maxLength, 120, 1, 1000);

  const [ownItems, setOwnItems] = useState<readonly TodoListItem[]>(defaultItems);
  const items = controlledItems ?? ownItems;
  const [filter, setFilter] = useState<TodoListFilter>("all");
  const [editing, setEditing] = useState<string>();
  const [fresh, setFresh] = useState<string>();
  const [ghosts, setGhosts] = useState<readonly Ghost[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const counter = useRef(0);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const running = timers.current;
    return () => {
      for (const timer of running) window.clearTimeout(timer);
      running.clear();
    };
  }, []);

  const commit = (next: TodoListItem[]) => {
    if (controlledItems === undefined) setOwnItems(next);
    onItemsChange?.(next);
  };

  const rows = withGhosts(items, ghosts);
  const doneCount = items.filter((item) => item.done).length;
  const openCount = items.length - doneCount;
  const matches = (item: TodoListItem) =>
    filter === "all" || (filter === "done") === Boolean(item.done);
  const anyShown = items.some(matches);

  const add = () => {
    const input = inputRef.current;
    if (!input) return;
    const value = input.value.trim().slice(0, longest);
    input.focus();
    if (!value) return;
    // The time keeps ids apart from those of an earlier visit, should the page save the list.
    counter.current += 1;
    const id = `${Date.now().toString(36)}-${counter.current}`;
    input.value = "";
    setFresh(id);
    if (filter === "done") setFilter("all");
    commit([{ id, text: value, done: false }, ...items]);
    const scroller = listRef.current?.parentElement;
    if (scroller) scroller.scrollTop = 0;
  };

  /** Hands the focus to a neighbour before the row it is in goes away. */
  const leaveRow = (button: string) => {
    const open = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("li:not([inert])") ?? [],
    );
    const at = open.findIndex((row) => row.contains(document.activeElement));
    if (at === -1) return;
    const next = open[at + 1] ?? open[at - 1];
    (next?.querySelector<HTMLElement>(button) ?? inputRef.current)?.focus({ preventScroll: true });
  };

  const remove = (gone: readonly TodoListItem[]) => {
    const ids = new Set(gone.map((item) => item.id));
    const leaving = rows.flatMap(({ item }, index): Ghost[] =>
      ids.has(item.id) ? [{ item, after: rows[index - 1]?.item.id }] : [],
    );
    setGhosts((current) => [...current.filter((ghost) => !ids.has(ghost.item.id)), ...leaving]);
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setGhosts((current) => current.filter((ghost) => !ids.has(ghost.item.id)));
    }, CLOSE_MS);
    timers.current.add(timer);
    commit(items.filter((item) => !ids.has(item.id)));
  };

  const patch = (id: string, change: Partial<TodoListItem>) =>
    commit(items.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const onInputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    // Enter must not send a form around the component.
    event.preventDefault();
    add();
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={540}
      label="To-do list"
      defaultRole="group"
      styles={todoListStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-todo-list-color": color,
        "--mxac-todo-list-bg": background,
        "--mxac-todo-list-filter": FILTERS.indexOf(filter),
        "--mxac-todo-list-progress": items.length
          ? ((doneCount / items.length) * 100).toFixed(1)
          : 0,
      }}
    >
      <div className="mxac-todo-list">
        <div className="mxac-todo-list-panel">
          <div className="mxac-todo-list-head">
            <div id={titleId} className="mxac-todo-list-title">
              {title}
            </div>
            <div
              className="mxac-todo-list-ring"
              data-none={doneCount === 0 || undefined}
              aria-hidden="true"
            >
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="17.5" />
                <circle cx="20" cy="20" r="17.5" pathLength={100} />
              </svg>
              <span>
                {doneCount}/{items.length}
              </span>
            </div>
          </div>

          <div className="mxac-todo-list-add">
            <input
              ref={inputRef}
              className="mxac-todo-list-input"
              type="text"
              placeholder={text.placeholder}
              aria-label={text.placeholder}
              maxLength={longest}
              autoComplete="off"
              enterKeyHint="done"
              onKeyDown={onInputKey}
            />
            <button
              type="button"
              className="mxac-todo-list-button mxac-todo-list-plus"
              aria-label={text.add}
              onClick={add}
            >
              <Icon name="plus" strokeWidth={2.4} />
            </button>
          </div>

          <div className="mxac-todo-list-scroll">
            <ul ref={listRef} className="mxac-todo-list-items" aria-labelledby={titleId}>
              {rows.map(({ item, ghost }) => (
                <TodoListRow
                  key={item.id}
                  text={item.text}
                  done={Boolean(item.done)}
                  closed={ghost ? "removed" : matches(item) ? undefined : "filter"}
                  fresh={item.id === fresh}
                  editing={item.id === editing && !ghost}
                  labels={text}
                  maxLength={longest}
                  onToggle={() => {
                    if (filter !== "all") leaveRow('input[type="checkbox"]');
                    patch(item.id, { done: !item.done });
                  }}
                  onEdit={() => setEditing(item.id)}
                  onEditEnd={(next) => {
                    setEditing((current) => (current === item.id ? undefined : current));
                    if (next && next !== item.text) patch(item.id, { text: next });
                  }}
                  onRemove={() => {
                    leaveRow("[data-remove]");
                    remove([item]);
                  }}
                />
              ))}
            </ul>
            {anyShown ? null : (
              <div className="mxac-todo-list-empty">
                <Icon name={filter === "done" ? "leaf" : "check"} strokeWidth={1.6} />
                <span>{text.empty}</span>
              </div>
            )}
          </div>

          <div className="mxac-todo-list-foot">
            {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own border and legend */}
            <div className="mxac-todo-list-filters" role="group" aria-labelledby={titleId}>
              {FILTERS.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="mxac-todo-list-button mxac-todo-list-filter"
                  aria-pressed={filter === name}
                  onClick={() => setFilter(name)}
                >
                  {text[name]}
                </button>
              ))}
            </div>
            <span className="mxac-todo-list-count" role="status">
              {text.left.replace("{n}", String(openCount))}
            </span>
            <button
              type="button"
              className="mxac-todo-list-button mxac-todo-list-clear"
              data-idle={doneCount === 0 || undefined}
              disabled={doneCount === 0}
              onClick={() => {
                inputRef.current?.focus({ preventScroll: true });
                remove(items.filter((item) => item.done));
              }}
            >
              <Icon name="trash" />
              <span>{text.clear}</span>
            </button>
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
