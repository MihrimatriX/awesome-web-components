import { type KeyboardEvent, useEffect, useId, useRef } from "react";
import { Icon } from "../core/icons";

export interface TodoListRowProps {
  text: string;
  done: boolean;
  /** Why the row is folded away, if it is. */
  closed?: "filter" | "removed";
  /** Added by the user just now: it folds open. */
  fresh: boolean;
  editing: boolean;
  labels: { edit: string; save: string; cancel: string; remove: string };
  maxLength: number;
  onToggle: () => void;
  onEdit: () => void;
  /** `undefined` leaves the text as it was. */
  onEditEnd: (text?: string) => void;
  onRemove: () => void;
}

const keepFocus = (event: { preventDefault: () => void }) => event.preventDefault();

export function TodoListRow({
  text,
  done,
  closed,
  fresh,
  editing,
  labels,
  maxLength,
  onToggle,
  onEdit,
  onEditEnd,
  onRemove,
}: TodoListRowProps) {
  const checkId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  /** Set while an edit is open, so leaving the input after Enter or Escape does not end it twice. */
  const open = useRef(false);

  useEffect(() => {
    const input = inputRef.current;
    if (!editing || !input) return;
    open.current = true;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [editing]);

  const finish = (save: boolean, returnFocus: boolean) => {
    if (!open.current) return;
    open.current = false;
    const next = inputRef.current?.value.trim();
    if (returnFocus) editButtonRef.current?.focus();
    onEditEnd(save && next ? next : undefined);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    finish(event.key === "Enter", true);
  };

  return (
    <li
      className="mxac-todo-list-item"
      data-done={done || undefined}
      data-closed={closed}
      data-new={fresh || undefined}
      inert={closed !== undefined}
    >
      <div className="mxac-todo-list-clip">
        <div className="mxac-todo-list-row">
          <span className="mxac-todo-list-check">
            <input
              id={checkId}
              className="mxac-todo-list-checkbox"
              type="checkbox"
              checked={done}
              aria-label={editing ? text : undefined}
              onChange={onToggle}
            />
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect className="mxac-todo-list-box" x="2" y="2" width="20" height="20" rx="6.5" />
              <rect
                className="mxac-todo-list-fill"
                x="2"
                y="2"
                width="20"
                height="20"
                rx="6.5"
                pathLength={100}
              />
              <path className="mxac-todo-list-tick" d="m7 12.4 3.4 3.5L17 8.6" pathLength={100} />
            </svg>
          </span>
          {editing ? (
            <input
              ref={inputRef}
              className="mxac-todo-list-edit"
              type="text"
              defaultValue={text}
              maxLength={maxLength}
              aria-label={`${labels.edit}: ${text}`}
              enterKeyHint="done"
              onKeyDown={onKeyDown}
              onBlur={() => finish(true, false)}
            />
          ) : (
            <label className="mxac-todo-list-text" htmlFor={checkId}>
              <span className="mxac-todo-list-strike">{text}</span>
            </label>
          )}
          <div className="mxac-todo-list-tools">
            {/* The same two buttons save and cancel during an edit. They must not take the focus
                from the input first, as leaving it already saves. */}
            <button
              ref={editButtonRef}
              type="button"
              className="mxac-todo-list-button mxac-todo-list-tool"
              aria-label={`${editing ? labels.save : labels.edit}: ${text}`}
              onMouseDown={editing ? keepFocus : undefined}
              onClick={editing ? () => finish(true, true) : onEdit}
            >
              <Icon name={editing ? "check" : "edit"} />
            </button>
            <button
              type="button"
              className="mxac-todo-list-button mxac-todo-list-tool"
              data-danger={!editing || undefined}
              data-remove=""
              aria-label={`${editing ? labels.cancel : labels.remove}: ${text}`}
              onMouseDown={editing ? keepFocus : undefined}
              onClick={editing ? () => finish(false, true) : onRemove}
            >
              <Icon name={editing ? "close" : "trash"} />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}
