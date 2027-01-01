const P = "mxac-countdown-timer";
const C = `.mxac-root .${P}`;
const S = `.${P}`;
const V = `--${P}`;

// Geometry of a ring in viewBox units (120 wide).
export const RING_RADIUS = 50;
export const RING_WIDTH = 8;
const INNER = `${(((RING_RADIUS - RING_WIDTH / 2) / 60) * 100).toFixed(2)}%`;
const OUTER = `${(((RING_RADIUS + RING_WIDTH / 2) / 60) * 100).toFixed(2)}%`;

export const countdownTimerStyles = {
  id: "countdown-timer",
  css: `
/* Registered, so the last run round the rings can animate it. */
@property ${V}-fill {
  syntax: "<number>";
  inherits: true;
  initial-value: 0;
}

${C} {
  ${V}-size: min(calc(95cqw / (var(${V}-count) * 1.05)), 54cqh);
  ${V}-paper: #fdf1e4;
  ${V}-ink: #2c2340;
  ${V}-soft: #7a6b7d;
  ${V}-track: rgb(70 40 90 / 0.085);
  ${V}-disc: linear-gradient(160deg, #ffffff, #fff8f0 70%);
  ${V}-drop: rgb(150 86 62 / 0.26);
  ${V}-rim: rgb(255 255 255 / 0.9);
  ${V}-button: #ffffff;
  ${V}-tint: 46%;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: min(6.5cqh, 1.9em);
  width: 100%;
  height: 100%;
  overflow: hidden;
  color: var(${V}-ink);
  background:
    radial-gradient(60cqw 70cqh at 8% 0%, #ffd9c9, transparent 70%),
    radial-gradient(60cqw 80cqh at 100% 100%, #ffe3a8, transparent 72%),
    radial-gradient(50cqw 60cqh at 92% 4%, #e9dcff, transparent 72%),
    var(${V}-paper);
  font-family: ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  font-size: clamp(11px, min(2.3cqw, 4.2cqh), 24px);
  line-height: 1.15;
}

${C}[data-theme="dark"] {
  ${V}-paper: #17141f;
  ${V}-ink: #f7f2ff;
  ${V}-soft: #a79db8;
  ${V}-track: rgb(255 255 255 / 0.075);
  ${V}-disc: linear-gradient(160deg, #332d43, #1e1a29 75%);
  ${V}-drop: rgb(0 0 0 / 0.5);
  ${V}-rim: rgb(255 255 255 / 0.14);
  ${V}-button: #2d273b;
  ${V}-tint: 62%;
  background:
    radial-gradient(60cqw 70cqh at 8% 0%, #3d2340, transparent 70%),
    radial-gradient(60cqw 80cqh at 100% 100%, #3a2a24, transparent 72%),
    radial-gradient(50cqw 60cqh at 92% 4%, #2b2950, transparent 72%),
    var(${V}-paper);
}

${C}-heading {
  position: relative;
  display: grid;
  max-width: 92cqw;
  font-size: 2em;
  font-weight: 700;
  letter-spacing: -0.015em;
  text-align: center;
}

${C}-heading > span {
  grid-area: 1 / 1;
  display: -webkit-box;
  align-self: end;
  /* Room for the tails of g and p, which the clipping would cut. */
  padding-bottom: 0.12em;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  transition:
    opacity 0.35s ease-out,
    transform 0.6s cubic-bezier(0.25, 1.5, 0.4, 1);
}

${C}:not([data-done]) ${S}-finale,
${C}[data-done] ${S}-title {
  opacity: 0;
  transform: translateY(0.5em) scale(0.9);
}

${C}-rings {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: calc(var(${V}-size) * 0.05);
}

${C}-unit {
  position: relative;
  isolation: isolate;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: var(${V}-size);
  height: var(${V}-size);
  font-size: calc(var(${V}-size) / 10);
  line-height: 1;
}

/* The raised disc under the ring and the plate the digits sit on. */
${C}-unit::before,
${C}-unit::after {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 2.5%;
  border-radius: 50%;
  background: var(${V}-disc);
  box-shadow:
    inset 0 0.1em 0.1em var(${V}-rim),
    0 0.7em 1.5em -0.3em var(${V}-drop),
    0 0.14em 0.3em rgb(60 30 60 / 0.08);
}

${C}-unit::after {
  inset: 15.5%;
  background: radial-gradient(circle at 50% 115%, color-mix(in srgb, var(${V}-color) 30%, transparent), transparent 66%);
  box-shadow: none;
}

${C}-ring {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
}

/* A masked gradient and not a dashed stroke: browsers draw dashes with jagged edges. */
${C}-arc {
  ${V}-mask: radial-gradient(closest-side, transparent calc(${INNER} - 0.5px), #000 calc(${INNER} + 0.5px) calc(${OUTER} - 0.5px), transparent calc(${OUTER} + 0.5px));
  position: absolute;
  inset: 0;
  background: conic-gradient(var(${V}-color) calc(var(${V}-fill, 0) * 360deg), transparent 0);
  -webkit-mask-image: var(${V}-mask);
  mask-image: var(${V}-mask);
}

${C}-bead {
  position: absolute;
  inset: 0;
  transform: rotate(calc(var(${V}-fill, 0) * 360deg));
}

${C}-bead::before {
  content: "";
  position: absolute;
  top: ${((60 - RING_RADIUS) / 120) * 100}%;
  left: 50%;
  width: 1.28em;
  height: 1.28em;
  margin: -0.64em 0 0 -0.64em;
  border: 0.3em solid var(${V}-color);
  border-radius: 50%;
  background: #fff;
  box-shadow:
    0 0.12em 0.35em color-mix(in srgb, var(${V}-color) 55%, rgb(40 10 40 / 0.5)),
    0 0 0 0.16em color-mix(in srgb, var(${V}-color) 22%, transparent);
}

${C}-digits {
  display: flex;
  height: 1.14em;
  overflow: hidden;
  font-size: 3.3em;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
  line-height: 1.14;
  transition: opacity 0.4s ease-out;
}

/* More digits are smaller but take the same height, so the names stay on one line. */
${C}-digits[data-long] {
  ${V}-em: min(2.6, 10.4 / var(${V}-length));
  height: calc(3.762em / (var(${V}-em)));
  font-size: calc(var(${V}-em) * 1em);
  line-height: calc(3.762 / var(${V}-em));
}

${C}[data-blank] ${S}-digits {
  opacity: 0.22;
}

${C}-digit {
  position: relative;
  display: block;
}

${C}-digit > span {
  display: block;
}

${C}-digit > span + span {
  position: absolute;
  inset: 0;
  opacity: 0;
}

${C}-digit[data-changed] > span:first-child {
  animation: ${P}-in 0.5s cubic-bezier(0.2, 1.25, 0.4, 1);
}

${C}-digit[data-changed] > span + span {
  animation: ${P}-out 0.34s cubic-bezier(0.4, 0, 0.7, 0.4);
}

@keyframes ${P}-in {
  from {
    opacity: 0;
    transform: translateY(-85%);
  }
}

@keyframes ${P}-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
    transform: translateY(80%);
  }
}

${C}-name {
  margin-top: 0.28em;
  color: color-mix(in srgb, var(${V}-color) var(${V}-tint), var(${V}-ink));
  font-size: max(0.94em, 9px);
  font-weight: 650;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

${C}-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

${C}-controls {
  position: relative;
  display: flex;
  gap: 0.65em;
}

${C}-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5em;
  min-width: 7.2em;
  min-height: max(2.5em, 30px);
  margin: 0;
  padding: 0 1.15em;
  border: 0;
  border-radius: 99em;
  background: var(${V}-button);
  box-shadow:
    inset 0 0.06em 0.06em var(${V}-rim),
    0 0.4em 1em -0.25em var(${V}-drop);
  color: var(${V}-ink);
  font: inherit;
  font-size: max(0.86em, 12px);
  font-weight: 650;
  letter-spacing: 0;
  line-height: 1;
  text-transform: none;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    transform 0.25s cubic-bezier(0.3, 1.8, 0.5, 1),
    opacity 0.3s;
}

${C}-button svg {
  flex: none;
  width: 1.2em;
  height: 1.2em;
  transition: transform 0.6s cubic-bezier(0.3, 1.3, 0.5, 1);
}

${C}-button:hover {
  transform: translateY(-0.12em);
}

${C}-button:active {
  transform: scale(0.95);
}

${C}-button:focus-visible {
  outline: 2px solid var(${V}-ink);
  outline-offset: 3px;
}

${C}-button[data-main] {
  background: var(${V}-ink);
  color: var(${V}-paper);
}

${C}-button[data-again]:hover svg {
  transform: rotate(-180deg);
}

/* The end: every ring runs round once to full, the discs hop, and paper flies. */
${C}[data-done][data-lively] ${S}-unit {
  animation:
    ${P}-fill 1s var(${V}-wait) cubic-bezier(0.5, 0, 0.15, 1) backwards,
    ${P}-hop 0.8s calc(var(${V}-wait) + 0.45s) cubic-bezier(0.3, 0, 0.3, 1);
}

@keyframes ${P}-fill {
  from {
    ${V}-fill: 0;
  }
  to {
    ${V}-fill: 1;
  }
}

@keyframes ${P}-hop {
  0%,
  100% {
    transform: none;
  }
  22% {
    transform: scale(1.04, 0.95);
  }
  50% {
    transform: translateY(-7%) scale(0.98, 1.03);
  }
  78% {
    transform: scale(1.03, 0.97);
  }
}

${C}-party {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

${C}-paper {
  position: absolute;
  top: 50%;
  left: var(${V}-left);
  width: var(${V}-wide);
  height: 0.5em;
  border-radius: 0.12em;
  background: var(${V}-color);
  /* Without motion the paper lies where it would hang in the air halfway through. */
  transform: translate(var(${V}-x), var(${V}-y)) rotate(var(${V}-turn));
}

${C}-paper[data-round] {
  height: var(${V}-wide);
  border-radius: 50%;
}

${C}[data-lively] ${S}-paper {
  opacity: 0;
  animation: ${P}-burst 2.7s calc(0.55s + var(${V}-wait)) linear;
}

@keyframes ${P}-burst {
  0% {
    opacity: 1;
    transform: translate(0, 0) rotate(0deg) scale(0.2);
    animation-timing-function: cubic-bezier(0.1, 0.75, 0.35, 1);
  }
  34% {
    opacity: 1;
    transform: translate(var(${V}-x), var(${V}-y)) rotate(var(${V}-turn)) scale(1);
    animation-timing-function: cubic-bezier(0.5, 0, 0.8, 0.6);
  }
  85% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(calc(var(${V}-x) * 1.35), 60cqh) rotate(calc(var(${V}-turn) * 3)) scale(1);
  }
}

@container (max-aspect-ratio: 1) {
  ${C} {
    ${V}-size: min(calc(88cqw / (min(var(${V}-count), 2) * 1.07)), calc(70cqh / (var(${V}-rows) * 1.07)));
    gap: min(4cqh, 1.9em);
    font-size: clamp(12px, min(4.6cqw, 3cqh), 26px);
  }

  ${C}-rings {
    max-width: calc(var(${V}-size) * 2.3);
  }
}

/* Too low for three rows: the rings keep the room. */
@container (max-height: 300px) and (min-aspect-ratio: 1) {
  ${C} {
    ${V}-size: min(calc(92cqw / (var(${V}-count) * 1.07)), 56cqh);
    gap: min(4.5cqh, 1em);
  }

  ${C}-heading {
    font-size: 1.6em;
  }

  ${C}-heading > span {
    -webkit-line-clamp: 1;
  }
}

@container (max-height: 210px) and (min-aspect-ratio: 1) {
  ${C}[data-controls] ${S}-heading {
    display: none;
  }
}
`,
};
