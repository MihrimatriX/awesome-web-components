export const nineDotsMenuStyles = {
  id: "nine-dots-menu",
  css: `
.mxac-root .mxac-nine-dots-menu {
  /* c: side of a tile. The open grid is 3.4 tiles wide. */
  --mxac-nine-dots-menu-c: min(24.6cqh, 25.6cqw, 148px);
  --mxac-nine-dots-menu-pitch: 1.19em;
  --mxac-nine-dots-menu-dot: 0.2;
  --mxac-nine-dots-menu-spring: cubic-bezier(0.28, 1.4, 0.45, 1);
  --mxac-nine-dots-menu-home: cubic-bezier(0.6, 0, 0.35, 1);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(56cqmax 46cqmax at 50% 46%, rgba(132, 110, 255, 0.2), transparent 72%),
    var(--mxac-nine-dots-menu-bg);
  color: #fff;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: var(--mxac-nine-dots-menu-c);
  line-height: 1;
  perspective: 7em;
  -webkit-tap-highlight-color: transparent;
}
/* A faint lattice: the nine dots carried on to the edges of the box. */
.mxac-root .mxac-nine-dots-menu-lattice {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.3) 0.014em, transparent 0.022em) 50% 50% / 0.34em 0.34em;
  -webkit-mask: radial-gradient(46cqmax 60cqmin at 50% 50%, #000, transparent);
  mask: radial-gradient(46cqmax 60cqmin at 50% 50%, #000, transparent);
  opacity: 0.5;
}
/* Light of the lit tile on the backdrop. */
.mxac-root .mxac-nine-dots-menu-spill {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 5.4em;
  height: 5.4em;
  margin: -2.7em 0 0 -2.7em;
  opacity: 0;
  pointer-events: none;
  translate:
    calc(var(--mxac-nine-dots-menu-spill-x) * var(--mxac-nine-dots-menu-pitch))
    calc(var(--mxac-nine-dots-menu-spill-y) * var(--mxac-nine-dots-menu-pitch));
  transition:
    translate 0.6s cubic-bezier(0.2, 1, 0.3, 1),
    opacity 0.4s ease;
}
.mxac-root .mxac-nine-dots-menu-spill::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(closest-side, var(--mxac-nine-dots-menu-lit), transparent);
  border-radius: 50%;
  opacity: 0.34;
}
.mxac-root .mxac-nine-dots-menu[data-lit="true"] .mxac-nine-dots-menu-spill { opacity: 1; }

/* ---- The grid leans towards the lit tile ---- */
.mxac-root .mxac-nine-dots-menu-grid {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  transform:
    rotateX(calc(var(--mxac-nine-dots-menu-lit-y) * -8deg))
    rotateY(calc(var(--mxac-nine-dots-menu-lit-x) * 8deg));
  transform-style: preserve-3d;
  transition: transform 0.7s cubic-bezier(0.2, 1, 0.3, 1);
}
.mxac-root .mxac-nine-dots-menu-items {
  position: absolute;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
}

/* ---- The plate under the dots ---- */
.mxac-root .mxac-nine-dots-menu-plate {
  position: absolute;
  top: -0.85em;
  left: -0.85em;
  width: 1.7em;
  height: 1.7em;
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.05));
  border-radius: 0.42em;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.14),
    inset 0 0.02em 0.03em rgba(255, 255, 255, 0.16),
    0 0.16em 0.4em -0.1em rgba(0, 0, 0, 0.6);
  transition:
    scale 0.45s var(--mxac-nine-dots-menu-home),
    opacity 0.3s ease 0.2s;
}
.mxac-root .mxac-nine-dots-menu[data-open="false"]:has(.mxac-nine-dots-menu-trigger:hover) .mxac-nine-dots-menu-plate { scale: 1.07; }
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-plate {
  opacity: 0;
  scale: 2.2;
  transition:
    scale 0.6s cubic-bezier(0.2, 0.9, 0.3, 1),
    opacity 0.3s ease;
}

/*
 * A dot is its own tile, scaled down, fully round and filled with its colour. Opening moves
 * it out, scales it up and lets the fill drain until only the outline is left.
 */
.mxac-root .mxac-nine-dots-menu-tile {
  position: absolute;
  top: -0.5em;
  left: -0.5em;
  display: block;
  width: 1em;
  height: 1em;
  min-width: 0;
  margin: 0;
  padding: 0;
  appearance: none;
  background: none;
  border: 0;
  border-radius: 50%;
  box-shadow: none;
  color: var(--mxac-nine-dots-menu-color);
  cursor: pointer;
  font: inherit;
  outline: none;
  rotate: -120deg;
  scale: var(--mxac-nine-dots-menu-dot);
  text-decoration: none;
  touch-action: manipulation;
  translate:
    calc(var(--mxac-nine-dots-menu-x) * 0.44em)
    calc(var(--mxac-nine-dots-menu-y) * 0.44em);
  transition:
    translate 0.5s var(--mxac-nine-dots-menu-home),
    scale 0.45s var(--mxac-nine-dots-menu-home),
    rotate 0.5s var(--mxac-nine-dots-menu-home),
    border-radius 0.35s ease 0.1s;
  transition-delay: calc((2 - var(--mxac-nine-dots-menu-ring)) * 0.04s);
}
.mxac-root .mxac-nine-dots-menu[data-open="false"]:has(.mxac-nine-dots-menu-trigger:hover) .mxac-nine-dots-menu-tile {
  translate:
    calc(var(--mxac-nine-dots-menu-x) * 0.5em)
    calc(var(--mxac-nine-dots-menu-y) * 0.5em);
  transition: translate 0.45s var(--mxac-nine-dots-menu-spring) calc(var(--mxac-nine-dots-menu-i) * 0.012s);
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-tile {
  border-radius: 0.24em;
  rotate: 0deg;
  scale: 1;
  translate:
    calc(var(--mxac-nine-dots-menu-x) * var(--mxac-nine-dots-menu-pitch))
    calc(var(--mxac-nine-dots-menu-y) * var(--mxac-nine-dots-menu-pitch));
  transition:
    translate 0.75s var(--mxac-nine-dots-menu-spring),
    scale 0.7s var(--mxac-nine-dots-menu-spring),
    rotate 0.8s cubic-bezier(0.2, 1, 0.3, 1),
    border-radius 0.5s ease;
  transition-delay: calc(var(--mxac-nine-dots-menu-ring) * 0.07s + var(--mxac-nine-dots-menu-i) * 0.018s);
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-tile[data-lit] {
  translate:
    calc(var(--mxac-nine-dots-menu-x) * var(--mxac-nine-dots-menu-pitch))
    calc(var(--mxac-nine-dots-menu-y) * var(--mxac-nine-dots-menu-pitch))
    0.42em;
  transition: translate 0.45s var(--mxac-nine-dots-menu-spring);
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-tile:active { scale: 0.93; transition-delay: 0s; transition-duration: 0.12s; }
/* A dot without an item moves out with the others and stays a small dim dot. */
.mxac-root .mxac-nine-dots-menu[data-open] .mxac-nine-dots-menu-spare {
  cursor: default;
  pointer-events: none;
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-spare {
  border-radius: 50%;
  scale: 0.09;
}

/* Neon outline over a dark pane */
.mxac-root .mxac-nine-dots-menu-pane,
.mxac-root .mxac-nine-dots-menu-fill,
.mxac-root .mxac-nine-dots-menu-halo {
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
.mxac-root .mxac-nine-dots-menu-pane {
  background:
    linear-gradient(160deg, rgba(255, 255, 255, 0.07), transparent 55%),
    rgba(8, 5, 22, 0.55);
  box-shadow:
    inset 0 0 0 max(1.5px, 0.018em) var(--mxac-nine-dots-menu-color),
    inset 0 0 0.2em -0.05em var(--mxac-nine-dots-menu-color),
    0 0 0.16em -0.04em var(--mxac-nine-dots-menu-color);
  opacity: 0;
  transition: opacity 0.25s ease;
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-pane { opacity: 1; }
.mxac-root .mxac-nine-dots-menu-halo {
  box-shadow: 0 0 0.5em 0.06em var(--mxac-nine-dots-menu-color);
  opacity: 0;
  transition: opacity 0.35s ease;
}
.mxac-root .mxac-nine-dots-menu-fill {
  background:
    linear-gradient(160deg, rgba(255, 255, 255, 0.4), transparent 60%),
    var(--mxac-nine-dots-menu-color);
  transition:
    opacity 0.14s ease,
    background-color 0.35s ease calc(var(--mxac-nine-dots-menu-i) * 0.03s);
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-fill {
  opacity: 0;
  transition: opacity 0.4s ease;
}
/* The fill drains late while opening, but follows the pointer at once afterwards. */
.mxac-root .mxac-nine-dots-menu[data-open="true"][data-lit="false"] .mxac-nine-dots-menu-fill {
  transition-delay: calc(0.14s + var(--mxac-nine-dots-menu-ring) * 0.07s);
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] [data-lit] .mxac-nine-dots-menu-fill { opacity: 1; transition-duration: 0.16s; }
.mxac-root .mxac-nine-dots-menu[data-open="true"][data-lit] .mxac-nine-dots-menu-spare .mxac-nine-dots-menu-fill { opacity: 0.45; }
.mxac-root .mxac-nine-dots-menu[data-open="true"] [data-lit] .mxac-nine-dots-menu-halo { opacity: 0.85; }
.mxac-root .mxac-nine-dots-menu[data-chosen] .mxac-nine-dots-menu-fill { background-color: var(--mxac-nine-dots-menu-chosen); }

.mxac-root .mxac-nine-dots-menu-face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: inherit;
  opacity: 0;
  transition: opacity 0.12s ease;
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] .mxac-nine-dots-menu-face {
  opacity: 1;
  transition:
    color 0.2s ease,
    opacity 0.35s ease calc(0.2s + var(--mxac-nine-dots-menu-ring) * 0.07s);
}
.mxac-root .mxac-nine-dots-menu[data-open="true"] [data-lit] .mxac-nine-dots-menu-face { color: #120a26; }
.mxac-root .mxac-nine-dots-menu-icon {
  display: block;
  font-size: 0.4em;
  line-height: 0;
  transition: translate 0.4s var(--mxac-nine-dots-menu-spring);
}
.mxac-root .mxac-nine-dots-menu-label {
  position: absolute;
  right: 0;
  bottom: 0.155em;
  left: 0;
  font-size: max(11px, 0.122em);
  font-weight: 700;
  line-height: 1.2;
  opacity: 0;
  overflow: hidden;
  padding: 0 0.3em;
  text-align: center;
  text-overflow: ellipsis;
  translate: 0 0.6em;
  transition:
    opacity 0.2s ease,
    translate 0.4s var(--mxac-nine-dots-menu-spring);
  white-space: nowrap;
}
.mxac-root .mxac-nine-dots-menu [data-lit] .mxac-nine-dots-menu-label { opacity: 1; translate: 0 0; }
.mxac-root .mxac-nine-dots-menu [data-lit] .mxac-nine-dots-menu-icon { translate: 0 -0.22em; }
.mxac-root .mxac-nine-dots-menu [data-lit] .mxac-nine-dots-menu-icon:only-child { translate: 0 0; }
@container (height < 245px) or (width < 235px) {
  .mxac-root .mxac-nine-dots-menu-label { display: none; }
  .mxac-root .mxac-nine-dots-menu [data-lit] .mxac-nine-dots-menu-icon { translate: 0 0; }
}
.mxac-root .mxac-nine-dots-menu-tile:focus-visible .mxac-nine-dots-menu-halo {
  opacity: 1;
  outline: max(2px, 0.022em) solid #fff;
  outline-offset: 0.045em;
}

/* ---- Centre: opens from anywhere on the plate, closes from its own tile ---- */
.mxac-root .mxac-nine-dots-menu[data-open="false"] .mxac-nine-dots-menu-trigger::after {
  content: "";
  position: absolute;
  inset: -3.75em;
  border-radius: 2.1em;
  rotate: 120deg;
}
.mxac-root .mxac-nine-dots-menu[data-open="false"] .mxac-nine-dots-menu-trigger:focus-visible::after {
  outline: max(9px, 0.09em) solid #fff;
  outline-offset: 0.2em;
}
.mxac-root .mxac-nine-dots-menu[data-open="false"] .mxac-nine-dots-menu-trigger .mxac-nine-dots-menu-halo {
  opacity: 0;
  outline: none;
}
`,
};
