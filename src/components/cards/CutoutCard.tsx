"use client";

import { type MouseEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { sceneImage } from "../core/art";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused } from "../core/hooks";
import { Icon, type IconName } from "../core/icons";
import { observeResize } from "../core/observe";
import type { BaseProps } from "../core/types";
import { toNumber } from "../core/utils";
import { BADGE, BUTTON, cardPaths, LAYOUT_NAMES, LAYOUTS } from "./CutoutCardShape";

export interface CutoutCardProps extends BaseProps {
  /** Picture of the card: any URL or data URI. Defaults to a built-in landscape. */
  image?: string;
  /** Text alternative of the picture. */
  imageAlt?: string;
  /** Headline at the bottom of the picture. @default "Sunset over the canyon" */
  title?: string;
  /** Line under the headline. Small boxes leave it out. */
  text?: string;
  /** Text of the pill in the top notch. The notch grows with it; an empty string closes it. @default "Weekend trip" */
  badge?: string;
  /** Icon of the round button in the bottom notch. @default "arrowRight" */
  icon?: IconName;
  /** Accessible name of the button. @default "Open: <title>" */
  actionLabel?: string;
  /** Turns the button into a link. */
  href?: string;
  /** Called on click, anywhere on the card. */
  onAction?: (event: MouseEvent<HTMLElement>) => void;
  /** Colour of the button and the badge dot. @default "#f0592b" */
  accentColor?: string;
  /** Rounding of the card's corners, from 0 (sharp) to 3. @default 1.7 */
  radius?: number;
  /** Fill the box behind the card with a blurred copy of the picture. Off leaves it transparent. @default true */
  backdrop?: boolean;
}

