import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "image-slider",
  css: `
.mxac-root .mxac-image-slider {
  --mxac-image-slider-edge: max(14px, 4.6cqw);
  --mxac-image-slider-thumb: clamp(44px, min(9.8cqw, 22cqh), 132px);
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #0b0f14;
  color: #fff;
  font: 500 clamp(11px, min(1.1cqw + 5.5px, 4.2cqh), 19px) / 1.45 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  touch-action: pan-y pinch-zoom;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-image-slider[data-dragging] { cursor: grabbing; }

.mxac-root .mxac-image-slider-pictures,
.mxac-root .mxac-image-slider-picture,
.mxac-root .mxac-image-slider-photo,
.mxac-root .mxac-image-slider-shade {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-image-slider-pictures { z-index: 0; isolation: isolate; }
.mxac-root .mxac-image-slider-picture { overflow: hidden; visibility: hidden; }
.mxac-root .mxac-image-slider-picture[data-on="true"] { visibility: visible; }
.mxac-root .mxac-image-slider-picture img {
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
  transform: scale(1.07);
  animation: mxac-image-slider-drift 22s ease-in-out infinite alternate;
  pointer-events: none;
}
/* Every other picture drifts the other way. */
.mxac-root .mxac-image-slider-picture:nth-child(even) img { animation-direction: alternate-reverse; }
@keyframes mxac-image-slider-drift {
  from { transform: scale(1.07) translate(-0.9%, 0.6%); }
  to { transform: scale(1.15) translate(1.6%, -1.4%); }
}
.mxac-root .mxac-image-slider-shade {
  background:
    radial-gradient(76% 104% at 0% 100%, rgba(5, 13, 22, 0.84), rgba(5, 13, 22, 0.54) 50%, rgba(5, 13, 22, 0.18) 80%, transparent),
    linear-gradient(0deg, rgba(5, 13, 22, 0.5), transparent 42%);
}
/* A drag pulls the picture a little and the words a little more. */
.mxac-root .mxac-image-slider-pictures { transform: translateX(calc(var(--mxac-image-slider-drag, 0) * 4.5%)); }
.mxac-root .mxac-image-slider-words { transform: translateX(calc(var(--mxac-image-slider-drag, 0) * 9cqw)); }
.mxac-root .mxac-image-slider-strip { transform: translateX(calc(var(--mxac-image-slider-drag, 0) * 16cqw)); }
.mxac-root .mxac-image-slider:not([data-dragging]) :is(.mxac-image-slider-pictures, .mxac-image-slider-words, .mxac-image-slider-strip) {
  transition: transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
}

.mxac-root .mxac-image-slider-words {
  position: absolute;
  z-index: 1;
  right: 42cqw;
  bottom: calc(max(12px, 6cqh) + 4.1em);
  left: var(--mxac-image-slider-edge);
  display: grid;
  align-items: end;
  pointer-events: none;
}
.mxac-root .mxac-image-slider-entry { grid-area: 1 / 1; visibility: hidden; }
.mxac-root .mxac-image-slider-entry[data-on="true"] { visibility: visible; }
.mxac-root .mxac-image-slider-line { overflow: hidden; }
.mxac-root .mxac-image-slider-line > * { display: block; transform-origin: 0 100%; }
.mxac-root .mxac-image-slider-count {
  color: var(--mxac-image-slider-accent);
  font-size: max(11px, 0.86em);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.mxac-root .mxac-image-slider-count span { letter-spacing: 0.1em; }
.mxac-root .mxac-image-slider-count i { color: rgba(255, 255, 255, 0.72); font-style: normal; }
.mxac-root .mxac-image-slider-title {
  width: max-content;
  max-width: 74cqw;
  margin: 0.02em 0 -0.05em -0.05em;
  /* One line as large as fits; a long title takes two smaller ones. */
  font-size: clamp(17px, min(9.4cqw, 21cqh, max(124cqw / var(--mxac-image-slider-letters, 1), min(5.6cqw, 11cqh))), 124px);
  font-weight: 800;
  line-height: 1.12;
  text-shadow: 0 0.03em 0.28em rgba(0, 0, 0, 0.28);
}
/* The padding leaves room for descenders inside the clip. */
.mxac-root .mxac-image-slider-title span { padding: 0 0.12em 0.17em 0.03em; letter-spacing: -0.04em; }
.mxac-root :is(.mxac-image-slider-title, .mxac-image-slider-text) > span {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.mxac-root .mxac-image-slider-text > span { -webkit-line-clamp: 3; }
.mxac-root .mxac-image-slider-text {
  max-width: 27em;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 1px 0.5em rgba(0, 0, 0, 0.45);
  text-wrap: pretty;
}
.mxac-root .mxac-image-slider-more a {
  display: inline-flex;
  align-items: center;
  gap: 0.5em;
  margin: 0.5em 0 0;
  padding: 0.15em 0 0.25em;
  border: 0;
  outline: none;
  background: linear-gradient(currentColor, currentColor) 0 100% / 100% 1px no-repeat;
  color: #fff;
  font: inherit;
  font-weight: 650;
  text-decoration: none;
  pointer-events: auto;
}
.mxac-root .mxac-image-slider-more a:focus-visible { background-size: 100% 3px; color: var(--mxac-image-slider-accent); }
.mxac-root .mxac-image-slider-more svg { transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1); }

.mxac-root .mxac-image-slider-controls {
  position: absolute;
  z-index: 3;
  bottom: max(12px, 6cqh);
  left: var(--mxac-image-slider-edge);
  display: flex;
  gap: 0.55em;
}
.mxac-root .mxac-image-slider-button,
.mxac-root .mxac-image-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  outline: none;
  color: #fff;
  font: inherit;
  cursor: pointer;
  touch-action: inherit;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-image-slider-button {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: max(30px, 2.5em);
  height: max(30px, 2.5em);
  border-radius: 50%;
  background: rgba(10, 15, 22, 0.46);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.36);
  font-size: 1em;
  transition: background-color 0.25s ease, color 0.25s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}
.mxac-root .mxac-image-slider-button > svg:last-child { width: 1.15em; height: 1.15em; }
.mxac-root .mxac-image-slider-button:active { transform: scale(0.92); }
.mxac-root .mxac-image-slider-button:focus-visible {
  box-shadow: 0 0 0 2px #0b0f14, 0 0 0 4px var(--mxac-image-slider-accent);
}
.mxac-root .mxac-image-slider-play { background: none; box-shadow: none; }
.mxac-root .mxac-image-slider-play > svg:first-child {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: rgba(10, 15, 22, 0.46);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2);
  transform: rotate(-90deg);
}
.mxac-root .mxac-image-slider-play > svg:last-child { position: relative; }
.mxac-root .mxac-image-slider-play circle {
  fill: none;
  stroke: var(--mxac-image-slider-accent);
  stroke-width: 2.6;
  stroke-dasharray: 1.01;
  stroke-dashoffset: calc(1.01 - var(--mxac-image-slider-progress, 0));
}

.mxac-root .mxac-image-slider-strip {
  position: absolute;
  z-index: 2;
  right: 0;
  bottom: max(12px, 6cqh);
  /* A short strip ends at the margin; a long one runs off the box. */
  width: min(38cqw, var(--mxac-image-slider-thumb) * (var(--mxac-image-slider-more) * 1.14 - 0.14) + var(--mxac-image-slider-edge));
  height: calc(var(--mxac-image-slider-thumb) * 1.4);
  pointer-events: none;
}
.mxac-root .mxac-image-slider-thumb {
  position: absolute;
  bottom: 0;
  left: calc(var(--mxac-image-slider-place) * var(--mxac-image-slider-thumb) * 1.14);
  width: var(--mxac-image-slider-thumb);
  height: 100%;
  overflow: hidden;
  border-radius: clamp(7px, calc(var(--mxac-image-slider-thumb) * 0.13), 15px);
  background: #18212c;
  box-shadow: 0 0.5em 1.4em rgba(4, 8, 14, 0.42);
  pointer-events: auto;
}
.mxac-root .mxac-image-slider-thumb[aria-current] { visibility: hidden; }
.mxac-root .mxac-image-slider-thumb img {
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
  transform: scale(1.07);
  transition: transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
}
.mxac-root .mxac-image-slider-thumb::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(0deg, rgba(7, 11, 17, 0.74), transparent 48%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.3);
}
.mxac-root .mxac-image-slider-thumb span {
  position: absolute;
  z-index: 1;
  right: 0.8em;
  bottom: 0.62em;
  left: 0.8em;
  overflow: hidden;
  font-size: max(11px, 0.74em);
  font-weight: 650;
  line-height: 1.3;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (hover: hover) {
  .mxac-root .mxac-image-slider-button:hover { background: #fff; color: #0b0f14; }
  .mxac-root .mxac-image-slider-play:hover { background: none; color: var(--mxac-image-slider-accent); }
  .mxac-root .mxac-image-slider-thumb:hover img { transform: scale(1.2); }
  .mxac-root .mxac-image-slider-more a:hover svg { transform: translateX(0.3em); }
}

/* Small thumbnails are too narrow for a name. */
@container (max-width: 700px) or (max-height: 290px) {
  .mxac-root .mxac-image-slider-thumb span { display: none; }
}
/* A narrow, flat box: no room for the sentence beside the strip. */
@container (max-width: 560px) and (max-height: 330px) {
  .mxac-root .mxac-image-slider-text { display: none; }
}
@container (max-height: 200px) {
  .mxac-root .mxac-image-slider-words { bottom: calc(max(10px, 6cqh) + 3.3em); }
}

/* Upright: controls on top, then the picture breathes, words and strip stacked below. */
@container (aspect-ratio < 1) {
  .mxac-root .mxac-image-slider {
    --mxac-image-slider-edge: max(16px, 6cqw);
    --mxac-image-slider-thumb: clamp(44px, min(19cqw, 13cqh), 120px);
    font-size: clamp(12px, min(4.3cqw, 2.6cqh), 19px);
  }
  .mxac-root .mxac-image-slider-shade {
    background:
      linear-gradient(0deg, rgba(7, 11, 17, 0.9) 12%, rgba(7, 11, 17, 0.66) 38%, transparent 66%),
      linear-gradient(180deg, rgba(7, 11, 17, 0.36), transparent 22%);
  }
  .mxac-root .mxac-image-slider-controls {
    top: max(14px, 2.6cqh);
    right: var(--mxac-image-slider-edge);
    bottom: auto;
    left: var(--mxac-image-slider-edge);
  }
  .mxac-root .mxac-image-slider-play { margin-left: auto; }
  .mxac-root .mxac-image-slider-strip {
    right: 0;
    bottom: max(16px, 3cqh);
    left: var(--mxac-image-slider-edge);
    width: auto;
    height: calc(var(--mxac-image-slider-thumb) * 1.24);
  }
  .mxac-root .mxac-image-slider-words {
    right: var(--mxac-image-slider-edge);
    bottom: calc(max(16px, 3cqh) + var(--mxac-image-slider-thumb) * 1.24 + 1.3em);
  }
  .mxac-root .mxac-image-slider-title { max-width: 88cqw; font-size: clamp(20px, min(18cqw, 12cqh, max(146cqw / var(--mxac-image-slider-letters, 1), min(10cqw, 6cqh))), 120px); }
  .mxac-root .mxac-image-slider-text > span { -webkit-line-clamp: 4; }
}
`,
};
