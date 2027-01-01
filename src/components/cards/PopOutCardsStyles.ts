import type { ComponentStyles } from "../core/EffectRoot";

export const popOutCardsStyles: ComponentStyles = {
  id: "pop-out-cards",
  css: `
.mxac-root .mxac-pop-out-cards {
  --mxac-pop-out-cards-ease: cubic-bezier(0.3, 1.5, 0.5, 1);
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(60% 70% at 50% 30%, rgba(255, 255, 255, 0.65), transparent),
    radial-gradient(120% 60% at 50% 115%, rgba(74, 44, 90, 0.2), transparent),
    var(--mxac-pop-out-cards-bg);
  color: #fff;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: min(23px, 94cqh / 21.6, 92cqw / (var(--mxac-pop-out-cards-n) * 13 + (var(--mxac-pop-out-cards-n) - 1) * 1.7));
  -webkit-tap-highlight-color: transparent;
}
@supports (transition-timing-function: linear(0, 1)) {
  .mxac-root .mxac-pop-out-cards {
    --mxac-pop-out-cards-ease: linear(0, 0.077, 0.258, 0.478, 0.69, 0.867, 0.997, 1.078, 1.118, 1.126, 1.113, 1.088, 1.06, 1.034, 1.013, 0.998, 0.989, 0.985, 0.984, 0.986, 0.99, 0.993, 1);
  }
}
.mxac-root .mxac-pop-out-cards-list {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.7em;
  margin: 0;
  /* Room above the frames for the risen figures. */
  padding: 4em 0 0;
  list-style: none;
}
.mxac-root .mxac-pop-out-cards-slot {
  position: relative;
  flex: none;
  width: 13em;
  height: 16em;
  margin: 0;
  padding: 0;
  font: inherit;
  list-style: none;
}
.mxac-root .mxac-pop-out-cards-slot[data-active="true"] { z-index: 1; }
/* No text line below the title to make room for. */
.mxac-root .mxac-pop-out-cards-slot[data-plain="true"] { --mxac-pop-out-cards-sink: 0.25em; }
.mxac-root .mxac-pop-out-cards-card {
  appearance: none;
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1.6em;
  background: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  letter-spacing: 0;
  line-height: 1.3;
  outline: none;
  perspective: 46em;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-pop-out-cards-ground,
.mxac-root .mxac-pop-out-cards-frame,
.mxac-root .mxac-pop-out-cards-veil {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
.mxac-root .mxac-pop-out-cards-ground {
  inset: auto -3% -1.3em;
  height: 3.4em;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(52, 24, 70, 0.6), rgba(52, 24, 70, 0.22) 55%, transparent);
  opacity: 0.55;
  transform: scale(0.94, 0.7);
  transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.5s;
}
.mxac-root .mxac-pop-out-cards-frame,
.mxac-root .mxac-pop-out-cards-veil {
  transform-origin: 50% 100%;
  transition: transform 0.75s cubic-bezier(0.2, 0.9, 0.25, 1.08);
}
.mxac-root .mxac-pop-out-cards-frame {
  overflow: hidden;
  background: var(--mxac-pop-out-cards-fill);
}
.mxac-root .mxac-pop-out-cards-frame::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 0.16em rgba(255, 255, 255, 0.38), inset 0 0 2.4em rgba(20, 6, 50, 0.22);
}
.mxac-root .mxac-pop-out-cards-scene {
  position: absolute;
  inset: -4%;
  transform: scale(1.02);
  transition: transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-pop-out-cards-scene :where(svg, img) {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  object-fit: cover;
}
.mxac-root .mxac-pop-out-cards-veil {
  background: linear-gradient(0deg, var(--mxac-pop-out-cards-deep) 4%, color-mix(in srgb, var(--mxac-pop-out-cards-deep) 72%, transparent) 20%, transparent 46%);
}
.mxac-root .mxac-pop-out-cards-subject {
  position: absolute;
  bottom: 2.9em;
  left: 50%;
  width: 10.6em;
  height: 12.72em;
  margin-left: -5.3em;
  filter: drop-shadow(0 0.35em 0.4em rgba(28, 10, 50, 0.28));
  transform: scale(0.84);
  transform-origin: 50% 100%;
  transition: transform 0.95s var(--mxac-pop-out-cards-ease);
  pointer-events: none;
}
.mxac-root .mxac-pop-out-cards-subject :where(svg, img) {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  overflow: visible;
  object-fit: contain;
  object-position: 50% 100%;
}
.mxac-root .mxac-pop-out-cards-copy {
  position: absolute;
  right: 0.8em;
  bottom: 1em;
  left: 0.8em;
  display: grid;
  gap: 0.15em;
  transform: translateY(var(--mxac-pop-out-cards-sink, 1.5em));
  transition: transform 0.7s var(--mxac-pop-out-cards-ease);
  pointer-events: none;
}
.mxac-root .mxac-pop-out-cards-title {
  display: block;
  overflow: hidden;
  padding-bottom: 0.08em;
  font-size: 1.45em;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  text-shadow: 0 0.06em 0.3em rgba(15, 5, 35, 0.45);
  transform: scale(0.84);
  transition: transform 0.7s var(--mxac-pop-out-cards-ease);
  white-space: nowrap;
}
.mxac-root .mxac-pop-out-cards-text {
  display: block;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.92);
  font-size: max(0.84em, 11px);
  font-weight: 500;
  line-height: 1.4;
  opacity: 0;
  text-overflow: ellipsis;
  transition: opacity 0.25s;
  white-space: nowrap;
}

.mxac-root [data-active="true"] .mxac-pop-out-cards-frame,
.mxac-root [data-active="true"] .mxac-pop-out-cards-veil { transform: rotateX(var(--mxac-pop-out-cards-lean)); }
.mxac-root [data-active="true"] .mxac-pop-out-cards-scene { transform: scale(1.14) translateY(3%); }
.mxac-root [data-active="true"] .mxac-pop-out-cards-ground { opacity: 1; transform: none; }
.mxac-root [data-active="true"] .mxac-pop-out-cards-subject {
  transform: translateY(calc(-1em * var(--mxac-pop-out-cards-rise, 2))) scale(1.14);
}
.mxac-root [data-active="true"] .mxac-pop-out-cards-copy { transform: none; }
.mxac-root [data-active="true"] .mxac-pop-out-cards-title { transform: none; }
.mxac-root [data-active="true"] .mxac-pop-out-cards-text {
  opacity: 1;
  transition: opacity 0.4s 0.15s;
}
/* On the veil, so the ring leans back with the frame and stays behind the figure. */
.mxac-root .mxac-pop-out-cards-card:focus-visible .mxac-pop-out-cards-veil {
  outline: max(3px, 0.16em) solid #4c2a78;
  outline-offset: 0.18em;
}
.mxac-root .mxac-pop-out-cards-card:active .mxac-pop-out-cards-subject { transition-duration: 0.3s; }

.mxac-root .mxac-pop-out-cards-figure {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}
.mxac-root .mxac-pop-out-cards-figure > svg { position: absolute; inset: 0; }
.mxac-root .mxac-pop-out-cards-tilted { transform: rotate(7deg); }

/* The figures only move while their card is up. */
.mxac-root .mxac-pop-out-cards-flame,
.mxac-root .mxac-pop-out-cards-tail,
.mxac-root .mxac-pop-out-cards-sway,
.mxac-root .mxac-pop-out-cards-eyes { animation-play-state: paused; }
.mxac-root [data-active="true"] :is(.mxac-pop-out-cards-flame, .mxac-pop-out-cards-tail, .mxac-pop-out-cards-sway, .mxac-pop-out-cards-eyes) { animation-play-state: running; }
.mxac-root .mxac-pop-out-cards-flame {
  animation-name: mxac-pop-out-cards-flicker;
  animation-duration: 0.34s;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
  transform-origin: 50% 77%;
}
.mxac-root .mxac-pop-out-cards-tail {
  animation-name: mxac-pop-out-cards-wag;
  animation-duration: 0.9s;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
  transform-origin: 62% 86%;
}
.mxac-root .mxac-pop-out-cards-sway {
  animation-name: mxac-pop-out-cards-sway;
  animation-duration: 2.2s;
  animation-delay: -1.1s;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
  transform-origin: 50% 25%;
}
.mxac-root .mxac-pop-out-cards-eyes {
  animation-name: mxac-pop-out-cards-blink;
  animation-duration: 2.6s;
  animation-iteration-count: infinite;
}
@keyframes mxac-pop-out-cards-flicker {
  from { transform: scale(0.94, 0.86); }
  to { transform: scale(1.04, 1.08); }
}
@keyframes mxac-pop-out-cards-wag {
  from { transform: rotate(-5deg); }
  to { transform: rotate(8deg); }
}
@keyframes mxac-pop-out-cards-sway {
  from { transform: rotate(-3.5deg); }
  to { transform: rotate(3.5deg); }
}
@keyframes mxac-pop-out-cards-blink {
  0%, 46%, 54%, 100% { transform: none; }
  50% { transform: scaleY(0.1); }
}

/* Small boxes: figure and title only. */
@container (max-width: 480px) or (max-height: 220px) {
  .mxac-root .mxac-pop-out-cards {
    --mxac-pop-out-cards-sink: 0em;
    --mxac-pop-out-cards-rise: 1;
    font-size: min(19px, 94cqh / 15.6, 93cqw / (var(--mxac-pop-out-cards-n) * 10 + (var(--mxac-pop-out-cards-n) - 1) * 0.9));
  }
  .mxac-root .mxac-pop-out-cards-list { gap: 0.9em; padding-top: 2.6em; }
  .mxac-root .mxac-pop-out-cards-slot { width: 10em; height: 11.6em; }
  .mxac-root .mxac-pop-out-cards-subject {
    bottom: 2.4em;
    width: 7.5em;
    height: 9em;
    margin-left: -3.75em;
  }
  .mxac-root .mxac-pop-out-cards-copy { right: 0.3em; bottom: 0.6em; left: 0.3em; }
  .mxac-root .mxac-pop-out-cards-title { font-size: 1.4em; }
  .mxac-root .mxac-pop-out-cards-text { display: none; }
}
/* Tall boxes: wide cards in a column, the figure beside its title. */
@container (max-aspect-ratio: 4 / 5) {
  .mxac-root .mxac-pop-out-cards {
    --mxac-pop-out-cards-sink: 1.1em;
    --mxac-pop-out-cards-rise: 0.5;
    font-size: min(24px, 92cqw / 19, 95cqh / (var(--mxac-pop-out-cards-n) * 8.4 + (var(--mxac-pop-out-cards-n) - 1) * 2.3 + 4.2));
  }
  .mxac-root .mxac-pop-out-cards-list { flex-direction: column; gap: 2.3em; padding-top: 2.6em; }
  .mxac-root .mxac-pop-out-cards-slot { width: 19em; height: 8.4em; }
  .mxac-root .mxac-pop-out-cards-card { text-align: left; }
  .mxac-root .mxac-pop-out-cards-veil {
    background: linear-gradient(90deg, var(--mxac-pop-out-cards-deep), color-mix(in srgb, var(--mxac-pop-out-cards-deep) 70%, transparent) 40%, transparent 72%);
  }
  .mxac-root .mxac-pop-out-cards-subject {
    right: 1em;
    bottom: 0.5em;
    left: auto;
    width: 7.25em;
    height: 8.7em;
    margin: 0;
  }
  .mxac-root .mxac-pop-out-cards-copy { right: 8em; bottom: 1.9em; left: 1.4em; }
  .mxac-root .mxac-pop-out-cards-title { font-size: 1.6em; transform-origin: 0 50%; }
  .mxac-root .mxac-pop-out-cards-text {
    display: -webkit-box;
    white-space: normal;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
  .mxac-root .mxac-pop-out-cards-scene { inset: -4% -4% -45%; }
}
`,
};