const styles = {
  id: "cutout-card",
  css: `
.mxac-root .mxac-cutout-card {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-cutout-card-backdrop {
  position: absolute;
  /* Past the reach of the blur, or its soft edge would show inside small boxes. */
  inset: -72px;
  background-position: center;
  background-size: cover;
  filter: blur(26px) saturate(1.25) brightness(0.62);
}

.mxac-root .mxac-cutout-card-body {
  --mxac-cutout-card-on: 0;
  --mxac-cutout-card-w: 32em;
  --mxac-cutout-card-h: 19em;
  --mxac-cutout-card-clip: var(--mxac-cutout-card-clip-wide);
  --mxac-cutout-card-rim: var(--mxac-cutout-card-rim-wide);
  position: relative;
  width: var(--mxac-cutout-card-w);
  height: var(--mxac-cutout-card-h);
  font-size: min(calc(100cqw / 36), calc(100cqh / 22), 27px);
  color: #fff;
}

.mxac-root .mxac-cutout-card-defs {
  position: absolute;
  width: 0;
  height: 0;
}

.mxac-root .mxac-cutout-card-shadow {
  position: absolute;
  inset: 0;
  filter: drop-shadow(0 1.1em 1.3em rgba(4, 12, 20, 0.42));
}

.mxac-root .mxac-cutout-card-shadow > div {
  width: 100%;
  height: 100%;
  background: #0b1720;
  clip-path: var(--mxac-cutout-card-clip);
}

.mxac-root .mxac-cutout-card-picture {
  position: absolute;
  inset: 0;
  clip-path: var(--mxac-cutout-card-clip);
}

.mxac-root .mxac-cutout-card-zoom {
  position: absolute;
  inset: 0;
  transform: scale(calc(1.02 + var(--mxac-cutout-card-on) * 0.11));
  transition: transform 1.1s cubic-bezier(0.2, 0.75, 0.2, 1);
}

.mxac-root .mxac-cutout-card-zoom img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  animation: mxac-cutout-card-drift 18s ease-in-out -5s infinite alternate;
}

.mxac-root .mxac-cutout-card-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(5, 14, 24, 0.86), rgba(5, 14, 24, 0.5) 26%, rgba(5, 14, 24, 0) 62%);
}

.mxac-root .mxac-cutout-card-copy {
  position: absolute;
  left: 1.7em;
  right: 6em;
  bottom: 1.5em;
  transform: translateY(calc((1 - var(--mxac-cutout-card-on)) * 0.35em));
  transition: transform 0.7s cubic-bezier(0.2, 0.75, 0.2, 1);
}

.mxac-root .mxac-cutout-card-title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  padding-bottom: 0.08em;
  font-size: 2em;
  font-weight: 650;
  line-height: 1.12;
  letter-spacing: -0.015em;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.mxac-root .mxac-cutout-card-text {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  margin-top: 0.45em;
  font-size: 0.95em;
  line-height: 1.45;
  opacity: calc(0.82 + var(--mxac-cutout-card-on) * 0.18);
  transition: opacity 0.5s ease;
}

/* A light circles behind a band-shaped window, so only the compositor has work to do. */
.mxac-root .mxac-cutout-card-rim {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.24);
  clip-path: var(--mxac-cutout-card-rim);
}

.mxac-root .mxac-cutout-card-rim::before {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 40em;
  height: 40em;
  margin: -20em 0 0 -20em;
  background: conic-gradient(from 130deg, rgba(255, 255, 255, 0) 68%, rgba(255, 255, 255, 0.95) 98%, rgba(255, 255, 255, 0));
  animation: mxac-cutout-card-glint 9s linear infinite;
}

.mxac-root .mxac-cutout-card-badge {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  gap: 0.55em;
  max-width: 17em;
  height: ${BADGE}em;
  padding: 0 1em 0 0.85em;
  border-radius: 99em;
  background: #fff;
  box-shadow: 0 0.25em 0.9em rgba(4, 12, 20, 0.14);
  color: #14212b;
  pointer-events: none;
}

.mxac-root .mxac-cutout-card-badge::before {
  content: "";
  flex: none;
  width: 0.55em;
  height: 0.55em;
  border-radius: 50%;
  background: var(--mxac-cutout-card-accent);
}

.mxac-root .mxac-cutout-card-badge span {
  overflow: hidden;
  font-size: 0.95em;
  font-weight: 600;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-cutout-card-action {
  position: absolute;
  right: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  width: ${BUTTON}em;
  height: ${BUTTON}em;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  outline: none;
  background: var(--mxac-cutout-card-accent);
  box-shadow: none;
  color: #fff;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  touch-action: manipulation;
}

/* The whole card is the click target. */
.mxac-root .mxac-cutout-card-action::before {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  width: var(--mxac-cutout-card-w);
  height: var(--mxac-cutout-card-h);
}

/* White spreads from the centre on hover. The accent stays as a ring, so the button is clear on any page. */
.mxac-root .mxac-cutout-card-ink {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: #fff;
  transform: scale(calc(var(--mxac-cutout-card-on) * 0.88));
  transition: transform 0.55s cubic-bezier(0.3, 0.9, 0.25, 1);
}

.mxac-root .mxac-cutout-card-arrow {
  position: relative;
  display: grid;
  font-size: 1.75em;
  color: color-mix(in srgb, #14212b calc(var(--mxac-cutout-card-on) * 100%), #fff);
  transform: rotate(calc(var(--mxac-cutout-card-on) * -45deg));
  transition: transform 0.65s cubic-bezier(0.3, 1.5, 0.45, 1), color 0.3s ease;
}

.mxac-root .mxac-cutout-card-arrow svg {
  display: block;
  animation: mxac-cutout-card-nudge 3.6s ease-in-out infinite;
}

.mxac-root .mxac-cutout-card-action:focus-visible {
  outline: 0.18em solid var(--mxac-cutout-card-accent);
  outline-offset: 0.16em;
}

.mxac-root .mxac-cutout-card-body:is([data-touched], :has(:focus-visible)) {
  --mxac-cutout-card-on: 1;
}

@media (hover: hover) {
  .mxac-root .mxac-cutout-card-body:hover { --mxac-cutout-card-on: 1; }
}

@container (max-width: 460px) or (max-height: 270px) {
  .mxac-root .mxac-cutout-card-body {
    --mxac-cutout-card-w: 24em;
    --mxac-cutout-card-h: 13.6em;
    --mxac-cutout-card-clip: var(--mxac-cutout-card-clip-small);
    --mxac-cutout-card-rim: var(--mxac-cutout-card-rim-small);
    font-size: min(calc(100cqw / 26.4), calc(100cqh / 15.2));
  }
  .mxac-root .mxac-cutout-card-text { display: none; }
  .mxac-root .mxac-cutout-card-title { font-size: 1.7em; }
  .mxac-root .mxac-cutout-card-copy { left: 1.3em; right: 5.4em; bottom: 1.15em; }
  .mxac-root .mxac-cutout-card-badge { max-width: 13em; }
}

@container (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-cutout-card-body {
    --mxac-cutout-card-w: 19em;
    --mxac-cutout-card-h: 26em;
    --mxac-cutout-card-clip: var(--mxac-cutout-card-clip-tall);
    --mxac-cutout-card-rim: var(--mxac-cutout-card-rim-tall);
    font-size: min(calc(100cqw / 21.4), calc(100cqh / 29), 27px);
  }
  .mxac-root .mxac-cutout-card-text { display: -webkit-box; -webkit-line-clamp: 3; }
  .mxac-root .mxac-cutout-card-title { font-size: 1.9em; -webkit-line-clamp: 3; }
  .mxac-root .mxac-cutout-card-copy { left: 1.4em; right: 5.1em; bottom: 1.3em; }
  .mxac-root .mxac-cutout-card-badge { max-width: 13em; }
}

@keyframes mxac-cutout-card-drift {
  from { transform: scale(1.02); }
  to { transform: scale(1.1) translate(-1.6%, 1.2%); }
}

@keyframes mxac-cutout-card-glint {
  to { transform: rotate(360deg); }
}

@keyframes mxac-cutout-card-nudge {
  0%, 62%, 100% { transform: none; }
  74% { transform: translateX(calc((1 - var(--mxac-cutout-card-on)) * 0.18em)); }
  84% { transform: translateX(calc((1 - var(--mxac-cutout-card-on)) * -0.05em)); }
}
`,
};

