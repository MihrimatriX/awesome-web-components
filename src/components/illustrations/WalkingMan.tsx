"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { cx, toNumber } from "../core/utils";
import { hipHeight, SHIN, THIGH } from "./WalkingManGait";
import { DAY_S, MOMENTS, walkingManStyles } from "./WalkingManStyles";

export type WalkingManTime = "cycle" | "dawn" | "day" | "dusk" | "night";

export interface WalkingManProps extends BaseProps, SpeedProps {
  /** `"cycle"` runs through the whole day, the others hold one moment of it. @default "cycle" */
  time?: WalkingManTime;
  /** Seconds one day lasts at normal speed. @default 48 */
  dayLength?: number;
  /** Colour of the coat. @default "#f2a93b" */
  coatColor?: string;
  /** Colour of the hat and the scarf. @default "#d9483b" */
  accentColor?: string;
  /** Colour of the trousers. @default "#2b3a63" */
  trouserColor?: string;
  /** Skin colour. @default "#e7ac86" */
  skinColor?: string;
}

/** Where the loop starts: late afternoon, so the sunset comes soon. */
const START = 0.43;

/** Whether an animation belongs to the time of day rather than to the walk. */
const isDayClock = (animation: Animation) =>
  (animation.effect as KeyframeEffect).target?.classList.contains("mxac-walking-man-day");

const u = (value: number) => `calc(var(--mxac-walking-man-u) * ${value})`;

interface JointProps {
  name: string;
  /** Where the joint sits, in drawing units from the joint it hangs on. */
  x?: number;
  y?: number;
  far?: boolean;
  className?: string;
  children: ReactNode;
}

/** One joint: a point that everything inside turns around. A box of its own each, so the
 * browser can move it without repainting. */
function Joint({ name, x = 0, y = 0, far, className, children }: JointProps) {
  return (
    <div
      className={cx(
        "mxac-walking-man-joint",
        `mxac-walking-man-${name}`,
        far && "mxac-walking-man-far",
        className,
      )}
      style={{ left: u(x), top: u(y) }}
    >
      {children}
    </div>
  );
}

/** A piece of the drawing, with the joint it belongs to at 0, 0. */
function Art({ children }: { children: ReactNode }) {
  return (
    <svg className="mxac-walking-man-piece" viewBox="-60 -60 120 120" aria-hidden="true">
      {children}
    </svg>
  );
}

const shade = (color: string, amount: number) =>
  `color-mix(in oklab, var(--mxac-walking-man-${color}), #1b1433 ${amount}%)`;
const coat = "var(--mxac-walking-man-coat)";
const accent = "var(--mxac-walking-man-accent)";
const skin = "var(--mxac-walking-man-skin)";

function Leg({ far }: { far?: boolean }) {
  const cloth = far ? shade("trousers", 42) : "var(--mxac-walking-man-trousers)";
  return (
    <Joint name="thigh" far={far}>
      <Art>
        <path d={`M-10 -3C-10 18 -8 34 -7 ${THIGH}H7C9 34 11 18 10 -3z`} fill={cloth} />
      </Art>
      <Joint name="knee" far={far} y={THIGH}>
        <Joint name="foot" far={far} y={SHIN}>
          <Art>
            <path
              d="M-7.5 -4C-10 1 -9.5 5 -8.5 7H19.5C21 4 18.5 0.5 13 -0.5C9 -1.5 6.5 -3.5 5 -6z"
              fill={far ? "#b9ad9c" : "#fbf3e4"}
            />
            <path
              d="M-9 6H20C20.5 8 19.5 9.2 18 9.2H-7C-8.5 9.2 -9.5 8 -9 6z"
              fill={far ? "#6b3c3b" : "#c65a3f"}
            />
          </Art>
        </Joint>
        <Art>
          <path d="M-4 34H4L4.5 46H-4.5z" fill={far ? shade("accent", 40) : accent} />
          <circle r="7.1" fill={cloth} />
          <path d="M-7 0C-9 12 -7.5 26 -6.5 39H6.5C7 26 7.5 12 7 0z" fill={cloth} />
          <path d="M-7 35H7V39.5H-7z" fill={shade("trousers", far ? 55 : 22)} />
        </Art>
      </Joint>
    </Joint>
  );
}

