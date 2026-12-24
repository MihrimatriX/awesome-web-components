import { useSyncExternalStore } from "react";

/** Anything `new Date()` accepts, or a Date. */
export type ClockValue = Date | string | number;

export interface ClockProps {
  /** Show a fixed time instead of the live clock. */
  value?: ClockValue;
  /** 24-hour (`13:05`) or 12-hour (`01:05`) format. @default true */
  use24HourClock?: boolean;
  /** Show the seconds digits. @default true */
  showSeconds?: boolean;
  /**
   * IANA time zone such as `"Europe/Istanbul"` or `"America/New_York"`.
   * Defaults to the viewer's own zone.
   */
  timeZone?: string;
}

function pad(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

function toDate(value: ClockValue | undefined): Date | null {
  if (value === undefined || value === null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function wallClock(date: Date, timeZone?: string): [number, number, number] {
  if (!timeZone) return [date.getHours(), date.getMinutes(), date.getSeconds()];

  let formatter = formatters.get(timeZone);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      });
    } catch {
      // Unknown zone: fall back to local time rather than throwing during render.
      return [date.getHours(), date.getMinutes(), date.getSeconds()];
    }
    formatters.set(timeZone, formatter);
  }

  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  return [read("hour") % 24, read("minute"), read("second")];
}

/** Splits a time into zero-padded "HH", "MM" and optionally "SS" strings. */
export function clockParts(
  date: Date | null,
  use24HourClock: boolean,
  showSeconds: boolean,
  timeZone?: string,
): string[] {
  if (!date) return showSeconds ? ["00", "00", "00"] : ["00", "00"];
  const [hours, minutes, seconds] = wallClock(date, timeZone);
  const parts = [use24HourClock ? hours : hours % 12 || 12, minutes, seconds];
  return (showSeconds ? parts : parts.slice(0, 2)).map(pad);
}

// One shared timer for every mounted clock, aligned to the start of each second.
let currentSecond = Math.floor(Date.now() / 1000);
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function tick() {
  const now = Date.now();
  currentSecond = Math.floor(now / 1000);
  for (const listener of listeners) listener();
  timer = setTimeout(tick, 1000 - (now % 1000) + 5);
}

// Nobody reads a clock in a hidden tab: stop there and catch up on return.
function onVisibilityChange() {
  clearTimeout(timer);
  if (!document.hidden) tick();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", onVisibilityChange);
    tick();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      clearTimeout(timer);
    }
  };
}

function getSnapshot(): number {
  if (listeners.size === 0) currentSecond = Math.floor(Date.now() / 1000);
  return currentSecond;
}

// The server and the hydrating client must agree, so both render a blank clock
// and the live time appears right after hydration (no mismatch warning).
const SERVER_SECOND = -1;
const getServerSnapshot = () => SERVER_SECOND;
const noopSubscribe = () => () => {};

/**
 * The current time, re-rendering once per second. With `value` set the clock is
 * controlled and no timer runs. Returns `null` during SSR and hydration.
 */
export function useClock(value: ClockValue | undefined): Date | null {
  const controlled = toDate(value);
  const second = useSyncExternalStore(
    controlled ? noopSubscribe : subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  if (controlled) return controlled;
  return second === SERVER_SECOND ? null : new Date(second * 1000);
}
