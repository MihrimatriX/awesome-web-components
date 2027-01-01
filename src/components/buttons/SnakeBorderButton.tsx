"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps, CssSize, SpeedProps } from "../core/types";
import { cssSize, readableOn, toNumber } from "../core/utils";
import { styles } from "./SnakeBorderButtonStyles";

export interface SnakeBorderButtonItem {
  label: string;
  /** Neon colour: any CSS colour. Taken from the default set if left out. */
  color?: string;
  /** Renders a link instead of a button. */
  href?: string;
  /** Called on click, tap, Enter or Space. */
  onPress?: () => void;
}

export interface SnakeBorderButtonProps extends BaseProps, SpeedProps {
  /** The buttons, in reading order. Pass one item for a single button. */
  buttons?: readonly SnakeBorderButtonItem[];
  /** Length of the running light, in percent of the outline (6–60). @default 30 */
  snakeLength?: number;
  /** Corner radius. Anything above half the button's height gives a pill. @default "0.7em" */
  radius?: CssSize;
  /** Colour of the dark room. @default "#0a0d14" */
  background?: string;
  /** Light the buttons up one after another until someone uses them. @default true */
  autoPlay?: boolean;
}

const DEFAULT_BUTTONS = [
  { label: "IGNITE", color: "#16f0cf" },
  { label: "CONNECT", color: "#ff3d9a" },
  { label: "LAUNCH", color: "#ffb52e" },
] as const satisfies readonly SnakeBorderButtonItem[];

/** Brightness steps along the body; enough of them read as one smooth fade. */
const FADE_STEPS = 7;

interface Scale {
  /** Share of the snake's length, measured back from the head. */
  length: number;
  width: number;
  opacity: number;
  head?: boolean;
}

/** Strokes stacked at the head of the snake: each shorter than the one below, so light adds up. */
const SCALES: readonly Scale[] = [
  ...Array.from({ length: FADE_STEPS }, (_, step) => {
    const sum = (steps: number) => 0.96 * (steps / FADE_STEPS) ** 1.25;
    return {
      length: 1 - (step / FADE_STEPS) * 0.9,
      width: 1.3 + step * 0.11,
      // What this layer has to add for the stack to reach the next step of the fade.
      opacity: (sum(step + 1) - sum(step)) / (1 - sum(step)),
    };
  }),
  { length: 0.17, width: 2.4, opacity: 0.55, head: true },
  { length: 0.07, width: 2.8, opacity: 1, head: true },
];
const MIRROR_SCALES: readonly Scale[] = [{ length: 0.45, width: 1.8, opacity: 0.42 }];

/** Soft lights along the snake. `lag` is how far behind the head, as a share of its length. */
const ORBS = [
  { lag: 0.08, opacity: 0.95 },
  { lag: 0.46, opacity: 0.5 },
] as const;

/** The animation takes 3.6s for the whole outline. */
const SECONDS_PER_PERCENT = 0.036;

const px = (value: number) => `${Math.round(value * 100) / 100}px`;

interface BodyProps {
  label: string;
  length: number;
  /** Animation delay in seconds, negative: where on its lap this snake starts. */
  phase: number;
  /** The reflection is faint, so it makes do with fewer strokes. */
  mirror?: boolean;
}