function Arm({ far }: { far?: boolean }) {
  const sleeve = shade("coat", far ? 38 : 7);
  const hand = far ? shade("skin", 35) : skin;
  // Each arm swings with the leg of the other side.
  const late = !far;
  return (
    <Joint name="arm" far={late} x={far ? 0 : -2} y={-52}>
      <Art>
        <path
          d="M-7.5 0C-8.5 12 -7.5 22 -6 31H6C7.5 22 8.5 12 7.5 0A7.5 7.5 0 0 0 -7.5 0z"
          fill={sleeve}
        />
      </Art>
      <Joint name="elbow" far={late} y={30}>
        <Art>
          <circle cx="0.5" cy="31" r="5.2" fill={hand} />
          <path
            d="M3 29C6 31 6.5 34 5 36"
            fill="none"
            stroke={hand}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle r="6.1" fill={sleeve} />
          <path d="M-6 0C-6 10 -5.5 19 -5 27H5.5C6 19 6.5 10 6 0z" fill={sleeve} />
          <path d="M-5.2 23.5H5.7V27.5H-5.2z" fill={shade("coat", far ? 50 : 26)} />
        </Art>
      </Joint>
    </Joint>
  );
}

function Figure() {
  return (
    <div className="mxac-walking-man-figure">
      <Joint name="bob" y={-hipHeight(0.32)}>
        <Joint name="torso">
          <Arm far />
        </Joint>
        <Leg far />
        <Joint name="skirt" y={-8} far>
          <Art>
            <path
              d="M-15 0H14C16 18 18 36 19 53C8 57 -8 57 -20 54C-18 36 -16 18 -15 0z"
              fill={shade("coat", 34)}
            />
          </Art>
        </Joint>
        <Leg />
        <Joint name="skirt" y={-8}>
          <Art>
            <path
              d="M-16 -2H15C17 18 18 36 18 52C6 57 -10 57 -23 53C-20 36 -17 18 -16 -2z"
              fill={coat}
            />
            <path d="M-23 53C-10 57 6 57 18 52V48C6 53 -10 53 -22.5 49z" fill={shade("coat", 16)} />
            <path
              d="M9 2C11 20 12 36 12.5 53"
              fill="none"
              stroke={shade("coat", 26)}
              strokeWidth="1.2"
            />
          </Art>
        </Joint>
        <Joint name="torso">
          <Joint name="scarf" x={-7} y={-61}>
            <Art>
              <path
                d="M2 -5C-10 -6 -20 -1 -31 1L-30 12C-19 11 -9 8 3 6z"
                fill={shade("accent", 14)}
              />
            </Art>
            <Joint name="scarf-end" x={-29} y={6.5}>
              <Art>
                <path d="M2 -5.5C-9 -8 -17 -3 -27 -5L-28 5C-18 8 -9 4 1 5.5z" fill={accent} />
                <path
                  d="M-27 -5L-32 -4.5M-27.3 -1.5L-32.5 -1M-27.6 2L-32.5 2.5M-28 5L-32 5.8"
                  stroke={accent}
                  strokeWidth="1.6"
                />
              </Art>
            </Joint>
          </Joint>
          <Art>
            <path
              d="M-8 -66C-15 -64 -19 -58 -19 -48C-19 -30 -17.5 -14 -17 -4C-8 0 7 0 15.5 -4C17 -18 18 -34 15.5 -50C14.5 -58 12 -63 7 -66z"
              fill={coat}
            />
            <path
              d="M-17.6 -14C-8 -10 6 -10 16.2 -14L15.8 -8C6 -4.5 -8 -4.5 -17.2 -8z"
              fill={shade("coat", 22)}
            />
            <rect x="6" y="-13.5" width="6" height="6.5" rx="1" fill="#f6e3bd" />
            <path
              d="M8.5 -58C12 -44 12.5 -28 11 -14"
              fill="none"
              stroke={shade("coat", 26)}
              strokeWidth="1.2"
            />
            <g fill={shade("coat", 48)}>
              <circle cx="14" cy="-42" r="1.5" />
              <circle cx="14.3" cy="-31" r="1.5" />
              <circle cx="14" cy="-20" r="1.5" />
            </g>
          </Art>
          <Joint name="head" y={-65}>
            <Head />
          </Joint>
          <Art>
            {/* Scarf around the neck, then the strap of the bag */}
            <path
              d="M-12 -69C-4 -65 5 -65 11 -69C14 -66 14 -61 11 -58.5C3 -55 -6 -55 -12.5 -59C-15 -62 -15 -66 -12 -69z"
              fill={accent}
            />
            <path
              d="M-12 -63C-4 -59.5 5 -60 12 -63.5"
              fill="none"
              stroke={shade("accent", 26)}
              strokeWidth="1.3"
            />
            <path d="M8 -58C0 -40 -8 -22 -15 -8" fill="none" stroke="#5a3a2e" strokeWidth="3" />
          </Art>
          <Joint name="bag" x={-13} y={-10}>
            <Art>
              <path
                d="M-15 0H11L13 24C13 26.5 11.5 28 9 28H-14C-16.5 28 -18 26.5 -18 24z"
                fill="#7d4f38"
              />
              <path d="M-15 0H11L12 13C4 17 -8 17 -17 13z" fill="#95614a" />
              <rect x="-5" y="11" width="6" height="7" rx="1.5" fill="#f0cf8a" />
            </Art>
          </Joint>
          <Arm />
        </Joint>
      </Joint>
    </div>
  );
}

