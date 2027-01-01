import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "sci-fi-cards",
  css: `
.mxac-root .mxac-sci-fi-cards {
  position: relative;
  height: 100%;
  /* Not "hidden": focusing a button that waits outside the box must not scroll it. */
  overflow: clip;
  background:
    radial-gradient(75% 60% at 50% 74%, rgba(38, 66, 150, 0.34), transparent 72%),
    linear-gradient(180deg, #03040b 0%, #080d20 73%, #050813 74%, #02030a 100%);
  font-family: ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, monospace;
  color: #eaf0ff;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-sci-fi-cards-floor {
  position: absolute;
  top: 73.5%;
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
  perspective: 60cqh;
  perspective-origin: 50% 0;
  pointer-events: none;
}

.mxac-root .mxac-sci-fi-cards-floor::before {
  content: "";
  position: absolute;
  top: 0;
  left: -75%;
  width: 250%;
  height: 90cqh;
  background:
    repeating-linear-gradient(90deg, rgba(112, 150, 255, 0.4) 0 1px, transparent 1px 7cqh),
    repeating-linear-gradient(0deg, rgba(112, 150, 255, 0.4) 0 1px, transparent 1px 7cqh);
  -webkit-mask-image: radial-gradient(50% 78% at 50% 0, #000, transparent);
  mask-image: radial-gradient(50% 78% at 50% 0, #000, transparent);
  transform: rotateX(72deg);
  transform-origin: 50% 0;
}

.mxac-root .mxac-sci-fi-cards-floor::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(140, 170, 255, 0.55), transparent);
}

.mxac-root .mxac-sci-fi-cards-list {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: safe center;
  gap: clamp(
    1.9em,
    (100cqw - 2.2em - 10em * var(--mxac-sci-fi-cards-n)) / var(--mxac-sci-fi-cards-n),
    4.4em
  );
  height: 100%;
  margin: 0;
  padding: max(1.3em, 50cqh - 8em) 1.1em 0;
  overflow-x: auto;
  overflow-y: clip;
  scrollbar-width: thin;
  list-style: none;
  font-size: clamp(
    max(8.2px, min(var(--mxac-sci-fi-cards-floor), 100cqh / 17.6)),
    min(100cqh / 17.6, 100cqw / (11.9 * var(--mxac-sci-fi-cards-n) + 0.3)),
    26px
  );
}

.mxac-root .mxac-sci-fi-cards-item {
  position: relative;
  z-index: 1;
  flex: none;
  width: 10em;
  height: 12.5em;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mxac-root .mxac-sci-fi-cards-item::marker {
  content: "";
}

.mxac-root .mxac-sci-fi-cards-wide {
  display: none;
}

.mxac-root .mxac-sci-fi-cards-pool {
  position: absolute;
  z-index: -1;
  top: calc(100% - 1.1em);
  left: -11%;
  width: 122%;
  height: 4.4em;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--mxac-sci-fi-cards-color), transparent 22%),
    color-mix(in srgb, var(--mxac-sci-fi-cards-color), transparent 74%) 46%,
    transparent
  );
  opacity: calc(0.42 * var(--mxac-sci-fi-cards-glow));
  transform: scale(0.84, 0.72);
  pointer-events: none;
  transition: opacity 0.5s ease, transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* Only the strip of the mirrored frame that the floor shows, so it adds no scroll height. */
.mxac-root .mxac-sci-fi-cards-mirror {
  position: absolute;
  top: calc(100% + 0.5em);
  left: 0;
  display: block;
  width: 100%;
  height: min(4em, 100cqh - 100% - max(1.3em, 50cqh - 8em) - 0.5em);
  overflow: clip;
  pointer-events: none;
}

.mxac-root .mxac-sci-fi-cards-reflection {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: 100%;
  height: 12.5em;
  opacity: 0.2;
  -webkit-mask-image: linear-gradient(0deg, #000, transparent 32%);
  mask-image: linear-gradient(0deg, #000, transparent 32%);
  transform: scaleY(-1);
  transition: opacity 0.5s ease, transform 0.55s cubic-bezier(0.2, 0.9, 0.25, 1);
}

.mxac-root .mxac-sci-fi-cards-card {
  position: absolute;
  inset: 0;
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
  font: inherit;
  line-height: 1.3;
  letter-spacing: 0;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  color: inherit;
  cursor: pointer;
  transition: transform 0.55s cubic-bezier(0.2, 0.9, 0.25, 1);
}

.mxac-root .mxac-sci-fi-cards-panel {
  position: absolute;
  inset: 0.15em;
  display: block;
  overflow: hidden;
  clip-path: polygon(0 0, calc(100% - 1.3em) 0, 100% 1.3em, 100% 100%, 1.3em 100%, 0 calc(100% - 1.3em));
  background:
    repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.028) 0 1px, transparent 1px 0.2em),
    linear-gradient(
      170deg,
      color-mix(in srgb, var(--mxac-sci-fi-cards-color), #070b1a 88%),
      #050815 46%,
      color-mix(in srgb, var(--mxac-sci-fi-cards-color), #040612 90%)
    );
}

/* Light from the glyph on the panel; brighter while the card is powered up. */
.mxac-root .mxac-sci-fi-cards-panel::before {
  content: "";
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      5.4em 5em at var(--mxac-sci-fi-cards-gx) var(--mxac-sci-fi-cards-gy),
      color-mix(in srgb, var(--mxac-sci-fi-cards-color), transparent 52%),
      transparent
    ),
    linear-gradient(0deg, color-mix(in srgb, var(--mxac-sci-fi-cards-color), transparent 74%), transparent 34%);
  opacity: calc(0.34 * var(--mxac-sci-fi-cards-glow));
  transition: opacity 0.45s ease;
}

.mxac-root .mxac-sci-fi-cards-scan {
  position: absolute;
  inset: 0;
  display: block;
  background: linear-gradient(
    0deg,
    color-mix(in srgb, var(--mxac-sci-fi-cards-color), #fff 62%) 0 0.1em,
    color-mix(in srgb, var(--mxac-sci-fi-cards-color), transparent 62%) 0.1em,
    transparent 30%
  );
  transform: translateY(-101%);
}

@keyframes mxac-sci-fi-cards-scan {
  0% { transform: translateY(-101%); }
  52%, 100% { transform: translateY(32%); }
}

.mxac-root .mxac-sci-fi-cards-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: var(--mxac-sci-fi-cards-color);
  pointer-events: none;
}

.mxac-root .mxac-sci-fi-cards-blur {
  filter: blur(0.42em);
  opacity: calc(0.45 * var(--mxac-sci-fi-cards-glow));
  transition: opacity 0.45s ease;
}

.mxac-root .mxac-sci-fi-cards-faint {
  stroke-width: 1.4;
  opacity: 0.42;
}

.mxac-root .mxac-sci-fi-cards-inner {
  stroke-width: 1;
  opacity: 0.2;
}

.mxac-root .mxac-sci-fi-cards-line {
  stroke: color-mix(in srgb, var(--mxac-sci-fi-cards-color), #fff 26%);
  stroke-width: 4;
  stroke-dasharray: 101 101;
  stroke-dashoffset: 62;
  transition: stroke-dashoffset 0.55s cubic-bezier(0.65, 0, 0.2, 1);
}

.mxac-root .mxac-sci-fi-cards-detail {
  fill: var(--mxac-sci-fi-cards-color);
  stroke: none;
}

.mxac-root .mxac-sci-fi-cards-emblem {
  position: absolute;
  top: var(--mxac-sci-fi-cards-gy);
  left: var(--mxac-sci-fi-cards-gx);
  display: block;
  width: 5em;
  height: 5em;
  margin: -2.5em 0 0 -2.5em;
}

/* The ring is its own layer, so turning it costs no repaint. */
.mxac-root .mxac-sci-fi-cards-ring {
  position: absolute;
  inset: -0.65em;
  display: block;
  opacity: 0.5;
  will-change: transform;
  animation: mxac-sci-fi-cards-turn 26s linear infinite;
}

.mxac-root .mxac-sci-fi-cards-ring svg {
  display: block;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--mxac-sci-fi-cards-color);
}

@keyframes mxac-sci-fi-cards-turn {
  to { transform: rotate(360deg); }
}

.mxac-root .mxac-sci-fi-cards-glyph {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: color-mix(in srgb, var(--mxac-sci-fi-cards-color), #fff 12%);
  transform: scale(0.9);
  transition: transform 0.55s cubic-bezier(0.2, 1.3, 0.4, 1), opacity 0.45s ease;
}

.mxac-root .mxac-sci-fi-cards-haze {
  filter: blur(0.36em);
  opacity: calc(0.55 * var(--mxac-sci-fi-cards-glow));
}

.mxac-root .mxac-sci-fi-cards-part {
  transition: transform 0.5s cubic-bezier(0.2, 1.4, 0.4, 1);
}

.mxac-root .mxac-sci-fi-cards-core {
  fill: #fff;
  transform-origin: 50px 50px;
  transform: scale(0.8);
  transition: transform 0.5s cubic-bezier(0.2, 1.4, 0.4, 1);
}

.mxac-root .mxac-sci-fi-cards-copy {
  position: absolute;
  right: 0.9em;
  bottom: 1em;
  left: 0.9em;
  display: block;
}

.mxac-root .mxac-sci-fi-cards-title {
  display: block;
  overflow: hidden;
  font-size: max(0.98em * var(--mxac-sci-fi-cards-fit, 1), 10.5px);
  font-weight: 700;
  /* Shrunk titles give up some of their tracking first. */
  --mxac-sci-fi-cards-track: calc(0.16em - (1 - var(--mxac-sci-fi-cards-fit, 1)) * 0.42em);
  letter-spacing: var(--mxac-sci-fi-cards-track);
  text-indent: var(--mxac-sci-fi-cards-track);
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
  color: #fff;
}

.mxac-root .mxac-sci-fi-cards-text {
  display: block;
  overflow: hidden;
  font-size: max(0.64em, 10.5px);
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: color-mix(in srgb, var(--mxac-sci-fi-cards-color), #fff 58%);
}

.mxac-root .mxac-sci-fi-cards-meter {
  display: block;
  width: 5.6em;
  height: 0.26em;
  margin: 0.42em auto 0;
  overflow: hidden;
  background: color-mix(in srgb, var(--mxac-sci-fi-cards-color), transparent 76%);
  -webkit-mask-image: repeating-linear-gradient(90deg, #000 0 0.4em, transparent 0.4em 0.52em);
  mask-image: repeating-linear-gradient(90deg, #000 0 0.4em, transparent 0.4em 0.52em);
}

.mxac-root .mxac-sci-fi-cards-meter::before {
  content: "";
  display: block;
  height: 100%;
  background: color-mix(in srgb, var(--mxac-sci-fi-cards-color), #fff 20%);
  transform: scaleX(0.278);
  transform-origin: 0 50%;
  transition: transform 0.7s cubic-bezier(0.3, 0.1, 0.2, 1);
}

/* Powered up: hovered, tapped or focused from the keyboard. */
.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) {
  z-index: 2;
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-card {
  transform: translateY(-0.55em);
}

.mxac-root .mxac-sci-fi-cards-item .mxac-sci-fi-cards-card:active {
  transform: translateY(-0.2em) scale(0.985);
  transition-duration: 0.12s;
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-pool {
  opacity: var(--mxac-sci-fi-cards-glow);
  transform: none;
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-reflection {
  opacity: 0.42;
  transform: translateY(0.55em) scaleY(-1);
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-line {
  stroke-dashoffset: 0;
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) :is(.mxac-sci-fi-cards-blur, .mxac-sci-fi-cards-haze) {
  opacity: var(--mxac-sci-fi-cards-glow);
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-panel::before {
  opacity: var(--mxac-sci-fi-cards-glow);
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-scan {
  animation: mxac-sci-fi-cards-scan 2.4s cubic-bezier(0.45, 0.1, 0.5, 0.9) infinite;
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-glyph {
  transform: scale(1);
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-part {
  transform: translateY(-4px);
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-part-prism {
  transform: translateX(-4px);
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-core {
  transform: scale(1.12);
}

.mxac-root .mxac-sci-fi-cards-item:is([data-active="true"], :has(:focus-visible)) .mxac-sci-fi-cards-meter::before {
  transform: none;
}

.mxac-root .mxac-sci-fi-cards-card:focus-visible .mxac-sci-fi-cards-inner {
  stroke: #fff;
  stroke-width: 2.4;
  opacity: 1;
}

.mxac-root .mxac-sci-fi-cards-item {
  --mxac-sci-fi-cards-gx: 50%;
  --mxac-sci-fi-cards-gy: 5em;
}

@container (max-height: 199px) {
  .mxac-root .mxac-sci-fi-cards-text {
    display: none;
  }
}

/* Tall boxes: wide panels stacked, the glyph on the left. */
@container (aspect-ratio < 4 / 5) {
  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-list {
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    gap: 1.8em;
    padding: 1em 0 1.6em;
    overflow-x: clip;
    overflow-y: auto;
    font-size: clamp(
      min(var(--mxac-sci-fi-cards-floor), 100cqw / 21),
      min(100cqw / 21, 100cqh / (10.8 * var(--mxac-sci-fi-cards-n) + 1.2)),
      26px
    );
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-item {
    --mxac-sci-fi-cards-gx: 4.9em;
    --mxac-sci-fi-cards-gy: 4.5em;
    width: 19em;
    height: 9em;
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-tall {
    display: none;
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-wide {
    display: block;
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-pool {
    top: calc(100% - 1.2em);
    left: -4%;
    width: 108%;
    height: 3em;
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-mirror {
    display: none;
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-copy {
    right: 1.3em;
    bottom: auto;
    left: 9em;
    top: 50%;
    text-align: left;
    transform: translateY(-50%);
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-title {
    font-size: max(1.15em * var(--mxac-sci-fi-cards-fit, 1), 11px);
    text-indent: 0;
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-text {
    font-size: max(0.76em, 10.5px);
  }

  .mxac-root .mxac-sci-fi-cards[data-many] .mxac-sci-fi-cards-meter {
    margin-left: 0;
  }
}
`,
};
