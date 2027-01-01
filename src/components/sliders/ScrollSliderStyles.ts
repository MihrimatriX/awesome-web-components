import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "scroll-slider",
  css: `
.mxac-root .mxac-scroll-slider {
  position: absolute;
  inset: 0;
  display: block;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  overflow-x: hidden;
  overflow-y: auto;
  outline: none;
  background: #0b0e0d;
  color: #f4f7f5;
  font: 500 clamp(11px, min(1.9cqw, 4.2cqh), 19px) / 1.4 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  scrollbar-width: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-scroll-slider::-webkit-scrollbar { display: none; }
.mxac-root .mxac-scroll-slider-track {
  height: calc(100cqh + var(--mxac-scroll-slider-count) * max(64cqh, 220px));
}
.mxac-root .mxac-scroll-slider-stage {
  position: sticky;
  top: 0;
  height: 100cqh;
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-scroll-slider:focus-visible .mxac-scroll-slider-stage::after {
  content: "";
  position: absolute;
  z-index: 40;
  inset: 0;
  box-shadow: inset 0 0 0 3px var(--mxac-scroll-slider-accent);
  pointer-events: none;
}
.mxac-root .mxac-scroll-slider-glows > span {
  position: absolute;
  inset: 0;
  display: block;
  background:
    radial-gradient(62% 85% at 50% 50%, color-mix(in srgb, var(--mxac-scroll-slider-glow) 52%, transparent), transparent),
    radial-gradient(45% 70% at 100% 100%, color-mix(in srgb, var(--mxac-scroll-slider-glow) 34%, transparent), transparent);
}
.mxac-root .mxac-scroll-slider-trail {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.mxac-root .mxac-scroll-slider-trail path {
  fill: none;
  stroke: rgba(255, 255, 255, 0.34);
  stroke-width: 1.5;
  stroke-dasharray: 1 8;
  stroke-linecap: round;
}

.mxac-root .mxac-scroll-slider-picture {
  --mxac-scroll-slider-size: min(80cqh, 56cqw);
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--mxac-scroll-slider-size);
  height: var(--mxac-scroll-slider-size);
  margin: calc(var(--mxac-scroll-slider-size) / -2) 0 0 calc(var(--mxac-scroll-slider-size) / -2);
  border-radius: 50%;
  will-change: transform;
}
.mxac-root .mxac-scroll-slider-picture[aria-hidden] { cursor: pointer; }
/* The ring closes in as the picture arrives. */
.mxac-root .mxac-scroll-slider-picture::before {
  content: "";
  position: absolute;
  inset: -3.2%;
  border: 1.5px solid var(--mxac-scroll-slider-accent);
  border-radius: 50%;
  opacity: calc(var(--mxac-scroll-slider-near) * 0.85);
  transform: scale(calc(1.22 - var(--mxac-scroll-slider-near) * 0.22));
}
.mxac-root .mxac-scroll-slider-lens {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 50%;
  background: #16201c;
  box-shadow: 0 1.4em 3em -0.8em rgba(0, 0, 0, 0.7);
}
.mxac-root .mxac-scroll-slider-lens::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: linear-gradient(200deg, transparent 45%, rgba(4, 8, 7, 0.62)), rgba(7, 11, 10, calc(0.46 - var(--mxac-scroll-slider-near) * 0.46));
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
}
/* The picture lags behind its frame, as if the lens moved over it. */
.mxac-root .mxac-scroll-slider-lens img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  transform: translate(calc(var(--mxac-scroll-slider-shift) * -11%), calc(var(--mxac-scroll-slider-shift) * -7%)) scale(calc(1.3 - var(--mxac-scroll-slider-near) * 0.14));
  pointer-events: none;
}

.mxac-root .mxac-scroll-slider-words {
  position: absolute;
  z-index: 20;
  inset: 0;
  pointer-events: none;
}
.mxac-root .mxac-scroll-slider-slide {
  position: absolute;
  bottom: 7cqh;
  left: 5cqw;
  width: 62cqw;
}
.mxac-root .mxac-scroll-slider-line {
  overflow: hidden;
  /* Room for descenders inside the clip. */
  padding-bottom: 0.14em;
}
.mxac-root .mxac-scroll-slider-line > span {
  display: block;
  transform: translateY(calc(var(--mxac-scroll-slider-shift) * 132%));
}
.mxac-root .mxac-scroll-slider-count {
  color: var(--mxac-scroll-slider-accent);
  font-size: max(11px, 0.95em);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.08em;
}
.mxac-root .mxac-scroll-slider-count > span { letter-spacing: inherit; }
.mxac-root .mxac-scroll-slider-title {
  /* Long titles are set smaller, so they stay on their one line. */
  font-size: clamp(18px, min(13cqw, 27cqh, 62cqw / (var(--mxac-scroll-slider-letters) * 0.56)), 150px);
  margin-bottom: -0.22em;
  font-weight: 800;
  line-height: 1.04;
  text-shadow: 0 0.04em 0.3em rgba(0, 0, 0, 0.35);
}
.mxac-root .mxac-scroll-slider-title > span {
  overflow: hidden;
  padding-bottom: 0.2em;
  letter-spacing: -0.045em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-scroll-slider-text {
  max-width: 24em;
  margin-top: 0.25em;
  color: rgba(244, 247, 245, 0.88);
  font-size: max(12px, 1em);
  text-shadow: 0 1px 0.5em rgba(0, 0, 0, 0.55);
}

.mxac-root .mxac-scroll-slider-text > span {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.mxac-root .mxac-scroll-slider-rail {
  position: absolute;
  z-index: 30;
  top: 50%;
  right: max(10px, 2.2cqw);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35em;
  height: min(74cqh, 21em);
  padding: 0.3em;
  border-radius: 99px;
  background: rgba(9, 14, 12, 0.66);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.13), 0 0.6em 1.6em rgba(0, 0, 0, 0.35);
  transform: translateY(-50%);
}
.mxac-root .mxac-scroll-slider-arrow,
.mxac-root .mxac-scroll-slider-stop {
  -webkit-appearance: none;
  appearance: none;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  outline: none;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-scroll-slider-arrow {
  flex: none;
  display: grid;
  place-items: center;
  width: max(26px, 2em);
  height: max(26px, 2em);
  border-radius: 50%;
  color: var(--mxac-scroll-slider-accent);
  font-size: max(13px, 1em);
  transition: background-color 0.2s ease, color 0.2s ease, opacity 0.2s ease;
}
.mxac-root .mxac-scroll-slider-arrow[aria-disabled="true"] { opacity: 0.35; cursor: default; }
@media (hover: hover) {
  .mxac-root .mxac-scroll-slider-arrow:not([aria-disabled="true"]):hover {
    background: var(--mxac-scroll-slider-accent);
    color: #07100b;
  }
  .mxac-root .mxac-scroll-slider-stop:hover::before { background: #fff; transform: scale(1.5); }
}
.mxac-root .mxac-scroll-slider-arrow:focus-visible { box-shadow: 0 0 0 2px #fff; }
.mxac-root .mxac-scroll-slider-gauge {
  position: relative;
  flex: 1;
  width: 4px;
  min-height: 0;
  margin: 0.75em 0;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.16);
}
.mxac-root .mxac-scroll-slider-fill {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  background: linear-gradient(transparent, var(--mxac-scroll-slider-accent) 70%);
  transform: scaleY(var(--mxac-scroll-slider-progress));
  transform-origin: top;
}
.mxac-root .mxac-scroll-slider-thumb {
  position: absolute;
  z-index: 1;
  top: calc(var(--mxac-scroll-slider-progress) * 100%);
  left: 50%;
  display: block;
  width: 0.72em;
  height: 1.7em;
  margin: -0.85em 0 0 -0.36em;
  border-radius: 99px;
  background: var(--mxac-scroll-slider-accent);
  box-shadow: 0 0 1em var(--mxac-scroll-slider-accent);
  pointer-events: none;
}
.mxac-root .mxac-scroll-slider-stop {
  position: absolute;
  left: 50%;
  display: grid;
  place-items: center;
  width: 2.4em;
  height: min(24px, 100% / (var(--mxac-scroll-slider-count) + 0.001));
  border-radius: 8px;
  transform: translate(-50%, -50%);
}
.mxac-root .mxac-scroll-slider-stop::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.55);
  transition: transform 0.2s ease, background-color 0.2s ease;
}
.mxac-root .mxac-scroll-slider-stop:focus-visible { box-shadow: 0 0 0 2px #fff; }

/* Narrow and tall: the picture moves up and the words get the lower part. */
@container (aspect-ratio < 1) {
  .mxac-root .mxac-scroll-slider-picture { --mxac-scroll-slider-size: min(74cqw, 52cqh); top: 42%; left: 46%; }
  .mxac-root .mxac-scroll-slider-trail { top: -8%; left: -4%; }
  .mxac-root .mxac-scroll-slider-slide { bottom: 6cqh; left: 6cqw; width: 74cqw; }
  .mxac-root .mxac-scroll-slider-title { font-size: clamp(18px, min(20cqw, 17cqh, 74cqw / (var(--mxac-scroll-slider-letters) * 0.56)), 120px); }
  .mxac-root .mxac-scroll-slider { font-size: clamp(11px, min(4.2cqw, 2.6cqh), 19px); }
}
/* Too low for everything: the arrows and the description step aside. */
@container (max-height: 210px) {
  .mxac-root .mxac-scroll-slider-text { display: none; }
  .mxac-root .mxac-scroll-slider-rail { height: 84cqh; }
  .mxac-root .mxac-scroll-slider-gauge { margin: 0.5em 0; }
}
`,
};
