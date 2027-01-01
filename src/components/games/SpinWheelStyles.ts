const P = "mxac-spin-wheel";
const FONT = `ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif`;

export const spinWheelStyles = {
  id: "spin-wheel",
  css: `
.mxac-root .${P} {
  /* One unit is a hundredth of the wheel's radius; rim, pointer and hub follow it. */
  --${P}-wheel: min(91cqh, 55cqw, 620px);
  --${P}-unit: calc(var(--${P}-wheel) / 200);
  --${P}-text: min(38cqw, 400px);
  --${P}-ink: color-mix(in oklab, var(--${P}-background), #06242e 84%);
  --${P}-dark: color-mix(in oklab, var(--${P}-rim), #1a0216 52%);
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  gap: clamp(10px, 4cqw, 60px);
  overflow: hidden;
  background: var(--${P}-background);
  color: var(--${P}-ink);
  font-family: ${FONT};
  font-size: clamp(11px, min(2.4cqw, 4.2cqh), 19px);
  line-height: 1.2;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

@supports (color: oklch(from red l c h)) {
  .mxac-root .${P} {
    --${P}-ink: oklch(from var(--${P}-background) clamp(0.27, (0.62 - l) * 100, 0.98) min(c, 0.06) h);
  }
}

/* Poster rays from behind the wheel, fading towards the edges. */
.mxac-root .${P}-rays {
  position: absolute;
  top: 50%;
  left: 31%;
  width: 260cqmax;
  height: 260cqmax;
  margin: -130cqmax;
  background:
    radial-gradient(circle, rgba(255, 255, 255, 0.5), transparent 27%),
    repeating-conic-gradient(rgba(255, 255, 255, 0.2) 0 7.5deg, transparent 0 15deg);
  pointer-events: none;
}

.mxac-root .${P}-wheel {
  position: relative;
  width: var(--${P}-wheel);
  height: var(--${P}-wheel);
  flex: none;
  margin-top: calc(var(--${P}-unit) * 9);
  border-radius: 50%;
  cursor: grab;
  direction: ltr;
}

.mxac-root .${P}-wheel:active { cursor: grabbing; }

.mxac-root .${P} :is(.${P}-rim, .${P}-disc, .${P}-gloss, .${P}-bulbs, .${P}-svg) {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
}

.mxac-root .${P}-rim {
  background:
    radial-gradient(closest-side, transparent 97%, rgba(255, 255, 255, 0.3) 98% 99%, transparent),
    conic-gradient(
      from 200deg,
      var(--${P}-dark),
      var(--${P}-rim) 16%,
      color-mix(in oklab, var(--${P}-rim), #fff 30%) 30%,
      var(--${P}-rim) 46%,
      var(--${P}-dark) 66%,
      var(--${P}-rim) 82%,
      var(--${P}-dark)
    );
  box-shadow:
    0 calc(var(--${P}-unit) * 3) 0 var(--${P}-dark),
    0 calc(var(--${P}-unit) * 10) calc(var(--${P}-unit) * 22) color-mix(in srgb, var(--${P}-ink), transparent 45%);
}

.mxac-root .${P}-bulbs {
  filter: drop-shadow(0 0 calc(var(--${P}-unit) * 2.4) #ffd76a);
  animation: ${P}-blink 1.3s steps(1) infinite;
}

.mxac-root .${P}-bulbs[data-odd="true"] { animation-delay: -0.65s; }
.mxac-root .${P}-done .${P}-bulbs { animation-duration: 0.36s; }
.mxac-root .${P}-done .${P}-bulbs[data-odd="true"] { animation-delay: -0.18s; }

@keyframes ${P}-blink {
  0% { opacity: 1; }
  50% { opacity: 0; }
}

.mxac-root .${P}-disc { will-change: transform; }

.mxac-root .${P}-svg { overflow: visible; }

.mxac-root .${P}-word {
  fill: currentColor;
  /* Hinting would push the letters of slanted words apart. */
  text-rendering: geometricPrecision;
  font-family: ${FONT};
  font-weight: 800;
  letter-spacing: -0.02em;
}

/* Light falls on the wheel from the top left, whatever the wheel does. */
.mxac-root .${P}-gloss {
  inset: 6%;
  width: 88%;
  height: 88%;
  background:
    radial-gradient(closest-side, transparent 92%, rgba(26, 11, 46, 0.34)),
    linear-gradient(140deg, rgba(255, 255, 255, 0.3), transparent 42%);
  pointer-events: none;
}

.mxac-root .${P}-won { animation: ${P}-dim 320ms ease-out backwards; }

/* A wheel that is held still shows its winner without a fade. */
.mxac-root[data-mxac-stopped="true"] :is(.${P}-won, .${P}-lit, .${P}-panel) { animation: none; }

@keyframes ${P}-dim { from { opacity: 0; } }

.mxac-root .${P}-lit { animation: ${P}-lit 1.5s 260ms ease-in-out infinite alternate; }

@keyframes ${P}-lit {
  from { filter: brightness(1); }
  to { filter: brightness(1.1); }
}

.mxac-root .${P} .${P}-hub {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  box-sizing: border-box;
  width: calc(var(--${P}-unit) * 46);
  height: calc(var(--${P}-unit) * 46);
  min-width: 0;
  min-height: 0;
  margin: calc(var(--${P}-unit) * -23);
  padding: 0;
  align-items: center;
  justify-content: center;
  border: calc(var(--${P}-unit) * 3.4) solid #fff7e2;
  border-radius: 50%;
  background: radial-gradient(circle at 36% 28%, color-mix(in oklab, var(--${P}-rim), #fff 34%), var(--${P}-rim) 56%, var(--${P}-dark));
  box-shadow:
    0 calc(var(--${P}-unit) * 2) 0 color-mix(in oklab, #fff7e2, var(--${P}-dark) 40%),
    0 calc(var(--${P}-unit) * 4) calc(var(--${P}-unit) * 9) rgba(20, 5, 30, 0.5);
  color: #fff;
  cursor: pointer;
  font: 850 calc(var(--${P}-unit) * 14) / 1 ${FONT};
  letter-spacing: -0.01em;
  text-transform: none;
  text-shadow: 0 0.06em 0 var(--${P}-dark);
  appearance: none;
  touch-action: manipulation;
  transition: transform 160ms cubic-bezier(0.3, 0.7, 0.3, 1);
}

.mxac-root .${P} .${P}-hub:hover { transform: scale(1.05); }
.mxac-root .${P} .${P}-hub:active { transform: scale(0.94); }
.mxac-root .${P} .${P}-hub[aria-disabled="true"] { cursor: default; transform: none; }

.mxac-root .${P} .${P}-hub:focus-visible {
  outline: max(3px, calc(var(--${P}-unit) * 2.4)) solid var(--${P}-ink);
  outline-offset: 2px;
}

/* The pointer hangs from a bolt on the rim; its tip reaches just past the pegs. */
.mxac-root .${P}-mount {
  position: absolute;
  z-index: 1;
  top: calc(var(--${P}-unit) * -9);
  left: 50%;
  width: calc(var(--${P}-unit) * 20);
  height: calc(var(--${P}-unit) * 31);
  margin-left: calc(var(--${P}-unit) * -10);
  filter: drop-shadow(0 calc(var(--${P}-unit) * 1.6) calc(var(--${P}-unit) * 1.8) rgba(20, 5, 30, 0.45));
  pointer-events: none;
}

.mxac-root .${P}-pointer {
  width: 100%;
  height: 100%;
  background:
    radial-gradient(circle at 50% 29%, var(--${P}-dark) 0 11%, #fff7e2 12% 17%, transparent 18%),
    linear-gradient(100deg, rgba(255, 255, 255, 0.85), transparent 46%),
    color-mix(in oklab, #ffcf4a, var(--${P}-rim) 8%);
  clip-path: polygon(50% 100%, 8% 48%, 0 29%, 15% 8%, 50% 0, 85% 8%, 100% 29%, 92% 48%);
  transform-origin: 50% 29%;
}

@supports (clip-path: shape(from 0% 0%, line to 100% 0%)) {
  .mxac-root .${P}-pointer {
    clip-path: shape(
      from 50% 100%,
      curve to 0% 29% with 36% 74% / 0% 52%,
      curve to 50% 0% with 0% 12% / 22% 0%,
      curve to 100% 29% with 78% 0% / 100% 12%,
      curve to 50% 100% with 100% 52% / 64% 74%,
      close
    );
  }
}

.mxac-root .${P}-panel {
  position: relative;
  display: flex;
  width: var(--${P}-text);
  min-width: 0;
  flex: 0 1 auto;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.55em;
  animation: ${P}-panel 460ms cubic-bezier(0.2, 1.2, 0.35, 1);
}

/* Starts readable, so a pause in the middle of it never hides the result. */
@keyframes ${P}-panel { from { transform: translateY(0.9em) scale(0.94); } }

.mxac-root .${P}-over { display: block; font-size: 1.35em; font-weight: 750; }

.mxac-root .${P}-headline {
  display: block;
  max-width: 100%;
  font-size: clamp(16px, min(var(--${P}-text) / var(--${P}-longest) * 1.62, 18cqh), 76px);
  font-weight: 900;
  letter-spacing: -0.035em;
  line-height: 0.98;
  overflow-wrap: break-word;
  text-wrap: balance;
}

.mxac-root .${P}-hint { display: block; max-width: 22em; font-size: max(11px, 1.05em); font-weight: 600; line-height: 1.35; }

.mxac-root .${P}-badge {
  display: inline-flex;
  width: 2.9em;
  height: 2.9em;
  margin-top: 0.25em;
  align-items: center;
  justify-content: center;
  border: 0.18em solid #fff;
  border-radius: 50%;
  box-shadow: 0 0.3em 0.9em color-mix(in srgb, var(--${P}-ink), transparent 62%);
}

.mxac-root .${P}-badge svg { font-size: 1.6em; }

.mxac-root .${P}-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* On a small wheel the words would be dust: the icons grow and the panel says the word. */
@container (max-width: 400px) and (min-aspect-ratio: 1), (max-height: 240px) {
  .mxac-root .${P}-icons .${P}-word { display: none; }
  .mxac-root .${P}-icons .${P}-icon > g { transform: translate(-13px, -3px) scale(1.37); }
  .mxac-root .${P}-badge { display: none; }
}

@container (max-aspect-ratio: 1) {
  .mxac-root .${P} {
    --${P}-wheel: min(91cqw, 66cqh, 620px);
    --${P}-text: 88cqw;
    flex-direction: column;
    gap: clamp(8px, 3cqh, 30px);
    font-size: clamp(11px, min(3.9cqw, 2.6cqh), 20px);
  }

  .mxac-root .${P}-rays { top: 40%; left: 50%; }

  .mxac-root .${P}-panel {
    min-height: 23cqh;
    align-items: center;
    gap: 0.4em;
    text-align: center;
  }

  .mxac-root .${P}-headline { font-size: clamp(18px, min(var(--${P}-text) / var(--${P}-longest) * 1.2, 7cqh), 64px); }
}
`,
};
