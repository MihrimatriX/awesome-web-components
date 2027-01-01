import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "scratch-reveal",
  css: `
.mxac-root .mxac-scratch-reveal {
  --mxac-scratch-reveal-pad: clamp(8px, 5.5cqmin, 44px);
  --mxac-scratch-reveal-em: clamp(11px, 3.5cqmin, 18px);
  position: relative;
  display: grid;
  place-items: center;
  height: 100%;
  overflow: clip;
  background:
    radial-gradient(65% 75% at 50% 40%, rgba(255, 255, 255, 0.2), transparent 75%),
    linear-gradient(180deg, transparent 45%, rgba(0, 0, 0, 0.28)),
    var(--mxac-scratch-reveal-backdrop);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: var(--mxac-scratch-reveal-em);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-scratch-reveal-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: calc(var(--mxac-scratch-reveal-pad) * 0.3);
  width: min(100cqw - 2 * var(--mxac-scratch-reveal-pad), (100cqh - 2 * var(--mxac-scratch-reveal-pad)) * 1.72);
  height: min(100cqh - 2 * var(--mxac-scratch-reveal-pad), (100cqw - 2 * var(--mxac-scratch-reveal-pad)) * 1.62);
  padding: calc(var(--mxac-scratch-reveal-pad) * 0.42);
  border-radius: calc(var(--mxac-scratch-reveal-pad) * 0.62);
  background: linear-gradient(170deg, #fffdf8, #f3ecdf);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.8),
    0 2px 5px rgba(0, 0, 0, 0.25),
    0 1.6em 3em -0.8em rgba(0, 0, 0, 0.55);
  color: #26221a;
}

.mxac-root .mxac-scratch-reveal-pane {
  position: relative;
  flex: 1;
  min-height: 0;
  container-type: size;
  overflow: hidden;
  border-radius: calc(var(--mxac-scratch-reveal-pad) * 0.36);
  cursor: grab;
}

.mxac-root .mxac-scratch-reveal-pane[data-revealed="true"] {
  cursor: default;
}

.mxac-root .mxac-scratch-reveal-under {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #fff;
}

.mxac-root .mxac-scratch-reveal-under[data-own="true"] {
  display: grid;
  place-items: center;
}

.mxac-root .mxac-scratch-reveal-image {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
  transform: scale(1.08);
  transition: transform 1.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.mxac-root .mxac-scratch-reveal-pane[data-revealed="true"] .mxac-scratch-reveal-image {
  transform: none;
}

.mxac-root .mxac-scratch-reveal-copy {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2.4cqmin;
  padding: 5cqmin 7cqmin;
  background: radial-gradient(64% 44% at 50% 53%, rgba(2, 40, 58, 0.58), rgba(2, 40, 58, 0.4) 45%, transparent);
  color: #fff;
  text-align: center;
  text-shadow: 0 1px 0.6em rgba(0, 20, 30, 0.55);
}

.mxac-root .mxac-scratch-reveal-title {
  display: block;
  font-size: clamp(15px, min(15cqh, 9.4cqw), 64px);
  font-weight: 780;
  line-height: 1.06;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

.mxac-root .mxac-scratch-reveal-text {
  display: block;
  font-size: clamp(11px, min(6.2cqh, 4.2cqw), 24px);
  line-height: 1.35;
  text-wrap: balance;
}

.mxac-root .mxac-scratch-reveal-pane > .mxac-scratch-reveal-foil {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  /* The foil has a thickness: light catches its edge and it throws a shadow on the picture. */
  filter: drop-shadow(0 1px 0 rgba(255, 250, 230, 0.55)) drop-shadow(0 2px 2px rgba(0, 0, 0, 0.5));
}

/* Covers the picture until the foil is painted, so nobody sees it too early. */
.mxac-root .mxac-scratch-reveal-pane:not([data-ready])::after {
  content: "";
  position: absolute;
  inset: 0;
  background:
    linear-gradient(130deg, rgba(0, 0, 0, 0.24), rgba(255, 255, 255, 0.5) 38%, transparent 62%, rgba(0, 0, 0, 0.2)),
    var(--mxac-scratch-reveal-color);
}

.mxac-root .mxac-scratch-reveal-rim {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 1px 3px rgba(40, 25, 0, 0.5);
  pointer-events: none;
}

.mxac-root .mxac-scratch-reveal-foot {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.9em;
  padding: 0 0.15em 0 0.35em;
}

.mxac-root .mxac-scratch-reveal-track {
  flex: 1;
  height: 0.5em;
  overflow: hidden;
  border-radius: 1em;
  background: rgba(70, 50, 15, 0.16);
}

.mxac-root .mxac-scratch-reveal-bar {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--mxac-scratch-reveal-color), #fff 22%),
    color-mix(in srgb, var(--mxac-scratch-reveal-color), #000 16%)
  );
  transform: translateX(-100%);
  transition: transform 0.25s ease-out;
}

.mxac-root .mxac-scratch-reveal-percent {
  min-width: 2.7em;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  text-align: right;
}

.mxac-root .mxac-scratch-reveal-button {
  flex: none;
  margin: 0;
  padding: 0.5em 1em 0.56em;
  border: 0;
  border-radius: 2em;
  outline: 0;
  appearance: none;
  background: #26221a;
  box-shadow: none;
  color: #fff8e8;
  font: inherit;
  font-weight: 650;
  line-height: 1.15;
  letter-spacing: 0;
  text-transform: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.2s;
}

.mxac-root .mxac-scratch-reveal-button:hover {
  background: #4a4232;
}

.mxac-root .mxac-scratch-reveal-button:active {
  transform: scale(0.96);
}

.mxac-root .mxac-scratch-reveal-button:focus-visible {
  outline: 2px solid #26221a;
  outline-offset: 2px;
}

.mxac-root .mxac-scratch-reveal > .mxac-scratch-reveal-dust {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  pointer-events: none;
}

.mxac-root .mxac-scratch-reveal-hand {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 4;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s;
}

.mxac-root .mxac-scratch-reveal-hand[data-shown="true"] {
  opacity: 1;
}

/* Held by its upper right edge, the lower left one does the scratching. */
.mxac-root .mxac-scratch-reveal-coin {
  position: absolute;
  bottom: calc(var(--mxac-scratch-reveal-coin, 60px) * -0.34);
  left: calc(var(--mxac-scratch-reveal-coin, 60px) * -0.34);
  display: grid;
  place-items: center;
  width: var(--mxac-scratch-reveal-coin, 60px);
  height: var(--mxac-scratch-reveal-coin, 60px);
  border-radius: 50%;
  background:
    radial-gradient(closest-side, transparent 78%, rgba(40, 50, 60, 0.5) 79%, rgba(255, 255, 255, 0.55) 83%, transparent 86%),
    radial-gradient(closest-side, transparent 89%, rgba(60, 70, 82, 0.5) 91%, transparent 93%),
    conic-gradient(from 210deg, #8b949d, #f6f8fa 14%, #a7b0b9 28%, #6f7983 42%, #dfe4e8 58%, #98a2ab 72%, #f2f5f7 86%, #8b949d);
  box-shadow:
    inset 0 0 0 1px rgba(60, 70, 80, 0.55),
    0 0.3em 0.9em rgba(0, 0, 0, 0.45);
  color: #66717b;
  font-size: calc(var(--mxac-scratch-reveal-coin, 60px) * 0.5);
  line-height: 0;
  transform: translate(8%, -8%) rotate(-14deg);
  transition: transform 0.2s;
  filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.4));
}

.mxac-root .mxac-scratch-reveal-hand[data-pressed="true"] .mxac-scratch-reveal-coin {
  transform: scale(0.94) rotate(-20deg);
}

/* Read out when the picture is uncovered, never seen. */
.mxac-root .mxac-scratch-reveal-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@container (aspect-ratio > 2.4) {
  .mxac-root .mxac-scratch-reveal-card {
    width: min(100cqw - 2 * var(--mxac-scratch-reveal-pad), (100cqh - 2 * var(--mxac-scratch-reveal-pad)) * 2.7);
  }
}

@container (max-height: 200px) {
  .mxac-root .mxac-scratch-reveal {
    --mxac-scratch-reveal-pad: 8px;
  }

  .mxac-root .mxac-scratch-reveal-card {
    width: min(100cqw - 16px, (100cqh - 16px) * 2.05);
    padding: 5px;
  }

  .mxac-root .mxac-scratch-reveal-button {
    padding: 0.3em 0.9em 0.36em;
  }
}
`,
};
