import type { ComponentStyles } from "../core/EffectRoot";

export const cardStack3DStyles: ComponentStyles = {
  id: "card-stack-3d",
  css: `
.mxac-root .mxac-card-stack-3d {
  --mxac-card-stack-3d-rx: -14deg;
  --mxac-card-stack-3d-ry: 47deg;
  --mxac-card-stack-3d-w: 12em;
  --mxac-card-stack-3d-h: 13em;
  --mxac-card-stack-3d-depth: 39em;
  --mxac-card-stack-3d-lift: 8em;
  /* The raised card is also drawn towards you, so the next one doesn't cover its words. */
  --mxac-card-stack-3d-aside: 2.4em;
  --mxac-card-stack-3d-turn: -30deg;
  --mxac-card-stack-3d-ease: cubic-bezier(0.3, 1.4, 0.45, 1);
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(70% 80% at 28% 12%, rgba(255, 255, 255, 0.95), transparent 70%),
    linear-gradient(180deg, transparent 45%, rgba(70, 76, 130, 0.16)),
    var(--mxac-card-stack-3d-bg);
  /* The light only brightens, so it stays soft on a dark colour too. */
  background-blend-mode: overlay, normal, normal;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: min(2.34cqw, 3.24cqh, 26px);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
@supports (transition-timing-function: linear(0, 1)) {
  .mxac-root .mxac-card-stack-3d {
    --mxac-card-stack-3d-ease: linear(0, 0.077, 0.258, 0.478, 0.69, 0.867, 0.997, 1.078, 1.118, 1.126, 1.113, 1.088, 1.06, 1.034, 1.013, 0.998, 0.989, 0.985, 0.984, 0.986, 0.99, 0.993, 1);
  }
}
.mxac-root .mxac-card-stack-3d-view {
  position: absolute;
  inset: 0;
  perspective: 130em;
}
.mxac-root .mxac-card-stack-3d-scene {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  margin: var(--mxac-card-stack-3d-drop, 1.9em) 0 0 var(--mxac-card-stack-3d-shift, -1.9em);
  padding: 0;
  list-style: none;
  transform-style: preserve-3d;
  transform: rotateX(var(--mxac-card-stack-3d-rx)) rotateY(var(--mxac-card-stack-3d-ry));
}
.mxac-root .mxac-card-stack-3d-floor {
  position: absolute;
  left: calc(var(--mxac-card-stack-3d-w) * -0.95);
  top: calc(var(--mxac-card-stack-3d-depth) * -0.62);
  width: calc(var(--mxac-card-stack-3d-w) * 1.9);
  height: calc(var(--mxac-card-stack-3d-depth) * 1.24);
  background: var(--mxac-card-stack-3d-rainbow);
  -webkit-mask-image: radial-gradient(closest-side, #000 30%, transparent);
  mask-image: radial-gradient(closest-side, #000 30%, transparent);
  opacity: 0.55;
  transform: translateY(calc(var(--mxac-card-stack-3d-h) * 0.5 + 0.4em)) rotateX(90deg);
  pointer-events: none;
}
.mxac-root .mxac-card-stack-3d-slot {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  transform-style: preserve-3d;
}

/* The buttons stay where the cards rest, so a card that moves away never flickers. */
.mxac-root .mxac-card-stack-3d-hit {
  appearance: none;
  position: absolute;
  left: calc(var(--mxac-card-stack-3d-w) * -0.5);
  top: calc(var(--mxac-card-stack-3d-h) * -0.5);
  width: var(--mxac-card-stack-3d-w);
  height: var(--mxac-card-stack-3d-h);
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  /* Its size is in em, and browsers give buttons a font size of their own. */
  font: inherit;
  color: transparent;
  cursor: pointer;
  outline: none;
  transform-style: preserve-3d;
  transform: translateZ(calc(var(--mxac-card-stack-3d-depth) * var(--mxac-card-stack-3d-rest)));
}
/* The part of the raised card that stands clear of the file belongs to its button as well. */
.mxac-root .mxac-card-stack-3d-hit[aria-current]::after {
  content: "";
  position: absolute;
  inset: 0;
  clip-path: inset(0 0 42%);
  transform: translate3d(calc(var(--mxac-card-stack-3d-aside) * -1), calc(var(--mxac-card-stack-3d-lift) * -1), 0) rotateY(var(--mxac-card-stack-3d-turn));
}
/* The ends of the file shift a little, so their buttons reach further out. */
.mxac-root .mxac-card-stack-3d-floor + .mxac-card-stack-3d-slot .mxac-card-stack-3d-hit::before {
  content: "";
  position: absolute;
  inset: -1em 0 -1em -2.5em;
}
.mxac-root .mxac-card-stack-3d-slot:last-child .mxac-card-stack-3d-hit::before {
  content: "";
  position: absolute;
  inset: 0 -2.5em -1em 0;
}
.mxac-root .mxac-card-stack-3d-card {
  position: absolute;
  left: calc(var(--mxac-card-stack-3d-w) * -0.5);
  top: calc(var(--mxac-card-stack-3d-h) * -0.5);
  width: var(--mxac-card-stack-3d-w);
  height: var(--mxac-card-stack-3d-h);
  color: #fff;
  will-change: transform;
  pointer-events: none;
  transform-style: preserve-3d;
  transform:
    translate3d(calc(var(--mxac-card-stack-3d-aside) * var(--mxac-card-stack-3d-on) * -1), calc(var(--mxac-card-stack-3d-lift) * var(--mxac-card-stack-3d-up) * -1), calc(var(--mxac-card-stack-3d-depth) * var(--mxac-card-stack-3d-z)))
    rotateY(calc(var(--mxac-card-stack-3d-turn) * var(--mxac-card-stack-3d-on)));
  transition: transform 0.75s var(--mxac-card-stack-3d-ease);
  transition-delay: calc(var(--mxac-card-stack-3d-far) * 20ms);
}
.mxac-root .mxac-card-stack-3d-face,
.mxac-root .mxac-card-stack-3d-side,
.mxac-root .mxac-card-stack-3d-top {
  position: absolute;
  display: block;
}
.mxac-root .mxac-card-stack-3d-face {
  inset: 0;
  overflow: hidden;
  border: 0.09em solid color-mix(in oklab, var(--mxac-card-stack-3d-color) 55%, #fff);
  background: linear-gradient(
    155deg,
    color-mix(in oklab, var(--mxac-card-stack-3d-color) 62%, transparent),
    color-mix(in oklab, var(--mxac-card-stack-3d-color) 30%, transparent) 55%,
    color-mix(in oklab, var(--mxac-card-stack-3d-color) 48%, transparent)
  );
}
/* Slab edges: the sides that catch the light. */
.mxac-root .mxac-card-stack-3d-side {
  left: 0;
  top: 0;
  width: 0.42em;
  height: 100%;
  background: linear-gradient(180deg, color-mix(in oklab, var(--mxac-card-stack-3d-color) 50%, #fff), var(--mxac-card-stack-3d-color) 60%);
  transform-origin: 0 50%;
  transform: rotateY(90deg);
}
.mxac-root .mxac-card-stack-3d-top {
  left: 0;
  top: 0;
  width: 100%;
  height: 0.42em;
  background: color-mix(in oklab, var(--mxac-card-stack-3d-color) 42%, #fff);
  transform-origin: 50% 0;
  transform: rotateX(-90deg);
}
.mxac-root .mxac-card-stack-3d-fill {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(70% 45% at 95% 105%, color-mix(in oklab, var(--mxac-card-stack-3d-color) 60%, #fff), transparent),
    linear-gradient(160deg, color-mix(in oklab, var(--mxac-card-stack-3d-color) 90%, #12082e), color-mix(in oklab, var(--mxac-card-stack-3d-color) 76%, #12082e));
  opacity: calc(var(--mxac-card-stack-3d-on) * 1);
  transition: opacity 0.3s;
}
.mxac-root .mxac-card-stack-3d-number {
  position: absolute;
  left: 0.55em;
  top: 0.35em;
  font-size: 1.25em;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  letter-spacing: -0.02em;
}
.mxac-root .mxac-card-stack-3d-copy {
  position: absolute;
  inset: 2.3em 2.9em 0.9em 0.9em;
  display: block;
  opacity: var(--mxac-card-stack-3d-on);
  transform: translateY(calc((1 - var(--mxac-card-stack-3d-on)) * 1em));
  transition: opacity 0.35s, transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-card-stack-3d-icon {
  display: block;
  font-size: 3.2em;
  line-height: 1;
}
.mxac-root .mxac-card-stack-3d-icon svg { display: block; }
.mxac-root .mxac-card-stack-3d-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  margin-top: 0.3em;
  overflow: hidden;
  font-size: 1.7em;
  font-weight: 750;
  line-height: 1.2;
  letter-spacing: -0.02em;
}
.mxac-root .mxac-card-stack-3d-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 0.25em;
  font-size: 0.98em;
  font-weight: 500;
  line-height: 1.35;
}
.mxac-root .mxac-card-stack-3d-hit:focus-visible + .mxac-card-stack-3d-card .mxac-card-stack-3d-face {
  outline: 0.22em solid #14112e;
  outline-offset: 0.16em;
}

/* Wide boxes: a longer file seen more from the side. */
@container (min-aspect-ratio: 19 / 10) {
  .mxac-root .mxac-card-stack-3d {
    --mxac-card-stack-3d-rx: -11deg;
    --mxac-card-stack-3d-ry: 55deg;
    --mxac-card-stack-3d-depth: 54em;
    --mxac-card-stack-3d-turn: -40deg;
    --mxac-card-stack-3d-drop: 1.1em;
    --mxac-card-stack-3d-shift: -3.1em;
    font-size: min(1.56cqw, 3.36cqh, 30px);
  }
}
/* Tall boxes: the file runs down instead of across. */
@container (max-aspect-ratio: 1 / 1) {
  .mxac-root .mxac-card-stack-3d {
    --mxac-card-stack-3d-rx: -43deg;
    --mxac-card-stack-3d-ry: 21deg;
    --mxac-card-stack-3d-w: 15em;
    --mxac-card-stack-3d-depth: 49em;
    --mxac-card-stack-3d-turn: -12deg;
    --mxac-card-stack-3d-drop: 2.4em;
    --mxac-card-stack-3d-shift: -1.8em;
    font-size: min(2.66cqw, 1.72cqh, 26px);
  }
  .mxac-root .mxac-card-stack-3d-copy { right: 1em; }
}
/* Small boxes: an icon and a name have to do. */
@container (max-width: 480px) or (max-height: 220px) {
  .mxac-root .mxac-card-stack-3d-text { display: none; }
  .mxac-root .mxac-card-stack-3d-number { font-size: 1.6em; }
  .mxac-root .mxac-card-stack-3d-copy { top: 2.8em; }
  .mxac-root .mxac-card-stack-3d-icon { font-size: 3.8em; }
  .mxac-root .mxac-card-stack-3d-title {
    display: block;
    overflow: visible;
    white-space: nowrap;
    font-size: 2.1em;
  }
}
`,
};
