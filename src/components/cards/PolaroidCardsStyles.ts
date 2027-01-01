import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "polaroid-cards",
  css: `
.mxac-root .mxac-polaroid-cards {
  --mxac-polaroid-cards-ease: cubic-bezier(0.22, 1.18, 0.36, 1);
  position: relative;
  height: 100%;
  /* Not "hidden": focusing a button that waits outside the box must not scroll it. */
  overflow: clip;
  background:
    radial-gradient(60% 90% at 18% 0%, color-mix(in srgb, var(--mxac-polaroid-cards-backdrop), #fffbd0 62%), transparent 72%),
    radial-gradient(70% 90% at 92% 100%, color-mix(in srgb, var(--mxac-polaroid-cards-backdrop), #00806a 46%), transparent 74%),
    var(--mxac-polaroid-cards-backdrop);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: #2a2f2b;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-polaroid-cards-frond {
  position: absolute;
  width: max(62cqmin, 34cqw);
  aspect-ratio: 210 / 180;
  pointer-events: none;
  will-change: transform;
  animation: mxac-polaroid-cards-sway 11s ease-in-out -3s infinite alternate;
}

.mxac-root .mxac-polaroid-cards-frond svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: currentColor;
}

.mxac-root .mxac-polaroid-cards-frond-a {
  left: -3cqw;
  bottom: -14cqmin;
  color: color-mix(in srgb, var(--mxac-polaroid-cards-backdrop), #006b4f 34%);
  opacity: 0.5;
  transform-origin: 0 60%;
  rotate: -24deg;
}

.mxac-root .mxac-polaroid-cards-frond-b {
  right: -3cqw;
  top: -16cqmin;
  color: color-mix(in srgb, var(--mxac-polaroid-cards-backdrop), #fffde0 42%);
  opacity: 0.55;
  rotate: 156deg;
  transform-origin: 50% 50%;
  animation-duration: 14s;
}

@keyframes mxac-polaroid-cards-sway {
  from { transform: rotate(-2.5deg); }
  to { transform: rotate(2.5deg); }
}

.mxac-root .mxac-polaroid-cards-list {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: safe center;
  height: 100%;
  margin: 0;
  padding: 3.1em 1.2em 1.6em;
  overflow: auto;
  scrollbar-width: thin;
  list-style: none;
  font-size: clamp(
    max(8.5px, min(var(--mxac-polaroid-cards-floor), 100cqh / 18.3)),
    min(100cqh / 18.3, 100cqw / (13.4 + 10.6 * (var(--mxac-polaroid-cards-n) - 1))),
    25px
  );
}

/* The item keeps still while the print inside it moves, so the hover target never slips away. */
.mxac-root .mxac-polaroid-cards-item {
  position: relative;
  flex: none;
  width: 11em;
  height: 13.6em;
  margin: 0;
  padding: 0;
  list-style: none;
  z-index: 1;
  transition: z-index 0s 0.25s;
}

.mxac-root .mxac-polaroid-cards-item::marker {
  content: "";
}

.mxac-root .mxac-polaroid-cards-item + .mxac-polaroid-cards-item {
  margin-left: calc(
    clamp(10.6em, (100cqw - 13.4em) / max(1, var(--mxac-polaroid-cards-n) - 1), 12.9em) - 11em
  );
}

.mxac-root .mxac-polaroid-cards-print {
  position: absolute;
  inset: 0;
  border-radius: 0.16em;
  background: linear-gradient(168deg, #ffffff, #fbf9f2 55%, #efebdf);
  box-shadow:
    0 0.06em 0.1em rgba(16, 50, 30, 0.28),
    0 0.5em 1.1em -0.3em rgba(16, 50, 30, 0.42);
  transform: rotate(var(--mxac-polaroid-cards-tilt));
  transition: transform 0.6s var(--mxac-polaroid-cards-ease);
}

/* The deeper shadow of a lifted print: fading it is cheaper than animating box-shadow. */
.mxac-root .mxac-polaroid-cards-print::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  box-shadow: 0 1.7em 2.4em -0.5em rgba(10, 48, 28, 0.55);
  opacity: 0;
  transition: opacity 0.45s ease;
}

.mxac-root .mxac-polaroid-cards-tape {
  position: absolute;
  z-index: 3;
  top: -0.55em;
  left: calc(50% - 1.8em);
  width: 3.6em;
  height: 1.1em;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.34), transparent 22% 76%, rgba(255, 255, 255, 0.3)),
    rgba(255, 236, 150, 0.72);
  clip-path: polygon(0 0, 3% 20%, 0 40%, 3% 60%, 0 80%, 3% 100%, 97% 100%, 100% 80%, 97% 60%, 100% 40%, 97% 20%, 100% 0);
  transform: rotate(calc(var(--mxac-polaroid-cards-tilt) * -0.7));
  transform-origin: 100% 50%;
  transition: transform 0.4s ease-out, opacity 0.22s ease;
}

.mxac-root .mxac-polaroid-cards-photo {
  position: absolute;
  z-index: 2;
  top: 0.7em;
  left: 0.7em;
  width: 9.6em;
  height: 9.6em;
  transform-origin: 50% 0;
  transition: transform 0.62s var(--mxac-polaroid-cards-ease);
}

.mxac-root .mxac-polaroid-cards-photo::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 0.3em;
  box-shadow: 0 0.9em 1.5em -0.3em rgba(12, 40, 26, 0.6);
  opacity: 0;
  transition: opacity 0.4s ease;
}

.mxac-root .mxac-polaroid-cards-window {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 0.12em;
  background: #20302a;
}

.mxac-root .mxac-polaroid-cards-window img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  transform: scale(1.14);
  transition: transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
}

/* The faded look of instant film. It clears up while the card is open. */
.mxac-root .mxac-polaroid-cards-window::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(150deg, rgba(255, 238, 190, 0.34), rgba(120, 190, 170, 0.18));
  box-shadow: inset 0 0 0.5em rgba(20, 30, 20, 0.4);
  transition: opacity 0.5s ease;
}

.mxac-root .mxac-polaroid-cards-window::after {
  content: "";
  position: absolute;
  inset: -30% -60%;
  z-index: 2;
  background: linear-gradient(115deg, transparent 42%, rgba(255, 255, 255, 0.5) 50%, transparent 58%);
  transform: translateX(-62%);
  transition: transform 0s 0.4s;
}

/* Cuts off the text waiting below the card, which would count as scrollable overflow. */
.mxac-root .mxac-polaroid-cards-slot {
  position: absolute;
  z-index: 1;
  inset: 6em 0 0;
  overflow: clip;
}

.mxac-root .mxac-polaroid-cards-body {
  position: absolute;
  z-index: 1;
  top: 0.55em;
  right: 0.7em;
  left: 0.7em;
  height: 6.55em;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  transform: translateY(4.55em);
  transition: transform 0.5s var(--mxac-polaroid-cards-ease);
}

.mxac-root .mxac-polaroid-cards-title {
  flex: none;
  max-width: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  font-family: "Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive;
  font-size: calc(1.12em * var(--mxac-polaroid-cards-fit, 1));
  font-style: normal;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0;
  text-transform: none;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #27352c;
}

.mxac-root .mxac-polaroid-cards-text {
  display: -webkit-box;
  flex: 0 1 auto;
  min-height: 0;
  margin: 0.15em 0 0;
  padding: 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: var(--mxac-polaroid-cards-lines);
  font: inherit;
  font-size: max(0.75em, 10.5px);
  line-height: 1.34;
  color: #4c574f;
  text-wrap: balance;
}

.mxac-root .mxac-polaroid-cards-action {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  min-height: 1.9em;
  margin: auto 0 0;
  padding: 0.2em 1.15em;
  border: 0;
  border-radius: 99em;
  appearance: none;
  background: var(--mxac-polaroid-cards-accent);
  box-shadow: none;
  font: inherit;
  font-size: max(0.76em, 10.5px);
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: 0.01em;
  text-decoration: none;
  text-transform: none;
  color: #fff;
  cursor: pointer;
  pointer-events: none;
  transition: background-color 0.2s ease, opacity 0.2s ease, transform 0.2s ease;
}

.mxac-root .mxac-polaroid-cards-action span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-polaroid-cards-text,
.mxac-root .mxac-polaroid-cards-action {
  opacity: 0;
  transform: translateY(0.9em);
}

.mxac-root .mxac-polaroid-cards-text {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.mxac-root .mxac-polaroid-cards-action:focus-visible {
  outline: max(2px, 0.16em) solid #10261a;
  outline-offset: 2px;
}

.mxac-root .mxac-polaroid-cards-action:hover {
  background: color-mix(in srgb, var(--mxac-polaroid-cards-accent), #000 22%);
}

/* Open: hovered, tapped, or its button has keyboard focus. */
.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) {
  z-index: 100;
  transition-delay: 0s;
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-print {
  transform: translateY(-0.1em) scale(1.05);
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-print::before,
.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-photo::before {
  opacity: 1;
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-tape {
  opacity: 0;
  transform: translate(0.6em, -1.2em) rotate(24deg);
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-photo {
  transform: translateY(-2.55em) scale(0.81);
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-window img {
  transform: scale(1.01);
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-window::before {
  opacity: 0;
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-window::after {
  transform: translateX(62%);
  transition: transform 1s cubic-bezier(0.3, 0.2, 0.2, 1) 0.12s;
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-body {
  transform: none;
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-text {
  opacity: 1;
  transform: none;
  transition: opacity 0.35s ease 0.16s, transform 0.5s var(--mxac-polaroid-cards-ease) 0.14s;
}

.mxac-root .mxac-polaroid-cards-item:is([data-open="true"], :has(:focus-visible)) .mxac-polaroid-cards-action {
  opacity: 1;
  transform: none;
  pointer-events: auto;
  transition:
    background-color 0.2s ease,
    opacity 0.35s ease 0.24s,
    transform 0.5s var(--mxac-polaroid-cards-ease) 0.22s;
}

@container (max-height: 300px) {
  .mxac-root .mxac-polaroid-cards-text {
    -webkit-line-clamp: 2;
  }
}

/* Too flat for a paragraph: keep the title and the button at a readable size. */
@container (max-height: 219px) {
  .mxac-root .mxac-polaroid-cards-text {
    display: none;
  }

  .mxac-root .mxac-polaroid-cards-title {
    font-size: max(1.12em, 11px);
  }

  .mxac-root .mxac-polaroid-cards-action {
    margin-top: 0.9em;
  }
}

/* Tall boxes: the prints tumble down in a loose zigzag. */
@container (aspect-ratio < 4 / 5) {
  .mxac-root .mxac-polaroid-cards-list {
    flex-direction: column;
    justify-content: safe center;
    padding: 2.6em 1.2em 1.4em;
    font-size: clamp(
      min(var(--mxac-polaroid-cards-floor), 100cqw / 18.5),
      min(100cqw / 18.5, 100cqh / (17.6 + 11.9 * (var(--mxac-polaroid-cards-n) - 1))),
      25px
    );
  }

  /* Upper prints lie on top here, or the next one would cover their titles. */
  .mxac-root .mxac-polaroid-cards-item:not([data-open="true"], :has(:focus-visible)) {
    z-index: calc(99 - var(--mxac-polaroid-cards-i));
  }

  .mxac-root .mxac-polaroid-cards-item + .mxac-polaroid-cards-item {
    margin-top: -1.7em;
    margin-left: 0;
  }

  .mxac-root .mxac-polaroid-cards-item:nth-child(odd):not(:only-child) {
    left: -2.7em;
  }

  .mxac-root .mxac-polaroid-cards-item:nth-child(even) {
    left: 2.7em;
  }
}
`,
};