function Head() {
  return (
    <Art>
      <path d="M-6 -10H6V4H-6z" fill={shade("skin", 18)} />
      <path
        d="M-11 -20C-11 -32 -3 -36 4 -35C12 -34 14.5 -28 14.3 -22L18.2 -15.8C18.6 -14.8 17.6 -14 15 -14C15 -9 14 -4.5 8 -3.5C-2 -2.5 -11 -7 -11 -20z"
        fill={skin}
      />
      {/* Beard, mouth, eye and ear */}
      <path
        d="M-10.5 -19C-7 -18 -5.5 -15 -4 -12C0 -9.5 7 -11.5 15 -11.5C14.8 -5 12.5 -0.5 6 -0.5C-4 -0.5 -10.5 -7 -10.5 -19z"
        fill="#4a2c2a"
      />
      <g fill="none" strokeLinecap="round">
        <path d="M8.5 -9.3C10.5 -8.8 12.5 -8.9 14.3 -9.5" stroke="#f0c0a0" strokeWidth="1.3" />
        <path d="M6.5 -24C8.5 -25.5 11 -25.3 12.5 -24.3" stroke="#4a2c2a" strokeWidth="1.7" />
      </g>
      <circle cx="9.5" cy="-20" r="1.5" fill="#2a1a24" />
      <ellipse cx="-3.5" cy="-18" rx="3" ry="4" fill={skin} />
      <path
        d="M-4.3 -19.5C-2.8 -20 -2 -18.5 -3 -16.5"
        stroke={shade("skin", 30)}
        strokeWidth="1"
        fill="none"
      />
      {/* Hat */}
      <path d="M-13 -24C-15 -40 -4 -46 4 -45C12 -44 16 -37 15 -27z" fill={accent} />
      <path
        d="M-14 -26.5C-5 -29 7 -30.5 16 -30.5L16.5 -24.5C7 -24.5 -4 -23 -13.2 -20.3z"
        fill={shade("accent", 20)}
      />
      <circle cx="-1" cy="-47" r="4.2" fill={shade("accent", 20)} />
    </Art>
  );
}

