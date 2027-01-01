import type { ComponentStyles } from "../core/EffectRoot";

export const tiltCardsStyles: ComponentStyles = {
  id: "tilt-cards",
  css: `
.mxac-root .mxac-tilt-cards {
  --mxac-tilt-cards-w: 13.2;
  --mxac-tilt-cards-h: 19.2;
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(60% 70% at 50% 18%, rgba(255, 255, 255, 0.75), transparent 75%),
    radial-gradient(110% 60% at 50% 112%, rgba(40, 34, 92, 0.32), transparent 75%),
    var(--mxac-tilt-cards-backdrop);
  color: #fff;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: min(
    30px,
    100cqh / (var(--mxac-tilt-cards-h) + 4.4),
    93cqw / (var(--mxac-tilt-cards-n) * (var(--mxac-tilt-cards-w) + 1.3))
  );
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-tilt-cards-list {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.2em;
  margin: 0;
  padding: 0;
  list-style: none;
}
/* More than five cards would get too small side by side: they keep their size and scroll. */
.mxac-root .mxac-tilt-cards[data-many="true"] {
  font-size: clamp(11px, 100cqh / (var(--mxac-tilt-cards-h) + 4.4), 30px);
}
.mxac-root .mxac-tilt-cards[data-many="true"] .mxac-tilt-cards-list {
  justify-content: flex-start;
  overflow: auto hidden;
  padding: 0 2em;
  scrollbar-width: none;
}
.mxac-root .mxac-tilt-cards-item {
  position: relative;
  flex: none;
  width: calc(var(--mxac-tilt-cards-w) * 1em);
  height: calc(var(--mxac-tilt-cards-h) * 1em);
  margin: 0;
  padding: 0;
  font: inherit;
  list-style: none;
  perspective: 52em;
}
.mxac-root .mxac-tilt-cards-ground {
  position: absolute;
  inset: auto 4% -1.5em;
  height: 3em;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(28, 22, 74, 0.62), rgba(28, 22, 74, 0.2) 55%, transparent);
  transform: translateX(calc(var(--mxac-tilt-cards-x) * -0.9em)) scale(calc(1 + var(--mxac-tilt-cards-up) * 0.06));
}
.mxac-root .mxac-tilt-cards-card {
  appearance: none;
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1.5em;
  background: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  letter-spacing: 0;
  line-height: 1.25;
  outline: none;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  transform:
    translateY(calc(var(--mxac-tilt-cards-up) * -0.35em))
    rotateX(calc(var(--mxac-tilt-cards-y) * var(--mxac-tilt-cards-tilt) * -0.85deg))
    rotateY(calc(var(--mxac-tilt-cards-x) * var(--mxac-tilt-cards-tilt) * 1deg))
    scale(calc(1 + var(--mxac-tilt-cards-up) * 0.035));
  transform-style: preserve-3d;
  -webkit-user-select: none;
  user-select: none;
  will-change: transform;
}
.mxac-root .mxac-tilt-cards-window {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  background: #2a2358;
}
/*
 * The layers inside the frame slide instead of really lying behind it, because a clipped
 * box cannot hold 3D. The distances are those a layer at that depth would show.
 */
.mxac-root .mxac-tilt-cards-layer {
  position: absolute;
  top: -8%;
  left: -8%;
  display: block;
  width: 116%;
  max-width: none;
  height: 116%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
  object-position: 50% 56%;
  pointer-events: none;
  transform: translate3d(
    calc(var(--mxac-tilt-cards-x) * var(--mxac-tilt-cards-deep) * -1em),
    calc(var(--mxac-tilt-cards-y) * var(--mxac-tilt-cards-deep) * -0.85em),
    0
  );
  will-change: transform;
}
.mxac-root .mxac-tilt-cards-front {
  object-fit: contain;
  object-position: 100% 100%;
  /* Fixed on purpose: a shadow that follows the tilt would redraw the picture every frame. */
  filter: drop-shadow(0 0.45em 0.35em rgba(10, 6, 40, 0.34));
  transform: translate3d(
    calc(var(--mxac-tilt-cards-x) * var(--mxac-tilt-cards-depth) * 0.3em),
    calc(var(--mxac-tilt-cards-y) * var(--mxac-tilt-cards-depth) * 0.24em),
    calc(var(--mxac-tilt-cards-depth) * (1.1em + var(--mxac-tilt-cards-up) * 1.1em))
  );
}
.mxac-root .mxac-tilt-cards-veil {
  position: absolute;
  inset: 40% 0 0;
  background: linear-gradient(0deg, rgba(8, 4, 34, 0.78) 4%, rgba(8, 4, 34, 0.42) 34%, transparent);
}
/* A highlight that runs over the glass away from the side that tips down. */
.mxac-root .mxac-tilt-cards-glare {
  position: absolute;
  top: -60%;
  left: -60%;
  width: 220%;
  height: 220%;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.16) 34%, transparent 62%);
  mix-blend-mode: soft-light;
  opacity: calc(0.45 + var(--mxac-tilt-cards-up) * 0.55);
  transform: translate(calc(var(--mxac-tilt-cards-x) * 22%), calc(var(--mxac-tilt-cards-y) * 22%));
}
.mxac-root .mxac-tilt-cards-sheen {
  position: absolute;
  inset: -10% -70%;
  background: linear-gradient(112deg, transparent 42%, rgba(255, 255, 255, 0.3) 47%, rgba(255, 255, 255, 0.07) 53%, transparent 58%);
  opacity: calc(0.3 + var(--mxac-tilt-cards-up) * 0.7);
  transform: translateX(calc(var(--mxac-tilt-cards-x) * -26%));
}
.mxac-root .mxac-tilt-cards-rim {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0 0 0 0.14em rgba(255, 255, 255, 0.5),
    inset calc(var(--mxac-tilt-cards-x) * 0.5em) calc(var(--mxac-tilt-cards-y) * 0.5em) 1.3em rgba(12, 6, 50, 0.5);
}
.mxac-root .mxac-tilt-cards-copy {
  position: absolute;
  right: 1.1em;
  bottom: 1.1em;
  left: 1.6em;
  display: grid;
  gap: 0.1em;
  pointer-events: none;
  transform: translateZ(calc(var(--mxac-tilt-cards-depth) * (1.5em + var(--mxac-tilt-cards-up) * 1.1em)));
}
.mxac-root .mxac-tilt-cards-title {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  padding-bottom: 0.06em;
  font-size: max(11px, 1.55em);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
  text-shadow: 0 0.08em 0.4em rgba(8, 4, 34, 0.6);
}
.mxac-root .mxac-tilt-cards-text {
  display: block;
  overflow: hidden;
  font-size: max(11px, 0.9em);
  text-overflow: ellipsis;
  text-shadow: 0 0.08em 0.4em rgba(8, 4, 34, 0.7);
  white-space: nowrap;
}
.mxac-root .mxac-tilt-cards-card:focus-visible .mxac-tilt-cards-window {
  outline: max(2px, 0.24em) solid #4334d6;
  outline-offset: 0.2em;
}
@container (max-aspect-ratio: 7/4) {
  .mxac-root .mxac-tilt-cards { --mxac-tilt-cards-h: 21.6; }
}
@container (min-aspect-ratio: 5/2) {
  .mxac-root .mxac-tilt-cards { --mxac-tilt-cards-w: 19; --mxac-tilt-cards-h: 18; }
}
@container (max-height: 290px) or (max-width: 460px) {
  .mxac-root .mxac-tilt-cards-text { display: none; }
}
/* Tall boxes stack wide cards. */
@container (max-aspect-ratio: 4/5) {
  .mxac-root .mxac-tilt-cards:not([data-many="true"]) {
    --mxac-tilt-cards-w: 16.5;
    --mxac-tilt-cards-h: 9.6;
    font-size: min(
      34px,
      88cqw / var(--mxac-tilt-cards-w),
      97cqh / (var(--mxac-tilt-cards-n) * (var(--mxac-tilt-cards-h) + 1.5) + 1)
    );
  }
  .mxac-root .mxac-tilt-cards:not([data-many="true"]) .mxac-tilt-cards-list { flex-direction: column; }
  .mxac-root .mxac-tilt-cards:not([data-many="true"]) .mxac-tilt-cards-layer { object-position: 50% 66%; }
  /* The figure keeps its size, so here it rises above the frame. */
  .mxac-root .mxac-tilt-cards:not([data-many="true"]) .mxac-tilt-cards-front {
    top: -32%;
    left: -4%;
    width: 106%;
    height: 139%;
    object-position: 100% 100%;
  }
}
`,
};
