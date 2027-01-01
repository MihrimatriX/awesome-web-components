import { sidebarTabsDemoCss } from "./SidebarTabsDemo";

/*
 * The bar is a clip around a taller strip with one bite in its middle. Sliding the strip moves
 * the bite with transforms alone, and the background really shows through it.
 * Bite: a circle of radius 1.75 around the disc, joined to the edge by outward curves of 0.85.
 */
export const STRIP_HALF = 120;
export const STRIP_PATH = `M0 ${-STRIP_HALF}H3.9V-2.576A.85 .85 0 0 1 3.164 -1.734A1.75 1.75 0 0 0 3.164 1.734A.85 .85 0 0 1 3.9 2.576V${STRIP_HALF}H0Z`;

export const sidebarTabsStyles = {
  id: "sidebar-tabs",
  css: `
.mxac-root .mxac-sidebar-tabs {
  --mxac-sidebar-tabs-step: 3.2;
  --mxac-sidebar-tabs-pad: 4.2;
  --mxac-sidebar-tabs-units: calc(
    2 * var(--mxac-sidebar-tabs-pad) + (var(--mxac-sidebar-tabs-count) - 1) * var(--mxac-sidebar-tabs-step)
  );
  /* u: one em of the bar. Below the floor tabs would be too small to hit, so the bar scrolls instead. */
  --mxac-sidebar-tabs-floor: 10.5px;
  --mxac-sidebar-tabs-most: 86cqh;
  --mxac-sidebar-tabs-u: min(
    19px, 4.4cqw,
    max(var(--mxac-sidebar-tabs-floor), var(--mxac-sidebar-tabs-most) / var(--mxac-sidebar-tabs-units))
  );
  --mxac-sidebar-tabs-height: min(
    var(--mxac-sidebar-tabs-units) * var(--mxac-sidebar-tabs-u), var(--mxac-sidebar-tabs-most)
  );
  /* How far a bar with more tabs than fit moves up to keep the open one in the middle. */
  --mxac-sidebar-tabs-shift: clamp(
    0px,
    (var(--mxac-sidebar-tabs-pad) + var(--mxac-sidebar-tabs-index) * var(--mxac-sidebar-tabs-step)) *
      var(--mxac-sidebar-tabs-u) - var(--mxac-sidebar-tabs-height) / 2,
    var(--mxac-sidebar-tabs-units) * var(--mxac-sidebar-tabs-u) - var(--mxac-sidebar-tabs-height)
  );
  --mxac-sidebar-tabs-ease: cubic-bezier(0.5, 0, 0.1, 1.18);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--mxac-sidebar-tabs-u) * 2.1);
  height: 100%;
  padding: 0 4cqw;
  overflow: hidden;
  background:
    radial-gradient(70% 90% at 22% 12%, rgba(120, 200, 255, 0.16), transparent 70%),
    radial-gradient(80% 90% at 90% 100%, rgba(0, 0, 0, 0.38), transparent 70%),
    var(--mxac-sidebar-tabs-background);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-sidebar-tabs[data-side="right"] {
  flex-direction: row-reverse;
}

.mxac-root .mxac-sidebar-tabs-bar {
  position: relative;
  z-index: 1;
  flex: none;
  width: 3.9em;
  height: var(--mxac-sidebar-tabs-height);
  font-size: var(--mxac-sidebar-tabs-u);
  filter: drop-shadow(0 0.7em 1em rgba(0, 10, 25, 0.38));
}
.mxac-root .mxac-sidebar-tabs-clip {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 1.95em;
}
.mxac-root .mxac-sidebar-tabs-strip {
  position: absolute;
  left: 0;
  top: calc((var(--mxac-sidebar-tabs-pad) - ${STRIP_HALF}) * 1em);
  display: block;
  width: 3.9em;
  height: ${STRIP_HALF * 2}em;
  max-width: none;
  fill: var(--mxac-sidebar-tabs-color);
}
.mxac-root .mxac-sidebar-tabs[data-side="right"] .mxac-sidebar-tabs-strip path {
  transform: translateX(3.9px) scaleX(-1);
}
.mxac-root .mxac-sidebar-tabs-strip,
.mxac-root .mxac-sidebar-tabs-disc,
.mxac-root .mxac-sidebar-tabs-list {
  transition: transform 0.56s var(--mxac-sidebar-tabs-ease);
}
.mxac-root .mxac-sidebar-tabs-strip {
  transform: translateY(
    calc(var(--mxac-sidebar-tabs-index) * var(--mxac-sidebar-tabs-step) * 1em - var(--mxac-sidebar-tabs-shift))
  );
}
.mxac-root .mxac-sidebar-tabs-disc {
  transform: translateY(calc(var(--mxac-sidebar-tabs-index) * var(--mxac-sidebar-tabs-step) * 1em));
}

/* Cuts the list off at the ends of the bar only: the disc and the name chips stick out sideways. */
.mxac-root .mxac-sidebar-tabs-window {
  position: absolute;
  inset: 0;
  clip-path: inset(0 -100cqw);
}
.mxac-root .mxac-sidebar-tabs-list {
  position: absolute;
  inset: 0;
  transform: translateY(calc(var(--mxac-sidebar-tabs-shift) * -1));
  padding-top: calc((var(--mxac-sidebar-tabs-pad) - var(--mxac-sidebar-tabs-step) / 2) * 1em);
}
.mxac-root .mxac-sidebar-tabs-tab {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: calc(var(--mxac-sidebar-tabs-step) * 1em);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 1.2em;
  outline: none;
  background: none;
  box-shadow: none;
  color: #fff;
  font: inherit;
  line-height: 1;
  cursor: pointer;
  appearance: none;
  touch-action: manipulation;
}
.mxac-root .mxac-sidebar-tabs-icon,
.mxac-root .mxac-sidebar-tabs-lens-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}
.mxac-root .mxac-sidebar-tabs-icon svg,
.mxac-root .mxac-sidebar-tabs-lens-icon svg {
  display: block;
  width: 1.45em;
  height: 1.45em;
}
.mxac-root .mxac-sidebar-tabs-icon {
  opacity: 0.8;
  transition: transform 0.42s cubic-bezier(0.3, 0.9, 0.3, 1.2), opacity 0.25s;
}
.mxac-root .mxac-sidebar-tabs-tab[aria-selected="true"] .mxac-sidebar-tabs-icon {
  opacity: 0;
  transform: translateX(calc(var(--mxac-sidebar-tabs-dir) * 1.45em)) scale(0.8);
}
.mxac-root .mxac-sidebar-tabs-tab[aria-selected="false"]:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -0.35em;
}

/* The disc is a window onto a column of coloured icons that stays still behind it. */
.mxac-root .mxac-sidebar-tabs-disc {
  position: absolute;
  top: calc((var(--mxac-sidebar-tabs-pad) - 1.38) * 1em);
  left: calc(50% - 1.38em + var(--mxac-sidebar-tabs-dir) * 1.45em);
  width: 2.76em;
  height: 2.76em;
  border-radius: 50%;
  background: var(--mxac-sidebar-tabs-surface);
  color: var(--mxac-sidebar-tabs-color);
  box-shadow: 0 0.25em 0.7em rgba(0, 20, 45, 0.3);
  pointer-events: none;
}
.mxac-root .mxac-sidebar-tabs-lens {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 50%;
}
.mxac-root .mxac-sidebar-tabs-lens-column {
  position: absolute;
  left: 0;
  right: 0;
  top: calc((2.76 - var(--mxac-sidebar-tabs-step)) * 0.5em);
  transform: translateY(calc(var(--mxac-sidebar-tabs-index) * var(--mxac-sidebar-tabs-step) * -1em));
  transition: transform 0.56s var(--mxac-sidebar-tabs-ease);
}
.mxac-root .mxac-sidebar-tabs-lens-icon {
  height: calc(var(--mxac-sidebar-tabs-step) * 1em);
}
.mxac-root .mxac-sidebar-tabs-tab[aria-selected="true"]:focus-visible ~ .mxac-sidebar-tabs-disc {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.mxac-root .mxac-sidebar-tabs-chip {
  position: absolute;
  top: 50%;
  left: calc(100% + 0.5em);
  padding: 0.45em 0.8em;
  border-radius: 999px;
  background: #0b1a26;
  color: #fff;
  box-shadow: 0 4px 14px rgba(0, 10, 25, 0.3);
  font-size: max(11px, 0.78em);
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translate(-0.8em, -50%) scale(0.9);
  transform-origin: 0 50%;
  transition: transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.3), opacity 0.16s;
}
.mxac-root .mxac-sidebar-tabs[data-side="right"] .mxac-sidebar-tabs-chip {
  right: calc(100% + 0.5em);
  left: auto;
  transform-origin: 100% 50%;
}
.mxac-root .mxac-sidebar-tabs-tab[aria-selected="false"]:focus-visible .mxac-sidebar-tabs-chip {
  opacity: 1;
  transform: translate(0, -50%);
}
@media (hover: hover) {
  .mxac-root .mxac-sidebar-tabs-tab[aria-selected="false"]:hover .mxac-sidebar-tabs-icon {
    opacity: 1;
    transform: scale(1.14);
  }
  .mxac-root .mxac-sidebar-tabs-tab[aria-selected="false"]:hover .mxac-sidebar-tabs-chip {
    opacity: 1;
    transform: translate(0, -50%);
  }
}

.mxac-root .mxac-sidebar-tabs-panels {
  position: relative;
  flex: 0 1 540px;
  height: max(var(--mxac-sidebar-tabs-height), min(var(--mxac-sidebar-tabs-most), 17em));
  overflow: hidden;
  border-radius: calc(var(--mxac-sidebar-tabs-u) * 1.5);
  background: var(--mxac-sidebar-tabs-surface);
  box-shadow: 0 18px 44px -14px rgba(0, 10, 25, 0.5);
  color: var(--mxac-sidebar-tabs-text);
  font-size: clamp(11px, min(2.9cqw, 4.4cqh), 16px);
}
.mxac-root .mxac-sidebar-tabs-panel {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 1.5em 1.75em;
  overflow: hidden auto;
  overscroll-behavior: auto;
  outline: none;
  scrollbar-width: thin;
  visibility: hidden;
  transition: visibility 0s 0.2s;
}
.mxac-root .mxac-sidebar-tabs-panel[data-active="true"] {
  visibility: visible;
  transition: visibility 0s;
}
.mxac-root .mxac-sidebar-tabs-panel:focus-visible {
  box-shadow: inset 0 0 0 2px var(--mxac-sidebar-tabs-color);
  border-radius: inherit;
}
.mxac-root .mxac-sidebar-tabs-panel > * {
  flex: none;
  opacity: 0;
  transform: translateY(calc(var(--mxac-sidebar-tabs-from) * 1.8em));
  transition: opacity 0.16s, transform 0.2s ease-in;
}
.mxac-root .mxac-sidebar-tabs-panel[data-active="true"] > * {
  opacity: 1;
  transform: none;
  transition: opacity 0.4s 0.16s, transform 0.62s cubic-bezier(0.16, 1, 0.3, 1) 0.14s;
}
.mxac-root .mxac-sidebar-tabs-panel[data-active="true"] > :nth-child(2) {
  transition-delay: 0.2s;
}
.mxac-root .mxac-sidebar-tabs-panel[data-active="true"] > :nth-child(3) {
  transition-delay: 0.26s;
}
.mxac-root .mxac-sidebar-tabs-panel[data-active="true"] > :nth-child(4) {
  transition-delay: 0.32s;
}
.mxac-root .mxac-sidebar-tabs-label {
  color: var(--mxac-sidebar-tabs-color);
  font-size: max(11px, 0.85em);
  font-weight: 650;
  line-height: 1.2;
}
.mxac-root .mxac-sidebar-tabs-title {
  margin-top: 0.25em;
  font-size: 1.85em;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.12;
  text-wrap: balance;
}
.mxac-root .mxac-sidebar-tabs-text {
  margin-top: 0.6em;
  max-width: 34em;
  line-height: 1.45;
}
.mxac-root .mxac-sidebar-tabs-panel[data-active="true"] > .mxac-sidebar-tabs-text {
  opacity: 0.76;
}
.mxac-root .mxac-sidebar-tabs-content {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  justify-content: flex-end;
  padding-top: 1em;
}

@container (max-height: 210px) {
  .mxac-root .mxac-sidebar-tabs {
    --mxac-sidebar-tabs-step: 2.85;
    --mxac-sidebar-tabs-pad: 3;
    --mxac-sidebar-tabs-floor: 8.5px;
    --mxac-sidebar-tabs-most: 93cqh;
  }
  .mxac-root .mxac-sidebar-tabs-clip {
    border-radius: 1em;
  }
  .mxac-root .mxac-sidebar-tabs-panel {
    justify-content: safe center;
    padding: 0.9em 1.3em;
  }
  .mxac-root .mxac-sidebar-tabs-title {
    font-size: 1.5em;
  }
  .mxac-root .mxac-sidebar-tabs-content {
    display: none;
  }
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-sidebar-tabs {
    --mxac-sidebar-tabs-u: min(
      24px, 5.6cqw,
      max(var(--mxac-sidebar-tabs-floor), var(--mxac-sidebar-tabs-most) / var(--mxac-sidebar-tabs-units))
    );
  }
  .mxac-root .mxac-sidebar-tabs-panels {
    font-size: clamp(12px, 4.4cqw, 17px);
  }
  .mxac-root .mxac-sidebar-tabs-panel {
    padding: 1.4em 1.3em;
  }
}
${sidebarTabsDemoCss}`,
};