/** A strip of the street that runs past. */
function Strip({ name, children }: { name: string; children: ReactNode }) {
  return <div className={`mxac-walking-man-strip mxac-walking-man-${name}`}>{children}</div>;
}

/** Something whose look follows the time of day. */
const lightable = (name: string, mood: string) =>
  `mxac-walking-man-fill mxac-walking-man-day mxac-walking-man-${mood} mxac-walking-man-${name}`;

/** Four pictures of the same thing on top of each other, one per time of day. */
function Hours({ of }: { of: "sky" | "city" }) {
  return (
    <>
      <div
        className={
          of === "city"
            ? lightable("night-city", "dark")
            : "mxac-walking-man-fill mxac-walking-man-night-sky"
        }
      />
      <div className={lightable(`day-${of}`, "noon")} />
      <div className={lightable(`dawn-${of}`, "dawn")} />
      <div className={lightable(`dusk-${of}`, "dusk")} />
    </>
  );
}

/** A man in a long coat walks down a street while the day passes behind him. */
export function WalkingMan({
  time = "cycle",
  dayLength = DAY_S,
  coatColor = "#f2a93b",
  accentColor = "#d9483b",
  trouserColor = "#2b3a63",
  skinColor = "#e7ac86",
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: WalkingManProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const speedValue = toNumber(speed, 1, 0, 3);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  const moment = time === "cycle" ? undefined : MOMENTS[time];

  const dayRate = (speedValue * DAY_S) / toNumber(dayLength, DAY_S, 8, 600);

  // A playback rate keeps every strip, joint and the time of day where they are; a new duration
  // would make them jump, and the feet lose the ground.
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of sceneRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = isDayClock(animation) ? dayRate : speedValue;
    }
  }, [speedValue, dayRate]);

  // A held moment is counted from the start of the animation, so go back there first.
  useEffect(() => {
    if (moment === undefined) return;
    for (const animation of sceneRef.current?.getAnimations({ subtree: true }) ?? []) {
      if (isDayClock(animation)) animation.currentTime = 0;
    }
  }, [moment]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label="Man in a long coat walking down a street as the day goes by"
      styles={walkingManStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-walking-man-moment": moment ?? START,
        "--mxac-walking-man-coat": coatColor,
        "--mxac-walking-man-accent": accentColor,
        "--mxac-walking-man-trousers": trouserColor,
        "--mxac-walking-man-skin": skinColor,
      }}
    >
      <div
        className="mxac-walking-man"
        ref={sceneRef}
        aria-hidden="true"
        data-mxac-walking-man-fixed={moment === undefined ? undefined : ""}
      >
        <Hours of="sky" />
        <div className="mxac-walking-man-day mxac-walking-man-sun" />
        <div className="mxac-walking-man-day mxac-walking-man-moon" />
        <Strip name="skyline">
          <Hours of="city" />
        </Strip>

        <Strip name="houses">
          <div className={lightable("facade", "street-tone")} />
          <div className={lightable("lights", "lit")} />
        </Strip>

        {/* The tone sits on each picture, inside its strip: around moving strips the browser
            would have to repaint it for every frame. */}
        <div className={lightable("asphalt", "street-tone")} />
        <Strip name="pavement">
          <div className={lightable("pavement-art", "street-tone")} />
        </Strip>
        <Strip name="road">
          <div className={lightable("road-art", "street-tone")} />
        </Strip>
        <Strip name="posts">
          <div className={lightable("posts-art", "street-tone")} />
        </Strip>
        <div className="mxac-walking-man-shadow" />

        <div className={lightable("walker", "man-tone")}>
          <Figure />
        </div>
        <Strip name="lamps">
          <div className={lightable("lamps-art", "glow")} />
        </Strip>
      </div>
    </EffectRoot>
  );
}
