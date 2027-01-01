const P = "mxac-tic-tac-toe";
const FONT = `ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif`;

export const ticTacToeStyles = {
  id: "tic-tac-toe",
  css: `
.mxac-root .${P} {
  --${P}-pad: clamp(8px, 4cqmin, 28px);
  --${P}-foot: clamp(32px, 9cqh, 46px);
  --${P}-gap: clamp(8px, 2.6cqmin, 16px);
  --${P}-board: min(100cqh - 2 * var(--${P}-pad) - var(--${P}-foot) - var(--${P}-gap), 50cqw, 560px);
  --${P}-tile: calc(var(--${P}-board) * 0.305);
  --${P}-night: color-mix(in oklab, var(--${P}-background), #0a0430 62%);
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  align-content: center;
  align-items: center;
  justify-content: center;
  column-gap: clamp(10px, 4.4cqw, 58px);
  row-gap: var(--${P}-gap);
  grid-template-areas: "x board o" "foot foot foot";
  grid-template-columns: auto var(--${P}-board) auto;
  overflow: hidden;
  background:
    radial-gradient(60% 90% at 50% 42%, color-mix(in srgb, #fff, transparent 88%), transparent 75%),
    linear-gradient(
      125deg,
      color-mix(in oklab, var(--${P}-background), #12a5ff 52%),
      var(--${P}-background) 42%,
      color-mix(in oklch, var(--${P}-background), #ff2f7e 60%) 80%,
      color-mix(in oklab, var(--${P}-background), #ff2f6e 88%)
    );
  color: #fff;
  font-family: ${FONT};
  font-size: clamp(11px, calc(var(--${P}-board) * 0.046), 18px);
  line-height: 1.2;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* Every mark carries its colour; the strokes below only mix it. */
.mxac-root .${P} [data-shape="x"],
.mxac-root .${P}-side[data-side="x"],
.mxac-root .${P}[data-winner="x"] .${P}-board { --${P}-color: var(--${P}-x); }
.mxac-root .${P} [data-shape="o"],
.mxac-root .${P}-side[data-side="o"],
.mxac-root .${P}[data-winner="o"] .${P}-board { --${P}-color: var(--${P}-o); }

.mxac-root .${P}-mark {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  contain: layout style size;
  overflow: visible;
  pointer-events: none;
}

.mxac-root .${P}-mark path {
  stroke-dasharray: 1 1.4;
  stroke-dashoffset: 0;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.mxac-root .${P}-edge {
  stroke: color-mix(in oklab, var(--${P}-color), #1b0a5c 58%);
  stroke-width: 17;
  transform: translateY(4px);
}

.mxac-root .${P}-body { stroke: var(--${P}-color); stroke-width: 15.5; }

.mxac-root .${P}-shine {
  stroke: #fff;
  stroke-width: 3.4;
  opacity: 0.62;
  transform: translate(-2.6px, -3.4px);
}

/* Two giant outlines fill the sides of wide boxes. */
.mxac-root .${P}-sky {
  position: absolute;
  inset: 0;
  opacity: 0.16;
  pointer-events: none;
}

.mxac-root .${P}-giant {
  position: absolute;
  top: 50%;
  left: -24cqmin;
  width: 105cqmin;
  height: 105cqmin;
  transform: translateY(-42%) rotate(-14deg);
  animation: ${P}-sway 15s ease-in-out infinite alternate;
}

.mxac-root .${P}-giant[data-giant="o"] {
  right: -28cqmin;
  left: auto;
  transform: translateY(-62%) rotate(10deg);
  animation-delay: -7s;
}

.mxac-root .${P}-sky g:not(.${P}-body) { display: none; }
.mxac-root .${P}-sky .${P}-body { stroke: color-mix(in oklab, var(--${P}-background), #fff 42%); }

@keyframes ${P}-sway { to { rotate: 9deg; } }

.mxac-root .${P}-side {
  position: relative;
  display: flex;
  width: calc(var(--${P}-tile) * 1.12);
  flex-direction: column;
  align-items: center;
  gap: 0.15em;
  grid-area: x;
  text-align: center;
}

.mxac-root .${P}-side[data-side="o"] { grid-area: o; }

.mxac-root .${P}-dock {
  position: relative;
  z-index: 3;
  display: block;
  width: calc(var(--${P}-tile) * 1.12);
  height: calc(var(--${P}-tile) * 1.12);
  flex: none;
  margin-bottom: 0.5em;
  border-radius: calc(var(--${P}-tile) * 0.28);
  background: color-mix(in srgb, var(--${P}-night), transparent 62%);
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.16);
  transition: box-shadow 300ms, background-color 300ms;
}

.mxac-root .${P}-side[data-on="true"] .${P}-dock {
  background: color-mix(in srgb, var(--${P}-night), transparent 38%);
  box-shadow:
    inset 0 0 0 max(2px, calc(var(--${P}-tile) * 0.028)) var(--${P}-color),
    0 0 calc(var(--${P}-tile) * 0.36) color-mix(in srgb, var(--${P}-color), transparent 58%);
}

.mxac-root .${P}-piece {
  position: absolute;
  inset: 6%;
  display: block;
  opacity: 0.42;
  transition:
    translate 420ms cubic-bezier(0.3, 1.4, 0.5, 1),
    scale 320ms cubic-bezier(0.3, 1.5, 0.5, 1),
    opacity 300ms;
}

.mxac-root .${P}-side[data-on="true"] .${P}-piece { opacity: 1; }
.mxac-root .${P}-piece[data-free="true"] { cursor: grab; touch-action: none; }

.mxac-root .${P}-float {
  position: absolute;
  inset: 0;
}

/* Animated as plain boxes: browsers move those without repainting, unlike an svg element. */
.mxac-root .${P}-side[data-on="true"] .${P}-float {
  animation: ${P}-float 2.4s ease-in-out infinite alternate;
}

@keyframes ${P}-float {
  from { transform: translateY(3%) rotate(-5deg); }
  to { transform: translateY(-5%) rotate(5deg); }
}

@media (hover: hover) {
  .mxac-root .${P}-piece[data-free="true"]:hover { scale: 1.08; }
}

.mxac-root .${P}-piece[data-dragging] {
  cursor: grabbing;
  scale: 0.96;
  transition: scale 200ms, opacity 200ms;
}

.mxac-root .${P}-piece[data-used] {
  scale: 0.4;
  transition: none;
}

.mxac-root .${P}-name {
  display: block;
  overflow: hidden;
  max-width: 100%;
  font-size: max(11px, 0.95em);
  font-weight: 700;
  opacity: 0.9;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .${P}-score {
  display: block;
  font-size: 2.5em;
  font-weight: 850;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  animation: ${P}-bump 620ms cubic-bezier(0.3, 0.7, 0.3, 1);
}

@keyframes ${P}-bump {
  35% { transform: translateY(-14%) scale(1.5); }
  70% { transform: scale(0.94); }
}

.mxac-root .${P}-board {
  position: relative;
  display: grid;
  width: var(--${P}-board);
  height: var(--${P}-board);
  align-content: space-between;
  justify-content: space-between;
  grid-area: board;
  grid-template-columns: repeat(3, var(--${P}-tile));
  grid-template-rows: repeat(3, var(--${P}-tile));
  direction: ltr;
}

.mxac-root .${P}-cell {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: calc(var(--${P}-tile) * 0.2);
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0.1));
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.42),
    inset 0 0 0 1px rgba(255, 255, 255, 0.12),
    0 calc(var(--${P}-tile) * 0.05) calc(var(--${P}-tile) * 0.14) color-mix(in srgb, var(--${P}-night), transparent 68%);
  color: inherit;
  cursor: default;
  font: inherit;
  appearance: none;
  outline: none;
  touch-action: manipulation;
  transition: background-color 240ms, transform 240ms cubic-bezier(0.3, 1.5, 0.5, 1);
}

.mxac-root .${P}[data-turn] .${P}-cell:not([data-mark]) { cursor: pointer; }

.mxac-root .${P}-cell:focus-visible {
  box-shadow:
    inset 0 0 0 3px #fff,
    0 0 0 3px var(--${P}-night);
}

.mxac-root .${P}[data-turn] .${P}-cell:not([data-mark]):active { transform: scale(0.95); }

.mxac-root .${P}-cell[data-target] {
  background-color: rgba(255, 255, 255, 0.34);
  transform: scale(1.06);
}

/* Both marks wait in every cell, so placing one is a transition and can't get stuck half drawn. */
.mxac-root .${P}-cell .${P}-mark {
  opacity: 0;
  transform: scale(0.72);
  transition: opacity 200ms, transform 220ms;
}

.mxac-root .${P}-cell .${P}-mark path {
  stroke-dashoffset: 1.05;
  transition: stroke-dashoffset 0s 220ms;
}

.mxac-root .${P}-cell[data-mark="x"] .${P}-mark[data-shape="x"],
.mxac-root .${P}-cell[data-mark="o"] .${P}-mark[data-shape="o"] {
  opacity: 1;
  transform: none;
  transition: opacity 60ms, transform 0s;
}

.mxac-root .${P}-cell[data-mark="x"] .${P}-mark[data-shape="x"] path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 200ms cubic-bezier(0.5, 0, 0.3, 1);
}

.mxac-root .${P}-cell[data-mark="x"] .${P}-mark[data-shape="x"] path[data-second="true"] {
  transition-delay: 210ms;
}

.mxac-root .${P}-cell[data-mark="o"] .${P}-mark[data-shape="o"] path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 440ms cubic-bezier(0.45, 0.05, 0.25, 1);
}

@media (hover: hover) {
  .mxac-root .${P}[data-turn="x"] .${P}-cell:not([data-mark]):hover [data-shape="x"],
  .mxac-root .${P}[data-turn="o"] .${P}-cell:not([data-mark]):hover [data-shape="o"] {
    opacity: 0.3;
    transform: scale(0.9);
  }

  .mxac-root .${P}[data-turn="x"] .${P}-cell:not([data-mark]):hover [data-shape="x"] path,
  .mxac-root .${P}[data-turn="o"] .${P}-cell:not([data-mark]):hover [data-shape="o"] path {
    stroke-dashoffset: 0;
    transition: none;
  }
}

/* The result: three tiles light up one after the other, the rest step back. */
.mxac-root .${P}[data-over="true"] .${P}-cell[data-win="false"] .${P}-mark { filter: saturate(0.5); }

.mxac-root .${P}[data-over="true"] .${P}-cell[data-win="false"][data-mark="x"] [data-shape="x"],
.mxac-root .${P}[data-over="true"] .${P}-cell[data-win="false"][data-mark="o"] [data-shape="o"] {
  opacity: 0.45;
  transition: opacity 400ms 300ms;
}

.mxac-root .${P}-cell[data-win="true"] {
  background-color: color-mix(in srgb, var(--${P}-night), transparent 22%);
  box-shadow:
    inset 0 0 0 max(2px, calc(var(--${P}-tile) * 0.032)) var(--${P}-color),
    0 0 calc(var(--${P}-tile) * 0.34) color-mix(in srgb, var(--${P}-color), transparent 42%);
  transition:
    background-color 300ms calc(340ms + var(--${P}-order) * 110ms),
    box-shadow 300ms calc(340ms + var(--${P}-order) * 110ms);
  animation: ${P}-pop 620ms calc(360ms + var(--${P}-order) * 110ms) cubic-bezier(0.3, 0.7, 0.3, 1);
}

@keyframes ${P}-pop {
  35% { transform: scale(1.14) rotate(-3deg); }
  70% { transform: scale(0.97) rotate(1deg); }
}

.mxac-root .${P}-lines {
  position: absolute;
  z-index: 1;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.mxac-root .${P}-lines path {
  stroke-dasharray: 1 1.4;
  stroke-dashoffset: 1.1;
  stroke-linecap: round;
}

.mxac-root .${P}-lines g { opacity: 0; transition: opacity 200ms; }
.mxac-root .${P}-lines g[data-on="true"] { opacity: 1; transition: none; }

.mxac-root .${P}-lines g[data-on="true"] path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 460ms 330ms cubic-bezier(0.6, 0, 0.2, 1);
}

.mxac-root .${P}-line-glow { stroke: color-mix(in srgb, var(--${P}-night), transparent 45%); stroke-width: 15; }
.mxac-root .${P}-line-core { stroke: #fff; stroke-width: 7.5; }

.mxac-root .${P}-foot {
  position: relative;
  z-index: 2;
  display: flex;
  height: var(--${P}-foot);
  align-items: center;
  justify-content: center;
  gap: 0.9em;
  grid-area: foot;
}

.mxac-root .${P}-status {
  display: block;
  font-size: 1.12em;
  font-weight: 750;
  text-align: center;
  white-space: nowrap;
}

.mxac-root .${P}-foot-over .${P}-status { font-size: 1.4em; font-weight: 850; }

.mxac-root .${P}-next {
  display: inline-flex;
  box-sizing: border-box;
  min-height: 32px;
  margin: 0;
  padding: 0.5em 1.1em 0.55em 0.9em;
  align-items: center;
  gap: 0.4em;
  border: 0;
  border-radius: 99em;
  background: #fff;
  box-shadow: 0 0.3em 0.9em color-mix(in srgb, var(--${P}-night), transparent 60%);
  color: color-mix(in oklab, var(--${P}-background), #0a0430 45%);
  cursor: pointer;
  font: 750 1em / 1.2 ${FONT};
  letter-spacing: 0;
  text-transform: none;
  white-space: nowrap;
  appearance: none;
  touch-action: manipulation;
  transition: transform 160ms;
}

.mxac-root .${P}-next svg { flex: none; font-size: 1.2em; transition: transform 600ms cubic-bezier(0.3, 1.4, 0.5, 1); }
.mxac-root .${P}-next:hover svg { transform: rotate(150deg); }
.mxac-root .${P}-next:active { transform: scale(0.95); }

.mxac-root .${P}-next:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}

.mxac-root .${P}-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Little height: both sides stack on the left and the message moves to the right. */
@container (max-height: 270px) and (min-aspect-ratio: 5/4) {
  .mxac-root .${P} {
    --${P}-board: min(100cqh - 2 * var(--${P}-pad), 50cqw);
    --${P}-aside: min(26cqw - var(--${P}-pad), 150px);
    grid-template-areas: "x board foot" "o board foot";
    grid-template-columns: var(--${P}-aside) var(--${P}-board) var(--${P}-aside);
    column-gap: clamp(6px, 2cqw, 30px);
  }

  .mxac-root .${P}-side {
    display: grid;
    width: auto;
    justify-content: end;
    column-gap: 7px;
    grid-template-columns: auto auto;
    text-align: left;
  }

  .mxac-root .${P}-dock {
    width: calc(var(--${P}-tile) * 0.94);
    height: calc(var(--${P}-tile) * 0.94);
    margin: 0;
    grid-row: 1 / 3;
  }

  .mxac-root .${P}-name { align-self: end; }
  .mxac-root .${P}-score { align-self: start; font-size: 1.7em; }
  .mxac-root .${P}-foot { height: auto; flex-direction: column; align-items: flex-start; }
  .mxac-root .${P}-foot { min-width: 0; }
  .mxac-root .${P}-status { max-width: 100%; text-align: left; text-wrap: balance; white-space: normal; }
  .mxac-root .${P}-next { padding-inline: 0.75em 0.9em; }
}

@container (max-height: 270px) and (max-width: 420px) and (min-aspect-ratio: 5/4) {
  .mxac-root .${P}-side { row-gap: 0; column-gap: 5px; }
  .mxac-root .${P}-name { display: none; }
  .mxac-root .${P}-score { align-self: center; grid-row: 1 / 3; }
  .mxac-root .${P}-foot-over .${P}-status { font-size: 1.2em; }
  .mxac-root .${P}-next svg { display: none; }
  .mxac-root .${P}-next { padding-inline: 0.8em; }
}

@container (max-aspect-ratio: 21/20) {
  .mxac-root .${P} {
    --${P}-board: min(100cqw - 2 * var(--${P}-pad), 100cqh - 2 * var(--${P}-pad) - var(--${P}-foot) - 2 * var(--${P}-gap) - var(--${P}-top), 560px);
    --${P}-top: clamp(54px, 15cqh, 110px);
    grid-template-areas: "x o" "board board" "foot foot";
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: var(--${P}-top) auto auto;
    row-gap: var(--${P}-gap);
    column-gap: 0;
  }

  .mxac-root .${P}-board { justify-self: center; }

  .mxac-root .${P}-side {
    display: grid;
    width: auto;
    align-content: center;
    max-width: 100%;
    padding-inline: calc(var(--${P}-pad) * 0.6);
    justify-content: start;
    justify-self: center;
    column-gap: 10px;
    grid-template-columns: auto minmax(0, auto);
    text-align: left;
  }

  .mxac-root .${P}-dock {
    width: min(var(--${P}-top) * 0.94, 20cqw);
    height: min(var(--${P}-top) * 0.94, 20cqw);
    margin: 0;
    grid-row: 1 / 3;
  }

  .mxac-root .${P}-name { align-self: end; }
  .mxac-root .${P}-score { align-self: start; font-size: 1.9em; }
}
`,
};
