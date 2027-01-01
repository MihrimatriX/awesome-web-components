/** Stylesheet of `GooText`. */
export const styles = {
  id: "goo-text",
  css: `
.mxac-root .mxac-goo-text {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(90% 110% at 50% 0%, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0) 70%),
    var(--mxac-goo-text-background);
  color: var(--mxac-goo-text-color);
  cursor: none;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-goo-text[data-held="true"] {
  cursor: auto;
}
.mxac-root .mxac-goo-text-defs {
  position: absolute;
  width: 0;
  height: 0;
}
.mxac-root .mxac-goo-text-words {
  position: absolute;
  inset: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  padding: 0 3cqw 2cqh;
  font-family: "Arial Black", "Helvetica Neue", "Segoe UI Black", "Roboto", Arial, system-ui, sans-serif;
  font-size: var(--mxac-goo-text-fit);
  font-weight: 900;
  line-height: 1;
  white-space: nowrap;
}
.mxac-root .mxac-goo-text-word {
  /* Must not shrink: the font size is worked out from its width. */
  flex: none;
  display: inline-block;
}
.mxac-root .mxac-goo-text-letter {
  display: inline-block;
  margin: 0 0.004em;
}
/* An empty inline box sits on the baseline, which makes it the origin of the drips. */
.mxac-root .mxac-goo-text-feet {
  position: relative;
  display: inline-block;
  width: 0;
  height: 0;
}
.mxac-root .mxac-goo-text-drip {
  position: absolute;
  top: -0.09em;
  height: calc(0.09em + var(--mxac-goo-text-length));
}
.mxac-root .mxac-goo-text-drip::before,
.mxac-root .mxac-goo-text-drip::after {
  content: "";
  position: absolute;
  background: currentColor;
  animation-duration: calc(var(--mxac-goo-text-time) / var(--mxac-goo-text-speed));
  animation-delay: calc(var(--mxac-goo-text-delay) / var(--mxac-goo-text-speed));
  animation-iteration-count: infinite;
  animation-play-state: paused;
}
.mxac-root .mxac-goo-text-feet[data-near] .mxac-goo-text-drip::before,
.mxac-root .mxac-goo-text-feet[data-near] .mxac-goo-text-drip::after {
  animation-play-state: running;
}
.mxac-root .mxac-goo-text-drip::before {
  inset: 0 16%;
  border-radius: 0 0 1em 1em;
  transform-origin: top;
  animation-name: mxac-goo-text-neck;
  animation-timing-function: cubic-bezier(0.4, 0, 0.5, 1);
}
.mxac-root .mxac-goo-text-drip::after {
  top: 0;
  left: 0;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  animation-name: mxac-goo-text-bead;
  animation-timing-function: cubic-bezier(0.4, 0, 0.5, 1);
}
.mxac-root .mxac-goo-text-lens {
  --mxac-goo-text-r: calc(min(var(--mxac-goo-text-tall, 28.5cqh), 27cqw) * var(--mxac-goo-text-size) * var(--mxac-goo-text-press, 1));
  position: absolute;
  top: 0;
  left: 0;
  width: calc(var(--mxac-goo-text-r) * 2);
  height: calc(var(--mxac-goo-text-r) * 2);
  border-radius: 50%;
  box-shadow: 0 1.6cqmin 5cqmin rgba(120, 20, 80, 0.22);
}
.mxac-root .mxac-goo-text-glass {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 50%;
  background: #fff6ef;
}
.mxac-root .mxac-goo-text-glass::after {
  content: "";
  position: absolute;
  inset: 0;
  border: max(1.5px, 0.5cqmin) solid #fff;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 18%, rgba(255, 255, 255, 0.55), transparent 34%);
  box-shadow:
    inset 0 -1.4cqmin 3cqmin rgba(255, 90, 150, 0.22),
    inset 0 0 0 1px rgba(75, 29, 107, 0.16);
}
.mxac-root .mxac-goo-text-gel {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-goo-text-view {
  position: absolute;
  top: 0;
  left: 0;
  width: 100cqw;
  height: 100cqh;
}
/* A wide banner has one line of text, so the lens may use more of the height. */
@container (min-aspect-ratio: 5 / 2) {
  .mxac-root .mxac-goo-text-lens {
    --mxac-goo-text-tall: 38cqh;
  }
}
@keyframes mxac-goo-text-neck {
  0% { transform: scaleY(0.2); }
  58% { transform: scaleY(1); }
  66% { transform: scaleY(0.62); }
  100% { transform: scaleY(0.2); }
}
@keyframes mxac-goo-text-bead {
  0% { transform: translateY(0) scale(0.7); }
  58% { transform: translateY(var(--mxac-goo-text-length)) scale(1.15); animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.6); }
  82% { transform: translateY(calc(var(--mxac-goo-text-length) + 0.8em)) scale(0.85); }
  90%, 100% { transform: translateY(calc(var(--mxac-goo-text-length) + 1em)) scale(0); }
}
`,
};
