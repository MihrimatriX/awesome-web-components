import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "prism-gallery",
  css: `
.mxac-root .mxac-prism-gallery {
  /* Width and height of one side. The prism fills the box whatever the number of sides. */
  --mxac-prism-gallery-w: min(60cqh, calc(90cqw / (var(--mxac-prism-gallery-out) * 1.66)));
  --mxac-prism-gallery-h: min(57cqh, calc(var(--mxac-prism-gallery-w) * 1.5));
  --mxac-prism-gallery-deep: calc(var(--mxac-prism-gallery-w) * var(--mxac-prism-gallery-in));
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(#0c0d1a, #171a31 58%, #0a0b15 59%, #0b0c18);
  color: #f5f3ff;
  font: 500 clamp(12px, min(2cqw, 3.6cqh), 22px) / 1.3 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  cursor: grab;
  touch-action: pan-y pinch-zoom;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-prism-gallery[data-dragging] { cursor: grabbing; }

/* Colour light on the wall. The mask keeps its edge soft while only a flat colour changes. */
.mxac-root .mxac-prism-gallery-haze {
  position: absolute;
  inset: 0 0 41%;
  background: var(--mxac-prism-gallery-glow);
  opacity: 0.5;
  -webkit-mask-image: radial-gradient(62% 105% at 50% 100%, #000, transparent);
  mask-image: radial-gradient(62% 105% at 50% 100%, #000, transparent);
  transition: background-color 0.8s ease;
}
.mxac-root .mxac-prism-gallery-scene {
  position: absolute;
  inset: 0;
  perspective: calc(var(--mxac-prism-gallery-deep) * 2.4 + var(--mxac-prism-gallery-w) * 1.9);
  perspective-origin: 50% 36%;
  pointer-events: none;
}
.mxac-root .mxac-prism-gallery-tilt,
.mxac-root .mxac-prism-gallery-drum {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}
.mxac-root .mxac-prism-gallery-tilt {
  top: 41%;
  left: 50%;
  width: 0;
  height: 0;
  transform: translateZ(calc(var(--mxac-prism-gallery-deep) * -1)) rotateX(var(--mxac-prism-gallery-pitch));
}
.mxac-root .mxac-prism-gallery-drum { will-change: transform; }

.mxac-root .mxac-prism-gallery-side {
  position: absolute;
  top: calc(var(--mxac-prism-gallery-h) / -2);
  /* A hair wider than its share, so no light falls through the edges. */
  left: calc(var(--mxac-prism-gallery-w) / -2 - 0.5px);
  width: calc(var(--mxac-prism-gallery-w) + 1px);
  height: var(--mxac-prism-gallery-h);
  overflow: hidden;
  backface-visibility: hidden;
  transform: rotateY(var(--mxac-prism-gallery-angle)) translateZ(var(--mxac-prism-gallery-deep));
  pointer-events: auto;
}
.mxac-root .mxac-prism-gallery-plate {
  position: absolute;
  inset: 0;
  padding: calc(var(--mxac-prism-gallery-w) * 0.045);
  background: var(--mxac-prism-gallery-frame);
}
.mxac-root .mxac-prism-gallery-plate img {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: calc(var(--mxac-prism-gallery-w) * 0.018);
  object-fit: cover;
  pointer-events: none;
}
.mxac-root .mxac-prism-gallery-shade {
  position: absolute;
  inset: 0;
  background: #0b0c1c;
  box-shadow: inset 0 0 0 1px #0b0c1c;
}
.mxac-root .mxac-prism-gallery-mirror {
  opacity: 0.5;
  transform: rotateY(var(--mxac-prism-gallery-angle)) translateZ(var(--mxac-prism-gallery-deep)) translateY(calc(var(--mxac-prism-gallery-h) + 2px));
  -webkit-mask-image: linear-gradient(#000, rgba(0, 0, 0, 0.3) 32%, transparent 68%);
  mask-image: linear-gradient(#000, rgba(0, 0, 0, 0.3) 32%, transparent 68%);
  pointer-events: none;
}
.mxac-root .mxac-prism-gallery-mirror .mxac-prism-gallery-plate { transform: scaleY(-1); }

/* Top of the prism: a rim, and inside it the light of the picture in front. */
.mxac-root .mxac-prism-gallery-lid {
  --mxac-prism-gallery-across: calc(var(--mxac-prism-gallery-w) * var(--mxac-prism-gallery-out) * 2 + 1px);
  position: absolute;
  top: calc(var(--mxac-prism-gallery-across) / -2);
  left: calc(var(--mxac-prism-gallery-across) / -2);
  width: var(--mxac-prism-gallery-across);
  height: var(--mxac-prism-gallery-across);
  background: color-mix(in srgb, var(--mxac-prism-gallery-frame) 82%, #2a2c4a);
  clip-path: var(--mxac-prism-gallery-corners);
  transform: translateY(calc(var(--mxac-prism-gallery-h) / -2)) rotateX(90deg);
}
.mxac-root .mxac-prism-gallery-lid span {
  position: absolute;
  inset: 0;
  display: block;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.08) 58%, rgba(8, 9, 24, 0.62)) var(--mxac-prism-gallery-glow);
  transition: background-color 0.8s ease;
  clip-path: var(--mxac-prism-gallery-corners);
  transform: scale(0.9);
}
/* Light around the foot, lying on the floor. */
.mxac-root .mxac-prism-gallery-pool {
  --mxac-prism-gallery-across: calc(var(--mxac-prism-gallery-w) * var(--mxac-prism-gallery-out) * 3.9);
  position: absolute;
  top: calc(var(--mxac-prism-gallery-across) / -2);
  left: calc(var(--mxac-prism-gallery-across) / -2);
  width: var(--mxac-prism-gallery-across);
  height: var(--mxac-prism-gallery-across);
  background: var(--mxac-prism-gallery-glow);
  opacity: 0.55;
  -webkit-mask-image: radial-gradient(closest-side, #000 48%, rgba(0, 0, 0, 0.35) 66%, transparent);
  mask-image: radial-gradient(closest-side, #000 48%, rgba(0, 0, 0, 0.35) 66%, transparent);
  transform: translateY(calc(var(--mxac-prism-gallery-h) / 2 + 1px)) rotateX(90deg);
  transition: background-color 0.8s ease;
}

.mxac-root .mxac-prism-gallery-label {
  position: absolute;
  right: max(14px, 4cqw);
  bottom: max(8px, 4.5cqh);
  left: max(14px, 4cqw);
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1em;
  pointer-events: none;
}
.mxac-root .mxac-prism-gallery-name {
  overflow: hidden;
  text-shadow: 0 1px 0.7em rgba(6, 7, 18, 0.85);
  animation: mxac-prism-gallery-in 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}
/* A held animation would leave the new name invisible. */
.mxac-root[data-mxac-stopped="true"] .mxac-prism-gallery-name { animation: none; }
@keyframes mxac-prism-gallery-in { from { opacity: 0; transform: translateY(0.5em); } }
.mxac-root .mxac-prism-gallery-name > span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-prism-gallery-name > span:first-child {
  font-size: 1.9em;
  font-weight: 750;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.mxac-root .mxac-prism-gallery-name > span + span { color: #cfd0ea; }
.mxac-root .mxac-prism-gallery-controls {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.5em;
  font-variant-numeric: tabular-nums;
}
.mxac-root .mxac-prism-gallery-controls > span { margin-right: 0.4em; }
.mxac-root .mxac-prism-gallery-controls button {
  -webkit-appearance: none;
  appearance: none;
  display: grid;
  place-items: center;
  width: max(30px, 2.5em);
  height: max(30px, 2.5em);
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.42);
  border-radius: 50%;
  outline: none;
  background: rgba(12, 13, 28, 0.72);
  box-shadow: none;
  color: #fff;
  font: inherit;
  font-size: 1em;
  cursor: pointer;
  pointer-events: auto;
  touch-action: manipulation;
  transition: background-color 0.2s, color 0.2s, border-color 0.2s;
}
.mxac-root .mxac-prism-gallery-controls svg { font-size: 1.35em; }
.mxac-root .mxac-prism-gallery-controls button:hover { border-color: #fff; background: #fff; color: #12132a; }
.mxac-root .mxac-prism-gallery-controls button:focus-visible { box-shadow: 0 0 0 2px #12132a, 0 0 0 5px #fff; }

/* Tall boxes get tall sides. */
@container (aspect-ratio < 0.8) {
  .mxac-root .mxac-prism-gallery { --mxac-prism-gallery-h: min(57cqh, calc(var(--mxac-prism-gallery-w) * 2)); }
}

.mxac-root .mxac-prism-gallery-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
`,
};
