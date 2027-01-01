"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toInt, toNumber } from "../core/utils";
import { qrPattern } from "./QrScannerPattern";
import { styles } from "./QrScannerStyles";

export interface QrScannerProps extends BaseProps, SpeedProps {
  /** Picks the built-in pattern. It only looks like a QR code: it holds no data and no reader accepts it. @default 7 */
  seed?: number;
  /** Address of a picture of your own code, dark on white. It replaces the built-in pattern. */
  image?: string;
  /** Colour of the light and of the modules it has passed. @default "#e5195f" */
  color?: string;
  /** Colour of the code, the corner brackets and the caption. @default "#1e1822" */
  inkColor?: string;
  /** Colour of the surface the code lies on. @default "#ffc62b" */
  background?: string;
  /** Text below the frame; an empty string removes it. @default "Scanning code…" */
  caption?: string;
}

const SCAN_SECONDS = 3.2;
const VIEW_BOX = "0 0 25 25";

/**
 * A QR-like code on paper inside a camera frame: a line of light runs over it, the modules
 * swell and change colour as it passes, and the corner brackets close in at every turn.
 * Purely visual: it opens no camera and reads nothing.
 */
export function QrScanner({
  seed = 7,
  image: source,
  color = "#e5195f",
  inkColor = "#1e1822",
  background = "#ffc62b",
  caption,
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: QrScannerProps) {
  // speed 0 is treated as a pause; CSS cannot run an animation at zero speed.
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  // A picture that never moves starts half scanned; changing this later would make it jump.
  const [startsStill] = useState(Boolean(paused));
  const codeId = `mxac-qr-scanner-${useId().replace(/[^\w-]/g, "")}`;
  const seedValue = toInt(seed, 7, 0, 1e9);
  const pattern = useMemo(() => qrPattern(seedValue), [seedValue]);
  // A picture that cannot be loaded leaves the built-in pattern in its place.
  const [broken, setBroken] = useState<string>();
  const image = source && source !== broken ? source : undefined;
  const text = caption ?? "Scanning code…";
  const sceneRef = useRef<HTMLDivElement>(null);

  // The playback rate changes the pace without moving anything; a new duration would jump.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new layers start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of sceneRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue, Boolean(image), Boolean(text)]);

  const code = (
    <svg className="mxac-qr-scanner-code" viewBox={VIEW_BOX} aria-hidden="true">
      <use href={`#${codeId}`} />
    </svg>
  );
  const picture = image ? (
    <img className="mxac-qr-scanner-image" src={image} alt="" onError={() => setBroken(image)} />
  ) : (
    code
  );
  const lit = (
    <div className="mxac-qr-scanner-held">
      <div className="mxac-qr-scanner-fit">
        {picture}
        {image ? <div className="mxac-qr-scanner-tint" /> : null}
      </div>
    </div>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="QR code being scanned"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-qr-scanner-color": color,
        "--mxac-qr-scanner-ink": inkColor,
        "--mxac-qr-scanner-backdrop": background,
        "--mxac-qr-scanner-time": `${SCAN_SECONDS}s`,
        "--mxac-qr-scanner-delay": startsStill ? `${SCAN_SECONDS * -0.56}s` : undefined,
      }}
    >
      <div className="mxac-qr-scanner" ref={sceneRef}>
        <svg
          className="mxac-qr-scanner-code mxac-qr-scanner-wall"
          viewBox={VIEW_BOX}
          aria-hidden="true"
        >
          <g id={codeId}>
            {/* Attributes, not classes: page styles cannot follow an element into <use>. */}
            <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <path d={pattern.modules} />
              {pattern.rings.map(({ x, y, size, radius }) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} rx={radius} />
              ))}
            </g>
            <g fill="currentColor">
              {pattern.cores.map(({ x, y, size, radius }) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} rx={radius} />
              ))}
            </g>
          </g>
        </svg>
        <div className="mxac-qr-scanner-frame" aria-hidden="true">
          <div className="mxac-qr-scanner-sway">
            <div className="mxac-qr-scanner-paper" />
            <div className="mxac-qr-scanner-fit">{picture}</div>
            <div className="mxac-qr-scanner-sweep">
              <div className="mxac-qr-scanner-window">{lit}</div>
              {image ? null : (
                <div className="mxac-qr-scanner-window mxac-qr-scanner-hot">{lit}</div>
              )}
            </div>
          </div>
          <svg className="mxac-qr-scanner-brackets" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M1 19V9a8 8 0 0 1 8-8h10M81 1h10a8 8 0 0 1 8 8v10M99 81v10a8 8 0 0 1-8 8h-10M19 99H9a8 8 0 0 1-8-8v-10" />
          </svg>
        </div>
        {text ? (
          <p className="mxac-qr-scanner-caption" lang={caption === undefined ? "en" : undefined}>
            <span className="mxac-qr-scanner-text">{text}</span>
          </p>
        ) : null}
      </div>
    </EffectRoot>
  );
}
