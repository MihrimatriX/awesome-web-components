"use client";

import { useEffect, useId, useRef } from "react";
import { CanvasHost } from "../core/CanvasHost";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { toNumber } from "../core/utils";
import { setupSteam } from "./TeaCupSteam";
import { teaCupStyles } from "./TeaCupStyles";

export interface TeaCupProps extends CanvasEffectProps, InteractiveProps {
  /** How much steam rises, from `0` (gone cold) to `2`. @default 1 */
  steam?: number;
  /** Colour of the steam. @default "#fff6ea" */
  steamColor?: string;
  /** Colour of the drink. @default "#b4511c" */
  teaColor?: string;
  /** Colour of the cup and saucer. @default "#f6ecdd" */
  cupColor?: string;
  /** Glaze on the lower part of the cup, the saucer's ring and the tag. @default "#d8643a" */
  accentColor?: string;
  /** Colour of the wall; the light and the shadows are mixed from it. @default "#3f6461" */
  wallColor?: string;
}

const BODY =
  "M106 205C106 258 122 300 155 317C158 319 159 321 160 324C163 331 213 331 216 324C217 321 218 319 221 317C254 300 270 258 270 205Z";
const HANDLE = "M262 226C291 211 325 225 319 255C314 280 286 294 250 290";

/** A steaming cup of tea in evening light; the pointer stirs the steam. */
export function TeaCup({
  steam = 1,
  steamColor = "#fff6ea",
  teaColor = "#b4511c",
  cupColor = "#f6ecdd",
  accentColor = "#d8643a",
  wallColor = "#3f6461",
  interactive = true,
  speed,
  quality,
  paused,
  respectReducedMotion,
  ...rest
}: TeaCupProps) {
  const id = `mxac-tea-cup-${useId().replace(/[^\w-]/g, "")}`;
  const stopped = useMotionPaused(paused, respectReducedMotion) || toNumber(speed, 1, 0) === 0;
  const steamValue = toNumber(steam, 1, 0, 2);
  const repaint = useRef<(() => void) | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these props change the picture
  useEffect(() => {
    if (stopped) repaint.current?.();
  }, [stopped, steamValue, steamColor]);

  const url = (name: string) => `url(#${id}-${name})`;

  return (
    <EffectRoot
      {...rest}
      defaultHeight={380}
      label="Steaming cup of tea on a saucer"
      styles={teaCupStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-tea-cup-wall": wallColor,
        "--mxac-tea-cup-tea": teaColor,
        "--mxac-tea-cup-china": cupColor,
        "--mxac-tea-cup-accent": accentColor,
      }}
    >
      <div className="mxac-tea-cup" aria-hidden="true">
        <div className="mxac-tea-cup-window">
          {[0, 1, 2, 3, 4, 5].map((pane) => (
            <span className="mxac-tea-cup-pane" key={pane} />
          ))}
        </div>
        <div className="mxac-tea-cup-table" />

        <div className="mxac-tea-cup-art">
          <svg className="mxac-tea-cup-still" viewBox="0 0 400 400" aria-hidden="true">
            <defs>
              {/* Light from the left: one shading laid over every glaze colour. */}
              <linearGradient id={`${id}-shade`}>
                <stop offset="0" stopColor="#5b2c14" stopOpacity="0.28" />
                <stop offset="0.07" stopColor="#8a5a3a" stopOpacity="0.08" />
                <stop offset="0.2" stopColor="#fff" stopOpacity="0.34" />
                <stop offset="0.38" stopColor="#fff" stopOpacity="0.12" />
                <stop offset="0.56" stopColor="#5b2c14" stopOpacity="0.06" />
                <stop offset="0.84" stopColor="#3c1a10" stopOpacity="0.42" />
                <stop offset="0.95" stopColor="#3c1a10" stopOpacity="0.46" />
                <stop offset="1" stopColor="#8a5a3a" stopOpacity="0.3" />
              </linearGradient>
              <linearGradient id={`${id}-foot`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0.55" stopColor="#3a1608" stopOpacity="0" />
                <stop offset="1" stopColor="#3a1608" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id={`${id}-inside`}>
                <stop offset="0" stopColor="#4a2010" stopOpacity="0.55" />
                <stop offset="0.5" stopColor="#4a2010" stopOpacity="0.2" />
                <stop offset="1" stopColor="#fff" stopOpacity="0.35" />
              </linearGradient>
              <radialGradient id={`${id}-tea`} cx="0.5" cy="0.62" r="0.55">
                <stop offset="0" stopColor="#ffb55c" stopOpacity="0.55" />
                <stop offset="0.55" stopColor="#ff9a3c" stopOpacity="0.16" />
                <stop offset="1" stopColor="#2b0c02" stopOpacity="0.5" />
              </radialGradient>
              <linearGradient id={`${id}-plate`} x1="0" x2="1" y1="0" y2="0.35">
                <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
                <stop offset="0.5" stopColor="#5b2c14" stopOpacity="0.06" />
                <stop offset="1" stopColor="#2a1210" stopOpacity="0.42" />
              </linearGradient>
              <linearGradient
                id={`${id}-handle`}
                x1="285"
                y1="212"
                x2="312"
                y2="298"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0" stopColor="#3c1a10" stopOpacity="0.1" />
                <stop offset="0.45" stopColor="#3c1a10" stopOpacity="0.3" />
                <stop offset="1" stopColor="#3c1a10" stopOpacity="0.52" />
              </linearGradient>
              <linearGradient
                id={`${id}-gleam`}
                x1="0"
                y1="214"
                x2="0"
                y2="268"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0.2" stopColor="#fff" stopOpacity="0.7" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fffaf0" />
                <stop offset="0.5" stopColor="#c9a983" />
                <stop offset="1" stopColor="#7c5a3f" />
              </linearGradient>
              <radialGradient id={`${id}-shadow`}>
                <stop offset="0.35" stopColor="#1c0a04" stopOpacity="0.75" />
                <stop offset="1" stopColor="#1c0a04" stopOpacity="0" />
              </radialGradient>
              <clipPath id={`${id}-body-clip`}>
                <path d={BODY} />
              </clipPath>
            </defs>

            {/* Saucer */}
            <ellipse cx="222" cy="342" rx="182" ry="27" fill={url("shadow")} />
            <ellipse cx="188" cy="333" rx="146" ry="31" fill="var(--mxac-tea-cup-china)" />
            <ellipse cx="188" cy="333" rx="146" ry="31" fill="#3a1608" opacity="0.42" />
            <ellipse cx="188" cy="328" rx="148" ry="31" fill="var(--mxac-tea-cup-china)" />
            <ellipse cx="188" cy="328" rx="148" ry="31" fill={url("plate")} />
            <ellipse
              cx="188"
              cy="328"
              rx="137"
              ry="27.6"
              fill="none"
              stroke="var(--mxac-tea-cup-accent)"
              strokeWidth="3.4"
            />
            <ellipse cx="188" cy="330" rx="98" ry="18.5" fill="#4a2010" opacity="0.14" />
            <ellipse
              cx="188"
              cy="331.5"
              rx="96"
              ry="17.5"
              fill="var(--mxac-tea-cup-china)"
              opacity="0.65"
            />
            <ellipse cx="216" cy="331" rx="92" ry="15" fill={url("shadow")} opacity="0.75" />
            <ellipse cx="190" cy="329.5" rx="44" ry="7" fill={url("shadow")} />

            {/* Biscuit */}
            <g transform="translate(74 322) rotate(-5)">
              <ellipse cx="4" cy="7" rx="29" ry="9.5" fill="#2a1008" opacity="0.4" />
              <ellipse cy="3.5" rx="27" ry="10" fill="#9a5a26" />
              <ellipse rx="27" ry="10" fill="#e0a35c" />
              <ellipse cx="-4" cy="-1.4" rx="20" ry="6.6" fill="#f0bd78" opacity="0.75" />
              <g fill="#4b2413">
                <ellipse cx="-13" cy="-2" rx="3.4" ry="1.7" />
                <ellipse cx="-2" cy="-5" rx="2.9" ry="1.5" />
                <ellipse cx="10" cy="-3" rx="3.6" ry="1.8" />
                <ellipse cx="1" cy="2.6" rx="3.7" ry="1.9" />
                <ellipse cx="17" cy="2.4" rx="2.7" ry="1.4" />
                <ellipse cx="-15" cy="3.8" rx="2.6" ry="1.3" />
              </g>
            </g>

            {/* Handle, behind the body */}
            <g fill="none" strokeLinecap="round">
              <path d={HANDLE} stroke="var(--mxac-tea-cup-china)" strokeWidth="15" />
              <path d={HANDLE} stroke={url("handle")} strokeWidth="15" />
              <path
                d="M268 221C293 210 321 223 316 252C314 261 308 269 300 275"
                stroke={url("gleam")}
                strokeWidth="4.5"
              />
            </g>

            {/* Body: plain glaze on top, dipped in the accent colour below */}
            <path d={BODY} fill="var(--mxac-tea-cup-china)" />
            <g clipPath={url("body-clip")}>
              <path
                d="M90 251C112 268 140 263 162 271S214 281 236 268S266 262 290 250V340H90Z"
                fill="var(--mxac-tea-cup-accent)"
              />
              <path
                d="M90 251C112 268 140 263 162 271S214 281 236 268S266 262 290 250"
                fill="none"
                stroke="#fff"
                strokeOpacity="0.35"
                strokeWidth="1.6"
              />
              <rect x="106" y="200" width="164" height="134" fill={url("shade")} />
              <rect x="106" y="200" width="164" height="134" fill={url("foot")} />
              <path
                d="M128 232C129 262 138 288 150 302"
                fill="none"
                stroke="#fff"
                strokeLinecap="round"
                strokeOpacity="0.55"
                strokeWidth="6"
              />
            </g>

            {/* Rim, inside wall and tea */}
            <ellipse cx="188" cy="205" rx="82" ry="19.5" fill="var(--mxac-tea-cup-china)" />
            <ellipse cx="188" cy="205" rx="82" ry="19.5" fill="#fff" opacity="0.45" />
            <ellipse cx="188" cy="205" rx="77" ry="16.4" fill="var(--mxac-tea-cup-china)" />
            <ellipse cx="188" cy="205" rx="77" ry="16.4" fill={url("inside")} />
            {/* Spoon */}
            <g transform="translate(262 343) rotate(-9)">
              <ellipse cx="4" cy="5" rx="62" ry="3.6" fill="#2a1008" opacity="0.35" />
              <path
                d="M-30 -1.3C0 -2.6 40 -3.6 62 -3C69 -2.8 69 3 62 3C40 3 0 2.4 -30 1.3Z"
                fill={url("steel")}
              />
              <ellipse cx="-42" rx="19" ry="6.8" fill={url("steel")} />
              <ellipse cx="-42" cy="0.8" rx="15" ry="4.5" fill="#6d4a30" opacity="0.55" />
              <ellipse cx="-46" cy="2" rx="8" ry="1.7" fill="#fff" opacity="0.6" />
            </g>
          </svg>
          <div className="mxac-tea-cup-mouth">
            <div className="mxac-tea-cup-level">
              <svg viewBox="111 188.6 154 32.8" aria-hidden="true">
                <ellipse cx="188" cy="214" rx="74" ry="14.5" fill="var(--mxac-tea-cup-tea)" />
                <ellipse cx="188" cy="214" rx="74" ry="14.5" fill={url("tea")} />
                <ellipse
                  cx="188"
                  cy="214"
                  rx="73"
                  ry="13.8"
                  fill="none"
                  stroke="#ffd9a0"
                  strokeOpacity="0.6"
                  strokeWidth="1.3"
                />
              </svg>
              <span className="mxac-tea-cup-ripple" />
              <span className="mxac-tea-cup-ripple" />
              <span className="mxac-tea-cup-ripple" />
              {/* The window again, mirrored in the tea. */}
              <svg
                className="mxac-tea-cup-glint"
                viewBox="111 188.6 154 32.8"
                fill="#fff3dc"
                aria-hidden="true"
              >
                <path d="M138 207L156 204.5L152 210L134 213Z" opacity="0.7" />
                <path d="M160 204L178 202.8L175 208.4L156 209.6Z" opacity="0.6" />
                <path d="M132 214.6L151 211.6L148 216.6L131 218.6Z" opacity="0.42" />
              </svg>
            </div>
          </div>
          {/* Tea-bag string and paper tag */}
          <svg className="mxac-tea-cup-tag" viewBox="0 0 400 400" aria-hidden="true">
            <path
              d="M150 213C146 215 140 216 137 221C133 236 136 244 133 257"
              fill="none"
              stroke="#fffaf0"
              strokeWidth="1.5"
            />
            <g transform="rotate(5 133 257)">
              <path
                d="M124 264L133 256L142 264V288H124Z"
                fill="#2a1008"
                opacity="0.28"
                transform="translate(3 3)"
              />
              <path d="M124 264L133 256L142 264V288H124Z" fill="#fff8ea" />
              <circle cx="133" cy="262.5" r="1.5" fill="#8a6a4c" />
              <path
                d="M133 284C126.5 279 128 271.5 133 268C138 271.5 139.5 279 133 284Z"
                fill="var(--mxac-tea-cup-accent)"
              />
              <path d="M133 285V274" stroke="#fff8ea" strokeWidth="0.9" />
            </g>
          </svg>
        </div>

        <div className="mxac-tea-cup-steam">
          <CanvasHost
            setup={setupSteam}
            options={{
              steam: steamValue,
              color: steamColor,
              interactive: Boolean(interactive),
              repaint,
            }}
            speed={speed}
            quality={quality}
            paused={paused}
            respectReducedMotion={respectReducedMotion}
            followsPointer={Boolean(interactive)}
            surfaceClassName="mxac-tea-cup-surface"
            defaultHeight={380}
            label=""
            fill
            decorative
          />
        </div>
      </div>
    </EffectRoot>
  );
}
