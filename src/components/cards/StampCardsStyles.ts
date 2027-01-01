import type { ComponentStyles } from "../core/EffectRoot";

export const stampCardsStyles: ComponentStyles = {
  id: "stamp-cards",
  css: `
.mxac-root .mxac-stamp-cards {
  --mxac-stamp-cards-ease: cubic-bezier(0.25, 1.3, 0.4, 1);
  --mxac-stamp-cards-w: 14em;
  --mxac-stamp-cards-h: 22em;
  --mxac-stamp-cards-rim: 0.7em;
  --mxac-stamp-cards-frame: 1.65em;
  --mxac-stamp-cards-gap: 2.1em;
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: var(--mxac-stamp-cards-bg);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: min(88cqw / (var(--mxac-stamp-cards-n) * 16.1 - 2.1), 3.6cqh, 28px);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
/* The striped rim of an airmail envelope. */
.mxac-root .mxac-stamp-cards-stripes {
  position: absolute;
  inset: 0;
  padding: clamp(5px, 2.6cqmin, 13px);
  background: repeating-linear-gradient(
    -52deg,
    #d8404f 0 clamp(9px, 4cqmin, 20px),
    transparent 0 clamp(16px, 7cqmin, 35px),
    #2f63c8 0 clamp(25px, 11cqmin, 55px),
    transparent 0 clamp(32px, 14cqmin, 70px)
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  pointer-events: none;
}
.mxac-root .mxac-stamp-cards-list {
  display: flex;
  gap: var(--mxac-stamp-cards-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}
.mxac-root .mxac-stamp-cards-slot {
  position: relative;
  flex: none;
  width: var(--mxac-stamp-cards-w);
  height: var(--mxac-stamp-cards-h);
  margin: 0;
  padding: 0;
  font: inherit;
  list-style: none;
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] { z-index: 1; }

/* The button itself never moves, so the pointer cannot fall off the card it lifts. */
.mxac-root .mxac-stamp-cards-button {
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
  color: #fff;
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
.mxac-root .mxac-stamp-cards-stamp {
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
  transform: rotate(var(--mxac-stamp-cards-lean));
  transition: transform 0.55s var(--mxac-stamp-cards-ease);
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-stamp { transform: scale(1.06); }
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-button:active .mxac-stamp-cards-stamp { transform: scale(1.03); }

.mxac-root .mxac-stamp-cards-paper {
  position: absolute;
  inset: calc(var(--mxac-stamp-cards-rim) * -1);
  display: block;
  width: calc(100% + var(--mxac-stamp-cards-rim) * 2);
  height: calc(100% + var(--mxac-stamp-cards-rim) * 2);
  overflow: visible;
}
.mxac-root .mxac-stamp-cards-sheet-rect,
.mxac-root .mxac-stamp-cards-holes {
  x: var(--mxac-stamp-cards-rim);
  y: var(--mxac-stamp-cards-rim);
  width: calc(100% - var(--mxac-stamp-cards-rim) * 2);
  height: calc(100% - var(--mxac-stamp-cards-rim) * 2);
  rx: 0.5em;
  ry: 0.5em;
}
/* Scallops grow outwards, so their sheet starts further in. */
.mxac-root .mxac-stamp-cards-paper[data-edge="wave"] { --mxac-stamp-cards-rim: 1.15em; inset: -0.7em; width: calc(100% + 1.4em); height: calc(100% + 1.4em); }
/* One dash unit is one tooth: the outline has a whole number of them at every size. */
.mxac-root .mxac-stamp-cards-holes {
  fill: none;
  stroke: #000;
  stroke-width: 0.84em;
  stroke-linecap: round;
  stroke-dasharray: 0 1;
  animation: mxac-stamp-cards-crawl 1.5s linear infinite;
}
.mxac-root .mxac-stamp-cards-paper[data-edge="wave"] .mxac-stamp-cards-holes {
  stroke: #fff;
  stroke-width: 1.36em;
}
@keyframes mxac-stamp-cards-crawl {
  to { stroke-dashoffset: -1; }
}
.mxac-root .mxac-stamp-cards-shade {
  fill: rgba(70, 40, 20, 0.24);
  transform: translate(0.25em, 0.4em);
  transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-shade { transform: translate(0.6em, 0.95em); }
.mxac-root .mxac-stamp-cards-ground { fill: var(--mxac-stamp-cards-color); }

.mxac-root .mxac-stamp-cards-picture {
  position: absolute;
  inset: var(--mxac-stamp-cards-frame);
  display: block;
  overflow: hidden;
  border-radius: 0.35em;
  background: color-mix(in oklab, var(--mxac-stamp-cards-color) 20%, #fffaf0);
  color: color-mix(in oklab, var(--mxac-stamp-cards-color) 62%, #1b0d2b);
}
.mxac-root .mxac-stamp-cards-art {
  position: absolute;
  left: 0;
  top: 0;
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: var(--mxac-stamp-cards-pin, 50% 0);
  transition: transform 0.6s cubic-bezier(0.3, 0.9, 0.25, 1);
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-art { transform: var(--mxac-stamp-cards-tuck, translate(-1.7em, -1.1em) scale(0.62)); }
.mxac-root .mxac-stamp-cards-scene {
  position: absolute;
  left: 50%;
  bottom: 0;
  display: block;
  width: auto;
  height: 100%;
  overflow: visible;
  transform: translateX(-50%);
}
.mxac-root .mxac-stamp-cards-disc { fill: color-mix(in oklab, var(--mxac-stamp-cards-color) 48%, #fff3dc); }
.mxac-root .mxac-stamp-cards-ring { fill: none; stroke: color-mix(in oklab, var(--mxac-stamp-cards-color) 42%, #fff3dc); stroke-width: 1.5; }
.mxac-root .mxac-stamp-cards-far { fill: color-mix(in oklab, var(--mxac-stamp-cards-color) 68%, #fff3dc); }
.mxac-root .mxac-stamp-cards-near { fill: color-mix(in oklab, var(--mxac-stamp-cards-color) 88%, #1b0d2b); }
.mxac-root .mxac-stamp-cards-icon {
  position: absolute;
  left: 0;
  right: 0;
  top: 39%;
  display: grid;
  place-items: center;
  font-size: 5.1em;
  line-height: 1;
  transform: translateY(-50%);
}
.mxac-root .mxac-stamp-cards-icon svg { display: block; flex: none; }
.mxac-root .mxac-stamp-cards-value {
  position: absolute;
  left: 0.42em;
  top: 0.3em;
  font-size: 1.5em;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.03em;
}

/* The coloured half with the words slides up over the picture, a little wider to hide its edge. */
.mxac-root .mxac-stamp-cards-window {
  position: absolute;
  inset: calc(var(--mxac-stamp-cards-frame) - 0.2em);
  display: block;
  overflow: hidden;
}
.mxac-root .mxac-stamp-cards-copy {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 10.4em;
  padding: 1em 0.3em 0.3em;
  background: var(--mxac-stamp-cards-color);
  color: var(--mxac-stamp-cards-on);
  transform: var(--mxac-stamp-cards-away, translateY(112%));
  transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-copy {
  transform: none;
  transition: transform 0.6s cubic-bezier(0.2, 0.9, 0.2, 1);
}
/* A torn-off line of half holes. */
.mxac-root .mxac-stamp-cards-copy::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(100% - 1px);
  height: 0.5em;
  background: radial-gradient(circle at 50% 100%, var(--mxac-stamp-cards-color) 0.42em, transparent 0.45em) 50% 0 / 1.12em 100% round no-repeat;
  background-repeat: round no-repeat;
}
.mxac-root .mxac-stamp-cards-title,
.mxac-root .mxac-stamp-cards-text,
.mxac-root .mxac-stamp-cards-more {
  display: block;
  opacity: 0;
  transform: translateY(1em);
  transition: opacity 0.2s, transform 0.3s;
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] :is(.mxac-stamp-cards-title, .mxac-stamp-cards-text, .mxac-stamp-cards-more) {
  opacity: 1;
  transform: none;
  transition: opacity 0.35s 0.16s, transform 0.55s 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-text { transition-delay: 0.22s; }
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-more { transition-delay: 0.3s; }
.mxac-root .mxac-stamp-cards-title {
  overflow: hidden;
  font-size: 1.95em;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.03em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-stamp-cards-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  margin-top: 0.35em;
  overflow: hidden;
  font-size: 1.02em;
  font-weight: 500;
  line-height: 1.35;
}
.mxac-root .mxac-stamp-cards-more {
  margin-top: 0.45em;
  font-size: 1.35em;
  line-height: 1;
}
.mxac-root .mxac-stamp-cards-more svg { display: block; }

/* The postmark lands on the picture once the card is open. */
.mxac-root .mxac-stamp-cards-postmark {
  position: absolute;
  right: -2em;
  top: -1.5em;
  display: block;
  width: 7.2em;
  height: 4.8em;
  fill: none;
  stroke: #2a1f45;
  stroke-width: 1.7;
  opacity: 0;
  transform: rotate(-4deg) scale(1.7);
  transition: opacity 0.15s, transform 0.25s;
}
.mxac-root .mxac-stamp-cards-slot[data-open="true"] .mxac-stamp-cards-postmark {
  opacity: 0.8;
  transform: rotate(-14deg);
  transition: opacity 0.12s 0.42s, transform 0.26s 0.42s cubic-bezier(0.6, 0, 0.9, 0.6);
}
.mxac-root .mxac-stamp-cards-button:focus-visible .mxac-stamp-cards-stamp::after {
  content: "";
  position: absolute;
  inset: -0.75em;
  border-radius: 0.9em;
  box-shadow: 0 0 0 0.2em #1b0d2b, 0 0 0 0.36em #fff;
}

/* Small boxes: an icon that opens to a name. */
@container (max-width: 560px) or (max-height: 260px) {
  .mxac-root .mxac-stamp-cards-text { display: none; }
  .mxac-root .mxac-stamp-cards-title { font-size: 2.15em; }
  .mxac-root .mxac-stamp-cards-copy { height: 8em; }
  .mxac-root .mxac-stamp-cards-more { font-size: 1.9em; }
  .mxac-root .mxac-stamp-cards { --mxac-stamp-cards-tuck: translateY(-0.9em) scale(0.78); }
}
/* Tall boxes: wide stamps in a column, the words slide in from the side. */
@container (max-aspect-ratio: 4 / 5) {
  .mxac-root .mxac-stamp-cards {
    --mxac-stamp-cards-w: 22em;
    --mxac-stamp-cards-h: 12em;
    --mxac-stamp-cards-pin: 0 50%;
    --mxac-stamp-cards-tuck: translateX(-5.6em);
    --mxac-stamp-cards-away: translateX(104%);
    font-size: min(3.75cqw, 86cqh / (var(--mxac-stamp-cards-n) * 14.1 - 2.1), 28px);
  }
  .mxac-root .mxac-stamp-cards-list { flex-direction: column; }
  .mxac-root .mxac-stamp-cards-scene { bottom: -24%; height: 150%; }
  .mxac-root .mxac-stamp-cards-scene g { transform-origin: 50px 0; transform: scaleX(1.45); }
  .mxac-root .mxac-stamp-cards-icon { top: 33%; font-size: 3.8em; }
  .mxac-root .mxac-stamp-cards-copy {
    left: auto;
    top: 0;
    justify-content: center;
    width: 11.6em;
    height: auto;
    padding: 0 0 0 1.2em;
  }
  .mxac-root .mxac-stamp-cards-copy::before {
    left: auto;
    right: calc(100% - 1px);
    top: 0;
    bottom: 0;
    width: 0.5em;
    height: auto;
    background: radial-gradient(circle at 100% 50%, var(--mxac-stamp-cards-color) 0.42em, transparent 0.45em) 0 50% / 100% 1.12em;
    background-repeat: no-repeat round;
  }
  .mxac-root .mxac-stamp-cards-title { font-size: 2em; }
  .mxac-root .mxac-stamp-cards-text { display: -webkit-box; font-size: max(1.05em, 11px); }
  .mxac-root .mxac-stamp-cards-more { display: none; }
  .mxac-root .mxac-stamp-cards-postmark { right: auto; left: 1.9em; top: 4.3em; }
}
`,
};