function Body({ label, length, phase, mirror }: BodyProps) {
  const layers = mirror ? MIRROR_SCALES : SCALES;
  return (
    <span className="mxac-snake-border-button-body">
      {mirror
        ? null
        : ORBS.map((orb) => (
            <span
              className="mxac-snake-border-button-orb"
              key={orb.lag}
              style={
                {
                  "--mxac-snake-border-button-alpha": orb.opacity,
                  "--mxac-snake-border-button-delay": `${(phase + orb.lag * length * SECONDS_PER_PERCENT).toFixed(3)}s`,
                } as CSSProperties
              }
            />
          ))}
      <span className="mxac-snake-border-button-spill" />
      <span className="mxac-snake-border-button-fill" />
      <svg className="mxac-snake-border-button-line" aria-hidden="true" focusable="false">
        <rect className="mxac-snake-border-button-track" width="100%" height="100%" />
        {layers.map((layer) => (
          <rect
            key={layer.length}
            className={
              layer.head
                ? "mxac-snake-border-button-scale mxac-snake-border-button-head"
                : "mxac-snake-border-button-scale"
            }
            width="100%"
            height="100%"
            pathLength={100}
            style={
              {
                "--mxac-snake-border-button-dash": px(length * layer.length),
                "--mxac-snake-border-button-delay": `${phase}s`,
                "--mxac-snake-border-button-width": layer.width.toFixed(2),
                "--mxac-snake-border-button-alpha": layer.opacity.toFixed(3),
              } as CSSProperties
            }
          />
        ))}
      </svg>
      <span className="mxac-snake-border-button-label">{label}</span>
    </span>
  );
}

/** Neon buttons with a short light running round the edge; on hover it closes the loop and the face lights up. */
export function SnakeBorderButton({
  buttons = DEFAULT_BUTTONS,
  snakeLength = 30,
  radius = "0.7em",
  background = "#0a0d14",
  autoPlay = true,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: SnakeBorderButtonProps) {
  const speedValue = toNumber(speed, 1, 0, 6);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const stageRef = useRef<HTMLDivElement>(null);
  const count = Math.max(1, buttons.length);
  const [used, setUsed] = useState(false);
  const [turn, setTurn] = useState(0);
  const touring = autoPlay && !used;
  // The middle one goes first: it makes the best opening picture.
  const lit = (turn + Math.floor((count - 1) / 2)) % count;
  const length = toNumber(snakeLength, 30, 6, 60);

  useDemoTimer(stageRef, () => setTurn((value) => (value + 1) % count), {
    playing: touring && !stopped && count > 1,
    everyMs: 2600,
    firstMs: 4400,
  });

  // A new duration would throw every snake to another place; the playback rate does not.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new buttons start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of stageRef.current?.getAnimations?.({ subtree: true }) ?? []) {
      if (animation instanceof CSSAnimation) animation.playbackRate = speedValue;
    }
  }, [speedValue, count]);

  const cols = Math.ceil(count / Math.ceil(count / 4));
  const tallCols = count > 4 ? 2 : 1;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={340}
      label="Neon buttons with a light running round the edge"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-snake-border-button-bg": background,
        "--mxac-snake-border-button-radius": cssSize(radius),
        "--mxac-snake-border-button-cols": cols,
        "--mxac-snake-border-button-rows": Math.ceil(count / cols),
        "--mxac-snake-border-button-cols-tall": tallCols,
        "--mxac-snake-border-button-rows-tall": Math.ceil(count / tallCols),
      }}
    >
      <div className="mxac-snake-border-button-stage" ref={stageRef}>
        {buttons.map((button, index) => {
          const color = button.color ?? DEFAULT_BUTTONS[index % DEFAULT_BUTTONS.length]!.color;
          const body = {
            label: button.label,
            length,
            phase: -(3.6 + ((index * 1.3 + 0.9) % 3.6)),
          };
          const shared = {
            className: "mxac-snake-border-button",
            onClick: button.onPress,
            onFocus: () => setUsed(true),
            children: <Body {...body} />,
          };
          return (
            <div
              className="mxac-snake-border-button-item"
              key={index}
              data-lit={(touring && lit === index) || undefined}
              onPointerEnter={() => setUsed(true)}
              style={
                {
                  "--mxac-snake-border-button-color": color,
                  "--mxac-snake-border-button-ink": readableOn(color),
                } as CSSProperties
              }
            >
              <span className="mxac-snake-border-button-wall" aria-hidden="true" />
              <span className="mxac-snake-border-button-pool" aria-hidden="true" />
              <span className="mxac-snake-border-button-mirror" aria-hidden="true">
                <Body {...body} mirror />
              </span>
              {button.href === undefined ? (
                <button type="button" {...shared} />
              ) : (
                <a href={button.href} {...shared} />
              )}
            </div>
          );
        })}
      </div>
    </EffectRoot>
  );
}
