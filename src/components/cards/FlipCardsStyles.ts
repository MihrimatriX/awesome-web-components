import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "flip-cards",
  css: `
.mxac-root .mxac-flip-cards {
  position: relative;
  height: 100%;
  /* Not "hidden": focusing a button that waits outside the box must not scroll it. */
  overflow: clip;
  background:
    radial-gradient(70% 90% at 50% 0%, rgba(255, 255, 255, 0.75), transparent 75%),
    linear-gradient(180deg, transparent 45%, rgba(70, 54, 30, 0.13)),
    var(--mxac-flip-cards-backdrop);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: #fff;
  -webkit-tap-highlight-color: transparent;
}

/* Two faint arcs that repeat the curve of the cards. */
.mxac-root .mxac-flip-cards::before {
  content: "";
  position: absolute;
  left: 50%;
  bottom: 24%;
  width: 190cqmax;
  height: 190cqmax;
  margin-left: -95cqmax;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.36);
  box-shadow: 0 0 0 7cqmin rgba(255, 255, 255, 0.2);
}

.mxac-root .mxac-flip-cards-list {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: safe center;
  gap: clamp(
    1.6em,
    (100cqw - 2em - 11em * var(--mxac-flip-cards-n)) / var(--mxac-flip-cards-n),
    3.4em
  );
  height: 100%;
  margin: 0;
  padding: 0 1em;
  overflow: auto;
  scrollbar-width: thin;
  list-style: none;
  font-size: clamp(
    max(8.2px, min(var(--mxac-flip-cards-floor), 100cqh / 16.8)),
    min(100cqh / 16.8, 100cqw / (12.6 * var(--mxac-flip-cards-n) + 0.7)),
    25px
  );
}

/* The item never turns, so the pointer cannot fall off the card while it is edge-on. */
.mxac-root .mxac-flip-cards-item {
  position: relative;
  z-index: 1;
  flex: none;
  width: 11em;
  height: 14em;
  margin: 0;
  padding: 0;
  list-style: none;
  perspective: 46em;
}

.mxac-root .mxac-flip-cards-item::marker {
  content: "";
}

.mxac-root .mxac-flip-cards-item[data-open="true"] {
  z-index: 2;
}

.mxac-root .mxac-flip-cards-toggle {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1em;
  outline: 0;
  appearance: none;
  background: none;
  box-shadow: none;
  cursor: pointer;
}

.mxac-root .mxac-flip-cards-toggle:focus-visible {
  outline: max(2px, 0.16em) solid #17181c;
  outline-offset: max(3px, 0.24em);
}

/* Clicks fall through to the toggle below; only the button on the back takes its own. */
.mxac-root .mxac-flip-cards-scene {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform-style: preserve-3d;
  transition: transform 0.8s cubic-bezier(0.3, 1.28, 0.44, 1);
}

.mxac-root .mxac-flip-cards-item[data-open="true"] .mxac-flip-cards-scene {
  transform: translateY(-0.25em) rotateY(calc(180deg * var(--mxac-flip-cards-way, 1)));
}

.mxac-root .mxac-flip-cards-face {
  position: absolute;
  inset: 0;
  border-radius: 1em;
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--mxac-flip-cards-color), #fff 9%),
    var(--mxac-flip-cards-color) 45%,
    color-mix(in srgb, var(--mxac-flip-cards-color), #000 20%)
  );
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.16),
    0 0.15em 0.3em rgba(50, 36, 18, 0.22),
    0 1em 1.9em -0.6em rgba(50, 36, 18, 0.5);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform-style: preserve-3d;
}

.mxac-root .mxac-flip-cards-back {
  background: linear-gradient(
    200deg,
    color-mix(in srgb, var(--mxac-flip-cards-color), #000 4%),
    color-mix(in srgb, var(--mxac-flip-cards-color), #000 26%)
  );
  transform: rotateY(180deg);
  /* Hidden, not just turned away: its button must not take focus or clicks. */
  visibility: hidden;
  transition: visibility 0s 0.45s;
}

.mxac-root .mxac-flip-cards-item[data-open="true"] .mxac-flip-cards-back {
  visibility: visible;
  transition-delay: 0s;
}

/* White panel with a curved edge: a big ellipse seen through a rounded window. */
.mxac-root .mxac-flip-cards-panel {
  position: absolute;
  top: 0.4em;
  right: 0.4em;
  left: 0.4em;
  height: 9.7em;
  overflow: hidden;
  border-radius: 0.68em 0.68em 0 0;
}

.mxac-root .mxac-flip-cards-panel::before,
.mxac-root .mxac-flip-cards-panel::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: -32%;
  width: 164%;
  height: 21em;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
}

.mxac-root .mxac-flip-cards-panel::after {
  bottom: 0.55em;
  background: linear-gradient(180deg, #ffffff 60%, #f2efe9);
}

.mxac-root .mxac-flip-cards-back .mxac-flip-cards-panel {
  top: auto;
  bottom: 0.4em;
  height: 4.5em;
  border-radius: 0 0 0.68em 0.68em;
}

.mxac-root .mxac-flip-cards-back .mxac-flip-cards-panel::before {
  top: 0;
  bottom: auto;
}

.mxac-root .mxac-flip-cards-back .mxac-flip-cards-panel::after {
  top: 0.45em;
  bottom: auto;
}

/* Depth: the icon and the texts float in front of the card, which shows while it turns. */
.mxac-root .mxac-flip-cards-icon {
  position: absolute;
  top: 1.8em;
  left: calc(50% - 3em);
  display: grid;
  place-items: center;
  width: 6em;
  height: 6em;
  border-radius: 50%;
  background: color-mix(in srgb, var(--mxac-flip-cards-color), transparent 89%);
  color: var(--mxac-flip-cards-color);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform: translateZ(1.3em);
}

.mxac-root .mxac-flip-cards-icon > * {
  display: block;
  font-size: 4em;
}

.mxac-root .mxac-flip-cards-front-copy {
  position: absolute;
  right: 0.8em;
  bottom: 0.95em;
  left: 0.8em;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25em;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform: translateZ(0.9em);
}

.mxac-root .mxac-flip-cards-name {
  display: block;
  max-width: 100%;
  overflow: hidden;
  font-size: max(1.3em * var(--mxac-flip-cards-fit, 1), 11.5px);
  font-weight: 750;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-flip-cards-hint {
  display: block;
  width: 1.5em;
  height: 0.2em;
  border-radius: 1em;
  background: currentColor;
  opacity: 0.55;
}

.mxac-root .mxac-flip-cards-copy {
  position: absolute;
  top: 1em;
  right: 0.8em;
  bottom: 5em;
  left: 0.8em;
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform: translateZ(0.9em);
}

.mxac-root .mxac-flip-cards-title {
  flex: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
  font: inherit;
  font-size: max(1.3em * var(--mxac-flip-cards-fit, 1), 11.5px);
  font-weight: 750;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  text-transform: none;
  white-space: nowrap;
  color: #fff;
}

.mxac-root .mxac-flip-cards-text {
  display: -webkit-box;
  margin: 0.4em 0 0;
  padding: 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  font: inherit;
  font-size: max(0.84em, 10.5px);
  line-height: 1.36;
  text-wrap: balance;
  color: rgba(255, 255, 255, 0.94);
}

.mxac-root .mxac-flip-cards-action {
  position: absolute;
  bottom: 1.05em;
  left: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
  max-width: calc(100% - 1.4em);
  min-height: 2.1em;
  margin: 0;
  padding: 0.25em 1em;
  border: 0;
  border-radius: 99em;
  appearance: none;
  background: var(--mxac-flip-cards-color);
  box-shadow: none;
  font: inherit;
  font-size: max(0.82em, 10.5px);
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: 0;
  text-decoration: none;
  text-transform: none;
  white-space: nowrap;
  color: #fff;
  cursor: pointer;
  pointer-events: auto;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform: translate3d(-50%, 0, 1.1em);
  transition: background-color 0.2s ease;
}

.mxac-root .mxac-flip-cards-action span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.mxac-root .mxac-flip-cards-action svg {
  flex: none;
  transition: transform 0.25s ease;
}

.mxac-root .mxac-flip-cards-action:hover {
  background: color-mix(in srgb, var(--mxac-flip-cards-color), #000 24%);
}

.mxac-root .mxac-flip-cards-action:hover svg {
  transform: translateX(0.2em);
}

.mxac-root .mxac-flip-cards-action:focus-visible {
  outline: max(2px, 0.18em) solid #17181c;
  outline-offset: 2px;
}

/* Flat boxes: the cards get small, so the back keeps to what is readable. */
@container (max-height: 199px) {
  .mxac-root .mxac-flip-cards-text {
    margin-top: 0.1em;
    line-height: 1.2;
    -webkit-line-clamp: 3;
  }

  .mxac-root .mxac-flip-cards-copy {
    top: 0.4em;
    bottom: 5.1em;
  }

  .mxac-root .mxac-flip-cards-action {
    min-height: 1.8em;
  }
}

/* Narrow cards have no room for the arrow next to the label. */
@container (max-width: 420px) and (aspect-ratio >= 4 / 5) {
  .mxac-root .mxac-flip-cards-action {
    padding: 0.25em 0.8em;
  }

  .mxac-root .mxac-flip-cards-action svg {
    display: none;
  }
}

/* Tall boxes: wide cards in a column that turn over like a page on a wall calendar. */
@container (aspect-ratio < 4 / 5) {
  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-list {
    flex-direction: column;
    justify-content: space-evenly;
    gap: 1.4em;
    padding: 1.2em 0;
    font-size: clamp(
      min(var(--mxac-flip-cards-floor), 100cqw / 20),
      min(100cqw / 20, 100cqh / (10.9 * var(--mxac-flip-cards-n) + 1.2)),
      25px
    );
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-item {
    width: 18em;
    height: 9.4em;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-item[data-open="true"] .mxac-flip-cards-scene {
    transform: translateY(-0.15em) rotateX(calc(180deg * var(--mxac-flip-cards-way, 1)));
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-back {
    transform: rotateX(180deg);
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-panel {
    top: 0.4em;
    right: auto;
    bottom: 0.4em;
    left: 0.4em;
    width: 8.6em;
    height: auto;
    border-radius: 0.68em 0 0 0.68em;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-panel::before,
  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-panel::after {
    top: -32%;
    right: 0;
    bottom: auto;
    left: auto;
    width: 21em;
    height: 164%;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-panel::after {
    right: 0.55em;
    background: linear-gradient(90deg, #ffffff 60%, #f2efe9);
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-icon {
    top: calc(50% - 2.7em);
    left: 1.5em;
    width: 5.4em;
    height: 5.4em;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-front-copy {
    top: 0;
    bottom: 0;
    left: 9.4em;
    align-items: flex-start;
    justify-content: center;
    gap: 0.45em;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-name {
    font-size: calc(1.55em * var(--mxac-flip-cards-fit, 1));
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-back .mxac-flip-cards-panel {
    top: auto;
    right: 0.4em;
    bottom: 0.4em;
    width: auto;
    height: 3.7em;
    border-radius: 0 0 0.68em 0.68em;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-back .mxac-flip-cards-panel::before,
  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-back .mxac-flip-cards-panel::after {
    top: 0;
    left: -32%;
    width: 164%;
    height: 21em;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-back .mxac-flip-cards-panel::after {
    top: 0.4em;
    background: #fff;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-copy {
    top: 0.6em;
    bottom: 3.9em;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-text {
    margin-top: 0.15em;
    -webkit-line-clamp: 2;
  }

  .mxac-root .mxac-flip-cards[data-many] .mxac-flip-cards-action {
    bottom: 0.75em;
    min-height: 1.85em;
  }
}
`,
};
