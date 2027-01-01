import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "marquee-rows",
  css: `
.mxac-root .mxac-marquee-rows {
  /* Height of a row of size 1: the rows together fill the box, whatever their number. */
  --mxac-marquee-rows-unit: min(calc(100cqh / var(--mxac-marquee-rows-units)), 21cqw);
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  overflow: hidden;
  outline: none;
  background:
    radial-gradient(90% 120% at 50% 0%, color-mix(in srgb, #fff 20%, transparent), transparent 70%),
    var(--mxac-marquee-rows-bg);
  color: var(--mxac-marquee-rows-ink);
  font: 700 calc(var(--mxac-marquee-rows-unit) * 0.45) / 1 ui-rounded, "Avenir Next", "Segoe UI", system-ui, Roboto, sans-serif;
  letter-spacing: -0.01em;
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-marquee-rows:focus-visible {
  box-shadow: inset 0 0 0 3px var(--mxac-marquee-rows-ink);
}
.mxac-root .mxac-marquee-rows .mxac-marquee-rows-row {
  position: relative;
  flex: none;
  box-sizing: content-box;
  height: calc(var(--mxac-marquee-rows-unit) * var(--mxac-marquee-rows-size));
  width: 100%;
  /* The mask ends at this box: room for a highlighted item, which grows a little. */
  margin: calc(var(--mxac-marquee-rows-unit) * -0.16) 0;
  padding: calc(var(--mxac-marquee-rows-unit) * 0.16) 0;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 var(--mxac-marquee-rows-fade), #000 calc(100% - var(--mxac-marquee-rows-fade)), transparent);
  mask-image: linear-gradient(90deg, transparent, #000 var(--mxac-marquee-rows-fade), #000 calc(100% - var(--mxac-marquee-rows-fade)), transparent);
}
.mxac-root .mxac-marquee-rows-track {
  display: flex;
  width: max-content;
  height: 100%;
  animation: mxac-marquee-rows-run 60s linear infinite;
  will-change: transform;
}
@keyframes mxac-marquee-rows-run {
  to { transform: translate3d(-50%, 0, 0); }
}
/* Two equal groups, each at least as wide as the box: half the track is one seamless turn. */
.mxac-root .mxac-marquee-rows-group {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-around;
  min-width: 100cqw;
  height: 100%;
}
.mxac-root .mxac-marquee-rows-row:has([data-lit="hold"]) .mxac-marquee-rows-track,
.mxac-root .mxac-marquee-rows:focus-visible .mxac-marquee-rows-track {
  animation-play-state: paused;
}

.mxac-root .mxac-marquee-rows-item {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  height: 100%;
  margin: 0 calc(var(--mxac-marquee-rows-unit) * 0.13);
  padding: 0;
  border: 0;
  outline: none;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-decoration: none;
  white-space: nowrap;
  cursor: default;
  transition: transform 0.45s cubic-bezier(0.2, 1.5, 0.4, 1), opacity 0.3s, background-color 0.25s, color 0.25s, border-color 0.25s;
}
.mxac-root .mxac-marquee-rows-item[data-live] { cursor: pointer; }
.mxac-root .mxac-marquee-rows-tag {
  gap: 0.42em;
  padding: 0 0.95em 0.06em;
  border: max(1.5px, 0.075em) solid var(--mxac-marquee-rows-ink);
  border-radius: 99em;
}
.mxac-root .mxac-marquee-rows-tag svg {
  flex: none;
  font-size: 1.15em;
}
.mxac-root .mxac-marquee-rows-tag[data-look="1"] {
  background: var(--mxac-marquee-rows-ink);
  color: var(--mxac-marquee-rows-on-ink);
}
.mxac-root .mxac-marquee-rows-tag[data-look="2"] {
  border-color: transparent;
  background: color-mix(in srgb, #fff 82%, var(--mxac-marquee-rows-bg));
  color: #17130a;
}

.mxac-root .mxac-marquee-rows-picture {
  aspect-ratio: 3 / 2;
  overflow: hidden;
  border-radius: calc(var(--mxac-marquee-rows-unit) * 0.36);
  background: var(--mxac-marquee-rows-ink);
}
.mxac-root .mxac-marquee-rows-picture img {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  pointer-events: none;
  transition: filter 0.4s, transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-marquee-rows[data-mono] .mxac-marquee-rows-picture img { filter: grayscale(1) contrast(1.12); }
.mxac-root .mxac-marquee-rows-picture::after {
  position: absolute;
  inset: 0;
  border: 0 solid var(--mxac-marquee-rows-accent);
  border-width: calc(var(--mxac-marquee-rows-unit) * 0.08);
  border-radius: inherit;
  opacity: 0;
  content: "";
  transition: opacity 0.25s;
}
.mxac-root .mxac-marquee-rows-picture > span {
  position: absolute;
  z-index: 1;
  bottom: calc(var(--mxac-marquee-rows-unit) * 0.22);
  left: calc(var(--mxac-marquee-rows-unit) * 0.22);
  padding: 0.34em 0.75em 0.4em;
  border-radius: 99em;
  background: var(--mxac-marquee-rows-accent);
  color: var(--mxac-marquee-rows-on-accent);
  font-size: max(10px, 0.72em);
  opacity: 0;
  transform: translateY(80%);
  transition: transform 0.4s cubic-bezier(0.2, 1.3, 0.4, 1), opacity 0.2s;
}
.mxac-root .mxac-marquee-rows-custom { font-size: 1em; }

/* Highlight. data-lit is set by taps, the arrow keys and the automatic demo. */
.mxac-root .mxac-marquee-rows-item[data-lit] { z-index: 1; transform: scale(1.06); }
.mxac-root .mxac-marquee-rows-tag[data-lit] {
  border-color: var(--mxac-marquee-rows-accent);
  background: var(--mxac-marquee-rows-accent);
  color: var(--mxac-marquee-rows-on-accent);
}
.mxac-root .mxac-marquee-rows[data-mono] .mxac-marquee-rows-picture[data-lit] img { filter: none; }
.mxac-root .mxac-marquee-rows-picture[data-lit] img { transform: scale(1.08); }
.mxac-root .mxac-marquee-rows-picture[data-lit]::after { opacity: 1; }
.mxac-root .mxac-marquee-rows-picture[data-lit] > span { opacity: 1; transform: none; }
@media (hover: hover) {
  .mxac-root .mxac-marquee-rows-row:hover .mxac-marquee-rows-track { animation-play-state: paused; }
  .mxac-root .mxac-marquee-rows-item:hover { z-index: 1; transform: scale(1.06); }
  .mxac-root .mxac-marquee-rows-tag:hover {
    border-color: var(--mxac-marquee-rows-accent);
    background: var(--mxac-marquee-rows-accent);
    color: var(--mxac-marquee-rows-on-accent);
  }
  .mxac-root .mxac-marquee-rows[data-mono] .mxac-marquee-rows-picture:hover img { filter: none; }
  .mxac-root .mxac-marquee-rows-picture:hover img { transform: scale(1.08); }
  .mxac-root .mxac-marquee-rows-picture:hover::after { opacity: 1; }
  .mxac-root .mxac-marquee-rows-picture:hover > span { opacity: 1; transform: none; }
  .mxac-root .mxac-marquee-rows-row:has(.mxac-marquee-rows-item:hover) .mxac-marquee-rows-item:not(:hover) { opacity: 0.45; }
}

.mxac-root .mxac-marquee-rows-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Too low for every row to stay readable: keep the first three. */
@container (max-height: 230px) {
  .mxac-root .mxac-marquee-rows { --mxac-marquee-rows-unit: min(calc(100cqh / var(--mxac-marquee-rows-units-short)), 21cqw); }
  .mxac-root .mxac-marquee-rows-row:nth-child(n + 4) { display: none; }
}
`,
};
