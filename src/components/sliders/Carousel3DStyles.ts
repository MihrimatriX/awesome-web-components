import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "carousel-3d",
  css: `
.mxac-root .mxac-carousel-3d {
  --mxac-carousel-3d-card: min(47cqh, 52cqw);
  --mxac-carousel-3d-tall: calc(var(--mxac-carousel-3d-card) * 1.36);
  /* From the front card to its neighbour, then from one side card to the next. */
  --mxac-carousel-3d-gap: clamp(calc(var(--mxac-carousel-3d-card) * 0.86), 19.5cqw, calc(var(--mxac-carousel-3d-card) * 1.14));
  --mxac-carousel-3d-rest: clamp(calc(var(--mxac-carousel-3d-card) * 0.57), 13cqw, calc(var(--mxac-carousel-3d-card) * 0.98));
  --mxac-carousel-3d-top: 7.5cqh;
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #0b0d12;
  color: #f5f7fa;
  font: 600 clamp(12px, min(1cqw + 7px, 4.4cqh), 19px) / 1.3 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  cursor: grab;
  touch-action: pan-y pinch-zoom;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-carousel-3d[data-dragging] { cursor: grabbing; }

.mxac-root .mxac-carousel-3d-glows > span {
  position: absolute;
  inset: 0;
  display: block;
  background:
    radial-gradient(58% 74% at 50% 34%, color-mix(in srgb, var(--mxac-carousel-3d-glow) 72%, transparent), transparent),
    radial-gradient(70% 34% at 50% 100%, color-mix(in srgb, var(--mxac-carousel-3d-glow) 38%, transparent), transparent);
}
/* The floor starts at the foot of the front card. */
.mxac-root .mxac-carousel-3d-floor {
  position: absolute;
  top: calc(var(--mxac-carousel-3d-top) + var(--mxac-carousel-3d-tall) * 0.9);
  right: 0;
  bottom: 0;
  left: 0;
  background: linear-gradient(180deg, transparent, rgba(6, 7, 11, 0.72) 42%);
}

.mxac-root .mxac-carousel-3d-card {
  position: absolute;
  top: var(--mxac-carousel-3d-top);
  left: calc(50% - var(--mxac-carousel-3d-card) / 2);
  width: var(--mxac-carousel-3d-card);
  height: var(--mxac-carousel-3d-tall);
  /* Seen from a little above the middle, like a shelf at eye level. */
  transform-origin: 50% 46%;
  will-change: transform, opacity, filter;
}
.mxac-root .mxac-carousel-3d-face,
.mxac-root .mxac-carousel-3d-mirror > div {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border: max(2px, calc(var(--mxac-carousel-3d-card) * 0.024)) solid #f6f4ef;
  border-radius: calc(var(--mxac-carousel-3d-card) * 0.055);
  background: #1a2029;
}
.mxac-root .mxac-carousel-3d-face { box-shadow: 0 1.2em 2.6em -0.6em rgba(0, 0, 0, 0.62); }
.mxac-root .mxac-carousel-3d-card img {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  pointer-events: none;
}
.mxac-root .mxac-carousel-3d-card a {
  display: block;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  outline: none;
  background: none;
  cursor: inherit;
}
.mxac-root .mxac-carousel-3d-card:not([aria-hidden]) a { cursor: pointer; }
.mxac-root .mxac-carousel-3d-card:has(a:focus-visible) .mxac-carousel-3d-face { box-shadow: 0 0 0 3px #0b0d12, 0 0 0 6px #fff; }
.mxac-root .mxac-carousel-3d-card[aria-hidden] { cursor: pointer; }
.mxac-root .mxac-carousel-3d[data-dragging] .mxac-carousel-3d-card { cursor: inherit; }

.mxac-root .mxac-carousel-3d-mirror {
  position: absolute;
  top: calc(100% + 3px);
  right: 0;
  left: 0;
  height: 42%;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0.1) 55%, transparent);
  mask-image: linear-gradient(rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0.1) 55%, transparent);
  pointer-events: none;
}
.mxac-root .mxac-carousel-3d-mirror > div {
  bottom: auto;
  height: var(--mxac-carousel-3d-tall);
  transform: scaleY(-1);
}

.mxac-root .mxac-carousel-3d-bar {
  position: absolute;
  z-index: 200;
  bottom: max(8px, 5.5cqh);
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(18.5em, calc(100% - 24px));
  transform: translateX(-50%);
}
.mxac-root .mxac-carousel-3d-names {
  position: relative;
  flex: 1;
  height: 1.5em;
  margin: 0 0.5em;
  overflow: hidden;
  font-size: 1.16em;
  font-weight: 700;
  pointer-events: none;
}
.mxac-root .mxac-carousel-3d-names > span {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  line-height: 1.5;
  text-align: center;
  text-overflow: ellipsis;
  text-shadow: 0 1px 0.6em rgba(0, 0, 0, 0.6);
  white-space: nowrap;
}
.mxac-root .mxac-carousel-3d-arrow[hidden] { display: none; }
.mxac-root .mxac-carousel-3d-arrow {
  -webkit-appearance: none;
  appearance: none;
  display: grid;
  flex: none;
  place-items: center;
  box-sizing: border-box;
  width: max(30px, 2.5em);
  height: max(30px, 2.5em);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  outline: none;
  background: rgba(14, 17, 24, 0.62);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.3);
  color: inherit;
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color 0.25s ease, color 0.25s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-carousel-3d-arrow svg { width: 1.3em; height: 1.3em; }
.mxac-root .mxac-carousel-3d-arrow:active { transform: scale(0.9); }
.mxac-root .mxac-carousel-3d-arrow:focus-visible { box-shadow: 0 0 0 2px #0b0d12, 0 0 0 4px #fff; }
@media (hover: hover) {
  .mxac-root .mxac-carousel-3d-arrow:hover { background: #f6f4ef; color: #0b0d12; }
}
.mxac-root .mxac-carousel-3d-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Upright boxes: a bigger card, set lower, with the neighbours peeking in. */
@container (aspect-ratio < 1) {
  .mxac-root .mxac-carousel-3d {
    --mxac-carousel-3d-card: min(62cqw, 44cqh);
    --mxac-carousel-3d-gap: calc(var(--mxac-carousel-3d-card) * 0.81);
    --mxac-carousel-3d-rest: calc(var(--mxac-carousel-3d-card) * 0.53);
    --mxac-carousel-3d-top: calc(44cqh - var(--mxac-carousel-3d-tall) / 2);
  }
}
`,
};
