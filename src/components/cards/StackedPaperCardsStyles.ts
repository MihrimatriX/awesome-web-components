import type { ComponentStyles } from "../core/EffectRoot";

export const stackedPaperCardsStyles: ComponentStyles = {
  id: "stacked-paper-cards",
  css: `
.mxac-root .mxac-stacked-paper-cards {
  --mxac-stacked-paper-cards-ease: cubic-bezier(0.25, 1.35, 0.4, 1);
  --mxac-stacked-paper-cards-w: 13.4em;
  --mxac-stacked-paper-cards-h: 20em;
  --mxac-stacked-paper-cards-gap: 3.2em;
  --mxac-stacked-paper-cards-swing: 1;
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: var(--mxac-stacked-paper-cards-bg);
  color: #17363a;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: min(100cqw / (var(--mxac-stacked-paper-cards-n) * 16.6 + 5.2), 3.85cqh, 28px);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
@supports (transition-timing-function: linear(0, 1)) {
  .mxac-root .mxac-stacked-paper-cards {
    --mxac-stacked-paper-cards-ease: linear(0, 0.077, 0.258, 0.478, 0.69, 0.867, 0.997, 1.078, 1.118, 1.126, 1.113, 1.088, 1.06, 1.034, 1.013, 0.998, 0.989, 0.985, 0.984, 0.986, 0.99, 0.993, 1);
  }
}
/* Flat paper shapes on the table. */
.mxac-root .mxac-stacked-paper-cards-shape {
  position: absolute;
  left: -12cqmax;
  top: -24cqmax;
  width: 62cqmax;
  height: 62cqmax;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.11);
  pointer-events: none;
}
.mxac-root .mxac-stacked-paper-cards-shape + .mxac-stacked-paper-cards-shape {
  left: auto;
  right: -14cqmax;
  top: 58%;
  width: 46cqmax;
  height: 46cqmax;
  background: rgba(0, 50, 50, 0.09);
}
.mxac-root .mxac-stacked-paper-cards-list {
  position: relative;
  display: flex;
  gap: var(--mxac-stacked-paper-cards-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}
.mxac-root .mxac-stacked-paper-cards-slot {
  position: relative;
  flex: none;
  width: var(--mxac-stacked-paper-cards-w);
  height: var(--mxac-stacked-paper-cards-h);
  margin: 0;
  padding: 0;
  font: inherit;
  list-style: none;
}
.mxac-root .mxac-stacked-paper-cards-slot[data-open="true"] { z-index: 1; }

/* The button itself never moves, so the pointer cannot fall off the stack it opens. */
.mxac-root .mxac-stacked-paper-cards-button {
  appearance: none;
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  letter-spacing: 0;
  line-height: 1.35;
  outline: none;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  touch-action: manipulation;
}
.mxac-root .mxac-stacked-paper-cards-stack {
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
  transform: translate(calc(var(--mxac-stacked-paper-cards-aside) * var(--mxac-stacked-paper-cards-across, 1em)), calc(var(--mxac-stacked-paper-cards-aside) * var(--mxac-stacked-paper-cards-down, 0em)));
  transition: transform 0.6s cubic-bezier(0.2, 0.9, 0.2, 1);
}
.mxac-root .mxac-stacked-paper-cards-sheet {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: 0.3em;
  background: color-mix(in oklab, var(--mxac-stacked-paper-cards-color) var(--mxac-stacked-paper-cards-tint), #fff);
  box-shadow: 0.07em 0.08em 0 var(--mxac-stacked-paper-cards-shadow);
  transform-origin: 50% 100%;
  transform: translate(calc(var(--mxac-stacked-paper-cards-k) * 0.17em), calc(var(--mxac-stacked-paper-cards-k) * 0.19em));
  transition: transform 0.45s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s;
}
.mxac-root .mxac-stacked-paper-cards-sheet:first-child { box-shadow: 0.3em 0.34em 0 var(--mxac-stacked-paper-cards-shadow); }
.mxac-root .mxac-stacked-paper-cards-slot[data-open="true"] .mxac-stacked-paper-cards-sheet {
  box-shadow: 0.3em 0.34em 0 var(--mxac-stacked-paper-cards-shadow);
  transform: var(--mxac-stacked-paper-cards-pose);
  transition: transform 0.75s var(--mxac-stacked-paper-cards-ease), box-shadow 0.3s;
  transition-delay: calc(var(--mxac-stacked-paper-cards-k) * 28ms);
}
.mxac-root .mxac-stacked-paper-cards-list[data-effect="fan"] .mxac-stacked-paper-cards-sheet {
  --mxac-stacked-paper-cards-pose: scale(1.03) rotate(calc(var(--mxac-stacked-paper-cards-swing) * (var(--mxac-stacked-paper-cards-share) * 23deg - 6deg)));
}
.mxac-root .mxac-stacked-paper-cards-list[data-effect="stairs"] .mxac-stacked-paper-cards-sheet {
  --mxac-stacked-paper-cards-pose: translate(calc(var(--mxac-stacked-paper-cards-share) * 4.6em - 2em), calc(var(--mxac-stacked-paper-cards-share) * 4.6em - 2.4em));
}
.mxac-root .mxac-stacked-paper-cards-slot[data-open="true"] .mxac-stacked-paper-cards-button:active .mxac-stacked-paper-cards-stack { scale: 0.98; }

.mxac-root .mxac-stacked-paper-cards-front {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1em 1.1em;
  overflow: hidden;
  background: linear-gradient(160deg, #fff 55%, #f1f6f5);
  text-align: center;
}
.mxac-root .mxac-stacked-paper-cards-number {
  position: relative;
  display: block;
  color: transparent;
  font-size: 7.2em;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1.02;
  letter-spacing: -0.045em;
  -webkit-text-stroke: max(1.5px, 0.021em) color-mix(in oklab, var(--mxac-stacked-paper-cards-color) 80%, #fff);
}
/* The same number, poured in from below. */
.mxac-root .mxac-stacked-paper-cards-number::after {
  content: attr(data-number);
  position: absolute;
  inset: 0;
  color: var(--mxac-stacked-paper-cards-color);
  -webkit-text-stroke: max(1.5px, 0.021em) var(--mxac-stacked-paper-cards-color);
  clip-path: inset(100% -10% 0);
  transition: clip-path 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
.mxac-root .mxac-stacked-paper-cards-slot[data-open="true"] .mxac-stacked-paper-cards-number::after {
  clip-path: inset(-10% -10% 0);
  transition: clip-path 0.7s 0.08s cubic-bezier(0.3, 0.7, 0.2, 1);
}
.mxac-root .mxac-stacked-paper-cards-words {
  display: block;
  max-width: 100%;
}
.mxac-root .mxac-stacked-paper-cards-title {
  display: block;
  overflow: hidden;
  margin-top: 0.3em;
  font-size: 1.65em;
  font-weight: 750;
  line-height: 1.25;
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-stacked-paper-cards-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  overflow: hidden;
  margin-top: 0.3em;
  color: #4c686b;
  font-size: 1em;
  line-height: 1.4;
  text-wrap: balance;
}
.mxac-root .mxac-stacked-paper-cards-button:focus-visible .mxac-stacked-paper-cards-front {
  outline: 0.22em solid #17363a;
  outline-offset: -0.5em;
}

/* Small boxes: a number and a name. */
@container (max-width: 560px) or (max-height: 260px) {
  .mxac-root .mxac-stacked-paper-cards-text { display: none; }
  .mxac-root .mxac-stacked-paper-cards-title { font-size: 2.1em; }
  .mxac-root .mxac-stacked-paper-cards-number { font-size: 6.9em; }
  .mxac-root .mxac-stacked-paper-cards-front { padding: 0.5em; }
}
/* Tall boxes: wide sheets in a column. */
@container (max-aspect-ratio: 4 / 5) {
  .mxac-root .mxac-stacked-paper-cards {
    --mxac-stacked-paper-cards-w: 21em;
    --mxac-stacked-paper-cards-h: 11em;
    --mxac-stacked-paper-cards-gap: 2.6em;
    --mxac-stacked-paper-cards-swing: 0.5;
    --mxac-stacked-paper-cards-across: 0em;
    --mxac-stacked-paper-cards-down: 0.6em;
    font-size: min(3.9cqw, 100cqh / (var(--mxac-stacked-paper-cards-n) * 13.6 + 2.4), 28px);
  }
  .mxac-root .mxac-stacked-paper-cards-list { flex-direction: column; }
  .mxac-root .mxac-stacked-paper-cards-front {
    flex-direction: row;
    gap: 1.1em;
    justify-content: flex-start;
    padding: 0 1.3em;
    text-align: left;
  }
  .mxac-root .mxac-stacked-paper-cards-number { flex: none; font-size: 5.6em; }
  .mxac-root .mxac-stacked-paper-cards-title { margin: 0; font-size: 1.9em; }
  .mxac-root .mxac-stacked-paper-cards-text { display: -webkit-box; font-size: max(1em, 11px); text-wrap: wrap; }
}
`,
};
