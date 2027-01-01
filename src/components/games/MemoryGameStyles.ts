const P = "mxac-memory-game";

/** Sets which of the prepared column counts a layout uses. */
const grid = (name: string) => `
    --${P}-columns: var(--${P}-${name}-columns);
    --${P}-rows: var(--${P}-${name}-rows);`;

export const memoryGameStyles = {
  id: "memory-game",
  css: `
.mxac-root .${P} {
  ${grid("normal")}
  --${P}-pad: clamp(7px, 3.6cqmin, 26px);
  --${P}-bar: clamp(32px, 11cqh, 52px);
  --${P}-width: calc(100cqw - 2 * var(--${P}-pad));
  --${P}-height: calc(100cqh - 2.5 * var(--${P}-pad) - var(--${P}-bar));
  --${P}-card: min(var(--${P}-width) / var(--${P}-columns), var(--${P}-height) / var(--${P}-rows) * 0.94, 190px);
  --${P}-tall: min(var(--${P}-height) / var(--${P}-rows), var(--${P}-card) * 1.42);
  --${P}-ink: color-mix(in oklab, var(--${P}-background), #3a0d12 84%);
  --${P}-gold: #ffb703;
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(var(--${P}-pad) * 0.5);
  overflow: hidden;
  background:
    radial-gradient(90% 110% at 50% 46%, rgba(255, 255, 255, 0.62), transparent 70%),
    repeating-linear-gradient(45deg, color-mix(in srgb, var(--${P}-color), transparent 91%) 0 2cqmin, transparent 0 4cqmin),
    repeating-linear-gradient(-45deg, color-mix(in srgb, var(--${P}-color), transparent 91%) 0 2cqmin, transparent 0 4cqmin),
    var(--${P}-background);
  color: var(--${P}-ink);
  font-family: ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif;
  font-size: clamp(11px, min(2.3cqw, 4.2cqh), 17px);
  line-height: 1.2;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

@supports (color: oklch(from red l c h)) {
  .mxac-root .${P} {
    --${P}-ink: oklch(from var(--${P}-background) clamp(0.3, (0.6 - l) * 100, 0.97) min(c, 0.09) h);
  }
}

.mxac-root .${P}-bar {
  display: flex;
  flex: none;
  width: min(100%, var(--${P}-card) * var(--${P}-columns));
  min-width: min(var(--${P}-width), 340px);
  height: var(--${P}-bar);
  align-items: center;
  gap: 1.1em;
  padding-inline: calc(var(--${P}-card) * 0.045);
}

.mxac-root .${P}-title {
  overflow: hidden;
  flex: 0 1 auto;
  font-size: 1.55em;
  font-weight: 850;
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .${P}-pips {
  display: flex;
  flex: 1 1 0;
  justify-content: flex-end;
  gap: 0.35em;
}

.mxac-root .${P}-pip {
  display: block;
  width: 0.62em;
  height: 0.62em;
  flex: none;
  border-radius: 50%;
  background: color-mix(in srgb, var(--${P}-ink), transparent 82%);
  transition: background-color 300ms 250ms, transform 500ms 250ms cubic-bezier(0.3, 2.4, 0.5, 1);
}

.mxac-root .${P}-pip[data-on="true"] {
  background: var(--${P}-color);
  transform: scale(1.3);
}

.mxac-root .${P}-stats {
  display: flex;
  flex: none;
  gap: 0.9em;
}

.mxac-root .${P}-stat {
  display: block;
  font-size: max(11px, 0.95em);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mxac-root .${P}-stat b {
  display: inline-block;
  min-width: 1.3em;
  color: inherit;
  font: inherit;
  font-weight: 850;
}

.mxac-root .${P} :is(.${P}-new, .${P}-again) {
  display: inline-flex;
  box-sizing: border-box;
  margin: 0;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 99em;
  background: var(--${P}-ink);
  box-shadow: none;
  color: var(--${P}-background);
  cursor: pointer;
  font: 750 1em / 1.2 ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif;
  letter-spacing: 0;
  text-transform: none;
  appearance: none;
  touch-action: manipulation;
  transition: transform 160ms cubic-bezier(0.3, 0.7, 0.3, 1), background-color 200ms;
}

.mxac-root .${P}-new {
  width: max(30px, 2.3em);
  height: max(30px, 2.3em);
  flex: none;
  padding: 0;
}

.mxac-root .${P}-new svg {
  font-size: 1.25em;
  transition: transform 600ms cubic-bezier(0.3, 1.4, 0.5, 1);
}

.mxac-root .${P}-new:hover svg { transform: rotate(150deg); }
.mxac-root .${P} :is(.${P}-new, .${P}-again):active { transform: scale(0.94); }

.mxac-root .${P} :is(.${P}-new, .${P}-again):focus-visible {
  outline: 3px solid var(--${P}-color);
  outline-offset: 2px;
}

.mxac-root .${P}-table {
  display: flex;
  width: var(--${P}-width);
  height: var(--${P}-height);
  flex: none;
  align-items: center;
  justify-content: center;
}

.mxac-root .${P}-cards {
  display: flex;
  width: calc(var(--${P}-card) * var(--${P}-columns) + 0.5px);
  flex: none;
  flex-wrap: wrap;
  justify-content: center;
  direction: ltr;
}

/* The button is the cell; its padding is the gap. */
.mxac-root .${P}-card {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: var(--${P}-card);
  height: var(--${P}-tall);
  min-width: 0;
  min-height: 0;
  flex: none;
  margin: 0;
  padding: calc(var(--${P}-card) * 0.045);
  border: 0;
  border-radius: calc(var(--${P}-card) * 0.17);
  background: none;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  appearance: none;
  outline: none;
  perspective: calc(var(--${P}-card) * 5);
  touch-action: manipulation;
  animation: ${P}-deal 620ms calc(var(--${P}-order) * 22ms) cubic-bezier(0.2, 1.1, 0.35, 1) backwards;
}

.mxac-root .${P}-cards[data-still="true"] .${P}-card { animation: none; }

@keyframes ${P}-deal {
  from { transform: translateY(34%) rotate(var(--${P}-tilt)) scale(0.82); }
}

.mxac-root .${P}-card:is([data-open="true"]) { cursor: default; }
.mxac-root .${P}-card[data-paired="true"] { z-index: 1; }

.mxac-root .${P}-flip {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 560ms cubic-bezier(0.34, 1.35, 0.5, 1);
}

.mxac-root .${P}-card[data-open="true"] .${P}-flip { transform: rotateY(180deg); }

@media (hover: hover) {
  .mxac-root .${P}-card[data-open="false"]:hover .${P}-flip {
    transform: translateY(-4%) rotateY(-14deg) rotateX(7deg) scale(1.03);
    transition-duration: 260ms;
  }
}

.mxac-root .${P}-card[data-open="false"]:active .${P}-flip {
  transform: scale(0.95);
  transition-duration: 120ms;
}

.mxac-root .${P} :is(.${P}-back, .${P}-front) {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: calc(var(--${P}-card) * 0.13);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}

/* Card back: a fish-scale print inside a white frame. */
.mxac-root .${P}-back {
  --${P}-dot: calc(var(--${P}-card) * 0.17);
  --${P}-light: color-mix(in oklab, var(--${P}-color), #fff 24%);
  --${P}-dark: color-mix(in oklab, var(--${P}-color), #4a0010 16%);
  border: calc(var(--${P}-card) * 0.05) solid #fffaf2;
  background:
    radial-gradient(circle at 50% 50%, var(--${P}-color) 32%, #fffaf2 33% 36%, transparent 37%),
    radial-gradient(circle at 50% 100%, var(--${P}-dark) 24%, var(--${P}-light) 26% 40%, var(--${P}-color) 42% 66%, transparent 68%)
      0 0 / var(--${P}-dot) calc(var(--${P}-dot) * 0.72),
    radial-gradient(circle at 50% 100%, var(--${P}-dark) 24%, var(--${P}-light) 26% 40%, var(--${P}-color) 42% 66%, transparent 68%)
      calc(var(--${P}-dot) / 2) calc(var(--${P}-dot) * 0.36) / var(--${P}-dot) calc(var(--${P}-dot) * 0.72),
    var(--${P}-color);
  box-shadow:
    0 calc(var(--${P}-card) * 0.02) 0 color-mix(in oklab, var(--${P}-ink), #fff 58%),
    0 calc(var(--${P}-card) * 0.05) calc(var(--${P}-card) * 0.1) color-mix(in srgb, var(--${P}-ink), transparent 68%);
  color: #fffaf2;
  font-size: calc(var(--${P}-card) * 0.24);
}

.mxac-root .${P}-back svg { fill: #fffaf2; }

.mxac-root .${P}-front {
  border: calc(var(--${P}-card) * 0.05) solid #fffdf8;
  background:
    radial-gradient(70% 60% at 50% 44%, rgba(255, 255, 255, 0.8), transparent),
    var(--${P}-tint, #ffe9cf);
  box-shadow:
    0 calc(var(--${P}-card) * 0.02) 0 color-mix(in oklab, var(--${P}-ink), #fff 58%),
    0 calc(var(--${P}-card) * 0.06) calc(var(--${P}-card) * 0.14) color-mix(in srgb, var(--${P}-ink), transparent 66%);
  transform: rotateY(180deg);
  transition: box-shadow 300ms 260ms;
}

.mxac-root .${P}-card[data-paired="true"] .${P}-front {
  box-shadow:
    0 0 0 calc(var(--${P}-card) * 0.035) var(--${P}-gold),
    0 0 calc(var(--${P}-card) * 0.2) color-mix(in srgb, var(--${P}-gold), transparent 30%);
}

.mxac-root .${P}-art {
  display: flex;
  width: min(74%, var(--${P}-tall) * 0.72);
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  color: #3a1a12;
  font-size: calc(min(var(--${P}-card), var(--${P}-tall)) * 0.5);
  font-weight: 800;
  line-height: 1;
}

.mxac-root .${P}-art svg { display: block; flex: none; }

.mxac-root .${P}-image {
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
}

.mxac-root .${P}-card[data-paired="true"] .${P}-art { animation: ${P}-cheer 760ms 200ms cubic-bezier(0.3, 0.7, 0.3, 1); }

@keyframes ${P}-cheer {
  30% { transform: scale(1.28) rotate(-9deg); }
  55% { transform: scale(0.94) rotate(6deg); }
  78% { transform: scale(1.06) rotate(-2deg); }
}

.mxac-root .${P}-card[data-missed="true"] .${P}-art { animation: ${P}-shake 420ms 380ms ease-in-out; }

@keyframes ${P}-shake {
  20%, 60% { transform: translateX(-9%) rotate(-5deg); }
  40%, 80% { transform: translateX(9%) rotate(5deg); }
}

.mxac-root .${P}-burst {
  position: absolute;
  z-index: 2;
  inset: 0;
  display: block;
  container-type: size;
  contain: layout style size;
  overflow: visible;
  pointer-events: none;
}

.mxac-root .${P}-spark {
  position: absolute;
  top: 50%;
  left: 50%;
  display: block;
  width: 24cqmin;
  height: 24cqmin;
  margin: -12cqmin;
  background: var(--${P}-gold);
  clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%);
  opacity: 0;
  animation: ${P}-spark 820ms cubic-bezier(0.15, 0.7, 0.35, 1) backwards;
}

.mxac-root .${P}-spark:nth-child(3n) { background: var(--${P}-color); }
.mxac-root .${P}-spark:nth-child(3n + 1) { background: #fff; }

@keyframes ${P}-spark {
  0% { opacity: 0; transform: translate(0, 0) scale(0.2); }
  15% { opacity: 1; }
  60% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--${P}-to-x), var(--${P}-to-y)) rotate(160deg) scale(var(--${P}-big)); }
}

/* A light ring inside the card keeps the focus visible on backs and faces alike. */
.mxac-root .${P}-card:focus-visible {
  box-shadow: inset 0 0 0 calc(var(--${P}-card) * 0.04) var(--${P}-ink);
}

.mxac-root .${P}-card:focus-visible .${P}-flip { scale: 0.94; }

.mxac-root .${P}-won .${P}-cards .${P}-card {
  animation: ${P}-hop 900ms calc(300ms + var(--${P}-order) * 45ms) cubic-bezier(0.3, 0.7, 0.3, 1) 2;
}

@keyframes ${P}-hop {
  0%, 60%, 100% { transform: none; }
  25% { transform: translateY(-16%) rotate(calc(var(--${P}-tilt) * 1.4)); }
  45% { transform: scale(1.05, 0.94); }
}

.mxac-root .${P}-win {
  position: absolute;
  z-index: 3;
  top: 50%;
  left: 50%;
  display: flex;
  width: max-content;
  max-width: calc(100% - 20px);
  flex-direction: column;
  align-items: center;
  gap: 0.5em;
  padding: 1.1em 1.8em 1.3em;
  border: 0.28em solid var(--${P}-gold);
  border-radius: 1.6em;
  background: #fffaf2;
  box-shadow: 0 0.8em 2.4em color-mix(in srgb, var(--${P}-ink), transparent 50%);
  color: #43130f;
  text-align: center;
  transform: translate(-50%, -50%);
  animation: ${P}-win 620ms 420ms cubic-bezier(0.3, 1.6, 0.45, 1) backwards;
}

@keyframes ${P}-win {
  from { opacity: 0; transform: translate(-50%, -38%) scale(0.7) rotate(-5deg); }
}

/* Paused on the winning move: the result must not wait behind its entrance. */
.mxac-root[data-mxac-stopped="true"] .${P}-win { animation: none; }

.mxac-root .${P}-win-title {
  display: block;
  font-size: 1.9em;
  font-weight: 850;
  letter-spacing: -0.02em;
  line-height: 1.05;
}

.mxac-root .${P}-win-text {
  display: block;
  font-size: 1.1em;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.mxac-root .${P} .${P}-again {
  min-height: 32px;
  margin-top: 0.3em;
  padding: 0.6em 1.4em;
  background: var(--${P}-color);
  color: #fff;
}

.mxac-root .${P}-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@container (min-aspect-ratio: 19/10) {
  .mxac-root .${P} {${grid("wide")}
  }
}

@container (min-aspect-ratio: 21/10) {
  .mxac-root .${P} {${grid("wider")}
  }
}

@container (min-aspect-ratio: 28/10) {
  .mxac-root .${P} {${grid("strip")}
  }
}

@container (max-aspect-ratio: 5/4) {
  .mxac-root .${P} {${grid("square")}
  }
}

@container (max-aspect-ratio: 8/10) {
  .mxac-root .${P} {${grid("tall")}
  }
}

@container (max-width: 620px) {
  .mxac-root .${P}-pips { display: none; }
  .mxac-root .${P}-title { flex: 1 1 0; font-size: 1.35em; }
}

/* Little height: the bar moves to the side and leaves the height to the cards. */
@container (max-height: 230px) and (min-aspect-ratio: 5/4) {
  .mxac-root .${P} {${grid("side")}
    --${P}-side: 70px;
    --${P}-width: calc(100cqw - 2.5 * var(--${P}-pad) - var(--${P}-side));
    --${P}-height: calc(100cqh - 2 * var(--${P}-pad));
    flex-direction: row;
  }

  .mxac-root .${P}-bar {
    width: var(--${P}-side);
    min-width: 0;
    height: auto;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 0;
  }

  .mxac-root .${P}-title { display: none; }
  .mxac-root .${P}-stats { flex-direction: column; gap: 4px; }
  .mxac-root .${P}-win { padding: 0.7em 1.4em 0.8em; gap: 0.3em; }
}

@container (max-height: 230px) and (min-aspect-ratio: 28/10) {
  .mxac-root .${P} {${grid("strip")}
  }
}
`,
};
