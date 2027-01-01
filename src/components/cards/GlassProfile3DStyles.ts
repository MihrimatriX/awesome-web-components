import type { ComponentStyles } from "../core/EffectRoot";

export const glassProfile3DStyles: ComponentStyles = {
  id: "glass-profile-3d",
  css: `
.mxac-root .mxac-glass-profile-3d {
  --mxac-glass-profile-3d-w: 17;
  --mxac-glass-profile-3d-h: 22;
  /* How far the parts float in front of the glass; less in the wide layouts, where they would drift over the edge. */
  --mxac-glass-profile-3d-float: 1;
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--mxac-glass-profile-3d-c1);
  color: #1d1442;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: min(26px, 84cqh / 22, 86cqw / 17);
  line-height: 1.3;
  text-align: center;
  -webkit-tap-highlight-color: transparent;
}

/* Gradient mesh: large soft lights that wander slowly. */
.mxac-root .mxac-glass-profile-3d-blob {
  position: absolute;
  width: max(70cqw, 90cqh);
  height: max(70cqw, 90cqh);
  border-radius: 50%;
  background: radial-gradient(closest-side, var(--mxac-glass-profile-3d-c), transparent);
  animation: mxac-glass-profile-3d-drift 19s ease-in-out -7s infinite alternate;
  will-change: transform;
}
.mxac-root .mxac-glass-profile-3d-blob:nth-child(1) { left: -18%; top: -55%; }
.mxac-root .mxac-glass-profile-3d-blob:nth-child(2) { right: -20%; top: -45%; animation-duration: 23s; }
.mxac-root .mxac-glass-profile-3d-blob:nth-child(3) { left: -12%; bottom: -60%; animation-duration: 27s; }
.mxac-root .mxac-glass-profile-3d-blob:nth-child(4) { right: -14%; bottom: -55%; animation-duration: 21s; }
@keyframes mxac-glass-profile-3d-drift {
  from { transform: translate(-4%, 3%) scale(0.94); }
  to { transform: translate(6%, -4%) scale(1.12); }
}

.mxac-root .mxac-glass-profile-3d-back {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  transform: translate(0.85em, 0.35em);
  will-change: transform;
}
.mxac-root .mxac-glass-profile-3d-ball {
  position: absolute;
  border-radius: 50%;
  background:
    radial-gradient(circle at 31% 24%, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0) 24%),
    radial-gradient(circle at 70% 84%, rgba(255, 255, 255, 0.45), transparent 34%),
    radial-gradient(circle at 36% 30%, color-mix(in srgb, var(--mxac-glass-profile-3d-c) 70%, #fff), var(--mxac-glass-profile-3d-c) 45%, color-mix(in srgb, var(--mxac-glass-profile-3d-c) 62%, #3a1580) 96%);
  box-shadow: 0 1.4em 2em -0.8em rgba(68, 24, 130, 0.45);
  animation: mxac-glass-profile-3d-float 8s ease-in-out -3s infinite alternate;
}
.mxac-root .mxac-glass-profile-3d-ball:nth-child(1) {
  left: calc(1em * (var(--mxac-glass-profile-3d-w) / 2 - 2.9));
  top: calc(1em * (var(--mxac-glass-profile-3d-h) / -2 + 0.5));
  width: 6.2em;
  height: 6.2em;
}
.mxac-root .mxac-glass-profile-3d-ball:nth-child(2) {
  left: calc(1em * (var(--mxac-glass-profile-3d-w) / -2 - 3.6));
  top: calc(1em * (var(--mxac-glass-profile-3d-h) / 2 - 8.2));
  width: 7.6em;
  height: 7.6em;
  animation-duration: 10s;
}
.mxac-root .mxac-glass-profile-3d-ball:nth-child(3) {
  left: calc(1em * (var(--mxac-glass-profile-3d-w) / 2 + 2));
  top: calc(1em * (var(--mxac-glass-profile-3d-h) / 2 - 5.5));
  width: 2.2em;
  height: 2.2em;
  animation-duration: 6s;
}
@keyframes mxac-glass-profile-3d-float {
  from { transform: translateY(0.7em); }
  to { transform: translateY(-0.7em); }
}

.mxac-root .mxac-glass-profile-3d-scene {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  perspective: 76em;
}
.mxac-root .mxac-glass-profile-3d-card {
  position: relative;
  width: calc(1em * var(--mxac-glass-profile-3d-w));
  height: calc(1em * var(--mxac-glass-profile-3d-h));
  border-radius: 2em;
  /* The pose the sway starts from. */
  transform: rotateX(calc(var(--mxac-glass-profile-3d-tilt) * 0.32)) rotateY(calc(var(--mxac-glass-profile-3d-tilt) * -0.78));
  transform-style: preserve-3d;
  will-change: transform;
}
.mxac-root .mxac-glass-profile-3d-shadow {
  position: absolute;
  inset: 8% -14% -16%;
  border-radius: 40%;
  background:
    radial-gradient(38% 20% at 50% 80%, rgba(255, 255, 255, 0.55), transparent),
    radial-gradient(closest-side, rgba(64, 22, 130, 0.52), rgba(64, 22, 130, 0.22) 60%, transparent);
  transform: translate3d(0, 1.2em, -4em);
  pointer-events: none;
}
/* The side wall: outlines stacked from the back face to the front face. */
.mxac-root .mxac-glass-profile-3d-slab {
  position: absolute;
  inset: 0;
  border: max(1.5px, calc(var(--mxac-glass-profile-3d-depth) * 0.055em)) solid rgba(255, 255, 255, 0.34);
  border-radius: inherit;
  transform: translateZ(calc(var(--mxac-glass-profile-3d-depth) * -1em * var(--mxac-glass-profile-3d-k)));
  pointer-events: none;
}
.mxac-root .mxac-glass-profile-3d-slab:nth-child(3n) { border-color: rgba(150, 105, 235, 0.5); }
.mxac-root .mxac-glass-profile-3d-slab:nth-child(3n + 1) { border-color: rgba(255, 255, 255, 0.6); }
.mxac-root .mxac-glass-profile-3d-pane,
.mxac-root .mxac-glass-profile-3d-bevel,
.mxac-root .mxac-glass-profile-3d-light,
.mxac-root .mxac-glass-profile-3d-rim {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
.mxac-root .mxac-glass-profile-3d-pane {
  background:
    radial-gradient(80% 50% at 12% 100%, color-mix(in srgb, var(--mxac-glass-profile-3d-c3) 50%, transparent), transparent),
    radial-gradient(70% 45% at 100% 6%, color-mix(in srgb, var(--mxac-glass-profile-3d-c2) 50%, transparent), transparent),
    linear-gradient(140deg, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.3) 42%, rgba(255, 255, 255, 0.2) 62%, rgba(255, 255, 255, 0.46));
  -webkit-backdrop-filter: blur(1em) saturate(1.5);
  backdrop-filter: blur(1em) saturate(1.5);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.55),
    inset 0 0 2.6em rgba(255, 255, 255, 0.4);
}
/* The rounded edge bends the light more than the flat middle does. */
.mxac-root .mxac-glass-profile-3d-bevel {
  padding: 0.75em;
  background: conic-gradient(from 215deg, rgba(255, 255, 255, 0.75), rgba(255, 160, 215, 0.4) 12%, rgba(255, 255, 255, 0.08) 24%, rgba(120, 190, 255, 0.45) 40%, rgba(90, 50, 190, 0.3) 52%, rgba(255, 220, 150, 0.4) 66%, rgba(255, 255, 255, 0.15) 78%, rgba(255, 255, 255, 0.75));
  box-shadow: inset 0.12em 0.14em 0.2em rgba(255, 255, 255, 0.95), inset -0.12em -0.14em 0.25em rgba(88, 40, 170, 0.35);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0.85;
}
.mxac-root .mxac-glass-profile-3d-light,
.mxac-root .mxac-glass-profile-3d-rim { overflow: hidden; }
.mxac-root .mxac-glass-profile-3d-rim {
  padding: 2px;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  transform: translateZ(0.5px);
}
/* Both shines are moved by the loop; they rest at the upper left like the lamp of the scene. */
.mxac-root .mxac-glass-profile-3d-shine {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 30em;
  height: 30em;
  margin: -15em;
  transform: translate(-7em, -5.9em);
  will-change: transform;
}
.mxac-root .mxac-glass-profile-3d-light .mxac-glass-profile-3d-shine {
  background:
    radial-gradient(closest-side, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.2) 36%, transparent 72%),
    linear-gradient(115deg, transparent 47%, rgba(255, 255, 255, 0.34) 50%, rgba(255, 255, 255, 0.1) 55%, transparent 55.5%);
}
.mxac-root .mxac-glass-profile-3d-rim .mxac-glass-profile-3d-shine {
  background: radial-gradient(closest-side, #fff 20%, rgba(255, 255, 255, 0.5) 55%, transparent 90%);
}

.mxac-root .mxac-glass-profile-3d-body {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template: "avatar" auto "who" auto "stats" 1fr "act" auto / minmax(0, 1fr);
  align-items: center;
  justify-items: center;
  row-gap: 0.85em;
  padding: 1.8em 2em 2em;
  transform-style: preserve-3d;
}
.mxac-root .mxac-glass-profile-3d-avatar {
  grid-area: avatar;
  position: relative;
  display: grid;
  place-items: center;
  width: 6.6em;
  height: 6.6em;
  border-radius: 50%;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.35));
  box-shadow: 0 1em 1.5em -0.5em rgba(70, 24, 140, 0.55);
  transform: translateZ(calc(var(--mxac-glass-profile-3d-float) * 2.6em));
}
/* Name and picture only. */
.mxac-root .mxac-glass-profile-3d-body[data-bare="true"] {
  grid-template-rows: auto;
  align-content: center;
}
.mxac-root .mxac-glass-profile-3d-face {
  display: grid;
  place-items: center;
  width: 93%;
  height: 93%;
  overflow: hidden;
  border-radius: 50%;
  background: #cbb6ff;
  font-size: 2.1em;
  font-weight: 700;
}
.mxac-root .mxac-glass-profile-3d-face > :where(svg, img) {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  object-fit: cover;
}
.mxac-root .mxac-glass-profile-3d-who {
  grid-area: who;
  width: 100%;
  transform: translateZ(calc(var(--mxac-glass-profile-3d-float) * 1.9em));
}
.mxac-root .mxac-glass-profile-3d-name,
.mxac-root .mxac-glass-profile-3d-job {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-glass-profile-3d-name {
  font-size: 1.5em;
  font-weight: 750;
  line-height: 1.25;
  letter-spacing: -0.02em;
}
.mxac-root .mxac-glass-profile-3d-job {
  color: rgba(29, 20, 66, 0.82);
  font-size: max(0.9em, 11px);
  font-weight: 500;
}
.mxac-root .mxac-glass-profile-3d-stats {
  grid-area: stats;
  display: flex;
  width: 100%;
  padding: 0.65em 0;
  border: 1px solid rgba(255, 255, 255, 0.65);
  border-radius: 1.1em;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.22));
  box-shadow: 0 0.7em 1.1em -0.7em rgba(70, 24, 140, 0.5);
  transform: translateZ(calc(var(--mxac-glass-profile-3d-float) * 1em));
}
.mxac-root .mxac-glass-profile-3d-stat {
  flex: 1 1 0;
  padding: 0 0.3em;
}
.mxac-root .mxac-glass-profile-3d-stat + .mxac-glass-profile-3d-stat { border-left: 1px solid rgba(29, 20, 66, 0.14); }
.mxac-root .mxac-glass-profile-3d-value,
.mxac-root .mxac-glass-profile-3d-label {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-glass-profile-3d-value {
  font-size: 1.12em;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.mxac-root .mxac-glass-profile-3d-label {
  color: rgba(29, 20, 66, 0.8);
  font-size: max(0.74em, 11px);
  font-weight: 500;
}
.mxac-root .mxac-glass-profile-3d-action {
  appearance: none;
  grid-area: act;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45em;
  width: 100%;
  min-height: 2.6em;
  margin: 0;
  padding: 0.3em 1.2em;
  border: 0;
  border-radius: 1.3em;
  background: linear-gradient(120deg, #2b1a66, #5b2fb8);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0.9em 1.3em -0.6em rgba(60, 20, 140, 0.8);
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: max(1em, 12px);
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: 0;
  text-transform: none;
  touch-action: manipulation;
  transform: translateZ(calc(var(--mxac-glass-profile-3d-float) * 1.4em));
  transition: transform 0.35s cubic-bezier(0.3, 1.5, 0.5, 1), background-color 0.3s, color 0.3s;
}
.mxac-root .mxac-glass-profile-3d-action[aria-pressed="true"] {
  background: rgba(255, 255, 255, 0.82);
  color: #3a1f8a;
}
.mxac-root .mxac-glass-profile-3d-action:active { transform: translateZ(calc(var(--mxac-glass-profile-3d-float) * 0.7em)) scale(0.98); }
.mxac-root .mxac-glass-profile-3d-action:focus-visible {
  outline: 2px solid #1d1442;
  outline-offset: 2px;
}
@media (hover: hover) {
  .mxac-root .mxac-glass-profile-3d-action:hover:not(:active) { transform: translateZ(calc(var(--mxac-glass-profile-3d-float) * 2.1em)); }
}

/* Low boxes: a card in landscape format. */
@container (max-height: 300px) and (min-aspect-ratio: 1) {
  .mxac-root .mxac-glass-profile-3d {
    --mxac-glass-profile-3d-w: 22;
    --mxac-glass-profile-3d-h: 13.6;
    --mxac-glass-profile-3d-float: 0.6;
    font-size: min(20px, 84cqh / 13.6, 88cqw / 22);
    text-align: left;
  }
  .mxac-root .mxac-glass-profile-3d-body {
    grid-template: "avatar who" auto "stats stats" 1fr "act act" auto / auto minmax(0, 1fr);
    gap: 0.6em 1em;
    padding: 1.2em 1.6em 1.3em;
  }
  .mxac-root .mxac-glass-profile-3d-avatar { width: 4.6em; height: 4.6em; }
  .mxac-root .mxac-glass-profile-3d-stats { padding: 0.45em 0; text-align: center; }
  .mxac-root .mxac-glass-profile-3d-action { min-height: 2.4em; }
}
@container (max-height: 215px) and (min-aspect-ratio: 1) {
  .mxac-root .mxac-glass-profile-3d {
    --mxac-glass-profile-3d-w: 20;
    --mxac-glass-profile-3d-h: 9;
    font-size: min(20px, 82cqh / 9, 86cqw / 20);
  }
  .mxac-root .mxac-glass-profile-3d-body {
    grid-template: "avatar who" 1fr "avatar act" auto / auto minmax(0, 1fr);
    gap: 0.5em 1.1em;
    padding: 1.1em 1.5em 1.2em;
  }
  .mxac-root .mxac-glass-profile-3d-avatar { width: 6.2em; height: 6.2em; }
  .mxac-root .mxac-glass-profile-3d-stats { display: none; }
  .mxac-root .mxac-glass-profile-3d-action { min-height: 2.2em; }
}
@container (min-aspect-ratio: 12 / 5) and (min-width: 700px) and (min-height: 240px) {
  .mxac-root .mxac-glass-profile-3d {
    --mxac-glass-profile-3d-w: 34;
    --mxac-glass-profile-3d-h: 13;
    --mxac-glass-profile-3d-float: 0.7;
    font-size: min(28px, 80cqh / 13, 80cqw / 34);
    text-align: left;
  }
  .mxac-root .mxac-glass-profile-3d-body {
    grid-template: "avatar who act" 1fr "avatar stats stats" auto / auto minmax(0, 1fr) auto;
    gap: 1em 1.8em;
    padding: 1.7em 2.2em;
  }
  .mxac-root .mxac-glass-profile-3d-body[data-bare="true"] .mxac-glass-profile-3d-who { grid-row: 1 / -1; }
  .mxac-root .mxac-glass-profile-3d-avatar { width: 8.6em; height: 8.6em; }
  .mxac-root .mxac-glass-profile-3d-stats { padding: 0.65em 0; text-align: center; }
  .mxac-root .mxac-glass-profile-3d-action { width: auto; min-height: 2.5em; }
  .mxac-root .mxac-glass-profile-3d-name {
    display: -webkit-box;
    white-space: normal;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
}
`,
};
