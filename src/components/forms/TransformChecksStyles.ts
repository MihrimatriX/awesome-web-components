const box = ".mxac-root .mxac-transform-checks-box";
const on = (mark: string) =>
  `.mxac-root .mxac-transform-checks-row[data-mark="${mark}"] .mxac-transform-checks-input:checked ~ .mxac-transform-checks-box`;

export const transformChecksStyles = {
  id: "transform-checks",
  css: `
.mxac-root .mxac-transform-checks {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden auto;
  background:
    radial-gradient(90% 110% at 85% 0%, rgba(255, 255, 255, 0.13), transparent 70%),
    linear-gradient(transparent 40%, rgba(0, 0, 20, 0.16)),
    var(--mxac-transform-checks-bg);
  color: var(--mxac-transform-checks-color);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(11px, min(3.1cqw, 5.3cqh), 27px);
  line-height: 1.3;
  scrollbar-width: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-transform-checks-sheet {
  display: grid;
  width: min(36em, 100% - 2.6em);
  align-items: center;
  margin: auto;
  padding: 0.8em 0;
  gap: 0 2em;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
}
/* Stays in view beside a list that is long enough to scroll. */
.mxac-root .mxac-transform-checks-head {
  position: sticky;
  top: 0.8em;
  bottom: 0.8em;
}
.mxac-root .mxac-transform-checks-question {
  font-size: 1.95em;
  font-weight: 750;
  letter-spacing: -0.025em;
  line-height: 1.1;
  overflow-wrap: break-word;
  text-wrap: balance;
}
.mxac-root .mxac-transform-checks-note {
  margin-top: 0.9em;
  font-size: max(0.78em, 11px);
  opacity: 0.8;
}

.mxac-root .mxac-transform-checks-row {
  position: relative;
  display: flex;
  min-height: 3.75em;
  align-items: center;
  gap: 0.8em;
  margin: 0;
  padding: 0.4em 0.85em;
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  font: 550 1.1em / 1.25 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: normal;
  text-align: start;
  text-transform: none;
  touch-action: manipulation;
  user-select: none;
  --mxac-transform-checks-mark: var(--mxac-transform-checks-check);
}
.mxac-root .mxac-transform-checks-row[data-mark="cross"] { --mxac-transform-checks-mark: var(--mxac-transform-checks-cross); }
.mxac-root .mxac-transform-checks-row[data-mark="dash"] { --mxac-transform-checks-mark: var(--mxac-transform-checks-dash); }
.mxac-root .mxac-transform-checks-row:has(:disabled) { cursor: not-allowed; opacity: 0.45; }

/* The real input lies over the whole row, invisible but there for every kind of pointer and reader. */
.mxac-root .mxac-transform-checks-input {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  appearance: none;
  background: none;
  border: 0;
  cursor: inherit;
  opacity: 0;
}
.mxac-root .mxac-transform-checks-tint {
  position: absolute;
  inset: 0.12em 0;
  background: var(--mxac-transform-checks-color);
  border-radius: 0.75em;
  opacity: 0;
  transition: opacity 0.3s ease;
}
@media (hover: hover) {
  .mxac-root .mxac-transform-checks-input:not(:disabled):hover ~ .mxac-transform-checks-tint { opacity: 0.09; }
}
.mxac-root .mxac-transform-checks-input:checked ~ .mxac-transform-checks-tint { opacity: 0.14; }
.mxac-root .mxac-transform-checks-row::after {
  content: "";
  position: absolute;
  inset: 0.12em 0;
  border: 2px solid var(--mxac-transform-checks-color);
  border-radius: 0.75em;
  opacity: 0;
  pointer-events: none;
}
.mxac-root .mxac-transform-checks-row:has(:focus-visible)::after { opacity: 1; }

.mxac-root .mxac-transform-checks-text {
  position: relative;
  min-width: 0;
  flex: 1;
  overflow-wrap: break-word;
  transition: transform 0.45s cubic-bezier(0.3, 1.4, 0.5, 1);
}
.mxac-root .mxac-transform-checks-input:checked ~ .mxac-transform-checks-text { transform: translateX(0.22em); }
.mxac-root .mxac-transform-checks-input:active:not(:disabled) ~ .mxac-transform-checks-box { scale: 0.88; }

/*
 * Four loose edges. Picking runs in two beats: the square folds flat, then the folded shape
 * swings into place. The closed rules hold the way back, so the beats swap their order.
 */
${box} {
  position: relative;
  display: block;
  width: 2.25em;
  height: 2.25em;
  flex: none;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 2.8;
  transition:
    color 0.3s 0.1s ease,
    scale 0.25s ease;
  --mxac-transform-checks-fold: cubic-bezier(0.55, 0, 0.3, 1);
  --mxac-transform-checks-spring: cubic-bezier(0.34, 1.7, 0.5, 1);
}
.mxac-root .mxac-transform-checks-input:checked ~ .mxac-transform-checks-box { color: var(--mxac-transform-checks-mark); }
${box} g {
  transform-origin: 16px 16px;
  transition:
    translate 0.3s var(--mxac-transform-checks-fold),
    rotate 0.3s var(--mxac-transform-checks-fold),
    scale 0.3s var(--mxac-transform-checks-fold);
}
${box} path {
  stroke-dasharray: 22 60;
  transition:
    translate 0.4s 0.2s var(--mxac-transform-checks-spring),
    rotate 0.4s 0.2s var(--mxac-transform-checks-spring),
    stroke-dasharray 0.24s 0.08s var(--mxac-transform-checks-fold),
    opacity 0s 0.14s;
}
${on("check")} g,
${on("cross")} g,
${on("dash")} g {
  transition:
    translate 0.48s 0.24s var(--mxac-transform-checks-spring),
    rotate 0.48s 0.24s var(--mxac-transform-checks-spring),
    scale 0.48s 0.24s var(--mxac-transform-checks-spring);
}
${on("check")} path,
${on("cross")} path,
${on("dash")} path {
  transition:
    translate 0.28s var(--mxac-transform-checks-fold),
    rotate 0.3s var(--mxac-transform-checks-fold),
    stroke-dasharray 0.3s 0.24s var(--mxac-transform-checks-fold),
    opacity 0s 0.5s;
}

/* Tick: the top closes onto the right side, the left side onto the bottom. */
${box} path:nth-child(1) { transform-origin: 27px 5px; }
${box} path:nth-child(4) { transform-origin: 5px 27px; }
${on("check")} g { translate: -2.5px -7.5px; rotate: 45deg; scale: 1.08; }
${on("check")} path:nth-child(1) { rotate: -90deg; opacity: 0; }
${on("check")} path:nth-child(4) { rotate: 90deg; stroke-dasharray: 12 60; }
${on("check")} path:nth-child(3) { stroke-dasharray: 12 60; }

/* Cross: every side moves to the middle, and the plus they make spins round. */
${on("cross")} g { rotate: 135deg; scale: 1.22; }
${on("cross")} path:nth-child(1) { translate: 0 11px; }
${on("cross")} path:nth-child(2) { translate: -11px 0; }
${on("cross")} path:nth-child(3) { translate: 0 -11px; }
${on("cross")} path:nth-child(4) { translate: 11px 0; }

/* Dash: the sides run out while the top and the bottom close like a lid. */
${on("dash")} g { scale: 1.08; }
${on("dash")} path:nth-child(1) { translate: 0 11px; }
${on("dash")} path:nth-child(3) { translate: 0 -11px; }
${on("dash")} path:is(:nth-child(2), :nth-child(4)) {
  opacity: 0;
  stroke-dasharray: 0.01 60;
  transition:
    translate 0.24s var(--mxac-transform-checks-fold),
    stroke-dasharray 0.24s var(--mxac-transform-checks-fold),
    opacity 0s 0.2s;
}
${on("dash")} path:nth-child(2) { translate: 0 -11px; }
${on("dash")} path:nth-child(4) { translate: 0 11px; }

@container (max-aspect-ratio: 11/10) {
  .mxac-root .mxac-transform-checks { font-size: clamp(12px, min(5.5cqw, 3.8cqh), 27px); }
  .mxac-root .mxac-transform-checks-sheet { grid-template-columns: minmax(0, 1fr); gap: 1.6em; }
  .mxac-root .mxac-transform-checks-head { position: static; padding: 0 0.9em; }
}
@container (max-height: 200px) {
  .mxac-root .mxac-transform-checks-sheet { gap: 0 0.6em; grid-template-columns: minmax(0, 0.7fr) minmax(0, 1fr); }
  .mxac-root .mxac-transform-checks-row { min-height: 2.9em; padding-block: 0.2em; }
  .mxac-root .mxac-transform-checks-question { font-size: 1.7em; }
  .mxac-root .mxac-transform-checks-box { width: 1.9em; height: 1.9em; }
}
`,
};
