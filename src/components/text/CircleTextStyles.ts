export const styles = {
  id: "circle-text",
  css: `
.mxac-root .mxac-circle-text {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-circle-text-paper);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-circle-text-pattern {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  fill: color-mix(in srgb, var(--mxac-circle-text-paper) 94%, #808080);
  fill: oklch(from var(--mxac-circle-text-paper) calc(l - 0.055) calc(c * 1.45) h);
}
/* One em is the width of the badge, so everything on it scales with the box. */
.mxac-root .mxac-circle-text-badge {
  position: absolute;
  top: var(--mxac-circle-text-y);
  left: var(--mxac-circle-text-x);
  display: block;
  box-sizing: border-box;
  width: 1em;
  height: 1em;
  margin: -0.5em 0 0 -0.5em;
  padding: 0;
  border: 0;
  border-radius: 50%;
  appearance: none;
  background: var(--mxac-circle-text-disc);
  box-shadow: none;
  color: var(--mxac-circle-text-ink);
  cursor: pointer;
  font-family: "Helvetica Neue", "Segoe UI", Roboto, Arial, system-ui, sans-serif;
  font-size: var(--mxac-circle-text-size);
  font-weight: 800;
  letter-spacing: 0;
  line-height: 1;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  outline: none;
}
.mxac-root .mxac-circle-text-badge:focus-visible {
  z-index: 1;
  outline: 3px solid var(--mxac-circle-text-disc);
  outline-offset: 2px;
}
.mxac-root .mxac-circle-text-layer {
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
}
.mxac-root .mxac-circle-text-rim {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: currentColor;
}
.mxac-root .mxac-circle-text-ticks,
.mxac-root .mxac-circle-text-guide {
  transform-origin: 50% 50%;
  transition:
    transform 0.7s cubic-bezier(0.3, 1.5, 0.5, 1),
    opacity 0.35s ease;
}
.mxac-root .mxac-circle-text-guide {
  opacity: 0.38;
}
.mxac-root .mxac-circle-text-badge[data-open="true"] .mxac-circle-text-ticks {
  opacity: 0;
  transform: scale(1.06);
}
.mxac-root .mxac-circle-text-badge[data-open="true"] .mxac-circle-text-guide {
  transform: scale(1.27);
}
.mxac-root .mxac-circle-text-ring {
  will-change: transform;
}
.mxac-root .mxac-circle-text-letter {
  position: absolute;
  top: 50%;
  left: 50%;
  display: block;
  font-size: var(--mxac-circle-text-type);
  line-height: 1;
  white-space: pre;
  transform: translate(-50%, -50%) rotate(calc(var(--mxac-circle-text-at) * 1turn))
    translateY(calc(var(--mxac-circle-text-rest) * -1em));
  transition: transform 0.75s cubic-bezier(0.3, 1.7, 0.45, 1);
  transition-delay: calc(var(--mxac-circle-text-at) * 130ms);
}
.mxac-root .mxac-circle-text-badge[data-open="true"] .mxac-circle-text-letter {
  transform: translate(-50%, -50%) rotate(calc(var(--mxac-circle-text-at) * 1turn))
    translateY(calc(var(--mxac-circle-text-wide) * -1em));
}
.mxac-root .mxac-circle-text-hub {
  position: absolute;
  top: 50%;
  left: 50%;
  display: block;
  width: 0.36em;
  height: 0.36em;
  margin: -0.18em 0 0 -0.18em;
  will-change: transform;
}
.mxac-root .mxac-circle-text-core {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--mxac-circle-text-ink);
  color: var(--mxac-circle-text-disc);
  transition: transform 0.7s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.mxac-root .mxac-circle-text-badge[data-open="true"] .mxac-circle-text-core {
  transform: scale(1.3);
}
.mxac-root .mxac-circle-text-badge:active .mxac-circle-text-core {
  transform: scale(0.92);
  transition-duration: 0.12s;
}
.mxac-root .mxac-circle-text-icon {
  display: grid;
  place-items: center;
  width: 1em;
  height: 1em;
  font-size: 0.2em;
  line-height: 1;
}
.mxac-root .mxac-circle-text-icon svg {
  display: block;
  width: 1em;
  height: 1em;
}
@media (forced-colors: active) {
  .mxac-root .mxac-circle-text-badge {
    forced-color-adjust: none;
  }
}
`,
};
