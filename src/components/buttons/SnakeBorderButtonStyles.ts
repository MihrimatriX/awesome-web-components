import type { ComponentStyles } from "../core/EffectRoot";

const LIT = `:is(:hover, [data-lit], :has(:focus-visible))`;

export const styles: ComponentStyles = {
  id: "snake-border-button",
  css: `
.mxac-root .mxac-snake-border-button-stage {
  --mxac-snake-border-button-tall: 3.9em;
  /* SVG would turn a corner that is too large into an ellipse, CSS into a pill. */
  --mxac-snake-border-button-corner: min(
    var(--mxac-snake-border-button-radius),
    var(--mxac-snake-border-button-tall) / 2
  );
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  grid-template-columns: repeat(var(--mxac-snake-border-button-cols), minmax(0, 12.5em));
  grid-auto-rows: min-content;
  gap: 3.4em 2.3em;
  align-content: safe center;
  justify-content: center;
  padding: 1.1em 1.4em 2.1em;
  overflow: hidden auto;
  scrollbar-width: none;
  isolation: isolate;
  background:
    radial-gradient(90% 70% at 50% 0%, rgba(150, 175, 230, 0.13), transparent 75%),
    linear-gradient(transparent 40%, rgba(0, 0, 0, 0.5)),
    var(--mxac-snake-border-button-bg);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(
    9px,
    min(96cqw / (var(--mxac-snake-border-button-cols) * 15), 92cqh / (var(--mxac-snake-border-button-rows) * 7.2)),
    30px
  );
}
.mxac-root .mxac-snake-border-button-item {
  --mxac-snake-border-button-neon: var(--mxac-snake-border-button-color);
  position: relative;
  display: block;
}
/* Lines and letters of a dark colour would drown in the dark room, so they are lit up. */
@supports (color: oklch(from red l c h)) {
  .mxac-root .mxac-snake-border-button-item {
    --mxac-snake-border-button-neon: oklch(from var(--mxac-snake-border-button-color) max(l, 0.66) c h);
  }
}

/* Light on the wall behind, and the pool it throws on the floor in front. */
.mxac-root .mxac-snake-border-button-wall,
.mxac-root .mxac-snake-border-button-pool {
  position: absolute;
  z-index: -1;
  display: block;
  border-radius: 50%;
  opacity: 0;
  pointer-events: none;
  background: radial-gradient(
    closest-side,
    var(--mxac-snake-border-button-color),
    color-mix(in srgb, var(--mxac-snake-border-button-color) 48%, transparent) 32%,
    color-mix(in srgb, var(--mxac-snake-border-button-color) 14%, transparent) 62%,
    transparent
  );
  transition:
    opacity 0.45s ease,
    transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-snake-border-button-wall {
  inset: -3.4em -3em;
  transform: scale(0.8);
}
.mxac-root .mxac-snake-border-button-pool {
  inset: calc(100% - 1.2em) -3.4em -4.4em;
  transform: scaleX(0.45);
}

/* The same button upside down: the floor is polished. */
.mxac-root .mxac-snake-border-button-mirror {
  position: absolute;
  inset: calc(100% + 0.5em) 0 auto;
  z-index: -1;
  display: block;
  height: 100%;
  opacity: 0.42;
  transform: scaleY(-1);
  pointer-events: none;
  /* Gone before the next row starts, so that no button cuts through a reflection. */
  -webkit-mask-image: linear-gradient(transparent 40%, rgba(0, 0, 0, 0.3) 70%, #000);
  mask-image: linear-gradient(transparent 40%, rgba(0, 0, 0, 0.3) 70%, #000);
}
/* The mask would cut their glow off along a hard square edge. */
.mxac-root .mxac-snake-border-button-mirror :is(.mxac-snake-border-button-spill, .mxac-snake-border-button-fill) {
  box-shadow: none;
}

.mxac-root .mxac-snake-border-button {
  position: relative;
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  border-radius: var(--mxac-snake-border-button-corner);
  outline: none;
  background: none;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: 600 1em / 1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
.mxac-root .mxac-snake-border-button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 5px;
}
.mxac-root .mxac-snake-border-button-body {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  min-height: var(--mxac-snake-border-button-tall);
  place-items: center;
  padding: 0 0.4em;
  border-radius: var(--mxac-snake-border-button-corner);
  background:
    linear-gradient(rgba(255, 255, 255, 0.075), rgba(255, 255, 255, 0.025)),
    var(--mxac-snake-border-button-bg);
  transition: transform 0.4s cubic-bezier(0.2, 1.3, 0.3, 1);
}
.mxac-root .mxac-snake-border-button:active .mxac-snake-border-button-body {
  transform: scale(0.965);
  transition-duration: 0.08s;
}

/* First the light spills in from the closed border, then the whole face is on. */
.mxac-root .mxac-snake-border-button-spill,
.mxac-root .mxac-snake-border-button-fill {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  opacity: 0;
  transition: opacity 0.35s ease;
}
.mxac-root .mxac-snake-border-button-spill {
  box-shadow:
    inset 0 0 1.3em color-mix(in srgb, var(--mxac-snake-border-button-color) 75%, transparent),
    0 0 1.5em color-mix(in srgb, var(--mxac-snake-border-button-color) 60%, transparent);
}
.mxac-root .mxac-snake-border-button-fill {
  background:
    radial-gradient(75% 110% at 50% 45%, rgba(255, 255, 255, 0.62), transparent 78%),
    linear-gradient(rgba(255, 255, 255, 0.24), transparent 55%),
    var(--mxac-snake-border-button-color);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.4),
    0 0 0.9em color-mix(in srgb, var(--mxac-snake-border-button-color) 75%, transparent);
}

.mxac-root .mxac-snake-border-button-line {
  position: absolute;
  top: 1px;
  left: 1px;
  display: block;
  width: calc(100% - 2px);
  height: calc(100% - 2px);
  max-width: none;
  overflow: visible;
  fill: none;
  stroke: var(--mxac-snake-border-button-neon);
}
.mxac-root .mxac-snake-border-button-line rect {
  rx: calc(var(--mxac-snake-border-button-corner) - 1px);
}
.mxac-root .mxac-snake-border-button-track {
  stroke-width: 1;
  opacity: 0.2;
}
/* Every layer starts at a different point and ends at the same one: the head. */
.mxac-root .mxac-snake-border-button-scale {
  stroke-width: var(--mxac-snake-border-button-width);
  stroke-dasharray: var(--mxac-snake-border-button-dash) calc(100px - var(--mxac-snake-border-button-dash));
  opacity: var(--mxac-snake-border-button-alpha);
  transition:
    stroke-dasharray 0.6s cubic-bezier(0.55, 0, 0.2, 1),
    opacity 0.5s ease;
  animation: mxac-snake-border-button-run 3.6s linear infinite;
  animation-delay: var(--mxac-snake-border-button-delay);
}
.mxac-root .mxac-snake-border-button-head {
  stroke: color-mix(in srgb, var(--mxac-snake-border-button-neon) 25%, #fff);
  stroke-linecap: round;
}
/* The glow rides the same outline at the same pace, so it stays with the head. */
.mxac-root .mxac-snake-border-button-orb {
  display: none;
}
@supports (offset-path: inset(0 round 1px)) {
  .mxac-root .mxac-snake-border-button-orb {
    position: absolute;
    top: 0;
    left: 0;
    display: block;
    width: 6.8em;
    height: 6.8em;
    offset-path: inset(1px round var(--mxac-snake-border-button-corner));
    offset-rotate: 0deg;
    background: radial-gradient(
      closest-side,
      color-mix(in srgb, var(--mxac-snake-border-button-neon) 52%, transparent),
      color-mix(in srgb, var(--mxac-snake-border-button-neon) 22%, transparent) 36%,
      color-mix(in srgb, var(--mxac-snake-border-button-neon) 6%, transparent) 70%,
      transparent
    );
    opacity: var(--mxac-snake-border-button-alpha);
    will-change: transform;
    pointer-events: none;
    transition: opacity 0.3s ease;
    animation: mxac-snake-border-button-ride 3.6s linear infinite;
    animation-delay: var(--mxac-snake-border-button-delay);
  }
}
@keyframes mxac-snake-border-button-ride {
  from {
    offset-distance: 0%;
  }
  to {
    offset-distance: 100%;
  }
}
@keyframes mxac-snake-border-button-run {
  from {
    stroke-dashoffset: var(--mxac-snake-border-button-dash);
  }
  to {
    stroke-dashoffset: calc(var(--mxac-snake-border-button-dash) - 100px);
  }
}

.mxac-root .mxac-snake-border-button-label {
  position: relative;
  display: block;
  max-width: 100%;
  /* Padding keeps the glow of the letters from being cut off. */
  padding: 0.6em 0.4em;
  overflow: hidden;
  /* Cancels the letter-spacing after the last letter, which would push the word off centre. */
  margin-right: -0.2em;
  color: color-mix(in srgb, var(--mxac-snake-border-button-neon) 72%, #fff);
  font-size: max(1.12em, 11px);
  letter-spacing: 0.2em;
  text-overflow: ellipsis;
  text-shadow: 0 0 0.9em color-mix(in srgb, var(--mxac-snake-border-button-neon) 55%, transparent);
  white-space: nowrap;
  transition:
    color 0.25s ease,
    text-shadow 0.25s ease;
}

.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-scale {
  stroke-dasharray: 100px 0px;
}
.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-head {
  opacity: 0.7;
}
.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-orb {
  opacity: 0;
}
.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-spill {
  opacity: 1;
  transition-delay: 0.22s;
}
.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-fill {
  opacity: 1;
  transition-delay: 0.44s;
}
.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-wall {
  opacity: 0.34;
  transform: none;
  transition-delay: 0.44s;
}
.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-pool {
  opacity: 0.8;
  transform: none;
  transition-delay: 0.44s;
}
.mxac-root .mxac-snake-border-button-item${LIT} .mxac-snake-border-button-label {
  color: var(--mxac-snake-border-button-ink);
  text-shadow: 0 0 0.9em transparent;
  /* Quick, because halfway the ink and the face have the same brightness. */
  transition-duration: 0.14s;
  transition-delay: 0.5s;
}

/* Tall and almost square boxes: fewer, bigger buttons side by side. */
@container (aspect-ratio < 1.8) {
  .mxac-root .mxac-snake-border-button-stage {
    grid-template-columns: repeat(var(--mxac-snake-border-button-cols-tall), minmax(0, 17em));
    gap: 2.9em 2em;
    font-size: clamp(
      9px,
      min(
        92cqw / (var(--mxac-snake-border-button-cols-tall) * 18.5),
        96cqh / (var(--mxac-snake-border-button-rows-tall) * 6.9)
      ),
      34px
    );
  }
}
@container (aspect-ratio < 0.8) {
  .mxac-root .mxac-snake-border-button-stage {
    --mxac-snake-border-button-tall: 4.8em;
    gap: 4.4em 2em;
  }
}
/* Room to spare above and below: deeper buttons. */
@container (1.8 <= aspect-ratio < 2.7) and (min-height: 300px) {
  .mxac-root .mxac-snake-border-button-stage {
    --mxac-snake-border-button-tall: 5.2em;
  }
}
/* Small boxes: no room for the floor between the rows. */
@container (max-height: 300px) and (aspect-ratio < 1.8) {
  .mxac-root .mxac-snake-border-button-stage {
    gap: 1.9em 1.6em;
    padding-bottom: 1.5em;
    font-size: clamp(
      9px,
      min(
        92cqw / (var(--mxac-snake-border-button-cols-tall) * 17),
        92cqh / (var(--mxac-snake-border-button-rows-tall) * 6)
      ),
      34px
    );
  }
}
@container (max-width: 480px) and (aspect-ratio >= 1.8) {
  .mxac-root .mxac-snake-border-button-stage {
    column-gap: 1.1em;
    padding-inline: 1em;
  }
  .mxac-root .mxac-snake-border-button-body {
    padding-inline: 0.2em;
  }
  .mxac-root .mxac-snake-border-button-label {
    margin-right: -0.08em;
    letter-spacing: 0.08em;
  }
}
`,
};
