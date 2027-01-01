"use client";

import { useEffect, useId, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { toNumber } from "../core/utils";
import { RIDGES_PATH, RIDGES_VIEW_BOX } from "./FingerprintScanRidges";
import { styles } from "./FingerprintScanStyles";

export type FingerprintScanStatus = "scanning" | "success" | "error";

export interface FingerprintScanProps extends BaseProps, SpeedProps {
  /**
   * What the picture shows. Set it from your own sign-in flow; without it the component
   * plays a demo that goes through all three.
   */
  status?: FingerprintScanStatus;
  /** Text under the print for each status. @default { scanning: "Scanning…", success: "Verified", error: "Try again" } */
  labels?: Partial<Record<FingerprintScanStatus, string>>;
  /** Colour of the scanned ridges. @default "#5b3df5" */
  color?: string;
  /** Colour of the light line and of the ridges it has just passed. @default "#ff3f8e" */
  accentColor?: string;
  /** Colour of the verified state. @default "#0c7f43" */
  successColor?: string;
  /** Colour of the failed state. @default "#d92d3c" */
  errorColor?: string;
  /** Colour of the surface behind the print. @default "#f1eeff" */
  background?: string;
}

const LABELS: Record<FingerprintScanStatus, string> = {
  scanning: "Scanning…",
  success: "Verified",
  error: "Try again",
};

/** One beat is a third of a scan: three beats of scanning, then two to read the result. */
const DEMO: readonly FingerprintScanStatus[] = [
  "scanning",
  "scanning",
  "scanning",
  "success",
  "success",
  "scanning",
  "scanning",
  "scanning",
  "error",
  "error",
];
const SCAN_SECONDS = 3.3;

/**
 * A large fingerprint whose ridges light up behind a moving line of light, then turn into a
 * check mark or a cross. Purely visual: it reads no finger and checks nobody's identity, so
 * never treat it as security. Set `status` from the code that does the real check.
 */
export function FingerprintScan({
  status: given,
  labels,
  color = "#5b3df5",
  accentColor = "#ff3f8e",
  successColor = "#0c7f43",
  errorColor = "#d92d3c",
  background = "#f1eeff",
  speed = 1,
  paused,
  respectReducedMotion,
  ...rest
}: FingerprintScanProps) {
  // Anything else, such as the empty string of a form control, plays the demo.
  const status = given && Object.hasOwn(LABELS, given) ? given : undefined;
  // speed 0 is treated as a pause; CSS cannot run an animation at zero speed.
  const speedValue = toNumber(speed, 1, 0, 4);
  const stopped = useMotionPaused(paused, respectReducedMotion) || speedValue === 0;
  // A picture that never moves starts half scanned; changing this later would make it jump.
  const [startsStill] = useState(Boolean(paused));
  const ridgesId = `mxac-fingerprint-scan-${useId().replace(/[^\w-]/g, "")}`;
  const stageRef = useRef<HTMLDivElement>(null);

  const [beat, setBeat] = useState(0);
  useDemoTimer(stageRef, () => setBeat((current) => current + 1), {
    playing: status === undefined && !stopped,
    everyMs: (SCAN_SECONDS * 1000) / 3 / Math.max(speedValue, 0.05),
  });
  const shown = status ?? DEMO[beat % DEMO.length]!;
  // Every scan of the demo starts at the top again.
  const round = status ? "live" : Math.floor((beat % DEMO.length) / 5) + 2 * Math.floor(beat / 10);
  const text = labels?.[shown] ?? LABELS[shown];

  // The playback rate changes the pace without moving anything; a new duration would jump.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new layers start at the normal rate
  useEffect(() => {
    if (speedValue === 0) return;
    for (const animation of stageRef.current?.getAnimations({ subtree: true }) ?? []) {
      animation.playbackRate = speedValue;
    }
  }, [speedValue, round, shown]);

  const ridges = (className?: string) => (
    <svg
      className={`mxac-fingerprint-scan-ridges${className ? ` ${className}` : ""}`}
      viewBox={RIDGES_VIEW_BOX}
      aria-hidden="true"
    >
      <use href={`#${ridgesId}`} />
    </svg>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label="Fingerprint scan"
      // Only a real status is worth announcing; the demo stays a picture.
      defaultRole={status ? "group" : "img"}
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-fingerprint-scan-color": color,
        "--mxac-fingerprint-scan-accent": accentColor,
        "--mxac-fingerprint-scan-success": successColor,
        "--mxac-fingerprint-scan-error": errorColor,
        "--mxac-fingerprint-scan-backdrop": background,
        "--mxac-fingerprint-scan-time": `${SCAN_SECONDS}s`,
        "--mxac-fingerprint-scan-delay": startsStill ? `${SCAN_SECONDS * -0.56}s` : undefined,
      }}
    >
      <div className="mxac-fingerprint-scan" data-state={shown} ref={stageRef}>
        {ridges("mxac-fingerprint-scan-wall")}
        <div className="mxac-fingerprint-scan-print" aria-hidden="true">
          <svg
            className="mxac-fingerprint-scan-ridges mxac-fingerprint-scan-base"
            viewBox={RIDGES_VIEW_BOX}
            aria-hidden="true"
          >
            <path id={ridgesId} d={RIDGES_PATH} />
          </svg>
          <div className="mxac-fingerprint-scan-sweep" key={round}>
            <div className="mxac-fingerprint-scan-window">
              <div className="mxac-fingerprint-scan-held">{ridges()}</div>
            </div>
            <div className="mxac-fingerprint-scan-window mxac-fingerprint-scan-hot">
              <div className="mxac-fingerprint-scan-held">{ridges()}</div>
            </div>
          </div>
          {ridges("mxac-fingerprint-scan-result")}
          <div className="mxac-fingerprint-scan-badge">
            <svg className="mxac-fingerprint-scan-mark" viewBox="0 0 100 100" aria-hidden="true">
              <path className="mxac-fingerprint-scan-check" pathLength={1} d="M29 52L44 67L72 36" />
              <path className="mxac-fingerprint-scan-cross" pathLength={1} d="M35 35L65 65" />
              <path className="mxac-fingerprint-scan-cross" pathLength={1} d="M65 35L35 65" />
            </svg>
          </div>
        </div>
        <p
          className="mxac-fingerprint-scan-status"
          role={status ? "status" : undefined}
          lang={labels?.[shown] === undefined ? "en" : undefined}
        >
          {text}
        </p>
      </div>
    </EffectRoot>
  );
}
