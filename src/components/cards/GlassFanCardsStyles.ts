import type { ComponentStyles } from "../core/EffectRoot";

export const glassFanCardsStyles: ComponentStyles = {
  id: "glass-fan-cards",
  css: `
.mxac-root .mxac-glass-fan-cards {
  --mxac-glass-fan-cards-ease: cubic-bezier(0.3, 1.45, 0.5, 1);
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(120% 90% at 50% 0%, rgba(255, 255, 255, 0.1), transparent 60%),
    radial-gradient(130% 120% at 50% 110%, rgba(0, 0, 0, 0.5), transparent 65%),
    var(--mxac-glass-fan-cards-bg);
  color: #f4f8ff;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-tap-highlight-color: transparent;
}
@supports (transition-timing-function: linear(0, 1)) {
  .mxac-root .mxac-glass-fan-cards {
    --mxac-glass-fan-cards-ease: linear(0, 0.077, 0.258, 0.478, 0.69, 0.867, 0.997, 1.078, 1.118, 1.126, 1.113, 1.088, 1.06, 1.034, 1.013, 0.998, 0.989, 0.985, 0.984, 0.986, 0.99, 0.993, 1);
  }
}
.mxac-root .mxac-glass-fan-cards-deck {
  --mxac-glass-fan-cards-w: 13;
  --mxac-glass-fan-cards-h: 15.4;
  --mxac-glass-fan-cards-pad: 1.4;
  --mxac-glass-fan-cards-tile: 3.5;
  --mxac-glass-fan-cards-gap: 1.3;
  position: relative;
  width: calc(1em * (var(--mxac-glass-fan-cards-n) * var(--mxac-glass-fan-cards-w) + (var(--mxac-glass-fan-cards-n) - 1) * var(--mxac-glass-fan-cards-gap)));
  height: calc(1em * var(--mxac-glass-fan-cards-h));
  font-size: min(20px, 92cqw / (var(--mxac-glass-fan-cards-n) * 13 + (var(--mxac-glass-fan-cards-n) - 1) * 1.3), 84cqh / 18);
}

.mxac-root .mxac-glass-fan-cards-light,
.mxac-root .mxac-glass-fan-cards-orb,
.mxac-root .mxac-glass-fan-cards-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  border-radius: 50%;
  pointer-events: none;
}
.mxac-root .mxac-glass-fan-cards-light {
  width: 34em;
  height: 34em;
  margin: -17em;
  background: radial-gradient(closest-side, var(--mxac-glass-fan-cards-color), transparent);
  opacity: 0.34;
  animation: mxac-glass-fan-cards-drift 17s ease-in-out -6s infinite alternate;
}
.mxac-root .mxac-glass-fan-cards-light:nth-child(1) { translate: -13em -4em; }
.mxac-root .mxac-glass-fan-cards-light:nth-child(2) { translate: 1em 7em; animation-duration: 21s; }
.mxac-root .mxac-glass-fan-cards-light:nth-child(3) { translate: 14em -5em; animation-duration: 14s; }
.mxac-root .mxac-glass-fan-cards-orb {
  width: 5em;
  height: 5em;
  margin: -2.5em;
  background: radial-gradient(circle at 32% 28%, #fff, var(--mxac-glass-fan-cards-color) 34%, color-mix(in srgb, var(--mxac-glass-fan-cards-color) 45%, #04101f) 88%);
  animation: mxac-glass-fan-cards-bob 7s ease-in-out -2s infinite alternate;
}
.mxac-root .mxac-glass-fan-cards-orb:nth-child(4) { translate: -8.6em -6em; }
.mxac-root .mxac-glass-fan-cards-orb:nth-child(5) { width: 7em; height: 7em; translate: 6.8em 3.6em; animation-duration: 9s; }
.mxac-root .mxac-glass-fan-cards-ring {
  width: 27em;
  height: 27em;
  margin: -13.5em;
  border: 1px solid rgba(255, 255, 255, 0.13);
}
.mxac-root .mxac-glass-fan-cards-ring::before {
  content: "";
  position: absolute;
  inset: -5em;
  border: 1px dashed rgba(255, 255, 255, 0.09);
  border-radius: 50%;
  animation: mxac-glass-fan-cards-spin 90s linear infinite;
}
@keyframes mxac-glass-fan-cards-drift {
  from { transform: translate(-2.5em, 1.5em) scale(0.92); }
  to { transform: translate(2.5em, -1.5em) scale(1.1); }
}
@keyframes mxac-glass-fan-cards-bob {
  from { transform: translateY(0.9em); }
  to { transform: translateY(-0.9em); }
}
@keyframes mxac-glass-fan-cards-spin {
  to { transform: rotate(1turn); }
}

.mxac-root .mxac-glass-fan-cards-list {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
.mxac-root .mxac-glass-fan-cards-slot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(1em * var(--mxac-glass-fan-cards-w));
  height: calc(1em * var(--mxac-glass-fan-cards-h));
  margin: calc(-0.5em * var(--mxac-glass-fan-cards-h)) 0 0 calc(-0.5em * var(--mxac-glass-fan-cards-w));
  padding: 0;
  font: inherit;
  list-style: none;
  transform: translate(
      calc(var(--mxac-glass-fan-cards-i) * var(--mxac-glass-fan-cards-tuck) * var(--mxac-glass-fan-cards-fan-x, 7em)),
      calc(var(--mxac-glass-fan-cards-i) * var(--mxac-glass-fan-cards-tuck) * var(--mxac-glass-fan-cards-fan-y, 0em) + var(--mxac-glass-fan-cards-abs) * var(--mxac-glass-fan-cards-drop, 0.7em))
    )
    rotate(calc(var(--mxac-glass-fan-cards-i) * var(--mxac-glass-fan-cards-tuck) * var(--mxac-glass-fan-cards-angle) * var(--mxac-glass-fan-cards-turn, 1)));
  transition: transform 0.95s var(--mxac-glass-fan-cards-ease);
  transition-delay: calc(var(--mxac-glass-fan-cards-abs) * 35ms);
}
.mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-slot {
  transform: translate(
    calc(var(--mxac-glass-fan-cards-i) * var(--mxac-glass-fan-cards-row-x, 14.3em)),
    calc(var(--mxac-glass-fan-cards-i) * var(--mxac-glass-fan-cards-row-y, 0em))
  );
}
.mxac-root .mxac-glass-fan-cards-slot:focus-within { z-index: 1; }

.mxac-root .mxac-glass-fan-cards-card {
  appearance: none;
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-top-color: rgba(255, 255, 255, 0.42);
  border-left-color: rgba(255, 255, 255, 0.28);
  border-radius: 1.5em;
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.07) 42%, rgba(255, 255, 255, 0.03) 70%, rgba(255, 255, 255, 0.1));
  -webkit-backdrop-filter: blur(var(--mxac-glass-fan-cards-blur)) saturate(1.35);
  backdrop-filter: blur(var(--mxac-glass-fan-cards-blur)) saturate(1.35);
  box-shadow: 0 1.4em 2.2em -0.6em rgba(1, 8, 20, 0.6), inset 0 0 1.6em rgba(255, 255, 255, 0.05);
  color: inherit;
  font: inherit;
  line-height: 1.35;
  letter-spacing: 0;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  cursor: pointer;
  outline: none;
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
  transition: transform 0.6s var(--mxac-glass-fan-cards-ease), border-color 0.3s;
}
/* Keeps the pointer on a lifted card, so its lower edge does not flicker. */
.mxac-root .mxac-glass-fan-cards-card::after {
  content: "";
  position: absolute;
  inset: 0 0 -1em;
}
.mxac-root .mxac-glass-fan-cards-glow {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}
.mxac-root .mxac-glass-fan-cards-glow::before {
  content: "";
  position: absolute;
  inset: 30% -30% -45%;
  background: radial-gradient(closest-side, var(--mxac-glass-fan-cards-color), transparent);
  opacity: 0.3;
  transition: opacity 0.4s, transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mxac-root .mxac-glass-fan-cards-glow::after {
  content: "";
  position: absolute;
  inset: -20% auto -20% 0;
  width: 45%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
  transform: translateX(-160%) skewX(-18deg);
}
.mxac-root .mxac-glass-fan-cards-icon {
  position: absolute;
  left: calc(1em * var(--mxac-glass-fan-cards-pad));
  top: calc(1em * var(--mxac-glass-fan-cards-pad));
  display: grid;
  place-items: center;
  width: calc(1em * var(--mxac-glass-fan-cards-tile));
  height: calc(1em * var(--mxac-glass-fan-cards-tile));
  border-radius: 1em;
  color: #fff;
  transform: translate(
      calc(0.5em * (var(--mxac-glass-fan-cards-w) - var(--mxac-glass-fan-cards-tile)) - 1em * var(--mxac-glass-fan-cards-pad)),
      calc(0.5em * (var(--mxac-glass-fan-cards-h) - var(--mxac-glass-fan-cards-tile)) - 1em * var(--mxac-glass-fan-cards-pad))
    )
    translate(var(--mxac-glass-fan-cards-peek-x, 0), var(--mxac-glass-fan-cards-peek-y, 0))
    scale(1.3);
  transition: transform 0.95s var(--mxac-glass-fan-cards-ease);
  transition-delay: calc(var(--mxac-glass-fan-cards-abs) * 35ms);
  pointer-events: none;
}
/* In the closed fan a covered card shows its icon on the strip that stays visible. */
.mxac-root .mxac-glass-fan-cards-slot:not(:last-child) { --mxac-glass-fan-cards-peek-x: -1.7em; }
.mxac-root .mxac-glass-fan-cards-icon::before {
  content: "";
  position: absolute;
  inset: 0;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: inherit;
  background: linear-gradient(145deg, color-mix(in srgb, var(--mxac-glass-fan-cards-color) 80%, #fff), color-mix(in srgb, var(--mxac-glass-fan-cards-color) 70%, #10204a));
  box-shadow: 0 0.5em 1em -0.3em var(--mxac-glass-fan-cards-color);
  opacity: 0;
  transition: opacity 0.35s;
}
.mxac-root .mxac-glass-fan-cards-glyph {
  position: relative;
  display: grid;
  font-size: 1.9em;
  line-height: 1;
  filter: drop-shadow(0 0.08em 0.12em rgba(2, 10, 25, 0.45));
}
.mxac-root .mxac-glass-fan-cards-glyph svg { display: block; }
.mxac-root .mxac-glass-fan-cards-copy {
  position: absolute;
  left: calc(1em * var(--mxac-glass-fan-cards-pad));
  right: calc(1em * var(--mxac-glass-fan-cards-pad));
  bottom: 1.3em;
  display: grid;
  gap: 0.35em;
  text-shadow: 0 0.05em 0.35em rgba(4, 12, 32, 0.45);
  opacity: 0;
  transform: translateY(0.9em);
  transition: opacity 0.2s, transform 0.3s;
  pointer-events: none;
}
.mxac-root .mxac-glass-fan-cards-title {
  overflow: hidden;
  /* Room for descenders inside the clipped line. */
  margin-bottom: -0.15em;
  padding-bottom: 0.15em;
  font-size: 1.3em;
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-glass-fan-cards-text {
  display: -webkit-box;
  overflow: hidden;
  color: rgba(238, 245, 255, 0.9);
  font-size: max(0.84em, 11px);
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-icon { transform: none; }
.mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-icon::before { opacity: 1; }
.mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-copy {
  opacity: 1;
  transform: none;
  transition: opacity 0.45s, transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
  transition-delay: calc(0.18s + var(--mxac-glass-fan-cards-abs) * 60ms);
}

@media (hover: hover) {
  .mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-card:hover {
    border-color: color-mix(in srgb, var(--mxac-glass-fan-cards-color) 55%, rgba(255, 255, 255, 0.5));
    transform: translateY(-0.8em);
  }
  .mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-card:hover .mxac-glass-fan-cards-glow::before {
    opacity: 0.6;
    transform: scale(1.2);
  }
  .mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-card:hover .mxac-glass-fan-cards-glow::after {
    transform: translateX(330%) skewX(-18deg);
    transition: transform 0.85s cubic-bezier(0.3, 0.6, 0.3, 1);
  }
}
.mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-card:focus-visible {
  transform: translateY(-0.8em);
}
.mxac-root .mxac-glass-fan-cards-card:focus-visible {
  border-color: #fff;
  box-shadow: 0 0 0 2px var(--mxac-glass-fan-cards-bg), 0 0 0 4px #fff, 0 1.4em 2.2em -0.6em rgba(1, 8, 20, 0.6);
}
.mxac-root .mxac-glass-fan-cards-card:focus-visible .mxac-glass-fan-cards-glow::before { opacity: 0.6; }
.mxac-root .mxac-glass-fan-cards-open .mxac-glass-fan-cards-card:active { transform: translateY(-0.3em) scale(0.98); }

/* Small boxes: an icon and a name per card. */
@container (max-width: 480px) or (max-height: 220px) {
  .mxac-root .mxac-glass-fan-cards-deck {
    --mxac-glass-fan-cards-w: 9;
    --mxac-glass-fan-cards-h: 9.6;
    --mxac-glass-fan-cards-pad: 1;
    --mxac-glass-fan-cards-tile: 3.2;
    --mxac-glass-fan-cards-gap: 0.8;
    --mxac-glass-fan-cards-fan-x: 5em;
    --mxac-glass-fan-cards-drop: 0.5em;
    --mxac-glass-fan-cards-row-x: 9.8em;
    font-size: min(16px, 92cqw / (var(--mxac-glass-fan-cards-n) * 9 + (var(--mxac-glass-fan-cards-n) - 1) * 0.8), 84cqh / 11.4);
  }
  .mxac-root .mxac-glass-fan-cards-copy { bottom: 0.9em; }
  .mxac-root .mxac-glass-fan-cards-title { font-size: 1.2em; }
  .mxac-root .mxac-glass-fan-cards-text { display: none; }
}
/* Tall boxes: wide cards that spread into a column. */
@container (max-aspect-ratio: 4 / 5) {
  .mxac-root .mxac-glass-fan-cards-deck {
    --mxac-glass-fan-cards-w: 18;
    --mxac-glass-fan-cards-h: 8;
    --mxac-glass-fan-cards-pad: 1.3;
    --mxac-glass-fan-cards-tile: 3.5;
    --mxac-glass-fan-cards-gap: 1.1;
    --mxac-glass-fan-cards-fan-x: 0.5em;
    --mxac-glass-fan-cards-fan-y: 3.7em;
    --mxac-glass-fan-cards-drop: 0em;
    --mxac-glass-fan-cards-turn: 0.55;
    --mxac-glass-fan-cards-row-x: 0em;
    --mxac-glass-fan-cards-row-y: 9.1em;
    width: 18em;
    height: calc(1em * (var(--mxac-glass-fan-cards-n) * 8 + (var(--mxac-glass-fan-cards-n) - 1) * 1.1));
    font-size: min(22px, 90cqw / 19, 90cqh / (var(--mxac-glass-fan-cards-n) * 8 + (var(--mxac-glass-fan-cards-n) - 1) * 1.1));
  }
  .mxac-root .mxac-glass-fan-cards-icon { top: calc(50% - 0.5em * var(--mxac-glass-fan-cards-tile)); --mxac-glass-fan-cards-pad: 1.3; }
  .mxac-root .mxac-glass-fan-cards-deck:not(.mxac-glass-fan-cards-open) .mxac-glass-fan-cards-icon {
    transform: translateX(calc(0.5em * (var(--mxac-glass-fan-cards-w) - var(--mxac-glass-fan-cards-tile)) - 1.3em)) translate(var(--mxac-glass-fan-cards-peek-x, 0), var(--mxac-glass-fan-cards-peek-y, 0)) scale(1.3);
  }
  .mxac-root .mxac-glass-fan-cards-copy {
    left: 6em;
    top: 0;
    bottom: 0;
    align-content: center;
  }
  .mxac-root .mxac-glass-fan-cards-text { display: -webkit-box; }
  .mxac-root .mxac-glass-fan-cards-slot:not(:last-child) {
    --mxac-glass-fan-cards-peek-x: 0em;
    --mxac-glass-fan-cards-peek-y: -1.7em;
  }
}
`,
};
