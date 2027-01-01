import type { ComponentStyles } from "../core/EffectRoot";

export const numberSpinnerStyles: ComponentStyles = {
  id: "number-spinner",
  css: `
/* A registered number can be transitioned: each digit strip rolls through every count
   between two values, and mod() wraps it. Not inherited, to keep a frame cheap. */
@property --mxac-number-spinner-count {
  syntax: "<number>";
  inherits: false;
  initial-value: 0;
}

.mxac-root .mxac-number-spinner {
  --mxac-number-spinner-girth: min(calc(86cqw / (var(--mxac-number-spinner-items) * 1.42)), 19cqh, 88px);
  --mxac-number-spinner-length: min(calc(100cqh - 2 * max(5cqh, 12px) - 2.6 * var(--mxac-number-spinner-text)), calc(var(--mxac-number-spinner-girth) * 5));
  --mxac-number-spinner-text: clamp(12px, calc(var(--mxac-number-spinner-girth) * 0.21), 17px);
  --mxac-number-spinner-thumb: calc(var(--mxac-number-spinner-girth) * 0.8);
  --mxac-number-spinner-travel: calc(var(--mxac-number-spinner-length) - 2 * var(--mxac-number-spinner-girth) - var(--mxac-number-spinner-thumb));
  /* From the minus end to the middle of the thumb. */
  --mxac-number-spinner-base: calc(var(--mxac-number-spinner-girth) + var(--mxac-number-spinner-thumb) / 2);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(calc(var(--mxac-number-spinner-girth) * 0.42), 4.5cqw, calc(var(--mxac-number-spinner-girth) * 0.9));
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(90% 110% at 50% 0%, #31363f, transparent 72%),
    linear-gradient(#22262d, #121418);
  color: #f5f7fa;
  direction: ltr;
  font-family: ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-number-spinner-item {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  isolation: isolate;
  gap: calc(var(--mxac-number-spinner-text) * 0.9);
  /* The label may be wider; the pills stay evenly spaced. */
  width: var(--mxac-number-spinner-girth);
  transition: opacity 0.3s;
}

.mxac-root .mxac-number-spinner-item[data-disabled] {
  opacity: 0.45;
  filter: grayscale(0.6);
}

.mxac-root .mxac-number-spinner-pill {
  position: relative;
  display: flex;
  flex-direction: column;
  width: var(--mxac-number-spinner-girth);
  height: var(--mxac-number-spinner-length);
  border-radius: 999px;
  background: linear-gradient(100deg, #0b0c0f, #1a1d22 60%, #14161a);
  box-shadow:
    inset 0 2px 8px rgb(0 0 0 / 0.85),
    inset 0 0 0 1px rgb(0 0 0 / 0.5),
    0 0 0 1px rgb(255 255 255 / 0.05),
    0 1px 0 1px rgb(255 255 255 / 0.07),
    0 1.1em 1.8em -0.9em rgb(0 0 0 / 0.8);
}

/* Everything that follows the value moves by transform or opacity, on the compositor. */
.mxac-root .mxac-number-spinner-pill::before,
.mxac-root :is(.mxac-number-spinner-liquid, .mxac-number-spinner-level, .mxac-number-spinner-carriage) {
  transition: 0.55s cubic-bezier(0.25, 1.15, 0.45, 1);
  transition-property: transform, opacity;
}

/* A glow under the pill that grows with the value. */
.mxac-root .mxac-number-spinner-pill::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: calc(var(--mxac-number-spinner-girth) * -0.55);
  background: radial-gradient(closest-side, color-mix(in srgb, var(--mxac-number-spinner-color) 46%, transparent), transparent);
  opacity: calc(var(--mxac-number-spinner-fill) * 0.75);
  pointer-events: none;
}

.mxac-root .mxac-number-spinner-pill[data-dragging]::before,
.mxac-root .mxac-number-spinner-pill[data-dragging] :is(.mxac-number-spinner-liquid, .mxac-number-spinner-level, .mxac-number-spinner-carriage) {
  transition-duration: 0.14s;
  transition-timing-function: ease-out;
}

.mxac-root .mxac-number-spinner-liquid {
  position: absolute;
  inset: 2px;
  overflow: hidden;
  border-radius: inherit;
  /* Empty at the minimum although the thumb never sits quite at the end of the pill. */
  opacity: min(1, calc(var(--mxac-number-spinner-fill) * 9));
}

.mxac-root .mxac-number-spinner-level {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  background:
    linear-gradient(90deg, rgb(255 255 255 / 0.3), transparent 32%, transparent 62%, rgb(0 0 0 / 0.28)),
    linear-gradient(
      color-mix(in srgb, var(--mxac-number-spinner-color) 84%, #fff),
      var(--mxac-number-spinner-color) 32%,
      color-mix(in srgb, var(--mxac-number-spinner-color) 48%, #090a0d)
    );
  transform: translateY(calc(var(--mxac-number-spinner-length) - var(--mxac-number-spinner-base) - var(--mxac-number-spinner-fill) * var(--mxac-number-spinner-travel)));
}

/* A soft light that keeps rising through the liquid. */
.mxac-root .mxac-number-spinner-level::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 30%, rgb(255 255 255 / 0.3) 50%, transparent 70%);
  transform: translateY(20%);
  animation: mxac-number-spinner-rise 4.2s cubic-bezier(0.45, 0, 0.4, 1) infinite;
  animation-delay: calc(var(--mxac-number-spinner-delay) * 5 - 1.6s);
}

.mxac-root .mxac-number-spinner-button {
  position: relative;
  z-index: 1;
  display: block;
  flex: none;
  width: var(--mxac-number-spinner-girth);
  height: var(--mxac-number-spinner-girth);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  outline: 0;
  background: none;
  box-shadow: none;
  color: #dfe4ec;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  touch-action: manipulation;
}

/* The raised disc, with the sign drawn as crisp bars on top. */
.mxac-root .mxac-number-spinner-button::before {
  content: "";
  position: absolute;
  inset: 11%;
  border-radius: 50%;
  background:
    linear-gradient(currentColor, currentColor) center / 34% max(2px, 6%) no-repeat,
    linear-gradient(160deg, #3b414c, #1d2026);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.18),
    0 2px 5px rgb(0 0 0 / 0.55);
  transition: transform 0.22s cubic-bezier(0.3, 1.6, 0.5, 1), filter 0.2s;
}

.mxac-root .mxac-number-spinner-plus::before {
  background:
    linear-gradient(currentColor, currentColor) center / 34% max(2px, 6%) no-repeat,
    linear-gradient(currentColor, currentColor) center / max(2px, 6%) 34% no-repeat,
    linear-gradient(160deg, #3b414c, #1d2026);
}

@media (hover: hover) {
  .mxac-root .mxac-number-spinner-button:hover::before {
    filter: brightness(1.28);
  }
}

.mxac-root .mxac-number-spinner-button:active::before {
  transform: scale(0.88);
  transition-duration: 0.07s;
}

.mxac-root .mxac-number-spinner-button[aria-disabled="true"] {
  color: #757d8a;
  cursor: default;
}

.mxac-root .mxac-number-spinner-button[aria-disabled="true"]::before {
  filter: none;
  transform: none;
}

.mxac-root .mxac-number-spinner-button:focus-visible::before,
.mxac-root .mxac-number-spinner-thumb:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.mxac-root .mxac-number-spinner-track {
  position: relative;
  flex: 1;
  cursor: pointer;
  /* The pill is dragged along its length, so the browser must not scroll with it. */
  touch-action: none;
}

.mxac-root .mxac-number-spinner-track::before {
  content: "";
  position: absolute;
  inset: calc(var(--mxac-number-spinner-girth) * 0.06) 0;
  background: radial-gradient(circle, rgb(255 255 255 / 0.3) 1.2px, transparent 1.9px) center / 100% calc(var(--mxac-number-spinner-girth) * 0.2) space;
  opacity: 0.55;
}

.mxac-root .mxac-number-spinner-carriage {
  position: absolute;
  bottom: 0;
  left: calc((var(--mxac-number-spinner-girth) - var(--mxac-number-spinner-thumb)) / 2);
  width: var(--mxac-number-spinner-thumb);
  height: var(--mxac-number-spinner-thumb);
  transform: translateY(calc(var(--mxac-number-spinner-fill) * var(--mxac-number-spinner-travel) * -1));
}

.mxac-root .mxac-number-spinner-thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  outline: 0;
  background: radial-gradient(circle at 35% 22%, #353b45, #14161b 62%);
  box-shadow:
    inset 0 0 0 1.5px color-mix(in srgb, var(--mxac-number-spinner-color) 80%, #fff),
    inset 0 2px 3px 1px rgb(255 255 255 / 0.12),
    0 0 0 3px rgb(10 11 14 / 0.55),
    0 3px 10px rgb(0 0 0 / 0.6);
  cursor: grab;
  transition: transform 0.25s cubic-bezier(0.3, 1.6, 0.5, 1);
}

.mxac-root .mxac-number-spinner-pill[data-dragging] :is(.mxac-number-spinner-thumb, .mxac-number-spinner-track) {
  cursor: grabbing;
}

.mxac-root .mxac-number-spinner-pill[data-dragging] .mxac-number-spinner-thumb {
  transform: scale(1.1);
}

.mxac-root .mxac-number-spinner-item[data-disabled] :is(.mxac-number-spinner-button, .mxac-number-spinner-track, .mxac-number-spinner-thumb) {
  cursor: not-allowed;
}

.mxac-root .mxac-number-spinner-number {
  /* Whole pixels, or digits at different places on their strips sit on uneven lines. */
  --mxac-number-spinner-line: round(1.3em, 1px);
  display: flex;
  justify-content: center;
  height: var(--mxac-number-spinner-line);
  margin-top: -0.07em;
  overflow: hidden;
  font-size: calc(var(--mxac-number-spinner-thumb) * min(0.48, 1.26 / var(--mxac-number-spinner-chars)));
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: var(--mxac-number-spinner-line);
  -webkit-mask: linear-gradient(transparent, #000 13% 87%, transparent);
  mask: linear-gradient(transparent, #000 13% 87%, transparent);
}

.mxac-root .mxac-number-spinner-digit {
  display: block;
  max-width: 1em;
  height: var(--mxac-number-spinner-line);
  overflow: hidden;
  transition: max-width 0.3s cubic-bezier(0.3, 0.9, 0.4, 1), opacity 0.2s;
}

.mxac-root .mxac-number-spinner-sign {
  display: block;
  max-width: 1em;
  overflow: hidden;
  transition: max-width 0.3s, opacity 0.2s;
}

/* Leading zeros and the minus of a positive number fold away. */
.mxac-root .mxac-number-spinner-number > [data-hidden] {
  max-width: 0;
  opacity: 0;
}

.mxac-root .mxac-number-spinner-strip {
  display: block;
  text-align: center;
  white-space: pre;
  transition: --mxac-number-spinner-count 0.5s cubic-bezier(0.25, 0.9, 0.35, 1);
  transform: translateY(calc(mod(var(--mxac-number-spinner-count), 10) * -1 * var(--mxac-number-spinner-line)));
}

.mxac-root .mxac-number-spinner-label {
  max-width: calc(var(--mxac-number-spinner-girth) * 1.36);
  overflow: hidden;
  color: #b3bac6;
  font-size: var(--mxac-number-spinner-text);
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Flat boxes leave no room to slide up and down: the pills lie on their side. */
@container (max-height: 230px) and (min-aspect-ratio: 5 / 4) {
  .mxac-root .mxac-number-spinner {
    --mxac-number-spinner-girth: clamp(30px, calc((100cqh - 20px) / var(--mxac-number-spinner-items) - 7px), 50px);
    --mxac-number-spinner-length: min(calc(100cqw - 32px - var(--mxac-number-spinner-text) * 5), calc(var(--mxac-number-spinner-girth) * 9));
    flex-direction: column;
    justify-content: safe center;
    gap: 7px;
    overflow: hidden auto;
    padding-block: 8px;
  }

  .mxac-root .mxac-number-spinner-item {
    flex-direction: row-reverse;
    width: auto;
  }

  .mxac-root .mxac-number-spinner-pill {
    flex-direction: row-reverse;
    width: var(--mxac-number-spinner-length);
    height: var(--mxac-number-spinner-girth);
  }

  .mxac-root .mxac-number-spinner-level {
    background:
      linear-gradient(rgb(255 255 255 / 0.3), transparent 32%, transparent 62%, rgb(0 0 0 / 0.28)),
      linear-gradient(
        270deg,
        color-mix(in srgb, var(--mxac-number-spinner-color) 84%, #fff),
        var(--mxac-number-spinner-color) 32%,
        color-mix(in srgb, var(--mxac-number-spinner-color) 48%, #090a0d)
      );
    transform: translateX(calc(var(--mxac-number-spinner-base) + var(--mxac-number-spinner-fill) * var(--mxac-number-spinner-travel) - var(--mxac-number-spinner-length)));
  }

  .mxac-root .mxac-number-spinner-level::after {
    background: linear-gradient(90deg, transparent 30%, rgb(255 255 255 / 0.3) 50%, transparent 70%);
    transform: translateX(-20%);
    animation-name: mxac-number-spinner-drift;
  }

  .mxac-root .mxac-number-spinner-track {
    touch-action: pan-y;
  }

  .mxac-root .mxac-number-spinner-track::before {
    inset: 0 calc(var(--mxac-number-spinner-girth) * 0.06);
    background-size: calc(var(--mxac-number-spinner-girth) * 0.2) 100%;
  }

  .mxac-root .mxac-number-spinner-carriage {
    bottom: calc((var(--mxac-number-spinner-girth) - var(--mxac-number-spinner-thumb)) / 2);
    left: 0;
    transform: translateX(calc(var(--mxac-number-spinner-fill) * var(--mxac-number-spinner-travel)));
  }

  .mxac-root .mxac-number-spinner-label {
    width: calc(var(--mxac-number-spinner-text) * 4.1);
    max-width: none;
    text-align: right;
  }
}

/* The first render pours the colour in and rolls the digits up from zero. */
@starting-style {
  .mxac-root .mxac-number-spinner-liquid {
    opacity: 0;
  }

  .mxac-root .mxac-number-spinner-level {
    transform: translateY(100%);
  }

  .mxac-root .mxac-number-spinner-carriage {
    transform: none;
  }

  .mxac-root .mxac-number-spinner-strip {
    --mxac-number-spinner-count: 0;
  }
}

@keyframes mxac-number-spinner-rise {
  0% {
    transform: translateY(75%);
  }

  60%,
  100% {
    transform: translateY(-75%);
  }
}

@keyframes mxac-number-spinner-drift {
  0% {
    transform: translateX(-75%);
  }

  60%,
  100% {
    transform: translateX(75%);
  }
}
`,
};
