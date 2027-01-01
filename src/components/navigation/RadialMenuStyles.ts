export const radialMenuStyles = {
  id: "radial-menu",
  css: `
.mxac-root .mxac-radial-menu {
  /* d: width of the dial. The names stand outside it, so it leaves them room. */
  --mxac-radial-menu-d: min(80cqh, 79cqw, 480px);
  --mxac-radial-menu-size: calc(var(--mxac-radial-menu-d) * var(--mxac-radial-menu-ratio));
  --mxac-radial-menu-ink: #2a1426;
  --mxac-radial-menu-fly: cubic-bezier(0.2, 1, 0.32, 1);
  --mxac-radial-menu-spring: cubic-bezier(0.3, 1.5, 0.5, 1);
  --mxac-radial-menu-home: cubic-bezier(0.6, 0, 0.5, 1);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(52cqmax 44cqmax at 14% 4%, rgba(255, 255, 255, 0.75), transparent 72%),
    radial-gradient(50cqmax 46cqmax at 92% 100%, rgba(255, 120, 110, 0.5), transparent 72%),
    radial-gradient(46cqmax 40cqmax at 4% 104%, rgba(255, 196, 92, 0.55), transparent 72%),
    var(--mxac-radial-menu-bg);
  color: var(--mxac-radial-menu-ink);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: var(--mxac-radial-menu-d);
  line-height: 0;
  -webkit-tap-highlight-color: transparent;
}

/* ---- Ripples on the backdrop ---- */
.mxac-root .mxac-radial-menu-ripple {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(1em * var(--mxac-radial-menu-k));
  height: calc(1em * var(--mxac-radial-menu-k));
  margin: calc(-0.5em * var(--mxac-radial-menu-k)) 0 0 calc(-0.5em * var(--mxac-radial-menu-k));
  border: 1.5px solid rgba(255, 255, 255, 0.75);
  border-radius: 50%;
  scale: 0.5;
  transition: scale 0.9s var(--mxac-radial-menu-fly);
  transition-delay: calc((var(--mxac-radial-menu-k) - 1) * 0.1s);
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-ripple { scale: 1; }

/* ---- The dial ---- */
.mxac-root .mxac-radial-menu-dial {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
}
.mxac-root .mxac-radial-menu-plate,
.mxac-root .mxac-radial-menu-beam {
  position: absolute;
  top: -0.5em;
  left: -0.5em;
  width: 1em;
  height: 1em;
  border-radius: 50%;
}
.mxac-root .mxac-radial-menu-plate {
  border: 0.235em solid #fff;
  box-shadow:
    0 0.05em 0.16em -0.03em rgba(140, 40, 40, 0.38),
    0 0.01em 0.03em rgba(140, 40, 40, 0.12),
    inset 0 0.012em 0.05em rgba(140, 40, 40, 0.2);
  opacity: 0;
  scale: 0.3;
  transition:
    scale 0.45s var(--mxac-radial-menu-home) 0.14s,
    opacity 0.2s ease 0.36s;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-plate {
  opacity: 1;
  scale: 1;
  transition:
    scale 0.75s cubic-bezier(0.25, 1.25, 0.4, 1),
    opacity 0.2s ease;
}
/* A wedge of light in the ring that swings to the lit item. */
.mxac-root .mxac-radial-menu-beam {
  background: conic-gradient(
    from -46deg,
    transparent,
    var(--mxac-radial-menu-lit) 44deg 48deg,
    transparent 92deg
  );
  -webkit-mask: radial-gradient(circle closest-side, transparent 53.4%, #000 54.4% 98.8%, transparent 99.6%);
  mask: radial-gradient(circle closest-side, transparent 53.4%, #000 54.4% 98.8%, transparent 99.6%);
  opacity: 0;
  rotate: calc(var(--mxac-radial-menu-turn) * 1deg);
  transition:
    rotate 0.55s var(--mxac-radial-menu-fly),
    opacity 0.3s ease;
}
.mxac-root .mxac-radial-menu[data-lit="true"] .mxac-radial-menu-beam { opacity: 0.36; }

/*
 * Turn, move out, turn back: as one transform list each step is interpolated by itself, which
 * gives a spiral with an upright icon for the price of a single transition. Ghosts are bare
 * copies that start a little later, which reads as a comet tail; they come to rest under the disc.
 */
.mxac-root .mxac-radial-menu-arm {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
}
.mxac-root .mxac-radial-menu-arm[data-lit] { z-index: 2; }
.mxac-root .mxac-radial-menu-item,
.mxac-root .mxac-radial-menu-ghost {
  position: absolute;
  top: calc(var(--mxac-radial-menu-size) / -2);
  left: calc(var(--mxac-radial-menu-size) / -2);
  display: block;
  width: var(--mxac-radial-menu-size);
  height: var(--mxac-radial-menu-size);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  transform:
    rotate(var(--mxac-radial-menu-shut))
    translateY(0em)
    rotate(calc(var(--mxac-radial-menu-shut) * -1))
    scale(0.35);
  transition: transform 0.5s var(--mxac-radial-menu-home);
  transition-delay: calc(var(--mxac-radial-menu-back) * 0.018s);
}
.mxac-root .mxac-radial-menu-item {
  appearance: none;
  background: none;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  outline: none;
  text-decoration: none;
  touch-action: manipulation;
}
/* Bridges the gap to the neighbours, so the light does not flicker between two items. */
.mxac-root .mxac-radial-menu-item::before {
  content: "";
  position: absolute;
  inset: -12%;
  border-radius: 50%;
}
.mxac-root .mxac-radial-menu-ghost {
  background: var(--mxac-radial-menu-color);
  opacity: calc(0.6 - var(--mxac-radial-menu-lag) * 0.15);
  transition:
    transform 0.5s var(--mxac-radial-menu-home),
    opacity 0s 0.5s;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-item,
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-ghost {
  transform:
    rotate(var(--mxac-radial-menu-angle))
    translateY(-0.3825em)
    rotate(calc(var(--mxac-radial-menu-angle) * -1))
    scale(var(--mxac-radial-menu-end, 1));
  transition-duration: 0.95s, 0.3s;
  transition-timing-function: cubic-bezier(0.22, 1.1, 0.34, 1), ease;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-ghost {
  --mxac-radial-menu-end: calc(0.8 - var(--mxac-radial-menu-lag) * 0.14);
  opacity: 0;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-item {
  transition-delay: calc(var(--mxac-radial-menu-i) * 0.05s + var(--mxac-radial-menu-lag) * 0.045s);
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-ghost {
  --mxac-radial-menu-wait: calc(var(--mxac-radial-menu-i) * 0.05s + var(--mxac-radial-menu-lag) * 0.045s);
  transition-delay:
    var(--mxac-radial-menu-wait),
    calc(0.35s + var(--mxac-radial-menu-i) * 0.05s);
}

.mxac-root .mxac-radial-menu-disc {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  background: transparent;
  border-radius: 50%;
  color: var(--mxac-radial-menu-color);
  font-size: calc(var(--mxac-radial-menu-size) * 0.63);
  line-height: 0;
  transition:
    background-color 0.25s ease,
    color 0.25s ease,
    box-shadow 0.35s ease,
    scale 0.45s var(--mxac-radial-menu-spring);
}
/* A plain coloured dot while flying; the colour drains once it has landed on the ring. */
.mxac-root .mxac-radial-menu-disc::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--mxac-radial-menu-color);
  border-radius: 50%;
  transition: opacity 0.15s ease;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-disc::before {
  opacity: 0;
  transition: opacity 0.35s ease calc(0.42s + var(--mxac-radial-menu-i) * 0.05s);
}
.mxac-root .mxac-radial-menu-disc > * {
  position: relative;
  display: block;
  opacity: 0;
  transition: opacity 0.15s ease;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-disc > * {
  opacity: 1;
  transition: opacity 0.3s ease calc(0.45s + var(--mxac-radial-menu-i) * 0.05s);
}
.mxac-root .mxac-radial-menu[data-open="true"] [data-lit] .mxac-radial-menu-disc {
  background-color: var(--mxac-radial-menu-color);
  box-shadow:
    0 0 0 calc(var(--mxac-radial-menu-size) * 0.07) #fff,
    0 0 calc(var(--mxac-radial-menu-size) * 0.5) calc(var(--mxac-radial-menu-size) * 0.16) var(--mxac-radial-menu-color),
    0 0 calc(var(--mxac-radial-menu-size) * 1.3) calc(var(--mxac-radial-menu-size) * 0.1) var(--mxac-radial-menu-color);
  color: #fff;
  scale: 1.16;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-item:active .mxac-radial-menu-disc { scale: 1; }
.mxac-root .mxac-radial-menu-item:focus-visible .mxac-radial-menu-disc {
  outline: max(2px, 0.008em) solid var(--mxac-radial-menu-ink);
  outline-offset: calc(var(--mxac-radial-menu-size) * 0.09);
}

/* ---- Names around the rim, in hundredths of the dial ---- */
.mxac-root .mxac-radial-menu-names {
  position: absolute;
  top: -0.5em;
  left: -0.5em;
  width: 1em;
  height: 1em;
  overflow: visible;
  pointer-events: none;
}
.mxac-root .mxac-radial-menu-names path { fill: none; stroke: none; }
.mxac-root .mxac-radial-menu-names text {
  fill: var(--mxac-radial-menu-ink);
  font-family: inherit;
  font-size: 6.4px;
  font-weight: 750;
  letter-spacing: 0.35px;
  opacity: 0;
  text-anchor: middle;
  transition: opacity 0.16s ease;
}
.mxac-root .mxac-radial-menu-names g {
  rotate: calc(var(--mxac-radial-menu-at) * 1deg - 14deg);
  transition: rotate 0.5s var(--mxac-radial-menu-fly);
}
.mxac-root .mxac-radial-menu-names g[data-lit] { rotate: calc(var(--mxac-radial-menu-at) * 1deg); }
.mxac-root .mxac-radial-menu-names g[data-lit] text { opacity: 1; transition-duration: 0.3s; }
@container (height < 250px) or (width < 250px) {
  .mxac-root .mxac-radial-menu { --mxac-radial-menu-d: min(77cqh, 77cqw); }
  .mxac-root .mxac-radial-menu-names text { font-size: 9px; }
}

/* ---- The button in the middle ---- */
.mxac-root .mxac-radial-menu-hub {
  position: absolute;
  top: calc(50% - 0.135em);
  left: calc(50% - 0.135em);
  z-index: 3;
  display: grid;
  width: 0.27em;
  height: 0.27em;
  margin: 0;
  padding: 0;
  place-items: center;
  appearance: none;
  background:
    radial-gradient(circle at 32% 20%, rgba(255, 255, 255, 0.26), transparent 62%),
    var(--mxac-radial-menu-hub);
  border: 0;
  border-radius: 50%;
  box-shadow:
    0 0.03em 0.08em -0.02em rgba(60, 10, 40, 0.6),
    inset 0 -0.006em 0.02em rgba(0, 0, 0, 0.35);
  color: #fff;
  cursor: pointer;
  font: inherit;
  line-height: 0;
  outline: none;
  scale: 1.35;
  touch-action: manipulation;
  transition:
    scale 0.5s var(--mxac-radial-menu-spring),
    background-color 0.3s ease;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-hub { scale: 1; }
.mxac-root .mxac-radial-menu-hub:hover { scale: 1.44; }
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-hub:hover { scale: 1.07; }
.mxac-root .mxac-radial-menu .mxac-radial-menu-hub:active { scale: 0.96; }
.mxac-root .mxac-radial-menu-hub:focus-visible {
  outline: max(2px, 0.008em) solid var(--mxac-radial-menu-ink);
  outline-offset: 0.014em;
}
.mxac-root .mxac-radial-menu-pulse {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-shadow: 0 0 0 0.008em var(--mxac-radial-menu-hub);
  opacity: 0;
  pointer-events: none;
}
.mxac-root .mxac-radial-menu[data-open="false"] .mxac-radial-menu-pulse {
  animation: mxac-radial-menu-pulse 2.6s cubic-bezier(0.2, 0.6, 0.4, 1) infinite;
}
@keyframes mxac-radial-menu-pulse {
  0% { opacity: 0.45; scale: 1; }
  75%, 100% { opacity: 0; scale: 1.7; }
}
.mxac-root .mxac-radial-menu-sign {
  grid-area: 1 / 1;
  display: block;
  font-size: 0.15em;
  transition:
    rotate 0.6s var(--mxac-radial-menu-spring),
    scale 0.4s var(--mxac-radial-menu-spring),
    opacity 0.2s ease;
}
.mxac-root .mxac-radial-menu[data-open="true"] .mxac-radial-menu-sign { rotate: 225deg; }
.mxac-root .mxac-radial-menu-chosen { font-size: 0.125em; opacity: 0; scale: 0.3; }
.mxac-root .mxac-radial-menu .mxac-radial-menu-chosen { rotate: 0deg; }
.mxac-root .mxac-radial-menu[data-chosen] .mxac-radial-menu-sign { opacity: 0; scale: 0.3; }
.mxac-root .mxac-radial-menu[data-chosen] .mxac-radial-menu-chosen { opacity: 1; scale: 1; }
`,
};
