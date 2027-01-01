export const waveInputStyles = {
  id: "wave-input",
  css: `
.mxac-root .mxac-wave-input {
  /* Size of a label above its field, next to that of the text in it. */
  --mxac-wave-input-small: 0.7;
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden auto;
  background: var(--mxac-wave-input-bg);
  color: var(--mxac-wave-input-color);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(13px, min(3.6cqw, 4.55cqh), 25px);
  line-height: 1.3;
  scrollbar-width: none;
}

/* ---- The sea at the bottom ---- */
.mxac-root .mxac-wave-input-sea {
  position: absolute;
  inset: auto 0 0;
  height: 34%;
  overflow: hidden;
  pointer-events: none;
}
/* The drift sits on a div: browsers redraw an animated svg element on every frame. */
.mxac-root .mxac-wave-input-swell {
  position: absolute;
  bottom: 0;
  left: 0;
  display: block;
  width: 200%;
  height: 78%;
  opacity: 0.1;
  animation: mxac-wave-input-drift 15s linear infinite;
  will-change: transform;
}
.mxac-root .mxac-wave-input-swell svg {
  display: block;
  width: 100%;
  height: 100%;
  fill: var(--mxac-wave-input-from);
}
.mxac-root .mxac-wave-input-swell:first-child {
  height: 100%;
  opacity: 0.07;
  animation-delay: -8s;
  animation-duration: 23s;
  animation-direction: reverse;
}
@keyframes mxac-wave-input-drift {
  to { transform: translateX(-50%); }
}

/* ---- The form ---- */
.mxac-root .mxac-wave-input-form {
  position: relative;
  width: min(23em, 100% - 2.8em);
  margin: auto;
  padding: 0.6em 0 0.2em;
}
.mxac-root .mxac-wave-input-heading {
  margin-bottom: 0.4em;
  font-size: 1.75em;
  font-weight: 750;
  letter-spacing: -0.03em;
  line-height: 1.15;
}
.mxac-root .mxac-wave-input-fields {
  display: grid;
  gap: 0 2.4em;
  grid-template-columns: minmax(0, 1fr);
}
.mxac-root .mxac-wave-input-row {
  position: relative;
  padding-top: 1.45em;
}
.mxac-root .mxac-wave-input-input,
.mxac-root .mxac-wave-input-ghost {
  display: block;
  width: 100%;
  height: 2em;
  margin: 0;
  padding: 0;
  font: 500 1.2em / 2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: normal;
  text-align: start;
  text-transform: none;
}
.mxac-root .mxac-wave-input-input {
  appearance: none;
  background: none;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  caret-color: var(--mxac-wave-input-to);
  color: inherit;
  outline: none;
}
.mxac-root .mxac-wave-input-input::placeholder { color: inherit; opacity: 0; transition: opacity 0.1s ease; }
.mxac-root .mxac-wave-input-input:focus::placeholder { opacity: 0.45; transition: opacity 0.35s 0.35s ease; }
/* Keeps the browser's colour for filled-in fields away for as long as anyone will look. */
.mxac-root .mxac-wave-input-input:-webkit-autofill {
  -webkit-text-fill-color: var(--mxac-wave-input-color);
  transition: background-color 99999s;
}
@media (pointer: coarse) {
  /* Phones zoom into the page for anything smaller. */
  .mxac-root .mxac-wave-input-input { font-size: max(16px, 1.2em); }
}
.mxac-root .mxac-wave-input-ghost {
  position: absolute;
  inset: auto 0 0;
  overflow: hidden;
  pointer-events: none;
  white-space: pre;
}
.mxac-root .mxac-wave-input-caret {
  display: inline-block;
  width: 2px;
  height: 1.15em;
  margin-left: 1px;
  background: var(--mxac-wave-input-to);
  vertical-align: -0.2em;
}

/* ---- The label: the whole word shrinks while its letters rise one after the other ---- */
.mxac-root .mxac-wave-input-label {
  position: absolute;
  bottom: 0;
  left: 0;
  display: block;
  width: 100%;
  /* A label that is too long ends with its line; upwards its letters stay free to rise. */
  overflow-x: clip;
  height: 2em;
  margin: 0;
  padding: 0;
  color: inherit;
  cursor: text;
  font: 500 1.2em / 2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: normal;
  pointer-events: none;
  text-transform: none;
  transform-origin: 0 50%;
  transition: transform 0.6s cubic-bezier(0.5, 0, 0.2, 1);
  white-space: pre;
}
.mxac-root .mxac-wave-input-letter {
  display: inline-block;
  color: color-mix(in srgb, var(--mxac-wave-input-color) 74%, var(--mxac-wave-input-bg));
  transition:
    transform 0.55s cubic-bezier(0.35, 1.75, 0.45, 1),
    color 0.3s ease;
  transition-delay: calc(var(--mxac-wave-input-p) * 0.36s);
  white-space: pre;
}
.mxac-root .mxac-wave-input-field[data-lifted] .mxac-wave-input-label { width: calc(100% / var(--mxac-wave-input-small)); transform: scale(var(--mxac-wave-input-small)); }
.mxac-root .mxac-wave-input-field[data-lifted] .mxac-wave-input-letter { transform: translateY(calc(-1.37em / var(--mxac-wave-input-small))); }
.mxac-root .mxac-wave-input-field:has(:-webkit-autofill) .mxac-wave-input-label { width: calc(100% / var(--mxac-wave-input-small)); transform: scale(var(--mxac-wave-input-small)); }
.mxac-root .mxac-wave-input-field:has(:-webkit-autofill) .mxac-wave-input-letter { transform: translateY(calc(-1.37em / var(--mxac-wave-input-small))); }
.mxac-root .mxac-wave-input-field[data-active] .mxac-wave-input-letter {
  color: color-mix(in oklch, var(--mxac-wave-input-to) calc(var(--mxac-wave-input-p) * 100%), var(--mxac-wave-input-from));
}
.mxac-root .mxac-wave-input-field[data-error] .mxac-wave-input-letter { color: var(--mxac-wave-input-error); }

/* ---- The line ---- */
.mxac-root .mxac-wave-input-line {
  position: absolute;
  bottom: -1.2em;
  left: 0;
  display: block;
  width: 100%;
  height: 2.4em;
  overflow: visible;
  fill: none;
  pointer-events: none;
}
.mxac-root .mxac-wave-input-line path {
  stroke: currentColor;
  stroke-linejoin: round;
  stroke-opacity: 0.38;
  stroke-width: 2px;
  vector-effect: non-scaling-stroke;
}
.mxac-root .mxac-wave-input-line[data-lit] {
  clip-path: inset(-0.5em calc(100% - var(--mxac-wave-input-at, 0%)) -0.5em var(--mxac-wave-input-at, 0%));
  opacity: 0;
  transition:
    clip-path 0.5s cubic-bezier(0.5, 0, 0.3, 1),
    opacity 0.3s 0.25s ease;
}
.mxac-root .mxac-wave-input-line[data-lit] path {
  stroke: revert-layer;
  stroke-opacity: 1;
  stroke-width: 3.5px;
}
.mxac-root .mxac-wave-input-field:is([data-active], [data-error]) .mxac-wave-input-line[data-lit] {
  clip-path: inset(-0.5em -2px -0.5em -2px);
  opacity: 1;
  transition:
    clip-path 0.75s cubic-bezier(0.3, 0.7, 0.2, 1),
    opacity 0.1s ease;
}
.mxac-root .mxac-wave-input-field[data-error] .mxac-wave-input-line[data-lit] path { stroke: var(--mxac-wave-input-error); }

.mxac-root .mxac-wave-input-message {
  overflow: hidden;
  min-height: 2.15em;
  padding-top: 0.42em;
  color: var(--mxac-wave-input-error);
  font-size: max(0.76em, 11px);
  font-weight: 600;
  line-height: 1.3;
}
.mxac-root .mxac-wave-input-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@container (max-width: 420px) {
  .mxac-root .mxac-wave-input { --mxac-wave-input-small: 0.77; }
}
@container (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-wave-input { font-size: clamp(13px, min(5.2cqw, 3.4cqh), 25px); }
}
/* Wide and low: the fields stand side by side. */
@container (min-aspect-ratio: 5/2) and (min-width: 640px) {
  .mxac-root .mxac-wave-input { font-size: clamp(13px, min(2.1cqw, 7cqh), 25px); }
  .mxac-root .mxac-wave-input-form { width: min(50em, 100% - 3em); }
  .mxac-root .mxac-wave-input-heading { margin-bottom: 0.5em; font-size: 2.2em; }
  .mxac-root .mxac-wave-input-fields { grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; }
}
@container (max-height: 290px) {
  .mxac-root .mxac-wave-input-heading { font-size: 1.35em; }
}
@container (max-height: 290px) and (max-aspect-ratio: 5/2) {
  .mxac-root .mxac-wave-input-form { width: calc(100% - 2.4em); }
  .mxac-root .mxac-wave-input-fields { gap: 0 1.4em; grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (max-height: 200px) {
  .mxac-root .mxac-wave-input-heading { display: none; }
  .mxac-root .mxac-wave-input-field { font-size: 0.95em; }
}
`,
};
