export const magicNavStyles = {
  id: "magic-nav",
  css: `
.mxac-root .mxac-magic-nav {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  background-color: color-mix(in oklab, var(--mxac-magic-nav-color) 26%, #fff);
  transition: background-color 0.6s;
}

/* Huge name behind the bar. It also shows that the notch is a real hole. */
.mxac-root .mxac-magic-nav-words {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.mxac-root .mxac-magic-nav-word {
  position: absolute;
  inset: 0 0 auto;
  height: 61%;
  font-size: min(calc(90cqw / var(--mxac-magic-nav-length)), 56cqh);
  font-weight: 850;
  line-height: 1;
  letter-spacing: -0.055em;
  text-align: center;
  white-space: nowrap;
  color: color-mix(in oklab, var(--mxac-magic-nav-own) 62%, #fff);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  transition:
    transform 0.7s cubic-bezier(0.3, 1.1, 0.35, 1),
    opacity 0.3s;
}

.mxac-root .mxac-magic-nav-word[data-side="-1"] {
  opacity: 0;
  transform: translateX(-22cqw) rotate(-4deg);
}

.mxac-root .mxac-magic-nav-word[data-side="1"] {
  opacity: 0;
  transform: translateX(22cqw) rotate(4deg);
}

/* 1em is 16 units of the drawing. */
.mxac-root .mxac-magic-nav-bar {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(var(--mxac-magic-nav-wide) * 1em);
  height: 5em;
  margin: calc(-2.5em + 0.9em) 0 0 calc(var(--mxac-magic-nav-wide) * -0.5em);
  font-size: min(calc(max(86cqw, min(94cqw, 400px)) / var(--mxac-magic-nav-wide)), 11.5cqh, 26px);
}

/* A shadow that stays low, so it never darkens what shows through the notch. */
.mxac-root .mxac-magic-nav-bar::before {
  content: "";
  position: absolute;
  inset: 66% 4% -0.5em;
  border-radius: 1.5em;
  background: color-mix(in srgb, color-mix(in srgb, var(--mxac-magic-nav-color), #000 60%) 42%, transparent);
  filter: blur(0.75em);
}

.mxac-root .mxac-magic-nav[data-headline="true"] .mxac-magic-nav-bar {
  top: 62%;
}

.mxac-root .mxac-magic-nav-shape {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: var(--mxac-magic-nav-bar);
}

.mxac-root .mxac-magic-nav-disc {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: 3.75em;
  height: 3.75em;
  margin: -1.875em 0 0 -1.875em;
  border-radius: 50%;
  background-color: var(--mxac-magic-nav-color);
  background-image: radial-gradient(circle at 34% 24%, rgb(255 255 255 / 0.38), transparent 52%);
  transition: background-color 0.45s;
}

.mxac-root .mxac-magic-nav-list {
  position: absolute;
  inset: 0 2.25em;
  display: flex;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
}

.mxac-root .mxac-magic-nav-tab {
  position: relative;
  flex: 1;
  display: block;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1em;
  appearance: none;
  font: inherit;
  letter-spacing: 0;
  text-align: center;
  text-decoration: none;
  text-transform: none;
  color: var(--mxac-magic-nav-on-bar);
  background: none;
  outline: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

/* The risen disc belongs to its button too. */
.mxac-root .mxac-magic-nav-tab[aria-current]::before {
  content: "";
  position: absolute;
  inset: -2em 0 60%;
}

/* Zero-sized and at the bar's font size, which the distances in --move are written in. */
.mxac-root .mxac-magic-nav-icon {
  position: absolute;
  top: 0;
  left: 50%;
  display: block;
  width: 0;
  height: 0;
  transform: var(--mxac-magic-nav-move);
  color: color-mix(
    in srgb,
    var(--mxac-magic-nav-on-color) calc(var(--mxac-magic-nav-lift) * 100%),
    color-mix(in srgb, var(--mxac-magic-nav-on-bar) 66%, var(--mxac-magic-nav-bar))
  );
}

.mxac-root .mxac-magic-nav-icon > span {
  position: absolute;
  top: -0.5em;
  left: -0.5em;
  display: block;
  width: 1em;
  height: 1em;
  font-size: 1.62em;
}

.mxac-root .mxac-magic-nav-icon svg {
  display: block;
}

.mxac-root .mxac-magic-nav-label {
  position: absolute;
  /* Middle of what is left of the bar under the notch. */
  top: 74%;
  left: 50%;
  display: block;
  max-width: 130%;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: max(11px, 0.92em);
  font-weight: 650;
  line-height: 1.2;
  white-space: nowrap;
  opacity: calc((var(--mxac-magic-nav-lift) - 0.55) * 2.3);
  transform: translate(-50%, calc(-50% + (1 - var(--mxac-magic-nav-lift)) * 1em));
}

@media (hover: hover) {
  .mxac-root .mxac-magic-nav-tab:hover .mxac-magic-nav-icon {
    color: color-mix(
      in srgb,
      var(--mxac-magic-nav-on-color) calc(var(--mxac-magic-nav-lift) * 100%),
      var(--mxac-magic-nav-on-bar)
    );
  }

  .mxac-root .mxac-magic-nav-icon > span {
    transition: transform 0.35s cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  .mxac-root .mxac-magic-nav-tab:not([aria-current]):hover .mxac-magic-nav-icon > span {
    transform: translateY(-12%) scale(1.1);
  }
}

.mxac-root .mxac-magic-nav-tab:focus-visible::after {
  content: "";
  position: absolute;
  inset: 0.45em 0.15em;
  border: 2px solid var(--mxac-magic-nav-on-bar);
  border-radius: 0.9em;
}

.mxac-root .mxac-magic-nav-tab[aria-current]:focus-visible::after {
  inset: auto 0.15em 0.55em;
  height: 1.7em;
}

/* Like a phone screen: the bar at the bottom, the name climbing up the side. */
@container (aspect-ratio < 0.8) {
  .mxac-root .mxac-magic-nav[data-headline="true"] .mxac-magic-nav-bar {
    top: calc(100% - 5.6em);
  }

  .mxac-root .mxac-magic-nav-words {
    inset: 0 0 7em;
    font-size: min(calc(94cqw / var(--mxac-magic-nav-wide)), 11.5cqh, 26px);
  }

  .mxac-root .mxac-magic-nav-word {
    top: 50%;
    left: 50%;
    right: auto;
    height: auto;
    font-size: min(calc(74cqh / var(--mxac-magic-nav-length)), 92cqw);
    translate: -50% -52%;
    rotate: -90deg;
  }
}
`,
};
