import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "skew-arrow-buttons",
  css: `
.mxac-root .mxac-skew-arrow-buttons {
  --mxac-skew-arrow-buttons-skew: -16deg;
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #eef1f4;
  font: 600 clamp(8px, min(2.72cqw, 9cqh), 30px) / 1 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  background:
    radial-gradient(70% 90% at 50% 8%, rgba(255, 255, 255, 0.09), transparent 70%),
    linear-gradient(#2a2d31, #17191c);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-skew-arrow-buttons-plate {
  position: relative;
  display: flex;
  align-items: stretch;
  gap: 0.55em;
  padding: 0.6em;
  border-radius: 1.3em;
  transform: skewX(var(--mxac-skew-arrow-buttons-skew));
  background: linear-gradient(#131518, #1d2024);
  box-shadow:
    inset 0 0.16em 0.5em rgba(0, 0, 0, 0.75),
    inset 0 -0.06em 0 rgba(255, 255, 255, 0.05),
    0 0.07em 0 rgba(255, 255, 255, 0.09),
    0 1.6em 2.4em -0.6em rgba(0, 0, 0, 0.55);
}
.mxac-root .mxac-skew-arrow-buttons-key {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  display: block;
  box-sizing: border-box;
  flex: none;
  width: 8.6em;
  height: 6.2em;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0.95em;
  outline: none;
  background: none;
  color: var(--mxac-skew-arrow-buttons-light);
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
/* Light that leaks out between the key and the plate. */
.mxac-root .mxac-skew-arrow-buttons-key::before {
  content: "";
  position: absolute;
  inset: -2em -2.2em -2.6em;
  /* Eased stops: a straight fade to transparent leaves a visible rim. */
  background: radial-gradient(
    closest-side,
    var(--mxac-skew-arrow-buttons-light) 20%,
    color-mix(in srgb, var(--mxac-skew-arrow-buttons-light) 55%, transparent) 50%,
    color-mix(in srgb, var(--mxac-skew-arrow-buttons-light) 14%, transparent) 78%,
    transparent
  );
  opacity: 0.1;
  pointer-events: none;
  transition: opacity 0.35s ease;
}
/* The side wall the cap sinks into. */
.mxac-root .mxac-skew-arrow-buttons-key::after {
  content: "";
  position: absolute;
  inset: 0.8em 0 0;
  border-radius: 0.95em;
  background: linear-gradient(#26292d 55%, #0b0c0e);
  box-shadow: 0 0.35em 0.6em rgba(0, 0, 0, 0.6), 0 0 0 0.09em #08090a;
}
.mxac-root .mxac-skew-arrow-buttons-cap {
  position: absolute;
  z-index: 1;
  inset: 0 0 0.8em;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 0.3em solid transparent;
  border-radius: 0.95em;
  background:
    linear-gradient(165deg, #24272b, #303439) padding-box,
    linear-gradient(160deg, #767c84, #3b4046 32%, #1a1c1f 75%, #2b2e33) border-box;
  box-shadow: inset 0 0 0 0.05em rgba(0, 0, 0, 0.55), inset 0 0.35em 0.6em rgba(0, 0, 0, 0.3);
  transition: transform 0.28s cubic-bezier(0.3, 1.9, 0.5, 1);
}
.mxac-root .mxac-skew-arrow-buttons-cap::before,
.mxac-root .mxac-skew-arrow-buttons-cap::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 0.65em;
  transition: opacity 0.3s ease;
}
.mxac-root .mxac-skew-arrow-buttons-cap::before {
  background: radial-gradient(62% 90% at 50% 55%, var(--mxac-skew-arrow-buttons-light), transparent);
  opacity: 0.16;
}
.mxac-root .mxac-skew-arrow-buttons-cap::after {
  box-shadow: inset 0 0 0 0.07em var(--mxac-skew-arrow-buttons-light), inset 0 0 1.1em -0.1em var(--mxac-skew-arrow-buttons-light);
  opacity: 0;
}
.mxac-root .mxac-skew-arrow-buttons-arrow {
  position: relative;
  z-index: 1;
  display: block;
  width: 3.5em;
  height: 3.5em;
  overflow: visible;
  transform: skewX(calc(var(--mxac-skew-arrow-buttons-skew) * -1));
}
.mxac-root .mxac-skew-arrow-buttons-arrow path {
  fill: currentColor;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linejoin: round;
}
.mxac-root .mxac-skew-arrow-buttons-halo {
  filter: blur(4.5px);
  opacity: 0.55;
  transition: opacity 0.3s ease;
  animation: mxac-skew-arrow-buttons-breathe 3.6s ease-in-out infinite;
}
.mxac-root .mxac-skew-arrow-buttons-key[data-direction="down"] .mxac-skew-arrow-buttons-halo {
  animation-delay: -1.8s;
}
.mxac-root .mxac-skew-arrow-buttons-arrow .mxac-skew-arrow-buttons-core {
  stroke-width: 1;
  fill: #fff;
  stroke: #fff;
  opacity: 0.12;
  transition: opacity 0.25s ease;
}
@keyframes mxac-skew-arrow-buttons-breathe {
  0%, 100% { transform: scale(1); transform-origin: 50% 50%; }
  50% { transform: scale(1.22); transform-origin: 50% 50%; }
}
@media (hover: hover) {
  .mxac-root .mxac-skew-arrow-buttons-key:hover::before { opacity: 0.36; }
  .mxac-root .mxac-skew-arrow-buttons-key:hover .mxac-skew-arrow-buttons-cap::before { opacity: 0.42; }
  .mxac-root .mxac-skew-arrow-buttons-key:hover .mxac-skew-arrow-buttons-cap::after { opacity: 0.55; }
  .mxac-root .mxac-skew-arrow-buttons-key:hover .mxac-skew-arrow-buttons-halo { opacity: 1; }
  .mxac-root .mxac-skew-arrow-buttons-key:hover .mxac-skew-arrow-buttons-core { opacity: 0.4; }
}
.mxac-root .mxac-skew-arrow-buttons-key:focus-visible .mxac-skew-arrow-buttons-cap::after { opacity: 0.6; }
.mxac-root .mxac-skew-arrow-buttons-key:focus-visible .mxac-skew-arrow-buttons-halo { opacity: 1; }
.mxac-root .mxac-skew-arrow-buttons-key:focus-visible {
  outline: max(2px, 0.14em) solid #fff;
  outline-offset: 0.16em;
}
.mxac-root .mxac-skew-arrow-buttons-key:is(:active, [data-pressed]) .mxac-skew-arrow-buttons-cap {
  transform: translateY(0.62em);
  transition-duration: 0.07s;
  transition-timing-function: ease-out;
}
.mxac-root .mxac-skew-arrow-buttons-key:is(:active, [data-pressed])::before { opacity: 0.55; transition-duration: 0.07s; }
.mxac-root .mxac-skew-arrow-buttons-key:is(:active, [data-pressed]) .mxac-skew-arrow-buttons-cap::before { opacity: 0.7; transition-duration: 0.07s; }
.mxac-root .mxac-skew-arrow-buttons-key:is(:active, [data-pressed]) .mxac-skew-arrow-buttons-cap::after { opacity: 1; transition-duration: 0.07s; }
.mxac-root .mxac-skew-arrow-buttons-key:is(:active, [data-pressed]) .mxac-skew-arrow-buttons-halo { opacity: 1; }
.mxac-root .mxac-skew-arrow-buttons-key:is(:active, [data-pressed]) .mxac-skew-arrow-buttons-core { opacity: 0.8; transition-duration: 0.07s; }
/* At the limit the lamp goes out but the key stays reachable by keyboard. */
.mxac-root .mxac-skew-arrow-buttons-key[aria-disabled="true"] { cursor: not-allowed; }
.mxac-root .mxac-skew-arrow-buttons-key[aria-disabled="true"]::before,
.mxac-root .mxac-skew-arrow-buttons-key[aria-disabled="true"] .mxac-skew-arrow-buttons-cap::before,
.mxac-root .mxac-skew-arrow-buttons-key[aria-disabled="true"] .mxac-skew-arrow-buttons-cap::after,
.mxac-root .mxac-skew-arrow-buttons-key[aria-disabled="true"] .mxac-skew-arrow-buttons-halo,
.mxac-root .mxac-skew-arrow-buttons-key[aria-disabled="true"] .mxac-skew-arrow-buttons-core { opacity: 0; }
.mxac-root .mxac-skew-arrow-buttons-key[aria-disabled="true"] .mxac-skew-arrow-buttons-arrow { opacity: 0.3; }

.mxac-root .mxac-skew-arrow-buttons-display {
  position: relative;
  flex: none;
  display: grid;
  grid-template-rows: auto 1fr auto;
  justify-items: center;
  width: 12em;
  height: 6.2em;
  padding: 0.7em 0.9em;
  overflow: hidden;
  border-radius: 0.95em;
  outline: none;
  cursor: default;
  background:
    linear-gradient(115deg, rgba(255, 255, 255, 0.07), transparent 42%),
    linear-gradient(#07080a, #101215);
  box-shadow: inset 0 0.2em 0.7em #000, inset 0 0 0 0.06em rgba(255, 255, 255, 0.05);
}
.mxac-root .mxac-skew-arrow-buttons-display:focus-visible {
  outline: max(2px, 0.14em) solid #fff;
  outline-offset: 0.16em;
}
.mxac-root .mxac-skew-arrow-buttons-label {
  display: block;
  max-width: 100%;
  overflow: hidden;
  color: #949ca6;
  font-size: max(11px, 0.72em);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-indent: 0.16em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
  transform: skewX(calc(var(--mxac-skew-arrow-buttons-skew) * -0.5));
}
.mxac-root .mxac-skew-arrow-buttons-number {
  align-self: center;
  display: flex;
  font-size: min(2.7em, calc(10em / (var(--mxac-skew-arrow-buttons-length) * 0.62)));
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 1.08;
  /* Half of the skew stays, so the digits lean with the panel. */
  transform: skewX(calc(var(--mxac-skew-arrow-buttons-skew) * -0.5));
}
.mxac-root .mxac-skew-arrow-buttons-digit {
  display: block;
  height: 1.08em;
  overflow: hidden;
}
.mxac-root .mxac-skew-arrow-buttons-strip {
  display: block;
  transform: translateY(calc(var(--mxac-skew-arrow-buttons-digit) * -10%));
  transition: transform 0.42s cubic-bezier(0.22, 1.25, 0.36, 1);
}
.mxac-root .mxac-skew-arrow-buttons-strip > span {
  display: block;
  height: 1.08em;
  text-align: center;
}
.mxac-root .mxac-skew-arrow-buttons-ticks {
  display: flex;
  gap: 0.2em;
  width: 100%;
  height: 0.5em;
}
.mxac-root .mxac-skew-arrow-buttons-tick {
  position: relative;
  flex: 1;
  border-radius: 0.1em;
  background: #23272c;
}
.mxac-root .mxac-skew-arrow-buttons-tick::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: color-mix(in oklab, var(--mxac-skew-arrow-buttons-up) var(--mxac-skew-arrow-buttons-mix), var(--mxac-skew-arrow-buttons-down));
  opacity: 0;
  transition: opacity 0.25s ease;
}
.mxac-root .mxac-skew-arrow-buttons-tick[data-lit]::after { opacity: 1; }

/* Small boxes: slimmer keys, so everything else can be drawn bigger and the caption fits. */
@container (max-width: 480px) and (aspect-ratio >= 0.95) {
  .mxac-root .mxac-skew-arrow-buttons {
    font-size: clamp(8px, min(3.5cqw, 9.6cqh), 30px);
  }
  .mxac-root .mxac-skew-arrow-buttons-key { width: 6.4em; }
  .mxac-root .mxac-skew-arrow-buttons-key,
  .mxac-root .mxac-skew-arrow-buttons-display { height: 6.8em; }
  .mxac-root .mxac-skew-arrow-buttons-display { width: 10.2em; padding: 0.6em 0.9em 0.7em; }
  .mxac-root .mxac-skew-arrow-buttons-number {
    font-size: min(2.7em, calc(8.3em / (var(--mxac-skew-arrow-buttons-length) * 0.62)));
  }
}
@container (aspect-ratio < 0.95) {
  .mxac-root .mxac-skew-arrow-buttons {
    --mxac-skew-arrow-buttons-skew: -10deg;
    font-size: clamp(7px, min(6.2cqw, 4.1cqh), 30px);
  }
  .mxac-root .mxac-skew-arrow-buttons-plate {
    flex-direction: column;
    transform: none;
    gap: 0.9em;
    padding: 0;
    background: none;
    box-shadow: none;
  }
  .mxac-root .mxac-skew-arrow-buttons-key,
  .mxac-root .mxac-skew-arrow-buttons-display {
    width: 12em;
    transform: skewX(var(--mxac-skew-arrow-buttons-skew));
  }
}
`,
};
