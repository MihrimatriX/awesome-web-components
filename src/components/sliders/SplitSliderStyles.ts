import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "split-slider",
  css: `
.mxac-root .mxac-split-slider {
  /* How far each slide of the pile peeks out to the left and below. */
  --mxac-split-slider-dx: min(3.2cqw, 5cqh);
  --mxac-split-slider-dy: min(2.6cqw, 4.2cqh);
  --mxac-split-slider-w: min(calc(92cqw - var(--mxac-split-slider-dx) * var(--mxac-split-slider-pile)), 215cqh);
  --mxac-split-slider-h: calc(86cqh - var(--mxac-split-slider-dy) * var(--mxac-split-slider-pile));
  --mxac-split-slider-ease: cubic-bezier(0.72, 0, 0.18, 1);
  /* Where the halves wait; the picture comes from above, the text from below. */
  --mxac-split-slider-sx: 0%;
  --mxac-split-slider-sy: -101%;
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--mxac-split-slider-color);
  color: #16181d;
  font: 400 clamp(11px, min(2.3cqw, 3.7cqh), 27px) / 1.45 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  touch-action: pan-y pinch-zoom;
  transition: background-color 0.9s ease;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-split-slider::before {
  position: absolute;
  inset: 0;
  background: radial-gradient(90% 120% at 100% 0%, rgba(255, 255, 255, 0.24), transparent 60%), linear-gradient(200deg, transparent 40%, rgba(0, 0, 0, 0.26));
  content: "";
}
.mxac-root .mxac-split-slider-deck {
  position: absolute;
  top: calc((100cqh - var(--mxac-split-slider-h) - var(--mxac-split-slider-dy) * var(--mxac-split-slider-pile)) / 2);
  left: calc((100cqw - var(--mxac-split-slider-w) + var(--mxac-split-slider-dx) * var(--mxac-split-slider-pile)) / 2);
  width: var(--mxac-split-slider-w);
  height: var(--mxac-split-slider-h);
}

.mxac-root .mxac-split-slider-panel {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 53fr 47fr;
  box-shadow: 0 1.1em 2.4em -0.7em rgba(8, 12, 24, 0.5);
  transform-origin: 0 100%;
  transform:
    translate(calc(var(--mxac-split-slider-level) * var(--mxac-split-slider-dx) * -1), calc(var(--mxac-split-slider-level) * var(--mxac-split-slider-dy)))
    scale(calc(1 - var(--mxac-split-slider-level) * 0.045));
  transition:
    transform 0.95s var(--mxac-split-slider-ease),
    opacity 0s,
    box-shadow 0.5s ease 0.35s;
}
.mxac-root .mxac-split-slider-half {
  position: relative;
  overflow: hidden;
}
.mxac-root .mxac-split-slider-half > div {
  position: absolute;
  inset: 0;
  overflow: hidden;
  transition: transform 0.95s var(--mxac-split-slider-ease);
}
/* One pixel under the text half, or the seam lets the slide behind shine through. */
.mxac-root .mxac-split-slider-media { margin-right: -1px; }
.mxac-root .mxac-split-slider-media img {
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
  pointer-events: none;
  transition: transform 1.25s var(--mxac-split-slider-ease);
}
.mxac-root .mxac-split-slider-copy > div {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: safe center;
  padding: 1.2em 1.7em 3em;
  background: #fbfaf7;
}
.mxac-root .mxac-split-slider-shade {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--mxac-split-slider-color) 55%, #10131c);
  opacity: calc(var(--mxac-split-slider-level) * 0.2);
  pointer-events: none;
  transition: opacity 0.95s ease, background-color 0.9s ease;
}

/* The slide that comes next (or has just left backwards): both halves are out of their windows. */
.mxac-root .mxac-split-slider-panel:is([data-place="waiting"], [data-place="parked"]) {
  box-shadow: 0 1.1em 2.4em -0.7em transparent;
  pointer-events: none;
}
.mxac-root :is([data-place="waiting"], [data-place="parked"]) > .mxac-split-slider-media > div {
  transform: translate(var(--mxac-split-slider-sx), var(--mxac-split-slider-sy));
}
.mxac-root :is([data-place="waiting"], [data-place="parked"]) > .mxac-split-slider-copy > div {
  transform: translate(calc(var(--mxac-split-slider-sx) * -1), calc(var(--mxac-split-slider-sy) * -1));
}
/* Shows while a picture loads and through transparent ones. */
.mxac-root .mxac-split-slider-media > div { background: color-mix(in srgb, var(--mxac-split-slider-own) 60%, #10131c); }
/* Inside its window the picture lags behind a little. */
.mxac-root :is([data-place="waiting"], [data-place="parked"]) > .mxac-split-slider-media img {
  transform: translate(calc(var(--mxac-split-slider-sx) * -0.45), calc(var(--mxac-split-slider-sy) * -0.45)) scale(1.12);
}
.mxac-root .mxac-split-slider-panel[data-place="parked"] { visibility: hidden; }
.mxac-root .mxac-split-slider-panel[data-place="fading"] {
  opacity: 0;
  transition: transform 0.95s var(--mxac-split-slider-ease), opacity 0.5s ease;
}
/* Nothing of these is in sight, so they take their places without a move. */
.mxac-root .mxac-split-slider:not([data-back]) [data-place="waiting"],
.mxac-root .mxac-split-slider:not([data-back]) [data-place="waiting"] *,
.mxac-root .mxac-split-slider [data-place="parked"],
.mxac-root .mxac-split-slider [data-place="parked"] * { transition: none; }
.mxac-root .mxac-split-slider[data-back] [data-place="waiting"] { transition: box-shadow 0.35s ease; }

.mxac-root .mxac-split-slider-number {
  display: block;
  margin-bottom: 0.9em;
  padding-left: 2.6em;
  background: linear-gradient(currentColor, currentColor) 0 50% / 2em 2px no-repeat;
  color: var(--mxac-split-slider-own);
  font-size: 0.9em;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.mxac-root .mxac-split-slider-copy h3 {
  max-width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: #16181d;
  font: 800 2.55em / 1.02 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  letter-spacing: -0.035em;
  text-transform: none;
  overflow-wrap: anywhere;
}
.mxac-root .mxac-split-slider-copy h3[data-long] { font-size: 1.75em; line-height: 1.08; letter-spacing: -0.025em; }
.mxac-root .mxac-split-slider-copy p {
  /* More than this does not fit next to the picture. */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  flex: none;
  overflow: hidden;
  margin: 0.95em 0 0;
  padding: 0;
  border: 0;
  background: none;
  color: #4a4f5c;
  font: inherit;
  letter-spacing: 0;
  text-wrap: pretty;
}
.mxac-root .mxac-split-slider-copy h3[data-long] + p { -webkit-line-clamp: 3; }
.mxac-root .mxac-split-slider-copy a {
  display: inline-flex;
  align-items: center;
  gap: 0.45em;
  margin: 1em 0 0;
  padding: 0.1em 0;
  border: 0;
  border-bottom: 2px solid var(--mxac-split-slider-own);
  outline: none;
  background: none;
  color: #16181d;
  font: inherit;
  font-weight: 700;
  letter-spacing: 0;
  text-decoration: none;
}
.mxac-root .mxac-split-slider-copy a svg { transition: transform 0.3s ease; }
.mxac-root .mxac-split-slider-copy a:hover svg { transform: translateX(0.25em); }
.mxac-root .mxac-split-slider-copy a:focus-visible { outline: 3px solid var(--mxac-split-slider-own); outline-offset: 4px; }
/* The lines settle one after the other, a moment after the half they stand on. */
.mxac-root .mxac-split-slider-copy > div > * { transition: transform 1s cubic-bezier(0.16, 1, 0.3, 1) 0.32s, opacity 0.6s ease 0.36s; }
.mxac-root .mxac-split-slider-copy > div > h3 { transition-delay: 0.38s, 0.42s; }
.mxac-root .mxac-split-slider-copy > div > p { transition-delay: 0.45s, 0.5s; }
.mxac-root .mxac-split-slider-copy > div > a { transition-delay: 0.52s, 0.58s; }
.mxac-root :is([data-place="waiting"], [data-place="parked"]) > .mxac-split-slider-copy > div > * {
  opacity: 0;
  transform: translateY(1.6em);
}

.mxac-root .mxac-split-slider-arrows {
  position: absolute;
  z-index: 30;
  right: 0;
  bottom: 0;
  display: flex;
}
.mxac-root .mxac-split-slider button {
  -webkit-appearance: none;
  appearance: none;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  outline: none;
  background: none;
  box-shadow: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
}
.mxac-root .mxac-split-slider .mxac-split-slider-arrows button {
  display: grid;
  place-items: center;
  width: max(34px, 3.1em);
  height: max(30px, 2.5em);
  background: #16181d;
  color: #fff;
  font-size: 1em;
  transition: background-color 0.25s;
}
.mxac-root .mxac-split-slider-arrows svg {
  font-size: 1.3em;
  transition: transform 0.35s cubic-bezier(0.2, 1.6, 0.4, 1);
}
.mxac-root .mxac-split-slider .mxac-split-slider-arrows button:hover { background: var(--mxac-split-slider-color); }
.mxac-root .mxac-split-slider-arrows button:first-child:hover svg { transform: translateX(-0.18em); }
.mxac-root .mxac-split-slider-arrows button:last-child:hover svg { transform: translateX(0.18em); }
.mxac-root .mxac-split-slider .mxac-split-slider-arrows button:focus-visible { box-shadow: inset 0 0 0 3px #fff; background: var(--mxac-split-slider-color); }

.mxac-root .mxac-split-slider-marks {
  position: absolute;
  z-index: 30;
  /* The free strip below the pile. */
  top: calc(100% + var(--mxac-split-slider-dy) * var(--mxac-split-slider-pile));
  right: 0;
  display: flex;
  gap: 0.35em;
  height: 7cqh;
}
.mxac-root .mxac-split-slider .mxac-split-slider-marks button {
  display: grid;
  align-items: center;
  width: clamp(14px, 2em, 44px);
}
.mxac-root .mxac-split-slider-marks span {
  position: relative;
  display: block;
  height: 3px;
  overflow: hidden;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.38);
}
.mxac-root .mxac-split-slider-marks button:hover span { background: rgba(255, 255, 255, 0.7); }
.mxac-root .mxac-split-slider-marks button:focus-visible span { outline: 2px solid #fff; outline-offset: 4px; }
.mxac-root .mxac-split-slider-marks span::after {
  position: absolute;
  inset: 0;
  background: #fff;
  content: "";
  transform: scaleX(0);
  transform-origin: 0 50%;
}
.mxac-root .mxac-split-slider-marks [aria-current] span::after { transform: none; }
.mxac-root .mxac-split-slider-marks span[data-filling]::after { animation: mxac-split-slider-fill var(--mxac-split-slider-interval) linear; }
@keyframes mxac-split-slider-fill { from { transform: scaleX(0); } }

.mxac-root .mxac-split-slider-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Tall boxes: picture above, text below, and the halves part sideways. */
@container (aspect-ratio < 1) {
  .mxac-root .mxac-split-slider {
    --mxac-split-slider-sx: -101%;
    --mxac-split-slider-sy: 0%;
    --mxac-split-slider-dy: min(2.6cqw, 2.4cqh);
    font-size: clamp(12px, min(4.6cqw, 2.9cqh), 27px);
  }
  .mxac-root .mxac-split-slider-panel { grid-template: 52fr 48fr / 1fr; }
  .mxac-root .mxac-split-slider-media { margin: 0 0 -1px; }
  .mxac-root .mxac-split-slider-copy > div { padding: 1em 1.4em 3em; }
}
@container (max-height: 300px) and (aspect-ratio >= 1) {
  .mxac-root .mxac-split-slider-copy > div { padding: 0.6em 1.1em 2.9em; }
  .mxac-root .mxac-split-slider-number { margin-bottom: 0.6em; }
  .mxac-root .mxac-split-slider-copy h3 { font-size: 1.9em; }
  .mxac-root .mxac-split-slider-copy h3[data-long] { font-size: 1.3em; }
  .mxac-root .mxac-split-slider-copy p { margin-top: 0.6em; line-height: 1.3; -webkit-line-clamp: 3; }
}
@container (max-height: 220px) {
  .mxac-root .mxac-split-slider-copy :is(p, .mxac-split-slider-number) { display: none; }
}
/* No room for two halves side by side with words in one of them. */
@container (max-width: 250px) and (aspect-ratio >= 1) {
  .mxac-root .mxac-split-slider-copy > div { padding: 0.5em 0.7em 2.9em; }
  .mxac-root .mxac-split-slider-copy h3 { font-size: 1.15em; letter-spacing: -0.02em; }
}
`,
};