/** A picture card with two smoothly inverted notches: one holds a badge, the other a round button. */
export function CutoutCard({
  image,
  imageAlt,
  title = "Sunset over the canyon",
  text = "Two slow days on the rim road, with the best light last.",
  badge = "Weekend trip",
  icon = "arrowRight",
  actionLabel,
  href,
  onAction,
  accentColor = "#f0592b",
  radius = 1.7,
  backdrop = true,
  paused,
  respectReducedMotion,
  ...rest
}: CutoutCardProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = `mxac-cutout-card-${useId().replace(/[^\w-]/g, "")}`;
  const badgeRef = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);
  const [measured, setMeasured] = useState<{ badge: string; width: number }>();

  // The notch is drawn from the pill's real width; the server starts with a guess.
  useLayoutEffect(() => {
    const pill = badgeRef.current;
    if (!pill || !badge) return undefined;
    const measure = () => {
      const em = Number.parseFloat(getComputedStyle(pill).fontSize);
      const width = Math.ceil((pill.offsetWidth / em) * 20) / 20;
      if (!(width > 0)) return;
      setMeasured((old) => (old?.badge === badge && old.width === width ? old : { badge, width }));
    };
    measure();
    return observeResize(pill, measure);
  }, [badge]);

  let badgeWidth = 0;
  if (badge) {
    badgeWidth =
      measured?.badge === badge ? measured.width : Math.min(13, 2.95 + badge.length * 0.52);
  }

  const src = image || sceneImage("canyon", 1024, 640);
  const alt = imageAlt ?? (image ? "" : "Red canyon walls at sunset");
  const corner = toNumber(radius, 1.7, 0, 3);
  const paths = LAYOUT_NAMES.map((name) => cardPaths(name, corner, badgeWidth));

  const action = {
    className: "mxac-cutout-card-action",
    "aria-label": actionLabel ?? (title ? `Open: ${title}` : "Open"),
    onClick: onAction,
  };
  const actionContent: ReactNode = (
    <>
      <span className="mxac-cutout-card-ink" />
      <span className="mxac-cutout-card-arrow">
        <Icon name={icon} strokeWidth={2} />
      </span>
    </>
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={400}
      label={title || "Picture card"}
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-cutout-card-accent": accentColor,
        ...Object.fromEntries(
          LAYOUT_NAMES.flatMap((name) => [
            [`--mxac-cutout-card-clip-${name}`, `url(#${id}-card-${name})`],
            [`--mxac-cutout-card-rim-${name}`, `url(#${id}-rim-${name})`],
          ]),
        ),
      }}
    >
      <div className="mxac-cutout-card">
        {backdrop ? (
          <div
            className="mxac-cutout-card-backdrop"
            style={{ backgroundImage: `url("${src.replace(/["\\\n]/g, encodeURIComponent)}")` }}
            aria-hidden="true"
          />
        ) : null}
        <div
          className="mxac-cutout-card-body"
          data-touched={touched || undefined}
          // On release, because a swipe that scrolls the page ends in pointercancel instead.
          onPointerUp={(event) => setTouched(event.pointerType !== "mouse" && !touched)}
        >
          <svg className="mxac-cutout-card-defs" aria-hidden="true" focusable="false">
            {paths.map(({ layout, ...shapes }) =>
              (["card", "rim"] as const).map((part) => (
                <clipPath
                  id={`${id}-${part}-${layout}`}
                  clipPathUnits="objectBoundingBox"
                  key={part + layout}
                >
                  <path
                    d={shapes[part]}
                    clipRule="evenodd"
                    transform={`scale(${1 / LAYOUTS[layout][0]} ${1 / LAYOUTS[layout][1]})`}
                  />
                </clipPath>
              )),
            )}
          </svg>
          <div className="mxac-cutout-card-shadow" aria-hidden="true">
            <div />
          </div>
          <div className="mxac-cutout-card-picture">
            <div className="mxac-cutout-card-zoom">
              <img src={src} alt={alt} draggable={false} />
            </div>
            <div className="mxac-cutout-card-shade" />
            <div className="mxac-cutout-card-rim" />
            <div className="mxac-cutout-card-copy">
              <div className="mxac-cutout-card-title">{title}</div>
              {text ? <div className="mxac-cutout-card-text">{text}</div> : null}
            </div>
          </div>
          {badge ? (
            <div className="mxac-cutout-card-badge" ref={badgeRef}>
              <span>{badge}</span>
            </div>
          ) : null}
          {href ? (
            <a {...action} href={href}>
              {actionContent}
            </a>
          ) : (
            <button {...action} type="button">
              {actionContent}
            </button>
          )}
        </div>
      </div>
    </EffectRoot>
  );
}
