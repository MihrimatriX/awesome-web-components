import type { ComponentStyles } from "../core/EffectRoot";

export const playingCardFanStyles: ComponentStyles = {
  id: "playing-card-fan",
  css: `
.mxac-root .mxac-playing-card-fan {
  --mxac-playing-card-fan-ease: cubic-bezier(0.25, 1.3, 0.4, 1);
  --mxac-playing-card-fan-w: 9em;
  --mxac-playing-card-fan-h: 12.6em;
  --mxac-playing-card-fan-pivot: 30em;
  --mxac-playing-card-fan-wide: 1;
  --mxac-playing-card-fan-deal: 1.9em;
  --mxac-playing-card-fan-sink: -6.5em;
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(75% 85% at 50% 38%, rgba(255, 255, 255, 0.2), transparent 70%),
    radial-gradient(120% 120% at 50% 40%, transparent 45%, rgba(0, 0, 0, 0.45)),
    var(--mxac-playing-card-fan-bg);
  color: #fff6e6;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: min(2.32cqw, 4.2cqh, 34px);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
@supports (transition-timing-function: linear(0, 1)) {
  .mxac-root .mxac-playing-card-fan {
    --mxac-playing-card-fan-ease: linear(0, 0.09, 0.296, 0.528, 0.736, 0.895, 1.001, 1.059, 1.08, 1.077, 1.062, 1.043, 1.025, 1.011, 1.001, 0.996, 0.994, 0.995, 1);
  }
}
/* A line sewn into the cloth. */
.mxac-root .mxac-playing-card-fan-line {
  position: absolute;
  inset: 4.5cqmin;
  border: max(1px, 0.09em) solid rgba(255, 255, 255, 0.16);
  border-radius: 9em;
  pointer-events: none;
}
/* Where a dealt card lands when the box is tall enough to show the place. */
.mxac-root .mxac-playing-card-fan-place {
  position: absolute;
  left: calc(50% - var(--mxac-playing-card-fan-w) * 0.68);
  top: calc(50% + var(--mxac-playing-card-fan-top, 0em) - var(--mxac-playing-card-fan-deal) - var(--mxac-playing-card-fan-h) * 0.18);
  display: none;
  width: calc(var(--mxac-playing-card-fan-w) * 1.36);
  height: calc(var(--mxac-playing-card-fan-h) * 1.36);
  border: max(1.5px, 0.14em) dashed rgba(255, 255, 255, 0.3);
  border-radius: 1.3em;
  pointer-events: none;
}
.mxac-root .mxac-playing-card-fan-hand {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  margin: var(--mxac-playing-card-fan-top, -7.4em) 0 0;
  padding: 0;
  list-style: none;
}
.mxac-root .mxac-playing-card-fan-slot {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  margin: 0;
  padding: 0;
  font: inherit;
  list-style: none;
}
.mxac-root .mxac-playing-card-fan-hit,
.mxac-root .mxac-playing-card-fan-card {
  position: absolute;
  left: calc(var(--mxac-playing-card-fan-w) * -0.5);
  top: 0;
  width: var(--mxac-playing-card-fan-w);
  height: var(--mxac-playing-card-fan-h);
  transform-origin: 50% var(--mxac-playing-card-fan-pivot);
}
/* The button keeps the card's place in the hand, so a card that moves away never flickers. */
.mxac-root .mxac-playing-card-fan-hit {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  /* Its size is in em, and browsers give buttons a font size of their own. */
  font: inherit;
  opacity: 0;
  cursor: pointer;
  outline: none;
  transform:
    rotate(calc(var(--mxac-playing-card-fan-rest) * var(--mxac-playing-card-fan-wide)))
    translateY(calc(var(--mxac-playing-card-fan-sunk) * -1));
}
.mxac-root .mxac-playing-card-fan-slot[data-dealt="true"] .mxac-playing-card-fan-hit {
  transform: translateY(calc(var(--mxac-playing-card-fan-y) * -1)) scale(1.04);
}
.mxac-root .mxac-playing-card-fan-hit:disabled { cursor: default; }
.mxac-root .mxac-playing-card-fan-card {
  pointer-events: none;
  perspective: 50em;
  transform:
    rotate(calc(var(--mxac-playing-card-fan-angle) * var(--mxac-playing-card-fan-wide)))
    translate(var(--mxac-playing-card-fan-x), calc(var(--mxac-playing-card-fan-y) * -1));
  transition: transform 0.6s var(--mxac-playing-card-fan-ease);
  transition-delay: var(--mxac-playing-card-fan-wait);
}
.mxac-root .mxac-playing-card-fan-body {
  position: absolute;
  inset: 0;
  display: block;
  transform-style: preserve-3d;
  transform: rotateZ(var(--mxac-playing-card-fan-tilt)) scale(var(--mxac-playing-card-fan-size)) rotateY(var(--mxac-playing-card-fan-flip));
  transition: transform 0.75s cubic-bezier(0.35, 0.1, 0.2, 1);
  transition-delay: var(--mxac-playing-card-fan-wait);
}
.mxac-root .mxac-playing-card-fan-face {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: 0.85em;
  background: #fff6e6;
  box-shadow: 0 0 0 0.04em rgba(20, 8, 30, 0.35), -0.12em 0.3em 0.9em rgba(0, 0, 0, 0.34);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}
.mxac-root .mxac-playing-card-fan-print {
  position: absolute;
  inset: 0.36em;
  display: block;
  overflow: hidden;
  border-radius: 0.55em;
  background:
    linear-gradient(150deg, rgba(255, 255, 255, 0.16), transparent 45%, rgba(20, 0, 40, 0.14)),
    var(--mxac-playing-card-fan-color);
  color: var(--mxac-playing-card-fan-pale);
}
.mxac-root .mxac-playing-card-fan-figure {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.mxac-root .mxac-playing-card-fan-ink { fill: var(--mxac-playing-card-fan-pale); }
.mxac-root .mxac-playing-card-fan-shade {
  fill: color-mix(in oklab, var(--mxac-playing-card-fan-color) 62%, #1c0b33);
}
.mxac-root .mxac-playing-card-fan-label {
  position: absolute;
  left: 0.28em;
  top: 0.16em;
  font-size: 1.95em;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  letter-spacing: -0.05em;
}
.mxac-root .mxac-playing-card-fan-label + .mxac-playing-card-fan-label {
  left: auto;
  top: auto;
  right: 0.28em;
  bottom: 0.16em;
  transform: rotate(180deg);
}
.mxac-root .mxac-playing-card-fan-back { transform: rotateY(180deg); }
.mxac-root .mxac-playing-card-fan-back .mxac-playing-card-fan-print {
  background:
    radial-gradient(circle at 50% 50%, #ffd9a0 0 1em, #2a2350 1.04em 1.5em, #ffd9a0 1.54em 1.66em, #2a2350 1.7em 2.3em, transparent 2.34em),
    repeating-linear-gradient(45deg, rgba(255, 217, 160, 0.42) 0 0.08em, transparent 0.08em 0.78em),
    repeating-linear-gradient(-45deg, rgba(255, 217, 160, 0.42) 0 0.08em, transparent 0.08em 0.78em),
    #2a2350;
  box-shadow: inset 0 0 0 0.3em #2a2350, inset 0 0 0 0.38em rgba(255, 217, 160, 0.8);
}
.mxac-root .mxac-playing-card-fan-hit:focus-visible + .mxac-playing-card-fan-card .mxac-playing-card-fan-face {
  box-shadow: 0 0 0 0.16em #10221d, 0 0 0 0.4em #fff, 0 0.4em 1em rgba(0, 0, 0, 0.4);
}

.mxac-root .mxac-playing-card-fan-shuffle {
  appearance: none;
  position: absolute;
  z-index: 2;
  right: clamp(8px, 4.5cqmin, 28px);
  top: clamp(8px, 4.5cqmin, 28px);
  display: inline-flex;
  align-items: center;
  gap: 0.5em;
  height: 2.5em;
  margin: 0;
  padding: 0 1.05em 0 0.85em;
  border: 0;
  border-radius: 1.25em;
  background: #fff6e6;
  box-shadow: 0 0.2em 0 rgba(0, 0, 0, 0.3);
  color: #2a2350;
  cursor: pointer;
  font: 700 clamp(12px, 3.4cqmin, 15px) / 1 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  letter-spacing: 0;
  text-transform: none;
  touch-action: manipulation;
  transition: transform 0.15s, box-shadow 0.15s, background-color 0.2s;
}
.mxac-root .mxac-playing-card-fan-shuffle svg {
  display: block;
  font-size: 1.25em;
  transform: rotate(var(--mxac-playing-card-fan-spin));
  transition: transform 1.6s cubic-bezier(0.3, 0, 0.2, 1);
}
@media (hover: hover) {
  .mxac-root .mxac-playing-card-fan-shuffle:hover { background: #ffdfa6; }
}
.mxac-root .mxac-playing-card-fan-shuffle:active {
  box-shadow: 0 0 0 rgba(0, 0, 0, 0.3);
  transform: translateY(0.2em);
}
.mxac-root .mxac-playing-card-fan-shuffle:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
.mxac-root .mxac-playing-card-fan-shuffle[aria-disabled="true"] { cursor: default; }
@container (max-width: 480px) or (max-height: 260px) {
  .mxac-root .mxac-playing-card-fan-shuffle {
    width: 2.9em;
    height: 2.9em;
    padding: 0;
    justify-content: center;
    border-radius: 50%;
  }
  .mxac-root .mxac-playing-card-fan-shuffle-text { display: none; }
}
/* Wide boxes: a longer, flatter hand. */
@container (min-aspect-ratio: 2 / 1) {
  .mxac-root .mxac-playing-card-fan {
    --mxac-playing-card-fan-wide: 0.84;
    --mxac-playing-card-fan-pivot: 46em;
    font-size: min(1.9cqw, 4.2cqh, 34px);
  }
}
/* Tall boxes: bigger cards, held closer together. */
@container (max-aspect-ratio: 4 / 5) {
  .mxac-root .mxac-playing-card-fan {
    --mxac-playing-card-fan-wide: 0.74;
    --mxac-playing-card-fan-pivot: 23em;
    --mxac-playing-card-fan-top: 3.6em;
    --mxac-playing-card-fan-deal: 18.6em;
    --mxac-playing-card-fan-sink: 0em;
    font-size: min(3.5cqw, 2.35cqh, 34px);
  }
  .mxac-root .mxac-playing-card-fan-place { display: block; }
}
`,
};
