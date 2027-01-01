import type { ComponentStyles } from "../core/EffectRoot";

export const magicLineStyles: ComponentStyles = {
  id: "magic-line-images",
  css: `
.mxac-root .mxac-magic-line-images {
  position: relative;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(90% 120% at 50% 0%, color-mix(in srgb, var(--mxac-magic-line-images-paper), #fff 14%), transparent 70%),
    color-mix(in srgb, var(--mxac-magic-line-images-paper), var(--mxac-magic-line-images-ink) 11%);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(9px, min(3.2cqw, 6cqh), 26px);
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-magic-line-images-defs {
  position: absolute;
  width: 0;
  height: 0;
}

.mxac-root .mxac-magic-line-images-flood {
  flood-color: var(--mxac-magic-line-images-ink);
}

.mxac-root .mxac-magic-line-images-list {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(6.5em, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 1em;
  height: 100%;
  max-width: 62em;
  margin: 0 auto;
  padding: 1.3em 1.4em;
  overflow: auto;
  scroll-padding: 1.3em 1.4em;
  scrollbar-width: thin;
  list-style: none;
}

.mxac-root .mxac-magic-line-images-item {
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mxac-root .mxac-magic-line-images-item::marker {
  content: "";
}

.mxac-root .mxac-magic-line-images-tile {
  --mxac-magic-line-images-x: 0;
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0.3em;
  appearance: none;
  background: none;
  box-shadow: none;
  outline: 0 solid transparent;
  container-type: size;
  font: inherit;
  letter-spacing: 0;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  color: inherit;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
}

/*
 * The colour is uncovered by moving its box while the picture inside moves the other way.
 * Only transforms change, so the sweep runs on the compositor and never redraws the filter.
 */
.mxac-root .mxac-magic-line-images-color,
.mxac-root .mxac-magic-line-images-still,
.mxac-root .mxac-magic-line-images-beam {
  transition: transform var(--mxac-magic-line-images-duration) cubic-bezier(0.5, 0.08, 0.2, 1);
}

.mxac-root [data-jump] :is(.mxac-magic-line-images-color, .mxac-magic-line-images-still, .mxac-magic-line-images-beam) {
  transition: none;
}

.mxac-root .mxac-magic-line-images-tile:focus-visible {
  outline: max(2px, 0.12em) solid var(--mxac-magic-line-images-line);
  outline-offset: max(2px, 0.16em);
}

.mxac-root .mxac-magic-line-images-plate {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  border-radius: inherit;
  background: var(--mxac-magic-line-images-paper);
  box-shadow:
    0 0.05em 0.12em rgba(18, 16, 26, 0.3),
    0 0.7em 1.4em -0.7em rgba(18, 16, 26, 0.55);
}

.mxac-root .mxac-magic-line-images-layer,
.mxac-root .mxac-magic-line-images-drawing {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
}

.mxac-root .mxac-magic-line-images-tile img {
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
}

.mxac-root .mxac-magic-line-images-layer {
  z-index: 0;
}

/*
 * The filter on this box reads its colour channels as data: red is the brightness of the
 * picture, green and blue are the two directions of pen strokes.
 */
.mxac-root .mxac-magic-line-images-drawing {
  isolation: isolate;
  background: #fff;
}

.mxac-root .mxac-magic-line-images-drawing img {
  filter: grayscale(1);
}

.mxac-root .mxac-magic-line-images-drawing::before,
.mxac-root .mxac-magic-line-images-drawing::after {
  content: "";
  position: absolute;
  inset: 0;
}

.mxac-root .mxac-magic-line-images-drawing::before {
  background: #f00;
  mix-blend-mode: multiply;
}

.mxac-root .mxac-magic-line-images-drawing::after {
  --mxac-magic-line-images-gap: calc(clamp(3.2px, 0.17em, 4.6px) * var(--mxac-magic-line-images-hatch));
  background:
    repeating-linear-gradient(
      -38deg,
      #0f0 0,
      #000 calc(var(--mxac-magic-line-images-gap) / 2),
      #0f0 var(--mxac-magic-line-images-gap)
    ),
    repeating-linear-gradient(
      44deg,
      #00f 0,
      #000 calc(var(--mxac-magic-line-images-gap) / 2),
      #00f var(--mxac-magic-line-images-gap)
    );
  background-blend-mode: screen;
  mix-blend-mode: screen;
}

/* Pictures that cannot be loaded: even hatching on one side of the line, one tint on the other. */
.mxac-root [data-broken] img {
  opacity: 0;
}

.mxac-root [data-broken] .mxac-magic-line-images-drawing {
  background: linear-gradient(160deg, #777, #000);
}

.mxac-root [data-broken] .mxac-magic-line-images-color {
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--mxac-magic-line-images-line), var(--mxac-magic-line-images-paper) 45%),
    color-mix(in srgb, var(--mxac-magic-line-images-line), var(--mxac-magic-line-images-ink) 45%)
  );
}

/* Colour lies on the side of the line it came from. */
.mxac-root .mxac-magic-line-images-color {
  /* Keeps the drawing from showing through pictures with transparent parts. */
  background: var(--mxac-magic-line-images-paper);
  transform: translateX(calc((var(--mxac-magic-line-images-x) - 1) * 100%));
}

.mxac-root .mxac-magic-line-images-still {
  transform: translateX(calc((1 - var(--mxac-magic-line-images-x)) * 100%));
}

.mxac-root [data-side="right"] .mxac-magic-line-images-color {
  transform: translateX(calc(var(--mxac-magic-line-images-x) * 100%));
}

.mxac-root [data-side="right"] .mxac-magic-line-images-still {
  transform: translateX(calc(var(--mxac-magic-line-images-x) * -100%));
}

.mxac-root .mxac-magic-line-images-color[data-titled="true"] .mxac-magic-line-images-still::after {
  content: "";
  position: absolute;
  inset: 40% 0 0;
  background: linear-gradient(transparent, rgba(8, 8, 18, 0.68));
}

.mxac-root .mxac-magic-line-images-caption {
  position: absolute;
  right: min(7cqw, 1em);
  bottom: min(6cqh, 0.9em);
  left: min(7cqw, 1em);
  z-index: 1;
  display: block;
  color: #fff;
  /* A layer of its own gets greyscale antialiasing; coloured fringes show on an ink drawing. */
  will-change: transform;
}

/* The inked frame of a drawing. */
.mxac-root .mxac-magic-line-images-sketch::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  border: max(1px, 0.06em) solid var(--mxac-magic-line-images-ink);
  border-radius: 0.3em;
}

/* The drawing thins out towards the caption. */
.mxac-root .mxac-magic-line-images-sketch .mxac-magic-line-images-caption::before {
  content: "";
  position: absolute;
  inset: -1.7em calc(-1 * min(7cqw, 1em)) calc(-1 * min(6cqh, 0.9em));
  z-index: -1;
  background: linear-gradient(
    transparent,
    color-mix(in srgb, var(--mxac-magic-line-images-paper), transparent 45%) 40%,
    color-mix(in srgb, var(--mxac-magic-line-images-paper), transparent 14%) 75%
  );
}

.mxac-root .mxac-magic-line-images-color .mxac-magic-line-images-caption {
  text-shadow: 0 0.05em 0.5em rgba(8, 8, 18, 0.45);
}

.mxac-root .mxac-magic-line-images-title,
.mxac-root .mxac-magic-line-images-text {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.mxac-root .mxac-magic-line-images-title {
  /* Room for the outline of the letters inside the clipped box. */
  margin: -0.1em -0.1em -0.16em;
  padding: 0.1em 0.1em 0.16em;
  font-size: clamp(12px, min(15cqw, 17cqh), 44px);
  font-weight: 850;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.mxac-root .mxac-magic-line-images-text {
  font-size: clamp(11px, min(5.4cqw, 7cqh), 16px);
  font-weight: 550;
  line-height: 1.35;
}

.mxac-root .mxac-magic-line-images-sketch .mxac-magic-line-images-title {
  color: var(--mxac-magic-line-images-paper);
  -webkit-text-stroke: max(2.5px, 0.13em) var(--mxac-magic-line-images-ink);
  paint-order: stroke fill;
}

.mxac-root .mxac-magic-line-images-sketch .mxac-magic-line-images-text {
  color: var(--mxac-magic-line-images-ink);
  -webkit-text-stroke: 4px var(--mxac-magic-line-images-paper);
  paint-order: stroke fill;
}

/* Low tiles have room for one line each. */
@container (max-height: 190px) {
  .mxac-root .mxac-magic-line-images-title,
  .mxac-root .mxac-magic-line-images-text {
    -webkit-line-clamp: 1;
    overflow-wrap: normal;
    word-break: break-all;
  }
}

/* Small tiles have room for the title only. */
@container (max-width: 130px) or (max-height: 130px) {
  .mxac-root .mxac-magic-line-images-text {
    display: none;
  }
}

/* The box is as wide as the tile, so moving it by 100% crosses the tile. */
.mxac-root .mxac-magic-line-images-beam {
  position: absolute;
  inset: -0.5em 0;
  display: block;
  pointer-events: none;
  opacity: clamp(0, min(var(--mxac-magic-line-images-x), 1 - var(--mxac-magic-line-images-x)) * 16, 1);
  transform: translateX(calc(var(--mxac-magic-line-images-x) * 100%));
}

.mxac-root .mxac-magic-line-images-beam::before,
.mxac-root .mxac-magic-line-images-beam::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
}

.mxac-root .mxac-magic-line-images-beam::before {
  left: -1.6em;
  width: 3.2em;
  background: radial-gradient(
    50% 50%,
    color-mix(in srgb, var(--mxac-magic-line-images-line), transparent 22%),
    color-mix(in srgb, var(--mxac-magic-line-images-line), transparent 72%) 42%,
    transparent
  );
}

.mxac-root .mxac-magic-line-images-beam::after {
  left: calc(max(3px, 0.2em) / -2);
  width: max(3px, 0.2em);
  border-radius: 1em;
  background: linear-gradient(
    90deg,
    var(--mxac-magic-line-images-line),
    #fff 38% 62%,
    var(--mxac-magic-line-images-line)
  );
  box-shadow: 0 0 0.5em var(--mxac-magic-line-images-line);
}

@container (aspect-ratio < 9 / 10) {
  .mxac-root .mxac-magic-line-images-list {
    grid-auto-flow: row;
    grid-auto-columns: auto;
    grid-template-rows: none;
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: minmax(8em, 1fr);
    gap: 1.1em;
  }
}
`,
};
