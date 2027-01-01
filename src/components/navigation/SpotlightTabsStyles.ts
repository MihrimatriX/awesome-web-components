const swing = (name: string) => `
@keyframes mxac-spotlight-tabs-swing-${name} {
  0% { transform: rotate(0deg); animation-timing-function: cubic-bezier(0.3, 0, 0.5, 1); }
  28% { transform: rotate(calc(var(--mxac-spotlight-tabs-swing) * 1deg)); animation-timing-function: cubic-bezier(0.4, 0, 0.4, 1); }
  58% { transform: rotate(calc(var(--mxac-spotlight-tabs-swing) * -0.38deg)); animation-timing-function: cubic-bezier(0.4, 0, 0.4, 1); }
  80% { transform: rotate(calc(var(--mxac-spotlight-tabs-swing) * 0.13deg)); animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
  100% { transform: rotate(0deg); }
}`;

export const spotlightTabsStyles = {
  id: "spotlight-tabs",
  css: `
.mxac-root .mxac-spotlight-tabs {
  /* Tab width in em. Below the floor tabs would be too small to hit, so the bar scrolls instead. */
  --mxac-spotlight-tabs-size: 4.6;
  --mxac-spotlight-tabs-floor: 10.5px;
  --mxac-spotlight-tabs-tab: calc(var(--mxac-spotlight-tabs-size) * 1em);
  --mxac-spotlight-tabs-full: calc(var(--mxac-spotlight-tabs-count) * var(--mxac-spotlight-tabs-tab) + 0.8em);
  --mxac-spotlight-tabs-width: min(var(--mxac-spotlight-tabs-full), 91cqw);
  /* How far a bar with more tabs than fit moves left to keep the open one in the middle. */
  --mxac-spotlight-tabs-shift: clamp(
    0px,
    0.4em + (var(--mxac-spotlight-tabs-index) + 0.5) * var(--mxac-spotlight-tabs-tab) -
      var(--mxac-spotlight-tabs-width) / 2,
    var(--mxac-spotlight-tabs-full) - var(--mxac-spotlight-tabs-width)
  );
  --mxac-spotlight-tabs-ease: cubic-bezier(0.55, 0.05, 0.12, 1);
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(75% 85% at 50% 42%, rgba(120, 190, 225, 0.13), transparent 72%),
    radial-gradient(120% 100% at 50% 50%, transparent 45%, rgba(0, 0, 0, 0.5)),
    var(--mxac-spotlight-tabs-background);
  color: #fff;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: min(
    25px, 10cqh,
    max(
      var(--mxac-spotlight-tabs-floor),
      91cqw / (var(--mxac-spotlight-tabs-count) * var(--mxac-spotlight-tabs-size) + 0.8)
    )
  );
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-spotlight-tabs[data-labels="true"] {
  --mxac-spotlight-tabs-floor: 12.5px;
}

.mxac-root .mxac-spotlight-tabs-bar {
  position: relative;
  flex: none;
  width: var(--mxac-spotlight-tabs-width);
  height: 4.5em;
  border-radius: 1.15em;
  background: linear-gradient(rgba(190, 225, 245, 0.12), rgba(150, 200, 230, 0.05));
  box-shadow:
    inset 0 0 0 1px rgba(190, 225, 245, 0.1),
    inset 0 1px 0 rgba(220, 240, 255, 0.16),
    0 1.3em 2.2em -0.9em rgba(0, 0, 0, 0.75);
}
/* Cuts the tabs off at the sides of the bar only: the lamp and its glow reach out above and below. */
.mxac-root .mxac-spotlight-tabs-window {
  height: 100%;
  clip-path: inset(-5em 0);
}
.mxac-root .mxac-spotlight-tabs-row {
  position: relative;
  width: var(--mxac-spotlight-tabs-full);
  height: 100%;
  padding: 0 0.4em;
  transform: translateX(calc(var(--mxac-spotlight-tabs-shift) * -1));
  transition: transform 0.6s var(--mxac-spotlight-tabs-ease);
}
.mxac-root .mxac-spotlight-tabs-list {
  position: relative;
  display: flex;
  height: 100%;
}
.mxac-root .mxac-spotlight-tabs-tab,
.mxac-root .mxac-spotlight-tabs-copy {
  position: relative;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
  width: var(--mxac-spotlight-tabs-tab);
  height: 100%;
  padding-top: 0.5em;
}
.mxac-root .mxac-spotlight-tabs-tab {
  margin: 0;
  padding-right: 0;
  padding-bottom: 0;
  padding-left: 0;
  border: 0;
  border-radius: 0.9em;
  outline: none;
  background: none;
  box-shadow: none;
  color: #a9c3d1;
  font: inherit;
  line-height: 1;
  text-align: center;
  cursor: pointer;
  appearance: none;
  touch-action: manipulation;
}
.mxac-root .mxac-spotlight-tabs-icon {
  display: flex;
  opacity: 0.62;
  transition: opacity 0.25s;
}
.mxac-root .mxac-spotlight-tabs-tab svg,
.mxac-root .mxac-spotlight-tabs-copy svg {
  display: block;
  width: 1.55em;
  height: 1.55em;
}
.mxac-root .mxac-spotlight-tabs-name {
  max-width: calc(100% - 0.6em);
  overflow: hidden;
  font-size: max(11px, 0.56em);
  font-weight: 550;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-spotlight-tabs-tab .mxac-spotlight-tabs-name {
  opacity: 0.85;
}
@media (hover: hover) {
  .mxac-root .mxac-spotlight-tabs-tab:hover .mxac-spotlight-tabs-icon {
    opacity: 1;
  }
}
.mxac-root .mxac-spotlight-tabs-tab:focus-visible {
  outline: 2px solid var(--mxac-spotlight-tabs-color);
  outline-offset: -0.5em;
}

/* The light is one tab wide and glides as a whole; the lamp swings inside it. */
.mxac-root .mxac-spotlight-tabs-light {
  position: absolute;
  top: 0;
  left: 0.4em;
  width: var(--mxac-spotlight-tabs-tab);
  height: 100%;
  color: var(--mxac-spotlight-tabs-color);
  pointer-events: none;
  transform: translateX(calc(var(--mxac-spotlight-tabs-index) * 100%));
  transition: transform 0.6s var(--mxac-spotlight-tabs-ease);
}
.mxac-root .mxac-spotlight-tabs-beam-clip {
  position: absolute;
  inset: 0 -1.2em;
  overflow: hidden;
}
.mxac-root .mxac-spotlight-tabs-swing {
  position: absolute;
  inset: 0 1.2em;
  transform-origin: 50% 0;
}
.mxac-root .mxac-spotlight-tabs-swing[data-swing="a"] {
  animation: mxac-spotlight-tabs-swing-a 1.25s both;
}
.mxac-root .mxac-spotlight-tabs-swing[data-swing="b"] {
  animation: mxac-spotlight-tabs-swing-b 1.25s both;
}
${swing("a")}
${swing("b")}
.mxac-root .mxac-spotlight-tabs-cone {
  position: absolute;
  top: 0;
  left: 50%;
  width: 4.5em;
  height: 5em;
  margin-left: -2.25em;
  background: linear-gradient(currentColor, transparent 96%);
  clip-path: polygon(31% 0, 69% 0, 100% 100%, 0 100%);
  opacity: 0.3;
}
.mxac-root .mxac-spotlight-tabs-cone[data-core] {
  width: 3em;
  margin-left: -1.5em;
  clip-path: polygon(24% 0, 76% 0, 100% 100%, 0 100%);
  opacity: 0.34;
}
.mxac-root .mxac-spotlight-tabs-halo {
  position: absolute;
  top: 52%;
  left: 50%;
  width: 4.2em;
  height: 4.2em;
  margin: -2.1em 0 0 -2.1em;
  border-radius: 50%;
  background: radial-gradient(closest-side, currentColor, transparent);
  opacity: 0.26;
}
.mxac-root .mxac-spotlight-tabs-lamp {
  position: absolute;
  top: -0.09em;
  left: 50%;
  width: 1.9em;
  height: 0.24em;
  margin-left: -0.95em;
  border-radius: 0.06em 0.06em 0.2em 0.2em;
  background: currentColor;
  box-shadow:
    0 0 0.5em currentColor,
    0 0.2em 1.5em currentColor;
}
.mxac-root .mxac-spotlight-tabs-spill {
  position: absolute;
  top: 100%;
  left: 50%;
  width: 5em;
  height: 1.5em;
  margin-left: -2.5em;
  background: radial-gradient(50% 100% at 50% 0, currentColor, transparent);
  opacity: 0.2;
}

.mxac-root .mxac-spotlight-tabs-mote {
  position: absolute;
  top: 78%;
  border-radius: 50%;
  background: currentColor;
  opacity: 0;
  animation: mxac-spotlight-tabs-mote linear infinite;
}
@keyframes mxac-spotlight-tabs-mote {
  0% { opacity: 0; transform: translate(0, 0); }
  25% { opacity: 0.55; }
  70% { opacity: 0.4; }
  100% { opacity: 0; transform: translate(0.35em, -2.9em); }
}

/* Lit copies of the icons. They hold still while the light passes, so each one it crosses flares up. */
.mxac-root .mxac-spotlight-tabs-lens {
  position: absolute;
  inset: 0;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent 4%, #000 32%, #000 68%, transparent 96%);
  mask-image: linear-gradient(90deg, transparent 4%, #000 32%, #000 68%, transparent 96%);
}
.mxac-root .mxac-spotlight-tabs-lens-row {
  display: flex;
  width: calc(var(--mxac-spotlight-tabs-count) * 100%);
  height: 100%;
  /* In %, like the light itself: lengths would animate on a resize and pull the copies off their icons. */
  transform: translateX(calc(var(--mxac-spotlight-tabs-index) / var(--mxac-spotlight-tabs-count) * -100%));
  transition: transform 0.6s var(--mxac-spotlight-tabs-ease);
}

.mxac-root .mxac-spotlight-tabs-panels {
  position: relative;
  display: grid;
  flex: 0 1 auto;
  width: 100%;
  min-height: 0;
  margin-top: 1.7em;
  padding: 0 5cqw;
  font-size: clamp(11px, min(2.7cqw, 5cqh), 17px);
  text-align: center;
}
.mxac-root .mxac-spotlight-tabs-panel {
  grid-area: 1 / 1;
  min-height: 0;
  max-height: 100%;
  overflow: auto;
  scrollbar-width: none;
  outline: none;
  opacity: 0;
  visibility: hidden;
  transform: translateX(calc(var(--mxac-spotlight-tabs-from) * 2.2em));
  transition: opacity 0.18s, transform 0.22s ease-in, visibility 0s 0.22s;
}
.mxac-root .mxac-spotlight-tabs-panel[data-active="true"] {
  opacity: 1;
  visibility: visible;
  transform: none;
  transition: opacity 0.45s 0.18s, transform 0.65s cubic-bezier(0.16, 1, 0.3, 1) 0.16s, visibility 0s;
}
.mxac-root .mxac-spotlight-tabs-panel:focus-visible {
  border-radius: 0.5em;
  box-shadow: inset 0 0 0 2px var(--mxac-spotlight-tabs-color);
}
.mxac-root .mxac-spotlight-tabs-title {
  display: block;
  color: var(--mxac-spotlight-tabs-color);
  font-size: 1.7em;
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.mxac-root .mxac-spotlight-tabs-text {
  display: block;
  margin-top: 0.3em;
  color: #a9c3d1;
  line-height: 1.4;
}
@container (max-height: 210px) {
  .mxac-root .mxac-spotlight-tabs-panels {
    margin-top: 1em;
  }
  .mxac-root .mxac-spotlight-tabs-title {
    font-size: 1.35em;
  }
}
/* Phones: narrower tabs leave room for bigger icons. */
@container (max-width: 480px) {
  .mxac-root .mxac-spotlight-tabs {
    --mxac-spotlight-tabs-size: 3.9;
  }
}
@container (aspect-ratio < 1) {
  .mxac-root .mxac-spotlight-tabs-panels {
    margin-top: 2.2em;
    font-size: clamp(13px, 4.6cqw, 19px);
  }
}
`,
};
