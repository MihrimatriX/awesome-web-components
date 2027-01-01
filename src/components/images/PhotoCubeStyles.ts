import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "photo-cube",
  css: `
.mxac-root .mxac-photo-cube {
  /* Side of a flat picture, the part of it that folds down, and what is left on top. */
  --mxac-photo-cube-side: min(94cqw / var(--mxac-photo-cube-n), 61cqh * var(--mxac-photo-cube-low));
  /* Deep boxes stand taller, so their pictures start a little smaller. */
  --mxac-photo-cube-low: calc(1 - max(0, var(--mxac-photo-cube-depth) - 0.46) * 0.9);
  --mxac-photo-cube-fold: calc(var(--mxac-photo-cube-side) * 0.16);
  --mxac-photo-cube-top: calc(var(--mxac-photo-cube-side) * 0.68);
  --mxac-photo-cube-deep: calc(var(--mxac-photo-cube-side) * var(--mxac-photo-cube-depth));
  position: relative;
  height: 100%;
  overflow: clip;
  background:
    radial-gradient(58% 66% at 50% 44%, rgba(255, 255, 255, 0.5), transparent 76%),
    linear-gradient(180deg, transparent 52%, rgba(120, 50, 0, 0.18)),
    var(--mxac-photo-cube-backdrop);
  color: var(--mxac-photo-cube-ink);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-photo-cube-list {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--mxac-photo-cube-side) * 0.07);
  height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mxac-root .mxac-photo-cube-item {
  position: relative;
  flex: none;
  width: var(--mxac-photo-cube-side);
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: center;
}

.mxac-root .mxac-photo-cube-item::marker {
  content: "";
}

.mxac-root .mxac-photo-cube-item[data-open="true"] {
  z-index: 2;
}

/* The item holds still, so a turning box cannot slip away from the pointer. */
.mxac-root .mxac-photo-cube-hit {
  position: absolute;
  inset: calc(var(--mxac-photo-cube-side) * -0.05);
  z-index: 3;
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: calc(var(--mxac-photo-cube-side) * 0.06);
  outline: 0;
  appearance: none;
  background: none;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
}

.mxac-root .mxac-photo-cube-hit:focus-visible {
  outline: max(2px, calc(var(--mxac-photo-cube-side) * 0.014)) solid var(--mxac-photo-cube-ink);
  outline-offset: 0;
}

.mxac-root .mxac-photo-cube-view {
  position: relative;
  width: var(--mxac-photo-cube-side);
  height: var(--mxac-photo-cube-side);
  perspective: calc(var(--mxac-photo-cube-side) * 5.5);
  pointer-events: none;
}

.mxac-root .mxac-photo-cube-view * {
  position: absolute;
}

.mxac-root .mxac-photo-cube-turn {
  inset: 0;
  transform-style: preserve-3d;
  transition: transform 0.95s cubic-bezier(0.3, 1.18, 0.42, 1);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-turn {
  transform:
    /* Whatever its height, the box stands on the lower edge of the flat picture. */
    translateY(calc(var(--mxac-photo-cube-side) * 0.2 - var(--mxac-photo-cube-deep) * 0.88))
    scale(1.06)
    rotateX(calc(56deg - var(--mxac-photo-cube-tilt, 0deg)))
    rotateZ(calc(-36deg + var(--mxac-photo-cube-yaw, 0deg)));
}

.mxac-root .mxac-photo-cube-lid,
.mxac-root .mxac-photo-cube-body {
  top: var(--mxac-photo-cube-fold);
  left: var(--mxac-photo-cube-fold);
  width: var(--mxac-photo-cube-top);
  height: var(--mxac-photo-cube-top);
  transform-style: preserve-3d;
}

/* Nothing but the flat picture is drawn while it is flat, or the joints would shine through. */
.mxac-root .mxac-photo-cube-lid {
  visibility: hidden;
  transition: visibility 0s 0.95s;
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-lid {
  visibility: visible;
  transition-delay: 0s;
}

/* One picture, cut into a lid: each part shows its own piece of it. */
.mxac-root .mxac-photo-cube-part {
  overflow: hidden;
}

.mxac-root .mxac-photo-cube-part img,
.mxac-root .mxac-photo-cube-flat img {
  top: calc(var(--mxac-photo-cube-bleed, 0px) - var(--mxac-photo-cube-y, 0px));
  left: calc(var(--mxac-photo-cube-bleed, 0px) - var(--mxac-photo-cube-x, 0px));
  display: block;
  width: var(--mxac-photo-cube-side);
  max-width: none;
  height: var(--mxac-photo-cube-side);
  margin: 0;
  padding: 0;
  border: 0;
  /* Paper until the picture has loaded. */
  background: color-mix(in srgb, var(--mxac-photo-cube-paper), #2a1220 12%);
  object-fit: cover;
}

.mxac-root .mxac-photo-cube-part::after {
  content: "";
  position: absolute;
  inset: 0;
  background: #190c22;
  opacity: 0;
  transition: opacity 0.6s;
}

.mxac-root .mxac-photo-cube-face {
  --mxac-photo-cube-x: var(--mxac-photo-cube-fold);
  --mxac-photo-cube-y: var(--mxac-photo-cube-fold);
  /* Reaches a hair under the flaps, so no light falls through the folds. */
  --mxac-photo-cube-bleed: 0.5px;
  inset: -0.5px;
}

/* Hides the joints while the picture is flat. */
.mxac-root .mxac-photo-cube-flat {
  inset: 0;
  overflow: hidden;
  border-radius: 1px;
  box-shadow:
    0 0.12em 0.3em rgba(70, 25, 0, 0.3),
    0 1em 2em -0.5em rgba(70, 25, 0, 0.5);
  font-size: calc(var(--mxac-photo-cube-side) * 0.07);
  transform: translateZ(0.6px);
  transition: opacity 0.12s 0.72s;
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-flat {
  opacity: 0;
  transition-delay: 0s;
}

.mxac-root .mxac-photo-cube-flap {
  transform-style: preserve-3d;
  transition: transform 0.62s cubic-bezier(0.4, 0.1, 0.25, 1) var(--mxac-photo-cube-late);
}

.mxac-root .mxac-photo-cube-flap[data-side="top"],
.mxac-root .mxac-photo-cube-flap[data-side="bottom"] {
  left: 0;
  width: var(--mxac-photo-cube-top);
  height: var(--mxac-photo-cube-fold);
}

.mxac-root .mxac-photo-cube-flap[data-side="left"],
.mxac-root .mxac-photo-cube-flap[data-side="right"] {
  top: 0;
  width: var(--mxac-photo-cube-fold);
  height: var(--mxac-photo-cube-top);
}

.mxac-root .mxac-photo-cube-flap[data-side="top"] {
  --mxac-photo-cube-late: 0.05s;
  bottom: 100%;
  transform-origin: 50% 100%;
}

.mxac-root .mxac-photo-cube-flap[data-side="bottom"] {
  --mxac-photo-cube-late: 0.05s;
  top: 100%;
  transform-origin: 50% 0;
}

.mxac-root .mxac-photo-cube-flap[data-side="left"] {
  --mxac-photo-cube-late: 0.16s;
  right: 100%;
  transform-origin: 100% 50%;
}

.mxac-root .mxac-photo-cube-flap[data-side="right"] {
  --mxac-photo-cube-late: 0.16s;
  left: 100%;
  transform-origin: 0 50%;
}

.mxac-root .mxac-photo-cube-flap > .mxac-photo-cube-part:not(.mxac-photo-cube-tab) {
  --mxac-photo-cube-bleed: 0.5px;
  inset: -0.5px;
}

.mxac-root .mxac-photo-cube-flap[data-side="top"] > .mxac-photo-cube-part {
  --mxac-photo-cube-x: var(--mxac-photo-cube-fold);
}

.mxac-root .mxac-photo-cube-flap[data-side="bottom"] > .mxac-photo-cube-part {
  --mxac-photo-cube-x: var(--mxac-photo-cube-fold);
  --mxac-photo-cube-y: calc(var(--mxac-photo-cube-side) - var(--mxac-photo-cube-fold));
}

.mxac-root .mxac-photo-cube-flap[data-side="left"] > .mxac-photo-cube-part {
  --mxac-photo-cube-y: var(--mxac-photo-cube-fold);
}

.mxac-root .mxac-photo-cube-flap[data-side="right"] > .mxac-photo-cube-part {
  --mxac-photo-cube-x: calc(var(--mxac-photo-cube-side) - var(--mxac-photo-cube-fold));
  --mxac-photo-cube-y: var(--mxac-photo-cube-fold);
}

/* The corners are glue tabs on the upper and lower flap; they fold in behind the sides. */
.mxac-root .mxac-photo-cube-flap > .mxac-photo-cube-tab {
  /* Overlaps the flap by a hair, or the joint would show while the lid unfolds. */
  top: 0;
  right: calc(100% - 0.7px);
  bottom: 0;
  left: auto;
  width: calc(var(--mxac-photo-cube-fold) + 0.7px);
  transform-origin: calc(100% - 0.7px) 50%;
  transition: transform 0.4s cubic-bezier(0.4, 0.1, 0.3, 1);
}

.mxac-root .mxac-photo-cube-flap > .mxac-photo-cube-tab[data-end="right"] {
  right: auto;
  left: calc(100% - 0.7px);
  transform-origin: 0.7px 50%;
}

.mxac-root .mxac-photo-cube-flap[data-side] > .mxac-photo-cube-tab {
  --mxac-photo-cube-x: 0px;
}

.mxac-root .mxac-photo-cube-flap[data-side] > .mxac-photo-cube-tab[data-end="right"] {
  --mxac-photo-cube-x: calc(var(--mxac-photo-cube-side) - var(--mxac-photo-cube-fold) - 0.7px);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-tab {
  transform: rotateY(-93deg);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-tab[data-end="right"] {
  transform: rotateY(93deg);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-flap[data-side="top"] {
  transform: rotateX(90deg);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-flap[data-side="bottom"] {
  transform: rotateX(-90deg);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-flap[data-side="left"] {
  transform: rotateY(-90deg);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-flap[data-side="right"] {
  transform: rotateY(90deg);
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-flap[data-side="bottom"] > .mxac-photo-cube-part::after {
  opacity: 0.16;
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-flap[data-side="left"] > .mxac-photo-cube-part::after {
  opacity: 0.42;
}

/* Once folded, the lid hops up while the box grows below it, and drops onto it. */
.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-lid {
  animation: mxac-photo-cube-hop 1.15s 0.2s both;
}

@keyframes mxac-photo-cube-hop {
  0% {
    transform: translateZ(0);
    animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
  }
  48% {
    transform: translateZ(calc(var(--mxac-photo-cube-side) * 0.29));
    animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.5);
  }
  76% {
    transform: translateZ(0);
    animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
  }
  86% {
    transform: translateZ(calc(var(--mxac-photo-cube-side) * 0.03));
    animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.5);
  }
  100% {
    transform: translateZ(0);
  }
}

.mxac-root .mxac-photo-cube-body {
  visibility: hidden;
  transform: translateZ(-1px) scale3d(0.965, 0.965, 0.001);
  transition:
    transform 0.34s cubic-bezier(0.5, 0, 0.6, 1),
    visibility 0s 0.34s;
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-body {
  visibility: visible;
  transform: translateZ(-1px) scale3d(0.965, 0.965, 1);
  transition:
    transform 0.6s cubic-bezier(0.25, 1.3, 0.45, 1) 0.3s,
    visibility 0s 0.3s;
}

.mxac-root .mxac-photo-cube-wall {
  --mxac-photo-cube-shade: 0%;
  top: 0;
  left: 0;
  width: 100%;
  height: var(--mxac-photo-cube-deep);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--mxac-photo-cube-paper), #2a1220 calc(var(--mxac-photo-cube-shade) + 34%)) 4%,
    color-mix(in srgb, var(--mxac-photo-cube-paper), #2a1220 calc(var(--mxac-photo-cube-shade) + 4%)) 46%,
    color-mix(in srgb, var(--mxac-photo-cube-paper), #2a1220 calc(var(--mxac-photo-cube-shade) + 11%))
  );
  transform-origin: 0 0;
}

.mxac-root .mxac-photo-cube-wall[data-side="top"] {
  transform: rotateX(-90deg);
}

.mxac-root .mxac-photo-cube-wall[data-side="bottom"] {
  transform: translateY(var(--mxac-photo-cube-top)) rotateX(-90deg);
}

.mxac-root .mxac-photo-cube-wall[data-side="left"] {
  --mxac-photo-cube-shade: 17%;
  transform: rotateZ(90deg) rotateX(-90deg);
}

.mxac-root .mxac-photo-cube-wall[data-side="right"] {
  --mxac-photo-cube-shade: 17%;
  transform: translateX(var(--mxac-photo-cube-top)) rotateZ(90deg) rotateX(-90deg);
}

.mxac-root .mxac-photo-cube-shadow {
  inset: 14%;
  background: linear-gradient(20deg, rgba(80, 24, 0, 0.62), rgba(80, 24, 0, 0.3));
  opacity: 0;
  filter: blur(calc(var(--mxac-photo-cube-side) * 0.05));
  transform: translateZ(calc(var(--mxac-photo-cube-deep) * -1)) translate(13%, 4%) scale(1.12, 1.06);
  transition: opacity 0.25s;
}

.mxac-root .mxac-photo-cube-item[data-open="true"] .mxac-photo-cube-shadow {
  opacity: 1;
  transition: opacity 0.5s 0.35s;
}

.mxac-root .mxac-photo-cube-caption {
  display: block;
  margin-top: 0.75em;
  overflow: hidden;
  font-size: clamp(11px, calc(var(--mxac-photo-cube-side) * 0.082), 24px);
  font-weight: 680;
  line-height: 1.3;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}

.mxac-root .mxac-photo-cube-caption > span {
  display: block;
  overflow: hidden;
  font-size: max(11px, 0.78em);
  font-weight: 450;
  letter-spacing: 0;
  text-overflow: ellipsis;
  opacity: 0.78;
}

@container (max-height: 210px) or (max-width: 420px) {
  .mxac-root .mxac-photo-cube-caption {
    margin-top: 0.4em;
  }

  .mxac-root .mxac-photo-cube-caption > span {
    display: none;
  }
}

/* Tall boxes: the pictures hang below each other. */
@container (aspect-ratio < 0.9) {
  .mxac-root .mxac-photo-cube {
    --mxac-photo-cube-side: min(66cqw, 78cqh / var(--mxac-photo-cube-n) * var(--mxac-photo-cube-low));
  }

  .mxac-root .mxac-photo-cube-list {
    flex-direction: column;
    gap: calc(var(--mxac-photo-cube-side) * 0.07);
  }
}
`,
};
