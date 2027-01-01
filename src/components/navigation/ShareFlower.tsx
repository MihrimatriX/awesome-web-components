"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { shareFlowerStyles } from "./ShareFlowerStyles";

export interface ShareFlowerItem {
  /** Written in the middle while the petal is lit, and its accessible name. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Colour of the petal. Wins over `colors`. */
  color?: string;
  /** Makes the petal a link; without it the petal is a button. */
  href?: string;
}

export interface ShareFlowerProps extends Omit<BaseProps, "onSelect"> {
  /** The petals, clockwise from the top. Three to eight look best. */
  items?: readonly ShareFlowerItem[];
  /** Called when a petal is chosen. The flower then closes. */
  onSelect?: (item: ShareFlowerItem, index: number) => void;
  /** Whether the flower is open, when you control it. */
  open?: boolean;
  /** Start opened. @default false */
  defaultOpen?: boolean;
  /** Called when the visitor opens or closes the flower. */
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the button in the middle. @default "Share" */
  label?: string;
  /** Petal colours, used in turn. */
  colors?: readonly string[];
  /** Backdrop colour. @default "#dcd3fb" */
  background?: string;
  /** Bloom and close by itself until someone uses it. @default false */
  autoPlay?: boolean;
}

function glyph(path: string) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

const DEFAULT_ITEMS: readonly ShareFlowerItem[] = [
  {
    label: "Copy link",
    icon: glyph(
      "M10 13.9a4 4 0 0 0 5.9.3l3-3a4 4 0 0 0-5.7-5.7l-1.4 1.4M14 10.1a4 4 0 0 0-5.9-.3l-3 3a4 4 0 0 0 5.7 5.7l1.4-1.4",
    ),
  },
  { label: "Email", icon: "mail" },
  { label: "Message", icon: "chat" },
  { label: "Send", icon: glyph("M20.5 3.5 10.5 13.5M20.5 3.5 14 20.5l-3.5-7-7-3.5 17-6.5Z") },
  { label: "Save", icon: glyph("M6.5 4h11v16L12 15.8 6.5 20V4Z") },
  { label: "Like", icon: "heart" },
];

const DEFAULT_COLORS = ["#f0447c", "#f26a3d", "#2ba552", "#0d9aae", "#2f7dec", "#8a4fe8"] as const;

const DEMO_MS = 850;
const DONE_MS = 1300;
/** How far the closed petals are turned back. */
const TWIST = 140;

