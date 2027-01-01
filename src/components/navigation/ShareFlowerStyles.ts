export const shareFlowerStyles = {
  id: "share-flower",
  css: `
.mxac-root .mxac-share-flower {
  /* r: from the middle to the middle of a petal. */
  --mxac-share-flower-r: min(29cqw, 29cqh, 190px);
  --mxac-share-flower-d: calc(var(--mxac-share-flower-r) * var(--mxac-share-flower-size));
  /* Smaller petals leave more room in the middle. */
  --mxac-share-flower-core-d: calc(var(--mxac-share-flower-r) * (2.24 - var(--mxac-share-flower-size)));
  --mxac-share-flower-bloom: cubic-bezier(0.3, 1.45, 0.45, 1);
  --mxac-share-flower-shutting: cubic-bezier(0.6, -0.15, 0.3, 1);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(60cqmax 50cqmax at 12% 0%, rgba(255, 255, 255, 0.85), transparent 70%),
    radial-gradient(52cqmax 46cqmax at 96% 12%, rgba(255, 168, 196, 0.6), transparent 72%),
    radial-gradient(56cqmax 50cqmax at 80% 108%, rgba(255, 196, 140, 0.62), transparent 72%),
    radial-gradient(50cqmax 46cqmax at 6% 104%, rgba(128, 176, 255, 0.55), transparent 72%),
    var(--mxac-share-flower-bg);
  color: #37185a;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-share-flower-petals,
.mxac-root .mxac-share-flower-arm {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
}

/*
 * The arm turns, the petal on it moves out and turns back by the same amount, so its icon stays
 * upright. Both need the very same timing. The closed rules describe the way back.
 */
.mxac-root .mxac-share-flower-arm {
  rotate: var(--mxac-share-flower-shut);
  transition: rotate 0.5s var(--mxac-share-flower-shutting);
  transition-delay: calc(var(--mxac-share-flower-back) * 0.022s);
}
.mxac-root .mxac-share-flower-arm[data-lit] { z-index: 1; }
.mxac-root .mxac-share-flower-petal {
  position: absolute;
  top: calc(var(--mxac-share-flower-d) / -2);
  left: calc(var(--mxac-share-flower-d) / -2);
  display: block;
  width: var(--mxac-share-flower-d);
  height: var(--mxac-share-flower-d);
  min-width: 0;
  margin: 0;
  padding: 0;
  appearance: none;
  background: none;
  border: 0;
  border-radius: 50%;
  box-shadow: none;
  color: #fff;
  cursor: pointer;
  filter: blur(calc(var(--mxac-share-flower-d) * 0.04));
  font: inherit;
  opacity: 0.85;
  outline: none;
  rotate: calc(var(--mxac-share-flower-shut) * -1);
  scale: 0.6;
  text-decoration: none;
  touch-action: manipulation;
  translate: 0 calc(var(--mxac-share-flower-core-d) * -0.33);
  transition:
    rotate 0.5s var(--mxac-share-flower-shutting),
    translate 0.5s var(--mxac-share-flower-shutting),
    scale 0.5s var(--mxac-share-flower-shutting),
    filter 0.4s ease,
    opacity 0.4s ease;
  transition-delay: calc(var(--mxac-share-flower-back) * 0.022s);
}
.mxac-root .mxac-share-flower[data-open="true"] .mxac-share-flower-arm {
  rotate: var(--mxac-share-flower-angle);
  transition: rotate 0.85s var(--mxac-share-flower-bloom);
  transition-delay: calc(var(--mxac-share-flower-i) * 0.04s);
}
.mxac-root .mxac-share-flower[data-open="true"] .mxac-share-flower-petal {
  filter: blur(0);
  opacity: 1;
  rotate: calc(var(--mxac-share-flower-angle) * -1);
  scale: 1;
  translate: 0 calc(var(--mxac-share-flower-r) * -1);
  transition:
    rotate 0.85s var(--mxac-share-flower-bloom),
    translate 0.7s var(--mxac-share-flower-bloom),
    scale 0.7s var(--mxac-share-flower-bloom),
    filter 0.45s ease,
    opacity 0.3s ease;
  transition-delay: calc(var(--mxac-share-flower-i) * 0.04s);
}
.mxac-root .mxac-share-flower-disc {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  background:
    radial-gradient(circle at 34% 22%, rgba(255, 255, 255, 0.5), transparent 58%),
    var(--mxac-share-flower-color);
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.35),
    0 calc(var(--mxac-share-flower-d) * 0.06) calc(var(--mxac-share-flower-d) * 0.16) calc(var(--mxac-share-flower-d) * -0.06) rgba(55, 24, 90, 0.45);
  font-size: calc(var(--mxac-share-flower-d) * 0.37);
  line-height: 0;
  transition: transform 0.4s var(--mxac-share-flower-bloom);
}
.mxac-root .mxac-share-flower-disc > * {
  opacity: 0;
  transition:
    opacity 0.2s ease,
    transform 0.4s var(--mxac-share-flower-bloom);
}
.mxac-root .mxac-share-flower[data-open="true"] .mxac-share-flower-disc > * {
  opacity: 1;
  transition-delay: 0.18s, 0s;
}
.mxac-root .mxac-share-flower-petal[data-lit] .mxac-share-flower-disc { transform: scale(1.13); }
.mxac-root .mxac-share-flower-petal[data-lit] .mxac-share-flower-disc > * { transform: scale(1.08); }
.mxac-root .mxac-share-flower-petal:active .mxac-share-flower-disc { transform: scale(0.96); }
.mxac-root .mxac-share-flower-petal:focus-visible .mxac-share-flower-disc {
  outline: max(2px, calc(var(--mxac-share-flower-d) * 0.03)) solid #37185a;
  outline-offset: 2px;
}

/* ---- The glass button ---- */
.mxac-root .mxac-share-flower-core {
  position: absolute;
  top: calc(50% - var(--mxac-share-flower-core-d) / 2);
  left: calc(50% - var(--mxac-share-flower-core-d) / 2);
  z-index: 2;
  display: grid;
  width: var(--mxac-share-flower-core-d);
  height: var(--mxac-share-flower-core-d);
  margin: 0;
  padding: 0;
  place-items: center;
  appearance: none;
  -webkit-backdrop-filter: blur(calc(var(--mxac-share-flower-r) * 0.085)) saturate(1.35);
  backdrop-filter: blur(calc(var(--mxac-share-flower-r) * 0.085)) saturate(1.35);
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.34) 55%, rgba(255, 255, 255, 0.5));
  border: 0;
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.8),
    inset 0 calc(var(--mxac-share-flower-r) * -0.05) calc(var(--mxac-share-flower-r) * 0.12) rgba(255, 255, 255, 0.5),
    0 calc(var(--mxac-share-flower-r) * 0.08) calc(var(--mxac-share-flower-r) * 0.24) calc(var(--mxac-share-flower-r) * -0.07) rgba(55, 24, 90, 0.5);
  color: inherit;
  cursor: pointer;
  font: 650 clamp(10.5px, calc(var(--mxac-share-flower-r) * 0.19), 30px) / 1.1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: normal;
  outline: none;
  text-transform: none;
  touch-action: manipulation;
  transition: scale 0.45s var(--mxac-share-flower-bloom);
}
.mxac-root .mxac-share-flower[data-open="false"] .mxac-share-flower-core { scale: 0.94; }
@media (hover: hover) {
  .mxac-root .mxac-share-flower[data-open="false"] .mxac-share-flower-core:hover { scale: 1.02; }
}
.mxac-root .mxac-share-flower .mxac-share-flower-core:active { scale: 0.88; }
.mxac-root .mxac-share-flower-core:focus-visible {
  outline: 3px solid #37185a;
  outline-offset: 3px;
}
.mxac-root .mxac-share-flower-core > * {
  grid-area: 1 / 1;
  opacity: 0;
  transform: rotate(-90deg) scale(0.4);
  transition:
    opacity 0.18s ease,
    transform 0.45s var(--mxac-share-flower-bloom);
}
.mxac-root .mxac-share-flower-core svg {
  display: block;
  width: 46%;
  height: 46%;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}
.mxac-root .mxac-share-flower-core circle { fill: currentColor; stroke: none; }
.mxac-root .mxac-share-flower-core [data-name="label"] {
  display: block;
  max-width: 88%;
  overflow: hidden;
  padding-bottom: 0.1em;
  text-align: center;
  text-overflow: ellipsis;
  transform: scale(0.8);
}
.mxac-root .mxac-share-flower-core[data-show="share"] [data-name="share"],
.mxac-root .mxac-share-flower-core[data-show="close"] [data-name="close"],
.mxac-root .mxac-share-flower-core[data-show="done"] [data-name="done"],
.mxac-root .mxac-share-flower-core[data-show="label"] [data-name="label"] {
  opacity: 1;
  transform: none;
}
`,
};
