export const realisticSwitchStyles = {
  id: "realistic-switch",
  css: `
.mxac-root .mxac-realistic-switch {
  --mxac-realistic-switch-cols: var(--mxac-realistic-switch-wide);
  --mxac-realistic-switch-rows: var(--mxac-realistic-switch-wide-rows);
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: grid;
  place-content: safe center;
  overflow: auto;
  scrollbar-width: none;
  background: var(--mxac-realistic-switch-background);
  color: #c9ccd2;
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(9px, min(95cqw / (var(--mxac-realistic-switch-cols) * 5.2 + 1.8), 94cqh / (var(--mxac-realistic-switch-rows) * 9.5 + 1.8)), 42px);
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-realistic-switch {
    --mxac-realistic-switch-cols: var(--mxac-realistic-switch-tall);
    --mxac-realistic-switch-rows: var(--mxac-realistic-switch-tall-rows);
  }
}
.mxac-root .mxac-realistic-switch-panel {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  /* A short last row sits in the middle. */
  justify-content: center;
  box-sizing: border-box;
  width: calc(var(--mxac-realistic-switch-cols) * 5.2em + 1.82em);
  padding: 0.9em;
  border-radius: 1.1em;
  background:
    repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.018) 0 1px, transparent 1px 3px, rgba(0, 0, 0, 0.05) 3px 4px, transparent 4px 7px),
    radial-gradient(120% 90% at 50% -10%, rgba(255, 255, 255, 0.13), transparent 60%),
    linear-gradient(180deg, #35373c, #222327 55%, #1a1b1e);
  box-shadow:
    inset 0 0.06em 0.04em rgba(255, 255, 255, 0.28),
    inset 0 -0.08em 0.1em rgba(0, 0, 0, 0.7),
    0 0.5em 0.7em rgba(0, 0, 0, 0.35),
    0 1.6em 2.4em rgba(0, 0, 0, 0.45);
}
.mxac-root .mxac-realistic-switch-screw {
  position: absolute;
  width: 0.62em;
  height: 0.62em;
  border-radius: 50%;
  background:
    linear-gradient(var(--mxac-realistic-switch-slot), transparent 42%, #0c0c0e 43% 57%, transparent 58%),
    radial-gradient(circle at 35% 25%, #85888f, #43454a 55%, #26272a);
  box-shadow: 0 0 0 0.09em rgba(0, 0, 0, 0.5), 0 0.07em 0 0.09em rgba(255, 255, 255, 0.09);
}
.mxac-root .mxac-realistic-switch-item {
  --mxac-realistic-switch-tip: -12deg;
  position: relative;
  display: flex;
  flex-direction: column;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  width: 5.2em;
  height: 9.5em;
  margin: 0;
  padding: 0.55em 0 0;
  border: 0;
  border-radius: 0.8em;
  background: none;
  appearance: none;
  color: inherit;
  font: inherit;
  text-align: center;
  cursor: pointer;
  outline: 0 solid transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] {
  --mxac-realistic-switch-tip: 12deg;
}
.mxac-root .mxac-realistic-switch-item:active:not(:disabled) {
  --mxac-realistic-switch-tip: -5deg;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"]:active:not(:disabled) {
  --mxac-realistic-switch-tip: 5deg;
}
.mxac-root .mxac-realistic-switch-item:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.mxac-root .mxac-realistic-switch-item:focus-visible {
  outline: max(2px, 0.1em) solid #fff;
  outline-offset: -0.12em;
}
.mxac-root .mxac-realistic-switch-scene {
  position: relative;
  display: block;
  flex: none;
  width: 4.3em;
  height: 7.1em;
  perspective: 24em;
}
.mxac-root .mxac-realistic-switch-unit {
  position: absolute;
  inset: 0;
  display: block;
  transform: rotateX(20deg);
  transform-style: preserve-3d;
}
/* Light of the lamps on the metal around the housing. */
.mxac-root .mxac-realistic-switch-spill {
  position: absolute;
  inset: -1.6em -1.5em;
  display: block;
  opacity: 0;
  transition: opacity 260ms ease-out;
}
.mxac-root .mxac-realistic-switch-spill[data-for="on"] {
  background: radial-gradient(50% 40% at 50% 40%, var(--mxac-realistic-switch-on), transparent);
}
.mxac-root .mxac-realistic-switch-spill[data-for="off"] {
  background: radial-gradient(46% 32% at 50% 68%, var(--mxac-realistic-switch-off), transparent);
  opacity: 0.16;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-spill[data-for="on"] {
  opacity: 0.3;
  transition-delay: 90ms;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-spill[data-for="off"] {
  opacity: 0;
}
.mxac-root .mxac-realistic-switch-bezel {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: 0.72em;
  background: linear-gradient(180deg, #55585f, #26272b 22%, #17181a 70%, #3b3d42);
  box-shadow:
    0 0.1em 0.12em rgba(0, 0, 0, 0.75),
    0 0.35em 0.7em rgba(0, 0, 0, 0.5),
    0 0 0 0.05em #0b0b0c,
    inset 0 0.06em 0.05em rgba(255, 255, 255, 0.35);
}
.mxac-root .mxac-realistic-switch-bezel::after {
  content: "";
  position: absolute;
  inset: 0.34em;
  border-radius: 0.44em;
  background: #050506;
  box-shadow:
    inset 0 0.3em 0.5em #000,
    0 0.05em 0.02em rgba(255, 255, 255, 0.16);
}
/* The raised end of the rocker throws this on the bezel and the panel. */
.mxac-root .mxac-realistic-switch-shadow {
  position: absolute;
  left: 0.3em;
  right: 0.3em;
  top: 92%;
  height: 1.7em;
  display: block;
  border-radius: 0 0 40% 40% / 0 0 100% 100%;
  background: radial-gradient(60% 100% at 50% 0, rgba(0, 0, 0, 0.85), rgba(0, 0, 0, 0.45) 55%, transparent);
  opacity: 0.25;
  transform: scaleY(0.4);
  transform-origin: 50% 0;
  transition: transform 300ms cubic-bezier(0.3, 1.3, 0.5, 1), opacity 300ms ease-out;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-shadow {
  opacity: 1;
  transform: none;
}
.mxac-root .mxac-realistic-switch-rocker {
  position: absolute;
  left: 0.52em;
  right: 0.52em;
  top: 0.56em;
  bottom: 0.56em;
  display: block;
  transform: translateZ(0.3em) rotateX(var(--mxac-realistic-switch-tip));
  transform-style: preserve-3d;
  transition: transform 340ms cubic-bezier(0.25, 1.75, 0.45, 1);
}
.mxac-root .mxac-realistic-switch-item:active:not(:disabled) .mxac-realistic-switch-rocker {
  transition: transform 110ms ease-out;
}
/* Two faces that meet at a shallow V: pressing one end lays it flush and lifts the other. */
.mxac-root .mxac-realistic-switch-face {
  position: absolute;
  left: 0;
  right: 0;
  height: 50.2%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mxac-root .mxac-realistic-switch-face[data-end="top"] {
  top: 0;
  border-radius: 0.24em 0.24em 0 0;
  background: linear-gradient(180deg, #3a3c41, #2a2b2f 40%, #1f2023);
  box-shadow: inset 0 0.07em 0.05em rgba(255, 255, 255, 0.34), inset 0.05em 0 0.06em rgba(255, 255, 255, 0.1), inset -0.05em 0 0.06em rgba(255, 255, 255, 0.1);
  transform: rotateX(-12deg);
  transform-origin: 50% 100%;
}
.mxac-root .mxac-realistic-switch-face[data-end="bottom"] {
  bottom: 0;
  border-radius: 0 0 0.16em 0.16em;
  background: linear-gradient(180deg, #212225, #2b2c30 55%, #35373b);
  box-shadow: inset 0 -0.07em 0.05em rgba(255, 255, 255, 0.3), inset 0.05em 0 0.06em rgba(255, 255, 255, 0.1), inset -0.05em 0 0.06em rgba(255, 255, 255, 0.1);
  transform: rotateX(12deg);
  transform-origin: 50% 0;
  transform-style: preserve-3d;
}
.mxac-root .mxac-realistic-switch-light {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  transition: opacity 300ms ease-out;
}
.mxac-root .mxac-realistic-switch-face[data-end="top"] .mxac-realistic-switch-light {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0.55));
}
.mxac-root .mxac-realistic-switch-face[data-end="bottom"] .mxac-realistic-switch-light {
  background:
    radial-gradient(90% 60% at 50% 100%, rgba(255, 255, 255, 0.28), transparent),
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.2));
  opacity: 0;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-face[data-end="top"] .mxac-realistic-switch-light {
  opacity: 0;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-face[data-end="bottom"] .mxac-realistic-switch-light {
  opacity: 1;
}
/* A soft window reflection that slides over the face as its angle changes. */
.mxac-root .mxac-realistic-switch-sheen {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  border-radius: inherit;
}
.mxac-root .mxac-realistic-switch-sheen::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 60%;
  background: linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.11) 45%, rgba(255, 255, 255, 0.11) 55%, transparent);
  transform: translateY(-85%);
  transition: transform 420ms cubic-bezier(0.3, 1.2, 0.5, 1);
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-sheen::before {
  transform: translateY(110%);
}
.mxac-root .mxac-realistic-switch-wall {
  position: absolute;
  top: calc(100% - 0.02em);
  left: 0;
  right: 0;
  height: 1.5em;
  display: block;
  border-radius: 0.1em 0.1em 0 0;
  background:
    linear-gradient(90deg, rgba(0, 0, 0, 0.55), transparent 10% 90%, rgba(0, 0, 0, 0.55)),
    linear-gradient(180deg, #3d3f44 0, #1b1c1f 10%, #0c0c0e 75%, #060607);
  transform: rotateX(-116deg);
  transform-origin: 50% 0;
}
.mxac-root .mxac-realistic-switch-lamp {
  position: relative;
  display: block;
  box-sizing: border-box;
}
.mxac-root .mxac-realistic-switch-lamp[data-for="on"] {
  width: 0.46em;
  height: 1.4em;
  border-radius: 0.14em;
  background: #101113;
  box-shadow: inset 0 0.08em 0.12em #000, 0 0.04em 0 rgba(255, 255, 255, 0.16);
}
.mxac-root .mxac-realistic-switch-lamp[data-for="off"] {
  width: 1.24em;
  height: 1.24em;
  border: 0.25em solid #101113;
  border-radius: 50%;
  box-shadow: 0 0.04em 0 rgba(255, 255, 255, 0.16);
}
.mxac-root .mxac-realistic-switch-lamp::before,
.mxac-root .mxac-realistic-switch-lamp::after {
  content: "";
  position: absolute;
  opacity: 0;
  transition: opacity 180ms ease-out;
}
.mxac-root .mxac-realistic-switch-lamp[data-for="on"]::before {
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(70% 60% at 50% 50%, rgba(255, 255, 255, 0.85), transparent), var(--mxac-realistic-switch-on);
  box-shadow: 0 0 0.22em var(--mxac-realistic-switch-on), 0 0 0.8em var(--mxac-realistic-switch-on);
}
.mxac-root .mxac-realistic-switch-lamp[data-for="off"]::before {
  inset: -0.25em;
  border: 0.25em solid var(--mxac-realistic-switch-off);
  border-radius: inherit;
  box-shadow: 0 0 0.18em var(--mxac-realistic-switch-off), 0 0 0.6em var(--mxac-realistic-switch-off), inset 0 0 0.4em var(--mxac-realistic-switch-off);
}
.mxac-root .mxac-realistic-switch-lamp[data-for="off"]::after {
  inset: -0.17em;
  border: 0.08em solid rgba(255, 255, 255, 0.7);
  border-radius: inherit;
}
/* Glow on the plastic around the lamp. */
.mxac-root .mxac-realistic-switch-halo {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  opacity: 0;
  transition: opacity 260ms ease-out;
}
.mxac-root .mxac-realistic-switch-halo[data-for="on"] {
  background: radial-gradient(75% 65% at 50% 50%, var(--mxac-realistic-switch-on), transparent);
}
.mxac-root .mxac-realistic-switch-halo[data-for="off"] {
  background: radial-gradient(65% 65% at 50% 50%, var(--mxac-realistic-switch-off), transparent);
}
.mxac-root .mxac-realistic-switch-item[aria-checked="false"] .mxac-realistic-switch-lamp[data-for="off"]::before,
.mxac-root .mxac-realistic-switch-item[aria-checked="false"] .mxac-realistic-switch-lamp[data-for="off"]::after,
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-lamp[data-for="on"]::before {
  opacity: 1;
  transition: opacity 120ms ease-in 90ms;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="true"] .mxac-realistic-switch-halo[data-for="on"] {
  opacity: 0.34;
  transition-delay: 90ms;
}
.mxac-root .mxac-realistic-switch-item[aria-checked="false"] .mxac-realistic-switch-halo[data-for="off"] {
  opacity: 0.2;
  transition-delay: 90ms;
}
.mxac-root .mxac-realistic-switch-label {
  position: relative;
  z-index: 1;
  display: -webkit-box;
  width: 100%;
  box-sizing: border-box;
  margin: auto 0;
  padding: 0.12em 0.2em 0.24em;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: max(11px, 0.72em);
  font-weight: 600;
  line-height: 1.16;
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
  text-shadow: 0 0.08em 0 rgba(0, 0, 0, 0.8);
  white-space: normal;
}
@media (hover: hover) {
  .mxac-root .mxac-realistic-switch-item:hover:not(:disabled) .mxac-realistic-switch-label {
    color: #fff;
  }
}
`,
};
