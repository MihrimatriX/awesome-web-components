export const styles = {
  id: "light-shadow-text",
  css: `
.mxac-root .mxac-light-shadow-text {
  --mxac-light-shadow-text-at: calc(var(--mxac-light-shadow-text-x) * 100%) calc(var(--mxac-light-shadow-text-y) * 100%);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-light-shadow-text-wall);
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-light-shadow-text-dark,
.mxac-root .mxac-light-shadow-text-glow,
.mxac-root .mxac-light-shadow-text-plaster {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
/* Falls off roughly like a real bulb close to a wall. */
.mxac-root .mxac-light-shadow-text-dark {
  background: radial-gradient(
    circle at var(--mxac-light-shadow-text-at),
    transparent 0,
    rgba(8, 8, 12, 0.08) 14cqmax,
    rgba(8, 8, 12, 0.25) 30cqmax,
    rgba(8, 8, 12, 0.44) 50cqmax,
    rgba(8, 8, 12, 0.6) 76cqmax,
    rgba(8, 8, 12, 0.72) 110cqmax
  );
}
/* A second, fainter pass over the letters: they get dimmer away from the lamp too. */
.mxac-root .mxac-light-shadow-text-dim {
  opacity: 0.34;
}
.mxac-root .mxac-light-shadow-text-glow {
  background: radial-gradient(
    circle at var(--mxac-light-shadow-text-at),
    var(--mxac-light-shadow-text-light) 0,
    transparent 36cqmax
  );
  opacity: 0.5;
}
.mxac-root .mxac-light-shadow-text-plaster {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 1.6 0 0 0 -.55'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity: 0.12;
}
.mxac-root .mxac-light-shadow-text-shadow {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  mix-blend-mode: multiply;
  opacity: 0.82;
  pointer-events: none;
}
.mxac-root .mxac-light-shadow-text-words {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  max-width: 84cqw;
  color: var(--mxac-light-shadow-text-ink);
  font-family: "Avenir Next", "Helvetica Neue", "Segoe UI", "Roboto", system-ui, sans-serif;
  font-size: var(--mxac-light-shadow-text-fit);
  font-weight: 200;
  line-height: 1.1;
  white-space: nowrap;
  transform: translateY(4cqh);
}
.mxac-root .mxac-light-shadow-text-word {
  display: inline-block;
}
.mxac-root .mxac-light-shadow-text-cord {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.mxac-root .mxac-light-shadow-text-cord path {
  fill: none;
  stroke: #1b1b1f;
  stroke-width: 1.6px;
  vector-effect: non-scaling-stroke;
}
.mxac-root .mxac-light-shadow-text-lamp {
  position: absolute;
  top: 0;
  left: 0;
  width: 3em;
  height: 3em;
  margin: -1.5em 0 0 -1.5em;
  padding: 0;
  border: 0;
  border-radius: 50%;
  outline: none;
  appearance: none;
  background: none;
  box-shadow: none;
  color: inherit;
  font-size: clamp(14px, 4.4cqmin, 22px);
  line-height: 1;
  cursor: grab;
  transform: translate(calc(var(--mxac-light-shadow-text-x) * 100cqw), calc(var(--mxac-light-shadow-text-y) * 100cqh));
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-light-shadow-text[data-dragging="true"],
.mxac-root .mxac-light-shadow-text[data-dragging="true"] .mxac-light-shadow-text-lamp {
  cursor: grabbing;
}
.mxac-root .mxac-light-shadow-text-lamp::before {
  content: "";
  position: absolute;
  inset: -1.1em;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    var(--mxac-light-shadow-text-light) 0,
    var(--mxac-light-shadow-text-light) 12%,
    transparent 68%
  );
  opacity: 0.75;
  pointer-events: none;
  transition: transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
}
.mxac-root .mxac-light-shadow-text-lamp:hover::before,
.mxac-root .mxac-light-shadow-text[data-dragging="true"] .mxac-light-shadow-text-lamp::before {
  transform: scale(1.22);
}
.mxac-root .mxac-light-shadow-text-lamp::after {
  content: "";
  position: absolute;
  inset: 0.35em;
  border: 2px solid transparent;
  border-radius: 50%;
}
.mxac-root .mxac-light-shadow-text-lamp:focus-visible::after {
  border-color: #16161a;
  box-shadow: 0 0 0 2px #fff;
}
.mxac-root .mxac-light-shadow-text-bulb {
  position: absolute;
  top: 0;
  left: 50%;
  display: block;
  width: 1.3em;
  height: 2.2em;
  margin-left: -0.65em;
  overflow: visible;
  transform: rotate(var(--mxac-light-shadow-text-tilt, 0deg));
  /* The glowing middle of the glass is the point the light comes from. */
  transform-origin: 50% 1.5em;
}
`,
};
