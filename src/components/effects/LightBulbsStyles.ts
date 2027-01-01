export const lightBulbsStyles = {
  id: "light-bulbs",
  css: `
.mxac-root .mxac-light-bulbs {
  --mxac-light-bulbs-hot: color-mix(in srgb, var(--mxac-light-bulbs-color) 22%, #fff);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  isolation: isolate;
  background: var(--mxac-light-bulbs-wall);
  font-family: system-ui, sans-serif;
  font-size: max(6.5px, min(var(--mxac-light-bulbs-em-x) * 1cqw, 4.7cqh));
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-light-bulbs-bricks {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}

/* The light map: black hides the wall, every lit bulb adds its light, and the sum is
   multiplied with the bricks like real light would be. */
.mxac-root .mxac-light-bulbs-map {
  position: absolute;
  inset: 0;
  isolation: isolate;
  background: radial-gradient(120% 130% at 50% 0%, #4c4a78 0%, #2e2b50 55%, #17152c 100%);
  mix-blend-mode: multiply;
  pointer-events: none;
}

.mxac-root .mxac-light-bulbs-spill {
  position: absolute;
  left: calc(var(--mxac-light-bulbs-x) * 1%);
  top: calc(var(--mxac-light-bulbs-y) * 1% + var(--mxac-light-bulbs-drop) * 1em + 4.5em);
  width: 27em;
  height: 27em;
  margin: -13.5em 0 0 -13.5em;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    var(--mxac-light-bulbs-hot) 0%,
    color-mix(in srgb, var(--mxac-light-bulbs-color) 86%, transparent) 16%,
    color-mix(in srgb, var(--mxac-light-bulbs-color) 48%, transparent) 36%,
    color-mix(in srgb, var(--mxac-light-bulbs-color) 18%, transparent) 62%,
    color-mix(in srgb, var(--mxac-light-bulbs-color) 5%, transparent) 82%,
    transparent 100%
  );
  mix-blend-mode: plus-lighter;
}

/* A filament flickers once and is quickly bright, but takes its time to cool down. */
.mxac-root .mxac-light-bulbs-spill,
.mxac-root .mxac-light-bulbs-glow {
  opacity: 0;
  transition: opacity 0.95s cubic-bezier(0.1, 0.65, 0.3, 1);
}

.mxac-root .mxac-light-bulbs-ember {
  opacity: 0;
  transition: opacity 1.7s cubic-bezier(0.2, 0.4, 0.3, 1);
}

.mxac-root .mxac-light-bulbs-spill[data-lit="true"],
.mxac-root .mxac-light-bulbs-bulb[data-lit="true"] .mxac-light-bulbs-glow,
.mxac-root .mxac-light-bulbs-bulb[data-lit="true"] .mxac-light-bulbs-ember {
  opacity: 1;
  transition-duration: 0.5s;
  transition-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
  transition-timing-function: linear(0, 0.62 9%, 0.3 22%, 0.78 36%, 0.66 46%, 1);
}

.mxac-root .mxac-light-bulbs-cable {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  fill: none;
  pointer-events: none;
}

.mxac-root .mxac-light-bulbs-cable path {
  stroke: #17131d;
  stroke-width: 0.22em;
  vector-effect: non-scaling-stroke;
}

.mxac-root .mxac-light-bulbs-cable path + path {
  stroke: rgba(255, 235, 210, 0.2);
  stroke-width: 0.05em;
}

.mxac-root .mxac-light-bulbs-cable-portrait {
  display: none;
}

.mxac-root .mxac-light-bulbs-hang {
  position: absolute;
  left: calc(var(--mxac-light-bulbs-x) * 1%);
  top: calc(var(--mxac-light-bulbs-y) * 1%);
  width: 0;
  height: 0;
}

.mxac-root .mxac-light-bulbs-cord {
  position: absolute;
  left: -0.1em;
  top: 0;
  width: 0.2em;
  height: calc(var(--mxac-light-bulbs-drop) * 1em + 0.3em);
  background: linear-gradient(90deg, #0f0c14, #38303c 55%, #120f18);
}

.mxac-root .mxac-light-bulbs-bulb {
  position: absolute;
  left: -2em;
  top: calc(var(--mxac-light-bulbs-drop) * 1em);
  display: block;
  box-sizing: border-box;
  width: 4em;
  height: 7em;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1.4em 1.4em 2em 2em;
  background: none;
  box-shadow: none;
  appearance: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  outline: none;
  touch-action: manipulation;
}

.mxac-root .mxac-light-bulbs-bulb:focus-visible {
  outline: 0.16em solid #fff;
  outline-offset: 0.15em;
  box-shadow: 0 0 0 0.5em rgba(20, 14, 30, 0.75);
}

.mxac-root .mxac-light-bulbs-halo {
  position: absolute;
  left: 50%;
  top: 4.6em;
  width: 15em;
  height: 15em;
  margin: -7.5em 0 0 -7.5em;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--mxac-light-bulbs-hot) 88%, transparent) 0%,
    color-mix(in srgb, var(--mxac-light-bulbs-color) 60%, transparent) 20%,
    color-mix(in srgb, var(--mxac-light-bulbs-color) 22%, transparent) 44%,
    color-mix(in srgb, var(--mxac-light-bulbs-color) 6%, transparent) 72%,
    transparent 100%
  );
  pointer-events: none;
}

.mxac-root .mxac-light-bulbs-art {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.mxac-root .mxac-light-bulbs-switch {
  position: absolute;
  left: 50%;
  bottom: 1.3em;
  display: block;
  box-sizing: border-box;
  width: 4.6em;
  height: 4.6em;
  margin: 0 0 0 -2.3em;
  padding: 0;
  border: 0;
  border-radius: 0.7em;
  appearance: none;
  font: inherit;
  color: inherit;
  background:
    radial-gradient(circle at 0.55em 50%, #5d4520 0 0.14em, transparent 0.17em),
    radial-gradient(circle at calc(100% - 0.55em) 50%, #5d4520 0 0.14em, transparent 0.17em),
    linear-gradient(135deg, #f4d999 0%, #c39a50 34%, #e9c67c 55%, #98702f 100%);
  box-shadow:
    inset 0 0.08em 0 rgba(255, 246, 220, 0.8),
    inset 0 -0.12em 0.1em rgba(70, 42, 8, 0.5),
    0 0.35em 0.9em rgba(8, 4, 20, 0.55),
    0 0.08em 0.16em rgba(8, 4, 20, 0.6);
  filter: brightness(calc(0.52 + var(--mxac-light-bulbs-share) * 0.48));
  cursor: pointer;
  outline: none;
  touch-action: manipulation;
  transition: filter 0.6s ease;
}

.mxac-root .mxac-light-bulbs-switch:focus-visible {
  outline: 0.2em solid #fff;
  outline-offset: 0.2em;
  box-shadow: 0 0 0 0.6em rgba(20, 14, 30, 0.75);
}

.mxac-root .mxac-light-bulbs-slot {
  position: absolute;
  left: 1.2em;
  right: 1.2em;
  top: 0.6em;
  bottom: 0.6em;
  border-radius: 0.34em;
  background: #241a12;
  box-shadow: inset 0 0.12em 0.3em #000;
}

/* A rocker: the pressed half tips away and darkens, the other half catches the light. */
.mxac-root .mxac-light-bulbs-rocker {
  position: absolute;
  inset: 0.14em;
  border-radius: 0.24em;
  background: linear-gradient(#d9d2c6 0%, #f8f3ea 47%, #fffdf8 50%, #e5ddd0 53%, #a79d90 100%);
  box-shadow: 0 0.24em 0.2em -0.05em rgba(0, 0, 0, 0.6);
  transform: translateY(-0.05em);
  transition:
    transform 0.14s ease-out,
    box-shadow 0.14s ease-out;
}

.mxac-root .mxac-light-bulbs-rocker::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(#9d9388 0%, #cfc7ba 47%, #fffdf8 50%, #fbf6ee 53%, #fffaf0 100%);
  opacity: 0;
  transition: opacity 0.14s ease-out;
}

.mxac-root .mxac-light-bulbs-switch[aria-checked="true"] .mxac-light-bulbs-rocker {
  transform: translateY(0.05em);
  box-shadow: 0 -0.16em 0.2em -0.05em rgba(0, 0, 0, 0.55);
}

.mxac-root .mxac-light-bulbs-switch[aria-checked="true"] .mxac-light-bulbs-rocker::after {
  opacity: 1;
}

.mxac-root .mxac-light-bulbs-mark {
  position: absolute;
  z-index: 1;
  left: 50%;
  top: 0.5em;
  width: 0.12em;
  height: 0.55em;
  margin-left: -0.06em;
  border-radius: 0.1em;
  background: #8b8176;
}

.mxac-root .mxac-light-bulbs-mark + .mxac-light-bulbs-mark {
  top: auto;
  bottom: 0.45em;
  width: 0.56em;
  height: 0.56em;
  margin-left: -0.28em;
  border: 0.11em solid #8b8176;
  border-radius: 50%;
  background: none;
}

@container (aspect-ratio < 1) {
  .mxac-root .mxac-light-bulbs {
    font-size: max(6.5px, min(6.6cqw, var(--mxac-light-bulbs-em-y) * 1cqh));
  }

  .mxac-root .mxac-light-bulbs-hang,
  .mxac-root .mxac-light-bulbs-spill {
    --mxac-light-bulbs-x: var(--mxac-light-bulbs-px) !important;
    --mxac-light-bulbs-y: var(--mxac-light-bulbs-py) !important;
    --mxac-light-bulbs-drop: var(--mxac-light-bulbs-pd) !important;
  }

  .mxac-root .mxac-light-bulbs-cable-landscape {
    display: none;
  }

  .mxac-root .mxac-light-bulbs-cable-portrait {
    display: block;
  }
}
`,
};
