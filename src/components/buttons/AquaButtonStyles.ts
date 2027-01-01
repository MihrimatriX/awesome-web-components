import type { ComponentStyles } from "../core/EffectRoot";

/** Set on a button while it is squashed. */
export const PRESSED = "data-mxac-aqua-button-pressed";

/**
 * Light through water: the thin lines where noise crosses zero, drawn once by the browser
 * as a tile that repeats without a seam.
 */
const caustic = (seed: number, frequency: string, sharpness: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'><filter id='c' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='turbulence' baseFrequency='${frequency}' numOctaves='1' seed='${seed}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -${sharpness} 1'/></filter><rect width='320' height='200' filter='url(#c)'/></svg>`,
  ).replaceAll("'", "%27")}")`;

export const styles: ComponentStyles = {
  id: "aqua-button",
  css: `
.mxac-root .mxac-aqua-button-stage {
  --mxac-aqua-button-web-a: ${caustic(4, ".0125 .02", 7)};
  --mxac-aqua-button-web-b: ${caustic(23, ".022 .035", 5)};
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  flex-wrap: wrap;
  align-content: safe center;
  align-items: center;
  justify-content: center;
  gap: 2.3em 1.7em;
  padding: 1em 1em 1.9em;
  overflow: hidden auto;
  scrollbar-width: none;
  isolation: isolate;
  background:
    radial-gradient(75% 90% at 28% 0%, #fff, transparent 75%),
    linear-gradient(transparent 45%, rgba(70, 95, 130, 0.17)),
    var(--mxac-aqua-button-bg);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(
    10px,
    min(95cqw / (var(--mxac-aqua-button-cols) * 11.7), 92cqh / (var(--mxac-aqua-button-rows) * 6.6)),
    36px
  );
}
.mxac-root .mxac-aqua-button-item {
  position: relative;
  display: block;
  flex: 0 1 auto;
  min-width: 9.6em;
  max-width: 92cqw;
  --mxac-aqua-button-deep: color-mix(in srgb, var(--mxac-aqua-button-tint) 82%, #06142e);
  --mxac-aqua-button-pale: color-mix(in srgb, var(--mxac-aqua-button-tint) 38%, #fff);
}

/* Coloured shadow with the light the drop gathers in the middle of it. */
.mxac-root .mxac-aqua-button-shadow {
  position: absolute;
  inset: 52% 0.5em -1.25em;
  z-index: -1;
  display: block;
  pointer-events: none;
  transition: transform 0.9s cubic-bezier(0.2, 1, 0.3, 1);
}
.mxac-root .mxac-aqua-button-shadow::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50% 50% 46% 46% / 40% 40% 60% 60%;
  background: linear-gradient(
    color-mix(in srgb, var(--mxac-aqua-button-deep) 88%, transparent),
    color-mix(in srgb, var(--mxac-aqua-button-tint) 62%, transparent)
  );
  filter: blur(0.55em);
  opacity: 0.72;
}
.mxac-root .mxac-aqua-button-shadow::after {
  content: "";
  position: absolute;
  inset: 46% 12% 4%;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    #fff,
    color-mix(in srgb, var(--mxac-aqua-button-pale) 80%, transparent) 42%,
    transparent
  );
  filter: blur(0.16em);
  opacity: calc(0.35 + 0.5 * var(--mxac-aqua-button-caustics));
}

.mxac-root .mxac-aqua-button {
  position: relative;
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  border-radius: 99em;
  outline: none;
  background: none;
  box-shadow: none;
  color: color-mix(in srgb, var(--mxac-aqua-button-tint) 20%, #050b1c);
  cursor: pointer;
  font: 650 1.12em / 1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: 0.01em;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
.mxac-root .mxac-aqua-button:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--mxac-aqua-button-tint) 60%, #0a1c3c);
  outline-offset: 5px;
}

/* The drop. Everything in it squashes together and springs back. */
.mxac-root .mxac-aqua-button-drop {
  position: relative;
  display: grid;
  width: 100%;
  min-height: 3.35em;
  place-items: center;
  padding: 0.3em 1.7em 0.36em;
  overflow: hidden;
  border-radius: 99em;
  isolation: isolate;
  transform-origin: 50% 88%;
  background:
    radial-gradient(
      62% 74% at 50% 104%,
      color-mix(in srgb, var(--mxac-aqua-button-tint) 12%, #fff),
      color-mix(in srgb, var(--mxac-aqua-button-pale) 75%, transparent) 48%,
      transparent
    ),
    linear-gradient(
      color-mix(in srgb, var(--mxac-aqua-button-deep) 84%, transparent),
      color-mix(in srgb, var(--mxac-aqua-button-tint) 86%, transparent) 46%,
      color-mix(in srgb, var(--mxac-aqua-button-tint) 52%, #fff)
    );
  transition: transform 0.7s cubic-bezier(0.25, 1.9, 0.4, 1);
}
@supports (transition-timing-function: linear(0, 1)) {
  .mxac-root .mxac-aqua-button-drop {
    transition: transform 0.95s
      linear(
        0, 0.28 4%, 0.94 11%, 1.34 17%, 1.42 21%, 1.3 26%, 0.94 35%, 0.82 41%, 0.84 45%, 1.02 56%, 1.07 62%,
        1.01 74%, 0.98 82%, 1
      );
  }
}
/* Dark rim, bright inner edge: the thickness of the gel. */
.mxac-root .mxac-aqua-button-drop::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 3;
  border-radius: inherit;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--mxac-aqua-button-deep) 55%, transparent),
    inset 0 0.16em 0.3em color-mix(in srgb, var(--mxac-aqua-button-deep) 80%, transparent),
    inset 0 -0.1em 0.16em rgba(255, 255, 255, 0.75),
    inset 0.3em 0 0.5em -0.16em color-mix(in srgb, var(--mxac-aqua-button-deep) 50%, transparent),
    inset -0.3em 0 0.5em -0.16em color-mix(in srgb, var(--mxac-aqua-button-deep) 50%, transparent);
}

/* Two webs of light drift through each other. */
.mxac-root .mxac-aqua-button-water {
  position: absolute;
  inset: 0;
  z-index: -1;
  display: block;
  opacity: var(--mxac-aqua-button-caustics);
  -webkit-mask-image: linear-gradient(rgba(0, 0, 0, 0.25), #000 62%);
  mask-image: linear-gradient(rgba(0, 0, 0, 0.25), #000 62%);
}
.mxac-root .mxac-aqua-button-water::before,
.mxac-root .mxac-aqua-button-water::after,
.mxac-root .mxac-aqua-button-table::before,
.mxac-root .mxac-aqua-button-table::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: calc(100% + 9em);
  height: calc(100% + 5.625em);
  background: var(--mxac-aqua-button-web-a) 0 0 / 9em 5.625em;
  animation: mxac-aqua-button-drift 15s linear infinite;
  animation-delay: var(--mxac-aqua-button-phase, 0s);
}
.mxac-root .mxac-aqua-button-water::before {
  opacity: 0.85;
}
.mxac-root .mxac-aqua-button-water::after {
  background-image: var(--mxac-aqua-button-web-b);
  opacity: 0.6;
  animation: mxac-aqua-button-drift-back 11s linear infinite;
  animation-delay: var(--mxac-aqua-button-phase, 0s);
}
@keyframes mxac-aqua-button-drift {
  to {
    transform: translate(-9em, -5.625em);
  }
}
@keyframes mxac-aqua-button-drift-back {
  from {
    transform: translate(-9em, 0);
  }
  to {
    transform: translate(0, -5.625em);
  }
}
/* The same light, faint, on the table around the buttons. */
.mxac-root .mxac-aqua-button-table {
  position: absolute;
  inset: 0;
  z-index: -2;
  display: block;
  overflow: hidden;
  opacity: calc(0.6 * var(--mxac-aqua-button-caustics));
  pointer-events: none;
  -webkit-mask-image: linear-gradient(transparent 20%, #000);
  mask-image: linear-gradient(transparent 20%, #000);
}
.mxac-root .mxac-aqua-button-table::before {
  width: calc(100% + 14em);
  height: calc(100% + 8.75em);
  background-size: 14em 8.75em;
  animation: mxac-aqua-button-drift-table 48s linear infinite;
}
/* A second web with another rhythm closes the lines into cells and hides that they repeat. */
.mxac-root .mxac-aqua-button-table::after {
  width: calc(100% + 18.5em);
  height: calc(100% + 11.5625em);
  background-image: var(--mxac-aqua-button-web-b);
  background-size: 18.5em 11.5625em;
  opacity: 0.8;
  animation: mxac-aqua-button-drift-table-back 61s linear infinite;
}
@keyframes mxac-aqua-button-drift-table {
  to {
    transform: translate(-14em, -8.75em);
  }
}
@keyframes mxac-aqua-button-drift-table-back {
  from {
    transform: translate(-18.5em, 0);
  }
  to {
    transform: translate(0, -11.5625em);
  }
}

.mxac-root .mxac-aqua-button-bubble {
  position: absolute;
  bottom: -0.5em;
  left: var(--mxac-aqua-button-left);
  z-index: -1;
  display: block;
  width: var(--mxac-aqua-button-size);
  height: var(--mxac-aqua-button-size);
  border-radius: 50%;
  background: radial-gradient(circle at 34% 30%, #fff 0 14%, rgba(255, 255, 255, 0.12) 30% 58%, rgba(255, 255, 255, 0.72));
  animation: mxac-aqua-button-rise var(--mxac-aqua-button-time) linear infinite;
  animation-delay: var(--mxac-aqua-button-delay);
}
@keyframes mxac-aqua-button-rise {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.5);
  }
  18% {
    opacity: 0.9;
  }
  50% {
    transform: translate(0.22em, -1.7em) scale(0.85);
  }
  80% {
    opacity: 0.8;
  }
  100% {
    opacity: 0;
    transform: translate(-0.12em, -3.3em) scale(1);
  }
}

/* The window the drop reflects, sliding towards the pointer, and its light leaving below. */
.mxac-root .mxac-aqua-button-shine,
.mxac-root .mxac-aqua-button-glint,
.mxac-root .mxac-aqua-button-exit {
  position: absolute;
  display: block;
  pointer-events: none;
  transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-aqua-button-shine {
  inset: 0.16em 0.85em auto;
  z-index: 1;
  height: 43%;
  border-radius: 99em 99em 60em 60em / 99em 99em 30em 30em;
  background: linear-gradient(rgba(255, 255, 255, 0.94), rgba(255, 255, 255, 0.34) 55%, rgba(255, 255, 255, 0.06));
  transform: translateX(calc(var(--mxac-aqua-button-x, -0.35) * 0.5em)) scaleX(0.97);
}
.mxac-root .mxac-aqua-button-glint {
  top: 0.3em;
  left: 50%;
  z-index: 2;
  width: 2.5em;
  height: 0.62em;
  margin-left: -1.25em;
  border-radius: 50%;
  background: radial-gradient(closest-side, #fff 46%, rgba(255, 255, 255, 0.7) 66%, transparent);
  transform: translate(
      calc(var(--mxac-aqua-button-x, -0.35) * 2.9em),
      calc(var(--mxac-aqua-button-x2, 0.12) * 0.5em)
    )
    rotate(calc(var(--mxac-aqua-button-x, -0.35) * 12deg));
}
.mxac-root .mxac-aqua-button-exit {
  bottom: -0.5em;
  left: 50%;
  z-index: -1;
  width: 5.2em;
  height: 1.9em;
  margin-left: -2.6em;
  border-radius: 50%;
  background: radial-gradient(closest-side, #fff, rgba(255, 255, 255, 0.55) 45%, transparent);
  transform: translateX(calc(var(--mxac-aqua-button-x, -0.35) * -2.1em));
}

.mxac-root .mxac-aqua-button-label {
  position: relative;
  z-index: 2;
  display: block;
  max-width: 100%;
  /* Room for the tails of g and y, which overflow would cut. */
  margin: -0.15em 0;
  padding: 0.15em 0;
  overflow: hidden;
  font-size: max(1em, 12px);
  text-overflow: ellipsis;
  /* The glow keeps the letters apart from a dark gel. */
  text-shadow:
    0 0.06em 0.05em rgba(255, 255, 255, 0.6),
    0 0 0.35em rgba(255, 255, 255, 0.6),
    0 0 0.7em rgba(255, 255, 255, 0.45);
  white-space: nowrap;
}
.mxac-root .mxac-aqua-button:is(:hover, :focus-visible) .mxac-aqua-button-drop {
  transform: translateY(-0.09em) scale(1.03, 1.045);
}
.mxac-root .mxac-aqua-button-item:has(:hover, :focus-visible) .mxac-aqua-button-shadow {
  transform: translateY(0.14em) scale(1.04, 1.06);
}
.mxac-root .mxac-aqua-button:is(:active, [${PRESSED}]) .mxac-aqua-button-drop.mxac-aqua-button-drop {
  transform: scale(
    calc(1 + 0.14 * var(--mxac-aqua-button-squash)),
    calc(1 - 0.4 * var(--mxac-aqua-button-squash))
  );
  transition: transform 0.13s cubic-bezier(0.3, 0, 0.3, 1);
}
.mxac-root .mxac-aqua-button-item:has(:active, [${PRESSED}]) .mxac-aqua-button-shadow.mxac-aqua-button-shadow {
  transform: translateY(-0.3em) scale(calc(1 + 0.16 * var(--mxac-aqua-button-squash)), 0.94);
  transition-duration: 0.13s;
}

@container (aspect-ratio < 1.9) {
  .mxac-root .mxac-aqua-button-stage {
    gap: 2.6em 1.6em;
    font-size: clamp(
      10px,
      min(
        95cqw / (var(--mxac-aqua-button-cols-mid) * 11.9),
        92cqh / (var(--mxac-aqua-button-rows-mid) * 6.9)
      ),
      36px
    );
  }
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-aqua-button-stage {
    flex-direction: column;
    flex-wrap: nowrap;
    justify-content: safe center;
    gap: 3em;
    font-size: clamp(10px, min(95cqw / 12.5, 92cqh / (var(--mxac-aqua-button-count) * 7.2)), 36px);
  }
  .mxac-root .mxac-aqua-button-item {
    flex: none;
    min-width: 10.6em;
  }
}
/* Small and wide: narrower pills, so that the text can stay readable. */
@container (max-width: 480px) and (aspect-ratio >= 1.9) {
  .mxac-root .mxac-aqua-button-stage {
    column-gap: 1.1em;
    padding-inline: 0.8em;
  }
  .mxac-root .mxac-aqua-button-item {
    min-width: 8.2em;
  }
  .mxac-root .mxac-aqua-button-drop {
    padding-inline: 0.7em;
  }
}
`,
};
