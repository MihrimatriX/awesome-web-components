const P = "mxac-fifteen-puzzle";

export const fifteenPuzzleStyles = {
  id: "fifteen-puzzle",
  css: `
.mxac-root .${P} {
  /* Everything follows the side of the board; the panel gets what is left. */
  --${P}-pad: clamp(7px, 4.5cqmin, 34px);
  --${P}-board: min(100cqh - 2 * var(--${P}-pad), 57cqw, 600px);
  --${P}-tray: calc(var(--${P}-board) * 0.036);
  --${P}-cell: calc((var(--${P}-board) - 2 * var(--${P}-tray)) / var(--${P}-size));
  --${P}-deep: color-mix(in oklab, var(--${P}-background), #04372b 55%);
  --${P}-ink: #0d3a2d;
  --${P}-tile-ink: color-mix(in oklab, var(--${P}-color), #2a1700 78%);
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  gap: clamp(8px, 4cqw, 52px);
  overflow: hidden;
  background:
    radial-gradient(120% 130% at 18% 0%, rgba(255, 255, 255, 0.5), transparent 58%),
    radial-gradient(90% 120% at 100% 100%, color-mix(in oklab, var(--${P}-background), #04483a 34%), transparent 70%),
    var(--${P}-background);
  color: var(--${P}-ink);
  font-family: ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif;
  font-size: clamp(11px, calc(var(--${P}-board) * 0.046), 17px);
  line-height: 1.2;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* Two big blank tiles far behind the game fill wide boxes. */
.mxac-root .${P}::before,
.mxac-root .${P}::after {
  position: absolute;
  top: 42%;
  left: -9cqmin;
  width: 74cqmin;
  height: 74cqmin;
  border-radius: 14cqmin;
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.03) 70%);
  box-shadow: inset 0 1.2cqmin 0 rgba(255, 255, 255, 0.14);
  content: "";
  pointer-events: none;
  transform: rotate(-17deg);
}

.mxac-root .${P}::after {
  top: -30%;
  right: -12cqmin;
  left: auto;
  opacity: 0.7;
  transform: rotate(24deg);
}

/* Keeps numbers and labels readable on any tile or board colour. */
@supports (color: oklch(from red l c h)) {
  .mxac-root .${P} {
    --${P}-ink: oklch(from var(--${P}-background) clamp(0.3, (0.6 - l) * 100, 0.97) min(c, 0.06) h);
    --${P}-tile-ink: oklch(from var(--${P}-color) clamp(0.33, (0.6 - l) * 100, 0.98) min(c, 0.08) h);
  }
}

.mxac-root .${P}-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  width: min(33cqw, 15.5em);
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75em;
}

.mxac-root .${P}-count {
  display: block;
  margin-bottom: -0.06em;
  color: #fff;
  font-size: min(6.4em, 15cqw);
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.05em;
  line-height: 0.86;
  text-shadow:
    0 0.018em 0 color-mix(in oklab, var(--${P}-deep), #fff 46%),
    0 0.036em 0 color-mix(in oklab, var(--${P}-deep), #fff 38%),
    0 0.054em 0 color-mix(in oklab, var(--${P}-deep), #fff 30%),
    0 0.12em 0.16em color-mix(in srgb, var(--${P}-deep), transparent 55%);
}

.mxac-root .${P}-title {
  display: block;
  font-size: 1.24em;
  font-weight: 800;
}

.mxac-root .${P}-solved .${P}-title {
  font-size: 1.7em;
}

.mxac-root .${P}-stats {
  display: flex;
  gap: 1.5em;
}

.mxac-root .${P}-stat {
  display: flex;
  flex-direction: column;
}

.mxac-root .${P}-stat-name {
  font-size: max(11px, 0.78em);
  font-weight: 600;
  opacity: 0.86;
}

.mxac-root .${P}-stat-value {
  min-width: 2.1em;
  font-size: 1.4em;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.mxac-root .${P}-button {
  display: inline-flex;
  box-sizing: border-box;
  max-width: 100%;
  min-height: 30px;
  margin: 0;
  padding: 0.55em 1.1em 0.6em 0.9em;
  align-items: center;
  gap: 0.45em;
  border: 0;
  border-radius: 0.8em;
  background: linear-gradient(#fff, #eefaf3);
  box-shadow:
    0 0.18em 0 color-mix(in oklab, var(--${P}-deep), #fff 30%),
    0 0.5em 0.9em -0.2em color-mix(in srgb, var(--${P}-deep), transparent 50%);
  color: #0d3a2d;
  cursor: pointer;
  font: 750 1em / 1.2 ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif;
  letter-spacing: 0;
  text-align: left;
  text-transform: none;
  white-space: nowrap;
  appearance: none;
  touch-action: manipulation;
  transition: transform 140ms cubic-bezier(0.3, 0.7, 0.3, 1), box-shadow 140ms, background-color 200ms;
}

.mxac-root .${P}-button svg {
  flex: none;
  font-size: 1.15em;
  transition: transform 500ms cubic-bezier(0.3, 1.4, 0.5, 1);
}

.mxac-root .${P}-button:hover svg {
  transform: rotate(140deg);
}

.mxac-root .${P}-button:active {
  box-shadow:
    0 0.05em 0 color-mix(in oklab, var(--${P}-deep), #fff 30%),
    0 0.2em 0.4em -0.1em color-mix(in srgb, var(--${P}-deep), transparent 50%);
  transform: translateY(0.13em);
}

.mxac-root .${P}-solved .${P}-button {
  background: linear-gradient(color-mix(in oklab, var(--${P}-color), #fff 32%), var(--${P}-color));
  color: var(--${P}-tile-ink);
}

.mxac-root .${P}-button:focus-visible,
.mxac-root .${P}-board:focus-visible:not([data-pointer]) {
  outline: 3px solid #fff;
  outline-offset: 2px;
  box-shadow: 0 0 0 7px var(--${P}-deep);
}

.mxac-root .${P}-board {
  position: relative;
  z-index: 1;
  flex: none;
  width: var(--${P}-board);
  height: var(--${P}-board);
  border-radius: calc(var(--${P}-board) * 0.062);
  background: linear-gradient(
    160deg,
    color-mix(in oklab, var(--${P}-background), var(--${P}-deep) 74%),
    color-mix(in oklab, var(--${P}-background), var(--${P}-deep) 56%)
  );
  box-shadow:
    inset 0 calc(var(--${P}-board) * 0.012) calc(var(--${P}-board) * 0.03) color-mix(in srgb, var(--${P}-deep), #000 40%),
    inset 0 0 0 1px color-mix(in srgb, var(--${P}-deep), transparent 40%),
    0 2px 0 rgba(255, 255, 255, 0.42),
    0 calc(var(--${P}-board) * 0.05) calc(var(--${P}-board) * 0.1) calc(var(--${P}-board) * -0.03)
      color-mix(in srgb, var(--${P}-deep), transparent 30%);
  direction: ltr;
  outline: none;
}

.mxac-root .${P}-field {
  position: absolute;
  inset: var(--${P}-tray);
}

/* One dimple per cell; only the one under the gap shows. */
.mxac-root .${P}-field::before {
  position: absolute;
  inset: 0;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--${P}-deep), transparent 48%), transparent 92%);
  background-size: var(--${P}-cell) var(--${P}-cell);
  content: "";
}

/* The wrapper owns the cell, the face inside owns hover, hint and victory moves. */
.mxac-root .${P}-tile {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  box-sizing: border-box;
  width: var(--${P}-cell);
  height: var(--${P}-cell);
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: calc(var(--${P}-cell) * 0.03);
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
  color: var(--${P}-tile-ink);
  cursor: default;
  font: 800 calc(var(--${P}-cell) * 0.46) / 1 ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif;
  letter-spacing: -0.03em;
  text-align: center;
  appearance: none;
  outline: none;
  touch-action: manipulation;
  transform: translate(
    calc((var(--${P}-x) + var(--${P}-drag, 0) * var(--${P}-dx, 0)) * 100%),
    calc((var(--${P}-y) + var(--${P}-drag, 0) * var(--${P}-dy, 0)) * 100%)
  );
  transition: transform 210ms cubic-bezier(0.22, 0.9, 0.28, 1);
}

/* A sideways drag leaves vertical swipes to the page, and the other way round. */
.mxac-root .${P}-tile[data-slide="x"] {
  cursor: pointer;
  touch-action: pan-y pinch-zoom;
}

.mxac-root .${P}-tile[data-slide="y"] {
  cursor: pointer;
  touch-action: pan-x pinch-zoom;
}

.mxac-root .${P}-board[data-dealing="true"] .${P}-tile {
  transition-delay: calc(var(--${P}-order) * 16ms);
  transition-duration: 620ms;
  transition-timing-function: cubic-bezier(0.3, 1.25, 0.4, 1);
}

.mxac-root .${P}-tile[data-dragging] {
  cursor: grabbing;
  transition: none;
}

.mxac-root .${P}-face {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  border-radius: calc(var(--${P}-cell) * 0.15);
  background:
    linear-gradient(150deg, color-mix(in oklab, var(--${P}-color), #fff 48%), transparent 46%),
    linear-gradient(330deg, color-mix(in oklab, var(--${P}-color), #c26a00 30%), transparent 52%),
    var(--${P}-color);
  box-shadow:
    inset 0 calc(var(--${P}-cell) * 0.03) 0 color-mix(in oklab, var(--${P}-color), #fff 72%),
    inset calc(var(--${P}-cell) * 0.018) 0 0 color-mix(in oklab, var(--${P}-color), #fff 40%),
    inset calc(var(--${P}-cell) * -0.018) 0 0 color-mix(in oklab, var(--${P}-color), #7a3f00 14%),
    inset 0 calc(var(--${P}-cell) * -0.07) 0 color-mix(in oklab, var(--${P}-color), #7a3f00 30%),
    0 calc(var(--${P}-cell) * 0.03) calc(var(--${P}-cell) * 0.06) color-mix(in srgb, var(--${P}-deep), #000 45%);
  text-shadow: 0 0.028em 0 color-mix(in oklab, var(--${P}-color), #fff 62%);
  transition: filter 180ms, border-radius 500ms;
}

/* A shallow dish pressed into the middle catches the number. */
.mxac-root .${P}-face::before {
  position: absolute;
  inset: 13% 13% 17%;
  border-radius: calc(var(--${P}-cell) * 0.11);
  background: linear-gradient(
    180deg,
    color-mix(in oklab, var(--${P}-color), #a85a00 17%),
    color-mix(in oklab, var(--${P}-color), #fff 20%)
  );
  box-shadow:
    inset 0 calc(var(--${P}-cell) * 0.012) calc(var(--${P}-cell) * 0.03) color-mix(in srgb, #8a4a00, transparent 62%),
    0 1px 0 color-mix(in srgb, #fff, transparent 35%);
  content: "";
}

.mxac-root .${P}-number {
  position: relative;
  display: block;
  margin-top: -0.06em;
  font-variant-numeric: tabular-nums;
}

.mxac-root .${P}-tile[data-slide]:hover .${P}-face {
  filter: brightness(1.05) saturate(1.06);
}

.mxac-root .${P}-tile[data-slide]:active .${P}-face {
  filter: brightness(0.97);
}

.mxac-root .${P}-picture .${P}-face {
  background-color: var(--${P}-deep);
  background-image: var(--${P}-image);
  background-position: var(--${P}-crop-x) var(--${P}-crop-y);
  background-repeat: no-repeat;
  background-size: calc(var(--${P}-size) * 100%) calc(var(--${P}-size) * 100%);
  box-shadow: 0 calc(var(--${P}-cell) * 0.03) calc(var(--${P}-cell) * 0.06) color-mix(in srgb, var(--${P}-deep), #000 45%);
}

.mxac-root .${P}-picture .${P}-face::before {
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.26), transparent 38%);
  box-shadow:
    inset 0 calc(var(--${P}-cell) * 0.022) 0 rgba(255, 255, 255, 0.5),
    inset calc(var(--${P}-cell) * 0.014) 0 0 rgba(255, 255, 255, 0.24),
    inset 0 calc(var(--${P}-cell) * -0.045) 0 rgba(0, 0, 0, 0.28);
  transition: opacity 500ms;
}

.mxac-root .${P}-picture .${P}-number {
  position: absolute;
  top: 9%;
  left: 8%;
  min-width: 1.75em;
  margin: 0;
  padding: 0.3em 0.35em;
  border-radius: 99em;
  background: rgba(6, 26, 24, 0.66);
  color: #fff;
  font-size: max(10px, 0.42em);
  letter-spacing: 0;
  text-shadow: none;
  transition: opacity 400ms;
}

/* The cells close up, so a solved picture is whole again. */
.mxac-root .${P}-picture.${P}-solved :is(.${P}-tile, .${P}-last) {
  padding: 0;
}

.mxac-root .${P}-picture.${P}-solved .${P}-face {
  border-radius: 0;
  box-shadow: none;
}

.mxac-root .${P}-picture.${P}-solved .${P}-face::before,
.mxac-root .${P}-picture.${P}-solved .${P}-number {
  opacity: 0;
}

/* Then one sheet covers the hairlines between the cells. */
.mxac-root .${P}-picture .${P}-field::after {
  position: absolute;
  inset: 0;
  background: var(--${P}-image) 0 0 / 100% 100% no-repeat;
  content: "";
  opacity: 0;
  pointer-events: none;
}

.mxac-root .${P}-picture.${P}-solved .${P}-field::after {
  opacity: 1;
  transition: opacity 400ms 620ms;
}

/* The missing tile: it drops into the gap as the prize. */
.mxac-root .${P}-last {
  position: absolute;
  top: 0;
  left: 0;
  width: var(--${P}-cell);
  height: var(--${P}-cell);
  padding: calc(var(--${P}-cell) * 0.03);
  color: var(--${P}-tile-ink);
  font-size: calc(var(--${P}-cell) * 0.5);
  opacity: 0;
  pointer-events: none;
  transform: translate(calc((var(--${P}-size) - 1) * 100%), calc((var(--${P}-size) - 1) * 100%)) scale(1.7) rotate(14deg);
  transition: transform 200ms, opacity 120ms;
}

.mxac-root .${P}-solved .${P}-last {
  opacity: 1;
  transform: translate(calc((var(--${P}-size) - 1) * 100%), calc((var(--${P}-size) - 1) * 100%));
  transition:
    transform 560ms 160ms cubic-bezier(0.3, 1.5, 0.45, 1),
    opacity 180ms 160ms;
}

.mxac-root .${P}-last svg {
  position: relative;
  fill: color-mix(in oklab, var(--${P}-color), #fff 55%);
}

.mxac-root .${P}-picture .${P}-last svg {
  display: none;
}

/* Until the first move the tiles that can go lean towards the gap now and then. */
.mxac-root .${P}-board[data-hint="true"] .${P}-tile[data-near] .${P}-face {
  animation: mxac-fifteen-puzzle-lean 3.8s calc(1.2s + var(--${P}-near) * 0.16s) 6;
}

@keyframes mxac-fifteen-puzzle-lean {
  0%, 74%, 100% { transform: none; }
  82% { transform: translate(calc(var(--${P}-dx) * 9%), calc(var(--${P}-dy) * 9%)); }
  88% { transform: translate(calc(var(--${P}-dx) * -1.5%), calc(var(--${P}-dy) * -1.5%)); }
  93% { transform: translate(calc(var(--${P}-dx) * 4%), calc(var(--${P}-dy) * 4%)); }
}

.mxac-root .${P}-solved:not(.${P}-picture) .${P}-face {
  animation: mxac-fifteen-puzzle-hop 720ms calc(260ms + var(--${P}-wave, 0) * 62ms) cubic-bezier(0.3, 0.7, 0.3, 1) 2;
}

@keyframes mxac-fifteen-puzzle-hop {
  0%, 62%, 100% { transform: none; filter: none; }
  26% { transform: translateY(-17%) rotate(-3deg) scale(1.05); filter: brightness(1.14); }
  46% { transform: translateY(0) scale(1.03, 0.95); }
}

.mxac-root .${P}-confetti {
  position: absolute;
  z-index: 2;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.mxac-root .${P}-bit {
  position: absolute;
  top: var(--${P}-top);
  left: var(--${P}-left);
  width: clamp(5px, 2.1cqmin, 13px);
  height: clamp(8px, 3.4cqmin, 21px);
  border-radius: 2px;
  opacity: 0;
  animation: mxac-fifteen-puzzle-fall var(--${P}-time) var(--${P}-wait) cubic-bezier(0.25, 0.5, 0.5, 1) both;
}

@keyframes mxac-fifteen-puzzle-fall {
  0% { opacity: 0; transform: translate(0, 0) rotate(0) scale(0.3); }
  6% { opacity: 1; }
  30% { transform: translate(calc(var(--${P}-drift) * 0.7), calc(var(--${P}-rise) * -1)) rotate3d(1, 0.6, 0.3, 300deg) scale(1); animation-timing-function: cubic-bezier(0.4, 0, 0.7, 0.7); }
  80% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--${P}-drift), 75cqh) rotate3d(1, 0.6, 0.3, 1200deg) scale(1); }
}

.mxac-root .${P}-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Little height: the button and the two numbers matter more than the big title. */
@container (max-height: 300px) and (min-aspect-ratio: 21/20) {
  .mxac-root .${P}-panel { gap: 0.55em; }
  .mxac-root .${P}-count { font-size: min(4em, 15cqw); }
  .mxac-root .${P}-title { display: none; }
  .mxac-root .${P}-stats { gap: 0.9em; }
  .mxac-root .${P}-button { padding-inline: 0.7em 0.85em; }
  .mxac-root .${P}-solved .${P}-count { display: none; }
  .mxac-root .${P}-solved .${P}-title { display: block; }
}

@container (max-height: 300px) and (max-width: 400px) and (min-aspect-ratio: 21/20) {
  .mxac-root .${P}-stats { gap: 0.5em; }
  .mxac-root .${P}-stat-value { font-size: 1.15em; }
  .mxac-root .${P}-solved .${P}-title { font-size: 1.3em; }
}

@container (max-aspect-ratio: 21/20) {
  .mxac-root .${P} {
    --${P}-board: min(100cqw - 2 * var(--${P}-pad), 100cqh - 2 * var(--${P}-pad) - 104px, 600px);
    flex-direction: column;
    gap: 12px;
    font-size: 13px;
  }

  .mxac-root .${P}-panel {
    display: grid;
    width: var(--${P}-board);
    min-width: min(256px, 100cqw - 2 * var(--${P}-pad));
    grid-template-areas: "count stats" "title button";
    grid-template-columns: 1fr auto;
    align-items: end;
    gap: 6px 12px;
  }

  .mxac-root .${P}-count { grid-area: count; font-size: 44px; }
  .mxac-root .${P}-stats { grid-area: stats; justify-self: end; text-align: right; }
  .mxac-root .${P}-title { grid-area: title; align-self: center; }
  .mxac-root .${P}-solved .${P}-title { font-size: 1.5em; }
  .mxac-root .${P}-button { grid-area: button; justify-self: end; }
}

@container (max-aspect-ratio: 21/20) and (min-width: 560px) and (min-height: 700px) {
  .mxac-root .${P} {
    --${P}-board: min(100cqw - 2 * var(--${P}-pad), 100cqh - 2 * var(--${P}-pad) - 150px, 600px);
    gap: 20px;
    font-size: 17px;
  }
  .mxac-root .${P}-count { font-size: 68px; }
}
`,
};
