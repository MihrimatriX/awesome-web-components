import type { ComponentStyles } from "../core/EffectRoot";

export const liquidRippleCardsStyles: ComponentStyles = {
  id: "liquid-ripple-cards",
  css: `
.mxac-root .mxac-liquid-ripple-cards {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background:
    radial-gradient(70% 80% at 18% 0%, rgba(255, 255, 255, 0.85), transparent 70%),
    radial-gradient(80% 90% at 100% 110%, rgba(28, 92, 120, 0.22), transparent 70%),
    var(--mxac-liquid-ripple-cards-backdrop);
  color: #14303c;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: clamp(9px, min(2.1cqw, 4cqh), 19px);
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-liquid-ripple-cards-list {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: stretch;
  justify-content: safe center;
  gap: 1.5em;
  overflow: auto hidden;
  margin: 0;
  padding: 1.9em 2em 2.2em;
  list-style: none;
  scrollbar-width: none;
}
.mxac-root .mxac-liquid-ripple-cards-list::-webkit-scrollbar { display: none; }
.mxac-root .mxac-liquid-ripple-cards-item {
  display: flex;
  flex: 1 1 0;
  min-width: 9em;
  max-width: 23em;
  margin: 0;
  padding: 0;
  font: inherit;
  list-style: none;
}
.mxac-root .mxac-liquid-ripple-cards-card {
  appearance: none;
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 0.6em;
  border: 0;
  border-radius: 1.6em;
  background: linear-gradient(160deg, #fff, #f1f6f7 55%, #dfe9ec);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.9),
    0 0.15em 0.3em rgba(22, 60, 76, 0.14),
    0 1.3em 2em -0.9em rgba(22, 60, 76, 0.5);
  color: inherit;
  cursor: pointer;
  font: inherit;
  letter-spacing: 0;
  line-height: 1.3;
  outline: none;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  transition: transform 0.6s cubic-bezier(0.2, 0.9, 0.25, 1.1);
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-liquid-ripple-cards-card:hover { transform: translateY(-0.35em); }
.mxac-root .mxac-liquid-ripple-cards-card:active { transform: translateY(0) scale(0.985); transition-duration: 0.14s; }
.mxac-root .mxac-liquid-ripple-cards-card:focus-visible {
  outline: 0.2em solid #0d7f9f;
  outline-offset: 0.2em;
}
/* The picture lies in the card like water in a tray: a lip casts its shadow inwards. */
.mxac-root .mxac-liquid-ripple-cards-tray {
  position: relative;
  display: block;
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden;
  border-radius: 1.1em;
  background: #bcd0d6;
  isolation: isolate;
  transform: translateZ(0);
}
.mxac-root .mxac-liquid-ripple-cards-tray::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.24), transparent 34%);
  box-shadow:
    inset 0 0.28em 0.5em rgba(8, 32, 44, 0.42),
    inset 0 0 0 1px rgba(8, 32, 44, 0.16),
    inset 0 -0.14em 0.2em rgba(255, 255, 255, 0.5);
  pointer-events: none;
}
.mxac-root .mxac-liquid-ripple-cards-picture,
.mxac-root .mxac-liquid-ripple-cards-water {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
  pointer-events: none;
}
.mxac-root .mxac-liquid-ripple-cards-copy {
  display: grid;
  flex: none;
  align-content: center;
  gap: 0.12em;
  min-width: 0;
  padding: 0.75em 0.5em 0.45em;
}
/* A card without a second line keeps the room for it, so all pictures end at one height. */
.mxac-root .mxac-liquid-ripple-cards[data-lines] .mxac-liquid-ripple-cards-copy {
  min-height: calc(1.35em + max(11px, 1.25em) * 1.25 + max(11px, 0.88em) * 1.35);
}
.mxac-root .mxac-liquid-ripple-cards-title {
  display: block;
  overflow: hidden;
  font-size: max(11px, 1.25em);
  font-weight: 750;
  letter-spacing: -0.015em;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-liquid-ripple-cards-text {
  display: block;
  overflow: hidden;
  color: #47626d;
  font-size: max(11px, 0.88em);
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@container (max-height: 250px) {
  .mxac-root .mxac-liquid-ripple-cards-text { display: none; }
  .mxac-root .mxac-liquid-ripple-cards[data-lines] .mxac-liquid-ripple-cards-copy { min-height: 0; }
  .mxac-root .mxac-liquid-ripple-cards-copy { padding: 0.45em 0.4em 0.1em; }
  .mxac-root .mxac-liquid-ripple-cards-list { gap: 1em; padding: 1.1em 1.2em 1.4em; }
}
@container (max-width: 460px) and (min-aspect-ratio: 4/5) {
  .mxac-root .mxac-liquid-ripple-cards[data-many] .mxac-liquid-ripple-cards-text { display: none; }
  .mxac-root .mxac-liquid-ripple-cards[data-many] .mxac-liquid-ripple-cards-copy { min-height: 0; }
  /* Four cards no longer fit here, so a sideways swipe has to scroll them. */
  .mxac-root .mxac-liquid-ripple-cards[data-four] .mxac-liquid-ripple-cards-card { touch-action: manipulation; }
}
/* Tall boxes stack the cards, each with its words beside the water. */
@container (max-aspect-ratio: 4/5) {
  .mxac-root .mxac-liquid-ripple-cards {
    font-size: clamp(9px, min(4.4cqw, 2.6cqh), 21px);
  }
  .mxac-root .mxac-liquid-ripple-cards-list {
    flex-direction: column;
    gap: 1.1em;
    overflow: hidden auto;
    padding: 1.4em 1.3em 1.7em;
  }
  .mxac-root .mxac-liquid-ripple-cards-item {
    width: 100%;
    min-width: 0;
    max-width: none;
    min-height: 8em;
    max-height: 22em;
  }
  .mxac-root .mxac-liquid-ripple-cards-card { flex-direction: row; }
  .mxac-root .mxac-liquid-ripple-cards-copy { flex: 0 0 40%; grid-auto-rows: max-content; padding: 0 0.3em 0 0.9em; }
  .mxac-root .mxac-liquid-ripple-cards :is(.mxac-liquid-ripple-cards-title, .mxac-liquid-ripple-cards-text) {
    display: -webkit-box;
    overflow-wrap: anywhere;
    white-space: normal;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
}
`,
};
