"use client";

import { type CSSProperties, type KeyboardEvent, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { menuToggleStyles } from "./MenuToggleStyles";

const VARIANTS = ["slant", "collapse", "spin", "arrow", "grid", "orbit"] as const;

/** How the lines turn into the closing sign. */
export type MenuToggleVariant = (typeof VARIANTS)[number];

export interface MenuToggleLink {
  label: string;
  /** Makes the entry a link; without it the entry is a button. */
  href?: string;
  /** Name of a built-in icon. */
  icon?: IconName;
}

export interface MenuToggleProps extends Omit<BaseProps, "onSelect"> {
  /** One button with its menu, or `"all"` for a wall with every variant. @default "all" */
  variant?: MenuToggleVariant | "all";
  /** Whether the menu is open, when you control it. In the wall it applies to every button. */
  open?: boolean;
  /** Start opened. @default false */
  defaultOpen?: boolean;
  /** Called when someone opens or closes a button. The automatic demo does not call it. */
  onOpenChange?: (open: boolean, variant: MenuToggleVariant) => void;
  /** Entries of the menu of a single button. With an empty list the button stands alone. */
  links?: readonly MenuToggleLink[];
  /** Called when an entry of the menu is chosen; the menu then closes. */
  onSelect?: (link: MenuToggleLink, index: number) => void;
  /** Accessible name of the button, also written on the menu. @default "Menu" */
  label?: string;
  /** Takes the place of the label while the menu is open. @default "Close" */
  closeLabel?: string;
  /** Colour of the lines and of the menu. @default "#1a1330" */
  color?: string;
  /** Backdrops, one per variant and used in turn. */
  colors?: readonly string[];
  /** Open and close by itself until someone uses it. @default false */
  autoPlay?: boolean;
}

const DEFAULT_LINKS: readonly MenuToggleLink[] = [
  { label: "Journal", icon: "edit" },
  { label: "Gallery", icon: "image" },
  { label: "Studio", icon: "palette" },
  { label: "Say hello", icon: "chat" },
];

const DEFAULT_COLORS = ["#ff8463", "#ffcb47", "#57d3a8", "#74bcff", "#ffa9cb", "#b9a2ff"] as const;

/** The wall starts as a checkerboard of open and closed, then one button after another turns over. */
const WALL_START = [true, false, true, false, true, false];
const WALL_ORDER = [1, 0, 3, 4, 5, 2];

function wallOpen(index: number, tick: number): boolean {
  const turns = Math.floor((tick - 1 - (WALL_ORDER[index] ?? 0)) / VARIANTS.length) + 1;
  return turns % 2 === 0 ? WALL_START[index] === true : !WALL_START[index];
}

const GRID = [12, 24, 36] as const;

function MenuToggleIcon({ variant, open }: { variant: MenuToggleVariant; open: boolean }) {
  return (
    <svg
      className="mxac-menu-toggle-icon"
      viewBox="0 0 48 48"
      data-variant={variant}
      data-open={open}
      aria-hidden="true"
    >
      <g>
        {variant === "slant" ? (
          <>
            <path d="M24 14H40" />
            <path d="M8 24H40" />
            <path d="M24 34H8" />
          </>
        ) : null}
        {variant === "collapse" ? (
          <>
            <path d="M8 14H40" />
            <path d="M8 24H40" />
            <path d="M8 34H40" />
          </>
        ) : null}
        {variant === "spin" ? (
          <>
            <path d="M8 14H40" />
            <path d="M8 24H40" />
            <path d="M40 24H8" />
            <path d="M8 34H40" />
          </>
        ) : null}
        {variant === "arrow" ? (
          <>
            <path d="M40 14H8" />
            <path d="M40 24H8" />
            <path d="M40 34H8" />
          </>
        ) : null}
        {variant === "orbit" ? (
          <>
            <path d="M8 14H40" />
            {/* Ten times the size and scaled back: browsers cut a dashed arc into visible corners. */}
            <path
              transform="scale(0.1)"
              d="M80 240H400C430 240 454 215 437.3 168.2A210 210 0 1 0 42.7 311.8A210 210 0 1 0 437.3 168.2"
            />
            <path d="M8 34H40" />
          </>
        ) : null}
        {variant === "grid" ? (
          <>
            <path d="M12 12 36 36" />
            <path d="M36 12 12 36" />
            {GRID.map((y) =>
              GRID.map((x) => (
                <circle
                  key={`${x}-${y}`}
                  cx={x}
                  cy={y}
                  r="3.9"
                  style={
                    {
                      transformOrigin: `${x}px ${y}px`,
                      // Only the four dots between the corners travel to the middle.
                      "--mxac-menu-toggle-to":
                        x === 24 || y === 24 ? `${24 - x}px ${24 - y}px` : "0px 0px",
                    } as CSSProperties
                  }
                />
              )),
            )}
          </>
        ) : null}
      </g>
    </svg>
  );
}

/** Menu buttons whose lines fall, spin, slide or swing into a closing sign: a colourful wall of six, or one with its menu. */
export function MenuToggle({
  variant = "all",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  links = DEFAULT_LINKS,
  onSelect,
  label = "Menu",
  closeLabel = "Close",
  color = "#1a1330",
  colors = DEFAULT_COLORS,
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: MenuToggleProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const panelId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [own, setOwn] = useState<Partial<Record<MenuToggleVariant, boolean>>>({});
  const [used, setUsed] = useState(false);
  const [tick, setTick] = useState(0);

  const wall = variant === "all";
  const demo = autoPlay && !used && controlledOpen === undefined;
  useDemoTimer(stageRef, () => setTick((current) => current + 1), {
    playing: demo && !stopped,
    everyMs: wall ? 620 : 2600,
    firstMs: 700,
  });

  const isOpen = (name: MenuToggleVariant): boolean => {
    if (controlledOpen !== undefined) return controlledOpen;
    if (demo) return wall ? wallOpen(VARIANTS.indexOf(name), tick) : stopped || tick % 2 === 1;
    return own[name] ?? defaultOpen;
  };

  /** Ends the demo and leaves every button as it is at that moment. */
  const takeOver = () => {
    if (!demo) return;
    setOwn(Object.fromEntries(VARIANTS.map((name) => [name, isOpen(name)])));
    setUsed(true);
  };

  const change = (name: MenuToggleVariant, next: boolean) => {
    takeOver();
    setOwn((current) => ({ ...current, [name]: next }));
    onOpenChange?.(next, name);
  };

  const backdrop = (name: MenuToggleVariant) =>
    colors[VARIANTS.indexOf(name) % Math.max(1, colors.length)] ?? DEFAULT_COLORS[0];

  const renderSingle = (name: MenuToggleVariant) => {
    const open = isOpen(name);
    if (!links.length) {
      return (
        <button
          type="button"
          className="mxac-menu-toggle-tile"
          style={{ "--mxac-menu-toggle-back": backdrop(name) } as CSSProperties}
          aria-label={label}
          aria-expanded={open}
          onClick={() => change(name, !open)}
        >
          <span className="mxac-menu-toggle-disc" />
          <MenuToggleIcon variant={name} open={open} />
        </button>
      );
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !open) return;
      event.stopPropagation();
      change(name, false);
      toggleRef.current?.focus({ preventScroll: true });
    };

    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: Escape closes the menu from any entry in it
      <div
        className="mxac-menu-toggle-single"
        style={{ "--mxac-menu-toggle-back": backdrop(name) } as CSSProperties}
        onKeyDown={closeOnEscape}
      >
        <div className="mxac-menu-toggle-card" data-open={open}>
          <button
            type="button"
            ref={toggleRef}
            className="mxac-menu-toggle-head"
            aria-label={label}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => change(name, !open)}
          >
            <span className="mxac-menu-toggle-words" aria-hidden="true">
              <span>{label}</span>
              <span>{closeLabel}</span>
            </span>
            <MenuToggleIcon variant={name} open={open} />
          </button>
          <ul id={panelId} className="mxac-menu-toggle-links" inert={!open}>
            {links.map((link, index) => {
              const shared = {
                className: "mxac-menu-toggle-link",
                onClick: () => {
                  onSelect?.(link, index);
                  change(name, false);
                  // The entry is about to be hidden, so the focus goes back to the button.
                  toggleRef.current?.focus({ preventScroll: true });
                },
                children: (
                  <>
                    {link.icon ? <Icon name={link.icon} /> : null}
                    <span>{link.label}</span>
                    <Icon name="arrowRight" className="mxac-menu-toggle-go" />
                  </>
                ),
              };
              return (
                <li
                  key={`${index}-${link.label}`}
                  className="mxac-menu-toggle-entry"
                  style={{ "--mxac-menu-toggle-i": index } as CSSProperties}
                >
                  {link.href ? (
                    <a {...shared} href={link.href} />
                  ) : (
                    <button {...shared} type="button" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={wall ? "Animated menu buttons" : "Menu"}
      defaultRole="group"
      styles={menuToggleStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{ "--mxac-menu-toggle-ink": color }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        ref={stageRef}
        className="mxac-menu-toggle"
        onPointerEnter={takeOver}
        onPointerDown={takeOver}
        onFocus={takeOver}
      >
        {wall ? (
          <div className="mxac-menu-toggle-wall">
            {VARIANTS.map((name) => {
              const open = isOpen(name);
              return (
                <button
                  key={name}
                  type="button"
                  className="mxac-menu-toggle-tile"
                  style={{ "--mxac-menu-toggle-back": backdrop(name) } as CSSProperties}
                  aria-label={`${label}, ${name}`}
                  aria-expanded={open}
                  onClick={() => change(name, !open)}
                >
                  <span className="mxac-menu-toggle-disc" />
                  <MenuToggleIcon variant={name} open={open} />
                  <span className="mxac-menu-toggle-name" aria-hidden="true">
                    {name}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          renderSingle(variant)
        )}
      </div>
    </EffectRoot>
  );
}
