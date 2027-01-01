import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "direction-tiles",
  css: `
.mxac-root .mxac-direction-tiles {
  position: relative;
  height: 100%;
  overflow: clip;
  background:
    radial-gradient(60% 70% at 50% 42%, rgba(255, 255, 255, 0.8), transparent 75%),
    linear-gradient(180deg, transparent 50%, rgba(28, 44, 58, 0.16)),
    var(--mxac-direction-tiles-backdrop);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-direction-tiles-list {
  --mxac-direction-tiles-w: min(91cqw / var(--mxac-direction-tiles-n), 62cqh);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
  perspective: max(70cqw, 90cqh);
}

/* The item stays put while the picture inside leans, so the pointer never falls off it. */
.mxac-root .mxac-direction-tiles-item {
  position: relative;
  z-index: calc(20 - var(--mxac-direction-tiles-rank, 0));
  flex: none;
  container-type: size;
  width: var(--mxac-direction-tiles-w);
  height: min(74cqh, var(--mxac-direction-tiles-w) * 2.8);
  margin: 0;
  padding: 0;
  list-style: none;
  transform-style: preserve-3d;
}

.mxac-root .mxac-direction-tiles-item::marker {
  content: "";
}

.mxac-root .mxac-direction-tiles-hit {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  outline: 0;
  appearance: none;
  background: none;
  box-shadow: none;
  color: inherit;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
}

.mxac-root .mxac-direction-tiles-tile {
  position: absolute;
  inset: 0 3.5cqmin;
  pointer-events: none;
  transform-origin: calc(50% - 50% * var(--mxac-direction-tiles-sign, 0)) 50%;
  transform:
    translateX(calc(var(--mxac-direction-tiles-sign, 0) * var(--mxac-direction-tiles-near, 0) * 15cqw))
    rotateY(calc(var(--mxac-direction-tiles-sign, 0) * var(--mxac-direction-tiles-near, 0) * var(--mxac-direction-tiles-lean)))
    scale(calc(1 + 0.16 * var(--mxac-direction-tiles-on, 0) - 0.05 * var(--mxac-direction-tiles-near, 0)));
  transition: transform 0.75s cubic-bezier(0.2, 1.15, 0.36, 1);
}

.mxac-root .mxac-direction-tiles-tile::before {
  content: "";
  position: absolute;
  inset: 5% 3% -3%;
  border-radius: 5cqmin;
  background: rgba(22, 38, 52, 0.5);
  filter: blur(4.5cqmin);
  opacity: calc(0.45 + 0.5 * var(--mxac-direction-tiles-on, 0));
  transition: opacity 0.5s;
}

.mxac-root .mxac-direction-tiles-frame {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 4.5cqmin;
  background: #9fb0bb;
}

.mxac-root .mxac-direction-tiles-hit:focus-visible + .mxac-direction-tiles-tile .mxac-direction-tiles-frame {
  outline: max(2px, 1.8cqmin) solid #14202b;
  outline-offset: max(2px, 1.5cqmin);
}

/* The overlay pushes the picture along a little, as if it had weight. */
.mxac-root .mxac-direction-tiles-image {
  position: absolute;
  top: -9%;
  left: -9%;
  display: block;
  width: 118%;
  max-width: none;
  height: 118%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
  transform: translate(
    calc(var(--mxac-direction-tiles-px, 0) * 7%),
    calc(var(--mxac-direction-tiles-py, 0) * 7%)
  );
  transition: transform 0.7s cubic-bezier(0.22, 0.8, 0.26, 1);
}

/* Leaning tiles turn away from the light. */
.mxac-root .mxac-direction-tiles-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    calc(90deg * var(--mxac-direction-tiles-sign, 1)),
    rgba(10, 22, 34, 0.1),
    rgba(10, 22, 34, 0.72)
  );
  opacity: calc(var(--mxac-direction-tiles-near, 0) * 0.85);
  transition: opacity 0.6s;
}

.mxac-root .mxac-direction-tiles-name {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 26cqmin 8cqmin 7cqmin;
  overflow: hidden;
  background: linear-gradient(0deg, rgba(8, 18, 28, 0.74), transparent);
  color: #fff;
  font-size: clamp(10px, 12.5cqmin, 24px);
  font-weight: 650;
  line-height: 1.15;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* A light band runs ahead of the overlay and is covered by it. */
.mxac-root .mxac-direction-tiles-band,
.mxac-root .mxac-direction-tiles-panel {
  position: absolute;
  inset: -1px;
  transform: translate(
    calc(var(--mxac-direction-tiles-x, -1) * 101%),
    calc(var(--mxac-direction-tiles-y, 0) * 101%)
  );
  transition: transform 0.62s cubic-bezier(0.3, 0.72, 0.16, 1);
}

.mxac-root .mxac-direction-tiles-band {
  background: color-mix(in oklab, var(--mxac-direction-tiles-color), #fff 52%);
  transition:
    transform 0.44s cubic-bezier(0.3, 0.72, 0.16, 1),
    opacity 0.1s;
}

.mxac-root .mxac-direction-tiles-tile[data-open="true"] .mxac-direction-tiles-band {
  opacity: 0;
  transition:
    transform 0.44s cubic-bezier(0.3, 0.72, 0.16, 1),
    opacity 0.45s 0.22s;
}

.mxac-root .mxac-direction-tiles-panel {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 4.5cqmin;
  padding: 10cqmin 9cqmin;
  overflow: hidden;
  /* The picture glows through the upper half; the text stands on the full colour. */
  background: linear-gradient(
    0deg,
    color-mix(in oklab, var(--mxac-direction-tiles-color), #000 10%),
    var(--mxac-direction-tiles-color) 46%,
    color-mix(in srgb, var(--mxac-direction-tiles-color) 46%, transparent)
  );
  color: var(--mxac-direction-tiles-ink);
}

.mxac-root .mxac-direction-tiles-tile[data-open="false"] .mxac-direction-tiles-band {
  transition-duration: 0.66s, 0.1s;
}

.mxac-root .mxac-direction-tiles-tile[data-open="false"] .mxac-direction-tiles-panel {
  transition-duration: 0.5s;
}

/* Places the overlay at the edge it will come from, without an animation. */
.mxac-root .mxac-direction-tiles-tile[data-jump] * {
  transition: none;
}

/* The texts come from the same side, each a little later than the one before. */
.mxac-root .mxac-direction-tiles-panel > * {
  transform: translate(
    calc(var(--mxac-direction-tiles-x, -1) * 34cqw),
    calc(var(--mxac-direction-tiles-y, 0) * 34cqw)
  );
  transition: transform 0.8s cubic-bezier(0.18, 0.9, 0.24, 1) 0.04s;
}

.mxac-root .mxac-direction-tiles-text {
  transition-delay: 0.09s;
}

.mxac-root .mxac-direction-tiles-number {
  position: absolute;
  top: 8cqmin;
  left: 9cqmin;
  font-size: clamp(10px, 27cqmin, 60px);
  font-weight: 250;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  letter-spacing: -0.04em;
  opacity: 0.92;
}

.mxac-root .mxac-direction-tiles-title {
  display: -webkit-box;
  flex: none;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  /* Room for descenders, which the hidden overflow would cut. */
  margin-bottom: -0.16em;
  padding-bottom: 0.16em;
  overflow: hidden;
  font-size: clamp(10px, 16cqmin, 32px);
  font-weight: 750;
  line-height: 1.12;
  letter-spacing: -0.015em;
}

.mxac-root .mxac-direction-tiles-text {
  display: -webkit-box;
  flex: none;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  font-size: clamp(11px, 9.4cqmin, 17px);
  line-height: 1.38;
  opacity: 0.9;
}

.mxac-root .mxac-direction-tiles-arrow {
  display: block;
  margin-left: -0.18em;
  font-size: clamp(13px, 15cqmin, 30px);
  line-height: 0;
}

/* Too low for a big number above the text: it moves out of the way. */
@container (aspect-ratio > 0.66) {
  .mxac-root .mxac-direction-tiles-item .mxac-direction-tiles-number {
    right: 9cqmin;
    left: auto;
    font-size: clamp(10px, 13cqmin, 32px);
  }

  .mxac-root .mxac-direction-tiles-item .mxac-direction-tiles-text {
    -webkit-line-clamp: 2;
  }
}

@container (max-width: 100px) {
  .mxac-root .mxac-direction-tiles-text {
    display: none;
  }
}

/* The visitor the demo plays until a real one comes. */
.mxac-root .mxac-direction-tiles-ghost {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 40;
  width: clamp(16px, 5cqmin, 30px);
  height: clamp(16px, 5cqmin, 30px);
  margin: clamp(-15px, -2.5cqmin, -8px);
  border: 2px solid #fff;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  box-shadow: 0 0 0 1px rgba(16, 30, 44, 0.28), 0 3px 10px rgba(16, 30, 44, 0.4);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.4s;
}

.mxac-root .mxac-direction-tiles-ghost[data-shown="true"] {
  opacity: 1;
}

/* Tall boxes: the strip runs downwards, and everything leans up or down instead. */
@container (aspect-ratio < 0.9) {
  .mxac-root .mxac-direction-tiles-list {
    --mxac-direction-tiles-w: min(86cqw, 270cqh / var(--mxac-direction-tiles-n));
    flex-direction: column;
  }

  .mxac-root .mxac-direction-tiles-item {
    height: min(90cqh / var(--mxac-direction-tiles-n), 50cqw);
  }
}

/* A wide, low tile. This asks the item, not the whole box. */
@container (aspect-ratio > 1.2) and (max-height: 400px) {
  .mxac-root .mxac-direction-tiles-item > .mxac-direction-tiles-tile {
    inset: 3.5cqmin 0;
    transform-origin: 50% calc(50% - 50% * var(--mxac-direction-tiles-sign, 0));
    transform:
      translateY(calc(var(--mxac-direction-tiles-sign, 0) * var(--mxac-direction-tiles-near, 0) * 12cqh))
      rotateX(calc(var(--mxac-direction-tiles-sign, 0) * var(--mxac-direction-tiles-near, 0) * var(--mxac-direction-tiles-lean) * -1))
      scale(calc(1 + 0.1 * var(--mxac-direction-tiles-on, 0) - 0.04 * var(--mxac-direction-tiles-near, 0)));
  }

  .mxac-root .mxac-direction-tiles-item .mxac-direction-tiles-shade {
    background: linear-gradient(
      calc(90deg + 90deg * var(--mxac-direction-tiles-sign, 1)),
      rgba(10, 22, 34, 0.1),
      rgba(10, 22, 34, 0.72)
    );
  }

  .mxac-root .mxac-direction-tiles-item .mxac-direction-tiles-number {
    right: 12cqmin;
    left: auto;
    font-size: clamp(14px, 34cqmin, 60px);
  }

  .mxac-root .mxac-direction-tiles-item .mxac-direction-tiles-arrow {
    position: absolute;
    right: 12cqmin;
    bottom: 12cqmin;
  }

  .mxac-root .mxac-direction-tiles-item .mxac-direction-tiles-text {
    max-width: 78%;
  }
}
`,
};
