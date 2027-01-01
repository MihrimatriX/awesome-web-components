"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import type { BaseProps } from "../core/types";
import { nineDotsMenuStyles } from "./NineDotsMenuStyles";

export interface NineDotsMenuItem {
  /** Shown on the tile while it is lit, and its accessible name. */
  label: string;
  /** Name of a built-in icon, or your own 1em-sized element. */
  icon: IconName | ReactElement;
  /** Neon colour of the dot and its tile. Wins over `colors`. */
  color?: string;
  /** Makes the tile a link; without it the tile is a button. */
  href?: string;
}

export interface NineDotsMenuProps extends Omit<BaseProps, "onSelect"> {
  /**
   * Up to eight tiles in reading order. They sit around the middle one, which closes the menu;
   * places without an item stay small dots.
   */
  items?: readonly NineDotsMenuItem[];
  /** Called when a tile is chosen. The menu then folds back into dots. */
  onSelect?: (item: NineDotsMenuItem, index: number) => void;
  /** Whether the menu is open, when you control it. */
  open?: boolean;
  /** Start opened. @default false */
  defaultOpen?: boolean;
  /** Called when the visitor opens or closes the menu. */
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the nine dots. @default "Apps" */
  label?: string;
  /** Neon colours, used in turn. */
  colors?: readonly string[];
  /** Backdrop colour. @default "#1c1438" */
  background?: string;
  /** Open, light some tiles and close, until someone uses the menu. @default false */
  autoPlay?: boolean;
}

const DEFAULT_ITEMS: readonly NineDotsMenuItem[] = [
  { label: "Search", icon: "search" },
  { label: "Settings", icon: "settings" },
  { label: "Music", icon: "music" },
  { label: "Home", icon: "home" },
  { label: "Profile", icon: "user" },
  { label: "Camera", icon: "camera" },
  { label: "Launch", icon: "rocket" },
  { label: "Inbox", icon: "mail" },
];

const DEFAULT_COLORS = [
  "#3cc8ff",
  "#3df58c",
  "#a78bff",
  "#ff5c93",
  "#ffe04a",
  "#2ff0d6",
  "#ff9a3d",
  "#f16bff",
] as const;

const CENTRE = 4;
const MAX_ITEMS = 8;
const DEMO_MS = 760;
/** Items the demo lights, once round the middle; each round starts two further on. */
const DEMO_ROUTE = [0, 1, 2, 4, 7, 6, 5, 3] as const;
const DEMO_LIT = 5;
const CHOSEN_MS = 1000;

const cellOf = (index: number) => (index < CENTRE ? index : index + 1);
const columnOf = (cell: number) => (cell % 3) - 1;
const rowOf = (cell: number) => Math.floor(cell / 3) - 1;

function cellStyle(cell: number, color: string) {
  const x = columnOf(cell);
  const y = rowOf(cell);
  return {
    "--mxac-nine-dots-menu-x": x,
    "--mxac-nine-dots-menu-y": y,
    "--mxac-nine-dots-menu-i": cell,
    "--mxac-nine-dots-menu-ring": Math.abs(x) + Math.abs(y),
    "--mxac-nine-dots-menu-color": color,
  } as CSSProperties;
}

function TileFace({ icon, children }: { icon: IconName | ReactElement; children?: ReactNode }) {
  return (
    <>
      <span className="mxac-nine-dots-menu-halo" />
      <span className="mxac-nine-dots-menu-pane" />
      <span className="mxac-nine-dots-menu-fill" />
      <span className="mxac-nine-dots-menu-face">
        <span className="mxac-nine-dots-menu-icon">
          {typeof icon === "string" ? <Icon name={icon} strokeWidth={1.7} /> : icon}
        </span>
        {children}
      </span>
    </>
  );
}

