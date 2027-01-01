import { useId } from "react";

export const counterPreloaderStyles = {
  id: "counter-preloader",
  css: `
.mxac-root .mxac-counter-preloader {
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
  background: var(--mxac-counter-preloader-curtain);
}
.mxac-root .mxac-counter-preloader-content {
  position: absolute;
  inset: 0;
  overflow: auto;
  transform: scale(calc(1.14 - 0.14 * var(--mxac-counter-preloader-open, 0)));
}
/* Content without a transform keeps position: fixed and sharp text working. */
.mxac-root .mxac-counter-preloader[data-state="open"] .mxac-counter-preloader-content {
  transform: none;
}
.mxac-root .mxac-counter-preloader-curtains {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
}
.mxac-root .mxac-counter-preloader[data-state="open"] .mxac-counter-preloader-curtains {
  visibility: hidden;
}
/* Both halves hold the whole picture, so the number is cut in two when they part. */
.mxac-root .mxac-counter-preloader-half {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: calc(50% + 1px);
  overflow: hidden;
  background: var(--mxac-counter-preloader-curtain);
  will-change: transform;
}
.mxac-root .mxac-counter-preloader-half[data-half="lower"] {
  top: 50%;
  height: 50%;
}
.mxac-root .mxac-counter-preloader-sheet {
  position: absolute;
  left: 0;
  top: 0;
  width: 100cqw;
  height: 100cqh;
  color: var(--mxac-counter-preloader-color);
  background:
    radial-gradient(ellipse 80% 90% at 50% 20%, rgba(255, 255, 255, 0.14), transparent 70%),
    linear-gradient(180deg, transparent 40%, rgba(0, 0, 20, 0.22));
  --mxac-counter-preloader-size: min(49cqw, 74cqh);
}
.mxac-root .mxac-counter-preloader-half[data-half="lower"] .mxac-counter-preloader-sheet {
  top: -50cqh;
}
.mxac-root .mxac-counter-preloader-number {
  position: absolute;
  left: 50%;
  top: calc(50% - 0.05em);
  display: flex;
  transform: translate(-50%, -50%);
  font: 200 var(--mxac-counter-preloader-size)/1 "Helvetica Neue", "Segoe UI Light", "Segoe UI", Roboto, system-ui, sans-serif;
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: 0;
  white-space: nowrap;
}
.mxac-root .mxac-counter-preloader-digit {
  position: relative;
  display: block;
  width: 0.56em;
  height: 1.24em;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(transparent 4%, #000 18%, #000 85.5%, transparent 92%);
  mask-image: linear-gradient(transparent 4%, #000 18%, #000 85.5%, transparent 92%);
}
/* A roll of 0 to 9 and another 0, so 9 turns on to 0 without a jump. */
.mxac-root .mxac-counter-preloader-strip {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  display: block;
  text-align: center;
  white-space: pre;
  line-height: 1.24;
  will-change: transform;
}
.mxac-root .mxac-counter-preloader-sign {
  position: absolute;
  left: 100%;
  margin-left: 0.12em;
  font-size: 0.13em;
  top: 2.45em;
  line-height: 1;
  font-weight: 300;
}
.mxac-root .mxac-counter-preloader-foot {
  position: absolute;
  left: 50%;
  top: calc(50% + var(--mxac-counter-preloader-size) * 0.47);
  width: min(86cqw, var(--mxac-counter-preloader-size) * 2.1);
  transform: translateX(-50%);
  padding-top: max(7px, 1.9cqh);
  display: flex;
  justify-content: space-between;
  gap: 1em;
  font: 500 clamp(11px, min(2.1cqw, 3.1cqh), 17px)/1.3 ui-sans-serif, "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.mxac-root .mxac-counter-preloader-foot span {
  overflow: hidden;
  text-overflow: ellipsis;
  letter-spacing: 0.02em;
}
.mxac-root .mxac-counter-preloader-foot span + span {
  flex: none;
  opacity: 0.78;
}
/* The hairline fills under the number, rises to the middle and becomes the cut. */
.mxac-root .mxac-counter-preloader-line {
  position: absolute;
  left: 50%;
  top: calc(50% + var(--mxac-counter-preloader-size) * 0.47);
  width: min(86cqw, var(--mxac-counter-preloader-size) * 2.1);
  height: max(1.5px, 0.4cqmin);
  margin-top: calc(max(1.5px, 0.4cqmin) / -2);
  transform: translateX(-50%);
  --mxac-counter-preloader-size: min(49cqw, 74cqh);
  will-change: transform, opacity;
}
.mxac-root .mxac-counter-preloader-track,
.mxac-root .mxac-counter-preloader-bar {
  position: absolute;
  inset: 0;
  background: var(--mxac-counter-preloader-color);
}
.mxac-root .mxac-counter-preloader-track {
  opacity: 0.26;
}
.mxac-root .mxac-counter-preloader-bar {
  transform-origin: 0 50%;
  will-change: transform;
}

.mxac-root .mxac-counter-preloader-welcome {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #ffe2b8;
}
.mxac-root .mxac-counter-preloader-welcome svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.mxac-root .mxac-counter-preloader-hello {
  position: absolute;
  left: 50%;
  top: 42%;
  transform: translate(-50%, -50%);
  font: 300 min(17cqw, 30cqh)/1 "Helvetica Neue", "Segoe UI Light", "Segoe UI", Roboto, system-ui, sans-serif;
  letter-spacing: -0.03em;
  color: #5e1638;
  white-space: nowrap;
}
`,
};

/** What the curtain reveals when no content is passed. */
export function CounterPreloaderWelcome() {
  const id = useId().replace(/[^\w-]/g, "");
  return (
    <div className="mxac-counter-preloader-welcome">
      <svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffb37a" />
            <stop offset="0.7" stopColor="#ffe2b8" />
          </linearGradient>
          <radialGradient id={`${id}-sun`}>
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset="0.36" stopColor="#fff3dc" />
            <stop offset="0.365" stopColor="#fff3dc" stopOpacity="0.5" />
            <stop offset="1" stopColor="#fff3dc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-far`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff9d68" />
            <stop offset="1" stopColor="#ee6a4b" />
          </linearGradient>
          <linearGradient id={`${id}-mid`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9583f" />
            <stop offset="1" stopColor="#b8303f" />
          </linearGradient>
          <linearGradient id={`${id}-near`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9c2443" />
            <stop offset="1" stopColor="#4b1238" />
          </linearGradient>
        </defs>
        <rect width="1200" height="750" fill={`url(#${id}-sky)`} />
        <circle cx="600" cy="330" r="560" fill={`url(#${id}-sun)`} />
        <path d="M0 520C160 440 300 430 470 492S800 590 1200 452V750H0Z" fill={`url(#${id}-far)`} />
        <path d="M0 610C220 640 380 580 590 560S960 520 1200 600V750H0Z" fill={`url(#${id}-mid)`} />
        <path
          d="M0 650C140 600 330 620 560 676S960 720 1200 660V750H0Z"
          fill={`url(#${id}-near)`}
        />
      </svg>
      <div className="mxac-counter-preloader-hello">Welcome</div>
    </div>
  );
}
