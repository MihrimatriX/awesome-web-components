const P = "mxac-drag-drop-slots";

export const dragDropSlotsStyles = {
  id: "drag-drop-slots",
  css: `
.mxac-root .${P} {
  /* A cell is as big as the box allows; the row turns into a column in tall boxes. */
  --${P}-gap: 0.17;
  --${P}-edge: 0.2;
  --${P}-long: calc(var(--${P}-count) + (var(--${P}-count) - 1) * var(--${P}-gap) + 2 * var(--${P}-edge));
  --${P}-cell: min((100cqw - clamp(16px, 9cqw, 90px)) / var(--${P}-long), 44cqh, 128px);
  --${P}-pitch: calc(var(--${P}-cell) * (1 + var(--${P}-gap)));
  --${P}-across: 1;
  --${P}-down: 0;
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(75% 90% at 50% 46%, color-mix(in oklab, var(--${P}-background), var(--${P}-color) 15%), transparent 75%),
    radial-gradient(130% 120% at 50% 50%, transparent 45%, rgba(0, 0, 0, 0.5)),
    var(--${P}-background);
  direction: ltr;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

@container (max-aspect-ratio: 4/5) {
  .mxac-root .${P} {
    --${P}-cell: min((100cqh - clamp(20px, 10cqh, 90px)) / var(--${P}-long), 44cqw, 128px);
    --${P}-across: 0;
    --${P}-down: 1;
  }
}

.mxac-root .${P}-tray {
  position: relative;
  padding: calc(var(--${P}-cell) * var(--${P}-edge));
  border-radius: calc(var(--${P}-cell) * 0.4);
  background: linear-gradient(rgba(0, 0, 0, 0.34), rgba(0, 0, 0, 0.16));
  box-shadow:
    inset 0 calc(var(--${P}-cell) * 0.03) calc(var(--${P}-cell) * 0.14) rgba(0, 0, 0, 0.55),
    inset 0 0 0 1px rgba(0, 0, 0, 0.3),
    0 1px 0 rgba(255, 255, 255, 0.1);
}

.mxac-root .${P}-track {
  position: relative;
  width: calc(var(--${P}-cell) + (var(--${P}-count) - 1) * var(--${P}-pitch) * var(--${P}-across));
  height: calc(var(--${P}-cell) + (var(--${P}-count) - 1) * var(--${P}-pitch) * var(--${P}-down));
}

/* Slots and blocks use the same formula, so a block at rest needs no measuring. */
.mxac-root .${P}-slot,
.mxac-root .${P}-place {
  position: absolute;
  top: 0;
  left: 0;
  width: var(--${P}-cell);
  height: var(--${P}-cell);
  transform: translate(
    calc(var(--${P}-at) * var(--${P}-pitch) * var(--${P}-across)),
    calc(var(--${P}-at) * var(--${P}-pitch) * var(--${P}-down))
  );
}

.mxac-root .${P}-slot {
  border-radius: calc(var(--${P}-cell) * 0.24);
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.055), rgba(255, 255, 255, 0.015));
  box-shadow:
    inset 0 0 0 max(1.5px, calc(var(--${P}-cell) * 0.022)) color-mix(in oklab, var(--${P}-background), #fff 21%),
    inset 0 calc(var(--${P}-cell) * 0.05) calc(var(--${P}-cell) * 0.16) rgba(0, 0, 0, 0.35);
}

/* A socket in the middle shows that something belongs here. */
.mxac-root .${P}-slot::before {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 9%;
  height: 9%;
  border-radius: 50%;
  background: color-mix(in oklab, var(--${P}-background), #fff 26%);
  content: "";
  transform: translate(-50%, -50%);
}

/* The light of a block that is about to land. */
.mxac-root .${P}-slot::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--${P}-light), transparent 92%), color-mix(in srgb, var(--${P}-light), transparent 72%) 135%);
  box-shadow:
    inset 0 0 0 max(2px, calc(var(--${P}-cell) * 0.03)) var(--${P}-light),
    inset 0 0 calc(var(--${P}-cell) * 0.24) color-mix(in srgb, var(--${P}-light), transparent 45%),
    0 0 calc(var(--${P}-cell) * 0.3) color-mix(in srgb, var(--${P}-light), transparent 45%);
  content: "";
  opacity: 0;
  transform: scale(0.94);
  transition: opacity 200ms, transform 320ms cubic-bezier(0.3, 1.7, 0.5, 1);
}

.mxac-root .${P}-slot[data-target="true"]::after {
  opacity: 1;
  transform: scale(1.05);
}

.mxac-root .${P}-ring {
  position: absolute;
  inset: 0;
  border: max(2px, calc(var(--${P}-cell) * 0.03)) solid var(--${P}-light);
  border-radius: inherit;
  opacity: 0;
  animation: mxac-drag-drop-slots-ring 620ms 90ms cubic-bezier(0.15, 0.7, 0.3, 1) backwards;
}

@keyframes mxac-drag-drop-slots-ring {
  0% { opacity: 0; transform: scale(0.96); }
  12% { opacity: 0.9; }
  100% { opacity: 0; transform: scale(1.34); }
}

.mxac-root .${P}-place {
  pointer-events: none;
}

/* Only this element is moved by the script. */
.mxac-root .${P}-block {
  position: absolute;
  inset: 0;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: calc(var(--${P}-cell) * 0.24);
  background: none;
  color: color-mix(in oklab, var(--${P}-light), #02110a 78%);
  cursor: grab;
  font: 400 calc(var(--${P}-cell) * 0.42) / 1 system-ui, sans-serif;
  appearance: none;
  outline: none;
  pointer-events: auto;
  /* A swipe across the row still scrolls the page; one along it drags. */
  touch-action: pan-y pinch-zoom;
}

@container (max-aspect-ratio: 4/5) {
  .mxac-root .${P}-block { touch-action: pan-x pinch-zoom; }
}

.mxac-root .${P}-block[data-lifted="true"] {
  cursor: grabbing;
}

/* Wide, soft light. It travels with the block and brightens the slots it passes. */
.mxac-root .${P}-halo {
  position: absolute;
  inset: -62%;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--${P}-light), transparent 42%) 30%,
    color-mix(in srgb, var(--${P}-light), transparent 74%) 56%,
    color-mix(in srgb, var(--${P}-light), transparent 93%) 80%,
    transparent
  );
  mix-blend-mode: screen;
  opacity: 0.66;
  pointer-events: none;
  transition: opacity 260ms, transform 380ms cubic-bezier(0.3, 1.5, 0.5, 1);
  animation: mxac-drag-drop-slots-breathe 3.4s calc(var(--${P}-order) * -1.1s) ease-in-out infinite alternate;
}

@keyframes mxac-drag-drop-slots-breathe {
  from { scale: 0.93; }
  to { scale: 1.05; }
}

.mxac-root .${P}-block[data-lifted="true"] .${P}-halo {
  opacity: 1;
  transform: scale(1.16);
}

.mxac-root .${P}-body {
  position: absolute;
  inset: 11%;
  display: grid;
  border-radius: calc(var(--${P}-cell) * 0.19);
  background:
    radial-gradient(90% 75% at 50% 18%, rgba(255, 255, 255, 0.62), transparent 70%),
    radial-gradient(85% 85% at 50% 50%, color-mix(in oklab, var(--${P}-light), #fff 34%), var(--${P}-light) 76%);
  box-shadow:
    inset 0 0 0 max(1px, calc(var(--${P}-cell) * 0.014)) color-mix(in oklab, var(--${P}-light), #fff 46%),
    inset 0 calc(var(--${P}-cell) * -0.05) calc(var(--${P}-cell) * 0.1) color-mix(in oklab, var(--${P}-light), #000 24%),
    0 0 calc(var(--${P}-cell) * 0.16) var(--${P}-light);
  place-items: center;
  transition: transform 300ms cubic-bezier(0.3, 1.6, 0.5, 1), opacity 200ms, filter 200ms;
}

.mxac-root .${P}-body svg {
  display: block;
}

.mxac-root .${P}-block:hover .${P}-body {
  filter: brightness(1.08);
  transform: scale(1.03);
}

.mxac-root .${P}-block[data-lifted="true"] .${P}-body {
  filter: brightness(1.1);
  transform: scale(1.1);
}

/* This one will have to make room. */
.mxac-root .${P}-block[data-yields="true"] .${P}-body {
  opacity: 0.62;
  transform: scale(0.8);
}

.mxac-root .${P}-block[data-yields="true"] .${P}-halo {
  opacity: 0.35;
}

.mxac-root .${P}-block:focus-visible .${P}-body {
  outline: max(2px, calc(var(--${P}-cell) * 0.03)) solid #fff;
  outline-offset: max(2px, calc(var(--${P}-cell) * 0.035));
}

.mxac-root .${P}-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
`,
};