/** A frosted glass share button on top of a bud: it blooms into a flower of round icon petals and twists shut again. */
export function ShareFlower({
  items = DEFAULT_ITEMS,
  onSelect,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  label = "Share",
  colors = DEFAULT_COLORS,
  background = "#dcd3fb",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: ShareFlowerProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const menuId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const petalRefs = useRef<Array<HTMLElement | null>>([]);
  const [own, setOwn] = useState(defaultOpen);
  const [lit, setLit] = useState(-1);
  const [done, setDone] = useState(false);
  const [used, setUsed] = useState(false);
  const [tick, setTick] = useState(0);
  const focusPetal = useRef(-1);

  const count = items.length;
  const demo = autoPlay && !used && controlledOpen === undefined;
  useDemoTimer(stageRef, () => setTick((current) => current + 1), {
    playing: demo && !stopped,
    everyMs: DEMO_MS,
    firstMs: 350,
  });
  // One round: closed, open, every petal in turn, and the tick when it closes again.
  const beat = tick % (count + 2);
  const open = demo ? stopped || beat > 0 : (controlledOpen ?? own);
  const shownLit = !open ? -1 : demo ? (stopped ? -1 : beat - 2) : lit;
  const shownDone = demo ? !stopped && tick > 0 && beat === 0 : done;
  const litItem = items[shownLit];

  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => setDone(false), DONE_MS);
    return () => clearTimeout(timer);
  }, [done]);

  // A petal can only take the focus once the flower is open.
  useEffect(() => {
    if (!open || focusPetal.current < 0) return;
    petalRefs.current[focusPetal.current]?.focus({ preventScroll: true });
    focusPetal.current = -1;
  }, [open]);

  /** Ends the demo and keeps the flower as it is at that moment. */
  const takeOver = () => {
    if (!demo) return;
    setOwn(open);
    setUsed(true);
  };

  const change = (next: boolean) => {
    takeOver();
    setOwn(next);
    setLit(-1);
    setDone(false);
    if (next !== open) onOpenChange?.(next);
  };

  const closeToTrigger = () => {
    triggerRef.current?.focus({ preventScroll: true });
    change(false);
  };

  const choose = (item: ShareFlowerItem, index: number) => {
    onSelect?.(item, index);
    closeToTrigger();
    setDone(true);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      closeToTrigger();
      return;
    }
    const at = petalRefs.current.indexOf(document.activeElement as HTMLElement | null);
    const last = count - 1;
    const targets: Record<string, number> = {
      ArrowRight: at >= last ? 0 : at + 1,
      ArrowDown: at >= last ? 0 : at + 1,
      ArrowLeft: at <= 0 ? last : at - 1,
      ArrowUp: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined || !count) return;
    event.preventDefault();
    if (open) {
      petalRefs.current[next]?.focus({ preventScroll: true });
    } else {
      focusPetal.current = next;
      change(true);
    }
  };

  const handlePointerDown = (event: PointerEvent) => {
    takeOver();
    if (open && !(event.target as Element).closest("button, a")) change(false);
  };

  // Neighbours overlap a little; with many petals each one gets smaller.
  const petalSize = Math.min(1.12, 2 * Math.sin(Math.PI / Math.max(3, count)) * 1.12);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Share menu"
      defaultRole="group"
      styles={shareFlowerStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-share-flower-bg": background,
        "--mxac-share-flower-size": petalSize.toFixed(3),
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: keys and outside clicks add to the buttons inside */}
      <div
        ref={stageRef}
        className="mxac-share-flower"
        data-open={open}
        onPointerEnter={takeOver}
        onPointerDown={handlePointerDown}
        onFocus={takeOver}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (open && !demo && next && !event.currentTarget.contains(next)) change(false);
        }}
        onKeyDown={handleKeyDown}
      >
        <div
          id={menuId}
          className="mxac-share-flower-petals"
          role="menu"
          aria-label={label}
          inert={!open}
        >
          {items.map((item, index) => {
            const angle = (index * 360) / count;
            const shared = {
              className: "mxac-share-flower-petal",
              role: "menuitem",
              tabIndex: -1,
              "aria-label": item.label,
              "data-lit": shownLit === index || undefined,
              ref: (node: HTMLElement | null) => {
                petalRefs.current[index] = node;
              },
              onPointerEnter: () => setLit(index),
              onPointerLeave: () => setLit(-1),
              onFocus: () => setLit(index),
              onBlur: () => setLit(-1),
              onClick: () => choose(item, index),
              children: (
                <span className="mxac-share-flower-disc">
                  {typeof item.icon === "string" ? <Icon name={item.icon} /> : item.icon}
                </span>
              ),
            };
            return (
              <div
                key={`${index}-${item.label}`}
                className="mxac-share-flower-arm"
                role="none"
                data-lit={shownLit === index || undefined}
                style={
                  {
                    "--mxac-share-flower-angle": `${angle.toFixed(2)}deg`,
                    "--mxac-share-flower-shut": `${(angle - TWIST).toFixed(2)}deg`,
                    "--mxac-share-flower-i": index,
                    "--mxac-share-flower-back": count - 1 - index,
                    "--mxac-share-flower-color":
                      item.color ?? colors[index % Math.max(1, colors.length)] ?? DEFAULT_COLORS[0],
                  } as CSSProperties
                }
              >
                {item.href ? (
                  <a {...shared} href={item.href} draggable={false} />
                ) : (
                  <button {...shared} type="button" />
                )}
              </div>
            );
          })}
        </div>

        <button
          ref={triggerRef}
          type="button"
          className="mxac-share-flower-core"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          data-show={litItem ? "label" : shownDone ? "done" : open ? "close" : "share"}
          onClick={(event) => {
            // A click without a pointer comes from the keyboard, which goes on to the petals.
            if (!open && event.detail === 0) focusPetal.current = 0;
            change(!open);
          }}
        >
          <svg viewBox="0 0 24 24" data-name="share" aria-hidden="true">
            <path d="m8.5 10.7 7-4M8.5 13.3l7 4" />
            <circle cx="6.2" cy="12" r="2.6" />
            <circle cx="17.8" cy="5.4" r="2.6" />
            <circle cx="17.8" cy="18.6" r="2.6" />
          </svg>
          <svg viewBox="0 0 24 24" data-name="close" aria-hidden="true">
            <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
          </svg>
          <svg viewBox="0 0 24 24" data-name="done" aria-hidden="true">
            <path d="m5 12.5 4.7 4.7L19 7.5" />
          </svg>
          <span data-name="label" aria-hidden="true">
            {litItem?.label}
          </span>
        </button>
      </div>
    </EffectRoot>
  );
}
