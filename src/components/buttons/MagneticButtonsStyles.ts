export const styles = {
  id: "magnetic-buttons",
  css: `
.mxac-root .mxac-magnetic-buttons {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  gap: 2.9em;
  overflow: hidden;
  background: var(--mxac-magnetic-buttons-background);
  color: var(--mxac-magnetic-buttons-ink);
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(8px, min(91cqw / var(--mxac-magnetic-buttons-wide), 100cqh / (var(--mxac-magnetic-buttons-rows) * 6 + 3.6)), 46px);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-magnetic-buttons-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2.9em 2.4em;
}
/* The fixed place of a button: a ring it hangs in on elastic threads. */
.mxac-root .mxac-magnetic-buttons-cell {
  position: relative;
  display: block;
  flex: none;
  height: 3.2em;
}
.mxac-root .mxac-magnetic-buttons-cell::before {
  content: "";
  position: absolute;
  inset: -0.62em;
  border: max(1.5px, 0.085em) solid var(--mxac-magnetic-buttons-ink);
  border-radius: 99em;
  background: var(--mxac-magnetic-buttons-well);
}
.mxac-root .mxac-magnetic-buttons-cell[data-round] {
  width: 3.6em;
  height: 3.6em;
}
.mxac-root .mxac-magnetic-buttons-threads {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: var(--mxac-magnetic-buttons-ink);
  stroke-width: 0.075em;
  stroke-linecap: round;
  pointer-events: none;
}
.mxac-root .mxac-magnetic-buttons-body {
  position: relative;
  display: block;
  box-sizing: border-box;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 99em;
  appearance: none;
  background: none;
  box-shadow: none;
  color: var(--mxac-magnetic-buttons-text);
  cursor: pointer;
  font: inherit;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  white-space: nowrap;
  outline: 0 solid transparent;
  outline-offset: 0.16em;
  touch-action: pan-y pinch-zoom;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-magnetic-buttons-cell[data-round] .mxac-magnetic-buttons-body {
  width: 100%;
}
.mxac-root .mxac-magnetic-buttons-body:focus-visible {
  outline: max(2px, 0.13em) solid var(--mxac-magnetic-buttons-ink);
}
.mxac-root .mxac-magnetic-buttons-face {
  position: relative;
  display: flex;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: inherit;
  background: var(--mxac-magnetic-buttons-ink);
  box-shadow: 0 0.35em 0.7em -0.3em rgba(20, 10, 60, 0.55);
  transition: transform 420ms cubic-bezier(0.2, 1.9, 0.4, 1);
}
.mxac-root .mxac-magnetic-buttons-body:active .mxac-magnetic-buttons-face {
  transform: scale(0.94);
  transition-duration: 80ms;
}
/* A disc larger than the button, parked just outside the edge the pointer crosses. */
.mxac-root .mxac-magnetic-buttons-fill {
  position: absolute;
  top: 50%;
  left: 50%;
  display: block;
  width: var(--mxac-magnetic-buttons-disc, 0px);
  height: var(--mxac-magnetic-buttons-disc, 0px);
  margin: calc(var(--mxac-magnetic-buttons-disc, 0px) / -2);
  border-radius: 50%;
  background: var(--mxac-magnetic-buttons-fill);
  transform: translate(0, 200%);
  transition: transform 560ms cubic-bezier(0.3, 0, 0.15, 1);
  pointer-events: none;
}
.mxac-root .mxac-magnetic-buttons-label {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5em;
  padding: 0 1.55em;
  font-size: 1.14em;
  letter-spacing: -0.01em;
  transition: color 260ms ease 60ms;
  pointer-events: none;
}
.mxac-root .mxac-magnetic-buttons-label svg {
  display: block;
  width: 1.25em;
  height: 1.25em;
}
.mxac-root .mxac-magnetic-buttons-cell[data-round] .mxac-magnetic-buttons-label {
  padding: 0;
  font-size: 1.5em;
}
.mxac-root .mxac-magnetic-buttons-cell[data-round] .mxac-magnetic-buttons-label svg {
  width: 1.12em;
  height: 1.12em;
}
.mxac-root .mxac-magnetic-buttons-body[data-open] .mxac-magnetic-buttons-label {
  color: var(--mxac-magnetic-buttons-on-fill);
}
/* The magnet that stands in for a pointer until there is a real one. */
.mxac-root .mxac-magnetic-buttons-magnet {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: 2.6em;
  height: 2.95em;
  margin: -0.3em 0 0 -1.3em;
  overflow: visible;
  transform-origin: 50% 0.3em;
  transition: opacity 240ms ease;
  pointer-events: none;
}
.mxac-root .mxac-magnetic-buttons-magnet[data-gone] {
  opacity: 0;
}
/* A flat box has room for everything on one line, unless there is too much of it. */
@container (min-aspect-ratio: 5/2) {
  .mxac-root .mxac-magnetic-buttons[data-line] {
    flex-direction: row;
    gap: 2.4em;
    font-size: clamp(8px, min(94cqw / var(--mxac-magnetic-buttons-line), 100cqh / 10.5), 46px);
  }
}
@container (max-aspect-ratio: 1/1) {
  .mxac-root .mxac-magnetic-buttons {
    gap: 3.1em;
    font-size: clamp(8px, min(88cqw / var(--mxac-magnetic-buttons-tall), 100cqh / (var(--mxac-magnetic-buttons-tall-rows) * 6.1)), 46px);
  }
  .mxac-root .mxac-magnetic-buttons-row {
    gap: 3.1em 1.7em;
  }
  .mxac-root .mxac-magnetic-buttons-row[data-pills] {
    flex-direction: column;
    align-items: stretch;
    min-width: min(14.2em, 84cqw);
  }
  .mxac-root .mxac-magnetic-buttons-row[data-pills] .mxac-magnetic-buttons-body {
    width: 100%;
  }
}
`,
};