/** Nine coloured dots that unfold into nine neon-outlined icon tiles, each dot growing into its own tile. */
export function NineDotsMenu({
  items = DEFAULT_ITEMS,
  onSelect,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  label = "Apps",
  colors = DEFAULT_COLORS,
  background = "#1c1438",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: NineDotsMenuProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const menuId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tileRefs = useRef<Array<HTMLElement | null>>([]);
  const focusCell = useRef(-1);
  const beat = useRef(0);
  const [own, setOwn] = useState(defaultOpen);
  const [light, setLight] = useState(-1);
  /** Where the light was last, so it fades out there. */
  const [spot, setSpot] = useState(CENTRE);
  const [chosen, setChosen] = useState(-1);
  const [used, setUsed] = useState(false);

  const tiles = items.slice(0, MAX_ITEMS);
  const demo = autoPlay && !used && controlledOpen === undefined;
  const open = demo && stopped ? true : (controlledOpen ?? own);
  /** Lit cell of the grid, the middle one included. */
  const hasTile = (cell: number) =>
    cell === CENTRE ||
    (cell >= 0 && cell < (tiles.length > CENTRE ? tiles.length + 1 : tiles.length));
  const wanted = demo && stopped ? 0 : light;
  const lit = open && hasTile(wanted) ? wanted : -1;
  const colorOf = (index: number) =>
    tiles[index]?.color ?? colors[index % Math.max(1, colors.length)] ?? DEFAULT_COLORS[0];
  const glow = lit < 0 ? spot : lit;
  const glowColor = glow === CENTRE ? "#ffffff" : colorOf(glow > CENTRE ? glow - 1 : glow);

  const lightUp = (cell: number) => {
    setLight(cell);
    if (cell >= 0) setSpot(cell);
  };

  useDemoTimer(
    stageRef,
    () => {
      const length = DEMO_LIT + 3;
      const at = beat.current % length;
      const round = Math.floor(beat.current / length);
      beat.current += 1;
      if (at === 0) setOwn(true);
      else if (at <= DEMO_LIT) {
        const index = DEMO_ROUTE[(round * 2 + at - 1) % DEMO_ROUTE.length] ?? 0;
        lightUp(index < tiles.length ? cellOf(index) : -1);
      } else if (at === DEMO_LIT + 1) {
        setOwn(false);
        setLight(-1);
      }
    },
    { playing: demo && !stopped, everyMs: DEMO_MS, firstMs: 350 },
  );

  useEffect(() => {
    if (chosen < 0) return undefined;
    const timer = setTimeout(() => setChosen(-1), CHOSEN_MS);
    return () => clearTimeout(timer);
  }, [chosen]);

  // A tile can only take the focus once the menu is open.
  useEffect(() => {
    if (!open || focusCell.current < 0) return;
    tileRefs.current[focusCell.current]?.focus({ preventScroll: true });
    focusCell.current = -1;
  }, [open]);

  /** The light goes back to the tile the keyboard is on when the pointer leaves another one. */
  const focusedCell = () =>
    tileRefs.current.findIndex((node) => node?.matches(":focus-visible") ?? false);

  /** Ends the demo and keeps the menu as it is at that moment. */
  const takeOver = () => {
    if (!demo) return;
    setOwn(open);
    setUsed(true);
  };

  const change = (next: boolean) => {
    takeOver();
    setOwn(next);
    setLight(-1);
    setChosen(-1);
    if (next !== open) onOpenChange?.(next);
  };

  const closeToTrigger = () => {
    triggerRef.current?.focus({ preventScroll: true });
    change(false);
  };

  const choose = (item: NineDotsMenuItem, index: number) => {
    onSelect?.(item, index);
    closeToTrigger();
    setChosen(index);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      closeToTrigger();
      return;
    }
    const steps: Record<string, readonly [number, number]> = {
      ArrowRight: [1, 0],
      ArrowLeft: [-1, 0],
      ArrowDown: [0, 1],
      ArrowUp: [0, -1],
    };
    const step = steps[event.key];
    const edge = { Home: 0, End: cellOf(tiles.length - 1) }[event.key];
    if ((!step && edge === undefined) || !tiles.length) return;
    event.preventDefault();

    const focused = tileRefs.current.indexOf(document.activeElement as HTMLElement | null);
    let next = edge ?? (focused < 0 ? CENTRE : focused);
    if (step) {
      // Round the corner like a game board, past cells that have no tile.
      for (let tries = 0; tries < 3; tries += 1) {
        const x = (columnOf(next) + step[0] + 4) % 3;
        const y = (rowOf(next) + step[1] + 4) % 3;
        next = y * 3 + x;
        if (hasTile(next)) break;
      }
    }
    if (open) {
      tileRefs.current[next]?.focus({ preventScroll: true });
    } else {
      focusCell.current = next;
      change(true);
    }
  };

  const handlePointerDown = (event: PointerEvent) => {
    takeOver();
    if (open && !(event.target as Element).closest("button, a")) change(false);
  };

  const lightProps = (cell: number) => ({
    "data-lit": lit === cell || undefined,
    onPointerEnter: () => lightUp(cell),
    onPointerLeave: () => lightUp(focusedCell()),
    onFocus: () => lightUp(cell),
    onBlur: () => setLight(-1),
  });

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Nine dots menu"
      defaultRole="group"
      styles={nineDotsMenuStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-nine-dots-menu-bg": background,
        "--mxac-nine-dots-menu-lit": glowColor,
        "--mxac-nine-dots-menu-lit-x": lit < 0 ? 0 : columnOf(lit),
        "--mxac-nine-dots-menu-lit-y": lit < 0 ? 0 : rowOf(lit),
        "--mxac-nine-dots-menu-spill-x": columnOf(glow),
        "--mxac-nine-dots-menu-spill-y": rowOf(glow),
        "--mxac-nine-dots-menu-chosen": colorOf(Math.max(0, chosen)),
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: keys and outside clicks add to the buttons inside */}
      <div
        ref={stageRef}
        className="mxac-nine-dots-menu"
        data-open={open}
        data-lit={lit >= 0}
        data-chosen={chosen >= 0 || undefined}
        onPointerEnter={takeOver}
        onPointerDown={handlePointerDown}
        onFocus={takeOver}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (open && !demo && next && !event.currentTarget.contains(next)) change(false);
        }}
        onKeyDown={handleKeyDown}
      >
        <div className="mxac-nine-dots-menu-lattice" aria-hidden="true" />
        <div className="mxac-nine-dots-menu-spill" aria-hidden="true" />
        <div className="mxac-nine-dots-menu-grid">
          <div className="mxac-nine-dots-menu-plate" aria-hidden="true" />
          {/* With fewer than eight items the other dots stay dots. */}
          {Array.from({ length: MAX_ITEMS - tiles.length }, (_, spare) => {
            const index = tiles.length + spare;
            return (
              <span
                key={index}
                className="mxac-nine-dots-menu-tile mxac-nine-dots-menu-spare"
                aria-hidden="true"
                style={cellStyle(cellOf(index), colorOf(index))}
              >
                <span className="mxac-nine-dots-menu-fill" />
              </span>
            );
          })}
          <div
            id={menuId}
            className="mxac-nine-dots-menu-items"
            role="menu"
            aria-label={label}
            inert={!open}
          >
            {tiles.map((item, index) => {
              const cell = cellOf(index);
              const shared = {
                ...lightProps(cell),
                className: "mxac-nine-dots-menu-tile",
                role: "menuitem",
                tabIndex: -1,
                "aria-label": item.label,
                style: cellStyle(cell, colorOf(index)),
                ref: (node: HTMLElement | null) => {
                  tileRefs.current[cell] = node;
                },
                onClick: () => choose(item, index),
                children: (
                  <TileFace icon={item.icon}>
                    <span className="mxac-nine-dots-menu-label">{item.label}</span>
                  </TileFace>
                ),
              };
              return item.href ? (
                <a {...shared} key={cell} href={item.href} draggable={false} />
              ) : (
                <button {...shared} key={cell} type="button" />
              );
            })}
          </div>
          <button
            {...lightProps(CENTRE)}
            ref={(node) => {
              triggerRef.current = node;
              tileRefs.current[CENTRE] = node;
            }}
            type="button"
            className="mxac-nine-dots-menu-tile mxac-nine-dots-menu-trigger"
            style={cellStyle(CENTRE, "#ffffff")}
            aria-label={label}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={(event) => {
              // A click without a pointer comes from the keyboard, which goes on to the tiles.
              focusCell.current = open || event.detail !== 0 ? -1 : tiles.length ? 0 : CENTRE;
              change(!open);
            }}
          >
            <TileFace icon="close" />
          </button>
        </div>
      </div>
    </EffectRoot>
  );
}
