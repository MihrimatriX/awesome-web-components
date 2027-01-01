export const styles = {
  id: "neon-blade-text",
  css: `
.mxac-root .mxac-neon-blade-text {
  --mxac-neon-blade-text-floor: 74cqh;
  --mxac-neon-blade-text-brick: clamp(9px, 5.4cqmin, 30px);
  --mxac-neon-blade-text-mortar: color-mix(in srgb, var(--mxac-neon-blade-text-room) 50%, #000);
  --mxac-neon-blade-text-tube: color-mix(in srgb, var(--mxac-neon-blade-text-room) 72%, #8fa3c8);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-neon-blade-text-room);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-neon-blade-text-wall,
.mxac-root .mxac-neon-blade-text-bricks,
.mxac-root .mxac-neon-blade-text-layer {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-neon-blade-text-wall {
  bottom: auto;
  height: var(--mxac-neon-blade-text-floor);
}
/* Everything the blade lights on the wall is painted first, the mortar lines darken it. */
.mxac-root .mxac-neon-blade-text-bricks {
  background:
    linear-gradient(to bottom, rgba(0, 0, 0, 0.62) 0, transparent 34%, transparent 78%, rgba(0, 0, 0, 0.5) 100%),
    linear-gradient(var(--mxac-neon-blade-text-mortar) 2px, transparent 2px) 0 0 / 100% var(--mxac-neon-blade-text-brick),
    conic-gradient(from 90deg at 2px 50%, transparent 50%, var(--mxac-neon-blade-text-mortar) 0 75%, transparent 0)
      0 0 / calc(var(--mxac-neon-blade-text-brick) * 2.4) calc(var(--mxac-neon-blade-text-brick) * 2),
    conic-gradient(from 90deg at 2px 50%, transparent 50%, var(--mxac-neon-blade-text-mortar) 0 75%, transparent 0)
      calc(var(--mxac-neon-blade-text-brick) * 1.2) var(--mxac-neon-blade-text-brick) / calc(var(--mxac-neon-blade-text-brick) * 2.4) calc(var(--mxac-neon-blade-text-brick) * 2);
}
.mxac-root .mxac-neon-blade-text-mover {
  position: absolute;
  inset: 0;
  will-change: transform;
}
.mxac-root .mxac-neon-blade-text-window {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 100%;
  overflow: hidden;
  will-change: transform;
}
.mxac-root .mxac-neon-blade-text-soft {
  -webkit-mask-image: linear-gradient(to left, transparent, #000 9%);
  mask-image: linear-gradient(to left, transparent, #000 9%);
}
.mxac-root .mxac-neon-blade-text-fresh {
  width: 22%;
  -webkit-mask-image: linear-gradient(to left, #000 8%, transparent);
  mask-image: linear-gradient(to left, #000 8%, transparent);
}
.mxac-root .mxac-neon-blade-text-fresh > .mxac-neon-blade-text-mover {
  right: auto;
  width: calc(100% / 0.22);
}
.mxac-root .mxac-neon-blade-text-words {
  position: absolute;
  inset: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  align-items: center;
  justify-content: center;
  gap: var(--mxac-neon-blade-text-row-gap) 0.3em;
  padding: 6cqh 4cqw 0;
  font-size: var(--mxac-neon-blade-text-fit);
  line-height: 1;
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-neon-blade-text-words {
    align-content: end;
    padding-bottom: 11cqh;
  }
}
.mxac-root .mxac-neon-blade-text-word {
  flex: none;
  display: block;
  padding: 0 0.12em;
}
.mxac-root .mxac-neon-blade-text-word svg {
  display: block;
  height: 1em;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.mxac-root .mxac-neon-blade-text-word text {
  stroke: none;
  fill: currentColor;
  font: 300 128px/1 "Segoe UI", "Helvetica Neue", Roboto, Arial, sans-serif;
}
/* Cold glass: a dark tube with a thin reflection along it, and its shadow on the wall. */
.mxac-root .mxac-neon-blade-text-glass {
  color: var(--mxac-neon-blade-text-tube);
  filter: drop-shadow(0.035em 0.06em 0.03em rgba(0, 0, 0, 0.75));
}
.mxac-root .mxac-neon-blade-text-glass [data-core] {
  color: rgba(255, 255, 255, 0.16);
  transform: translate(-1.6px, -2px);
}
.mxac-root .mxac-neon-blade-text-halo {
  color: var(--mxac-neon-blade-text-color);
  filter: blur(0.3em) brightness(0.9);
}
.mxac-root .mxac-neon-blade-text-lit {
  color: var(--mxac-neon-blade-text-color);
  filter: drop-shadow(0 0 0.045em var(--mxac-neon-blade-text-color))
    drop-shadow(0 0 0.14em color-mix(in srgb, var(--mxac-neon-blade-text-color) 65%, transparent));
}
.mxac-root .mxac-neon-blade-text-lit [data-core] {
  color: color-mix(in srgb, var(--mxac-neon-blade-text-color) 22%, #fff);
}
.mxac-root .mxac-neon-blade-text-hot {
  color: #fff;
  filter: drop-shadow(0 0 0.05em var(--mxac-neon-blade-text-blade))
    drop-shadow(0 0 0.16em var(--mxac-neon-blade-text-blade));
}
.mxac-root .mxac-neon-blade-text-wet {
  color: var(--mxac-neon-blade-text-color);
  filter: blur(0.018em) drop-shadow(0 0 0.1em var(--mxac-neon-blade-text-color));
}
.mxac-root .mxac-neon-blade-text-wet [data-core] {
  color: color-mix(in srgb, var(--mxac-neon-blade-text-color) 45%, #fff);
}
.mxac-root .mxac-neon-blade-text-ripple {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-neon-blade-text-defs {
  position: absolute;
}
/* The mains never run quite evenly. */
.mxac-root .mxac-neon-blade-text-hum {
  position: absolute;
  inset: 0;
  animation: mxac-neon-blade-text-hum 3.7s linear infinite;
}
@keyframes mxac-neon-blade-text-hum {
  0%, 41%, 46%, 78%, 83%, 100% { opacity: 1; }
  43% { opacity: 0.86; }
  44.5% { opacity: 0.97; }
  80% { opacity: 0.9; }
}
.mxac-root .mxac-neon-blade-text-glow {
  position: absolute;
  top: -22%;
  bottom: -30%;
  left: 0;
  width: max(46cqw, 70cqh);
  margin-left: calc(max(46cqw, 70cqh) / -2);
  background: radial-gradient(
    ellipse 50% 50% at center,
    color-mix(in srgb, var(--mxac-neon-blade-text-blade) 62%, transparent),
    color-mix(in srgb, var(--mxac-neon-blade-text-blade) 22%, transparent) 38%,
    transparent 100%
  );
}
.mxac-root .mxac-neon-blade-text-bar {
  --mxac-neon-blade-text-thick: clamp(4px, 1.9cqmin, 12px);
  position: absolute;
  top: 7cqh;
  bottom: 0;
  left: 0;
  width: var(--mxac-neon-blade-text-thick);
  margin-left: calc(var(--mxac-neon-blade-text-thick) / -2);
  border-radius: var(--mxac-neon-blade-text-thick);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--mxac-neon-blade-text-blade) 55%, #fff),
    #fff 30%,
    #fff 70%,
    color-mix(in srgb, var(--mxac-neon-blade-text-blade) 55%, #fff)
  );
  box-shadow:
    0 0 calc(var(--mxac-neon-blade-text-thick) * 0.7) var(--mxac-neon-blade-text-blade),
    0 0 calc(var(--mxac-neon-blade-text-thick) * 2.4) var(--mxac-neon-blade-text-blade),
    0 0 calc(var(--mxac-neon-blade-text-thick) * 6)
      color-mix(in srgb, var(--mxac-neon-blade-text-blade) 70%, transparent);
}
.mxac-root .mxac-neon-blade-text-ground {
  position: absolute;
  top: var(--mxac-neon-blade-text-floor);
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
  background: linear-gradient(
    color-mix(in srgb, var(--mxac-neon-blade-text-room) 55%, #000),
    color-mix(in srgb, var(--mxac-neon-blade-text-room) 82%, #000) 60%
  );
}
.mxac-root .mxac-neon-blade-text-mirror {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: var(--mxac-neon-blade-text-floor);
  transform: scaleY(-0.72);
  transform-origin: 50% 0;
  translate: 0 calc(var(--mxac-neon-blade-text-floor) * 0.72);
  opacity: var(--mxac-neon-blade-text-reflection);
}
/* Water: thin dark ripples, denser towards the wall, and the picture fading to the front. */
.mxac-root .mxac-neon-blade-text-water {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(transparent 10%, color-mix(in srgb, var(--mxac-neon-blade-text-room) 60%, #000) 118%),
    repeating-linear-gradient(
      rgba(0, 0, 0, 0.34) 0 1px,
      transparent 1.5px 1.4cqh,
      rgba(0, 0, 0, 0.2) 1.5cqh 1.7cqh,
      transparent 1.8cqh 3.1cqh
    );
}
.mxac-root .mxac-neon-blade-text-ground::after {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: max(1px, 0.5cqh);
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.16) 30% 70%, transparent);
}
.mxac-root .mxac-neon-blade-text-pool {
  position: absolute;
  top: -70%;
  left: 0;
  width: 56cqw;
  height: 140%;
  margin-left: -28cqw;
  background: radial-gradient(
    ellipse 50% 50% at center,
    color-mix(in srgb, var(--mxac-neon-blade-text-blade) 60%, transparent),
    transparent
  );
}
.mxac-root .mxac-neon-blade-text-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 75% 85% at 50% 48%, transparent 45%, rgba(0, 0, 0, 0.55) 100%);
  pointer-events: none;
}
@media (forced-colors: active) {
  .mxac-root .mxac-neon-blade-text {
    forced-color-adjust: none;
  }
}
`,
};
