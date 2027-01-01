const P = "mxac-catch-me";
const FONT = `ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif`;
const JELLY = "50% 50% 46% 46% / 62% 62% 42% 42%";

export const catchMeStyles = {
  id: "catch-me",
  css: `
.mxac-root .${P} {
  /* The height of the body; everything about it is a share of this. */
  --${P}-unit: min(26cqw, 36cqh, 230px);
  --${P}-ink: color-mix(in oklab, var(--${P}-background), #141008 86%);
  --${P}-deep: color-mix(in oklab, var(--${P}-color), #10002e 42%);
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(circle, color-mix(in srgb, var(--${P}-ink), transparent 88%) 9%, transparent 10.5%) 50% 50% / 4.4cqmin 4.4cqmin,
    radial-gradient(75% 95% at 50% 50%, rgba(255, 255, 255, 0.42), transparent 72%),
    var(--${P}-background);
  color: var(--${P}-ink);
  font-family: ${FONT};
  font-size: clamp(11px, min(2.5cqw, 4.4cqh), 20px);
  line-height: 1.2;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

@supports (color: oklch(from red l c h)) {
  .mxac-root .${P} {
    --${P}-ink: oklch(from var(--${P}-background) clamp(0.22, (0.6 - l) * 100, 0.98) min(c, 0.06) h);
  }
}

/* The number of dodges is the wallpaper. */
.mxac-root .${P}-count {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: color-mix(in oklab, var(--${P}-background), var(--${P}-ink) 15%);
}

.mxac-root .${P}-number {
  display: block;
  font-size: min(112cqh, 74cqw);
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.06em;
  line-height: 0.8;
  animation: ${P}-number 480ms cubic-bezier(0.2, 1.5, 0.4, 1);
}

@keyframes ${P}-number { from { transform: translateY(9%) scale(0.86) rotate(-4deg); } }

.mxac-root .${P}-hud {
  position: absolute;
  right: 1.2em;
  bottom: 0.9em;
  left: 1.2em;
  display: flex;
  justify-content: space-between;
  font-size: 1.25em;
  font-weight: 800;
}

.mxac-root .${P}-hud b {
  display: inline-block;
  min-width: 1.7em;
  margin-left: 0.25em;
  padding: 0.1em 0.5em;
  border-radius: 99em;
  background: var(--${P}-ink);
  color: var(--${P}-background);
  font: inherit;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

/* These four hang on the middle of the box; the script moves them in pixels from there. */
.mxac-root .${P}-body {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 50%;
  width: calc(var(--${P}-unit) * 1.38);
  height: var(--${P}-unit);
  margin: calc(var(--${P}-unit) * -0.5) 0 0 calc(var(--${P}-unit) * -0.69);
}

.mxac-root .${P}-shadow {
  position: absolute;
  right: 6%;
  bottom: -9%;
  left: 6%;
  height: 20%;
  border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--${P}-ink), transparent 52%), transparent);
}

.mxac-root .${P}-button {
  position: absolute;
  inset: 0;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: ${JELLY};
  background: none;
  box-shadow: none;
  color: #fff;
  cursor: pointer;
  font: inherit;
  appearance: none;
  outline: none;
  touch-action: manipulation;
}

.mxac-root .${P}-button:focus-visible {
  outline: max(3px, calc(var(--${P}-unit) * 0.03)) solid var(--${P}-ink);
  outline-offset: calc(var(--${P}-unit) * 0.07);
}

.mxac-root .${P}-skin {
  position: absolute;
  inset: 0;
  display: block;
  will-change: transform;
}

/* Two stubby feet that run while it moves. */
.mxac-root .${P} :is(.${P}-skin)::before,
.mxac-root .${P} :is(.${P}-skin)::after {
  position: absolute;
  bottom: -5%;
  left: 21%;
  width: 24%;
  height: 17%;
  border-radius: 50% 50% 42% 42%;
  background: linear-gradient(var(--${P}-deep) 30%, color-mix(in oklab, var(--${P}-deep), #000 24%));
  content: "";
}

.mxac-root .${P} :is(.${P}-skin)::after { right: 21%; left: auto; }

.mxac-root .${P} .${P}-skin[data-fast]::before,
.mxac-root .${P} .${P}-skin[data-fast]::after { animation: ${P}-run 200ms linear infinite; }

.mxac-root .${P} .${P}-skin[data-fast]::after { animation-delay: -100ms; }

@keyframes ${P}-run {
  0%, 100% { transform: translate(-22%, 0) rotate(8deg); }
  50% { transform: translate(22%, -46%) rotate(-14deg); }
}

.mxac-root .${P}-jelly {
  position: absolute;
  z-index: 1;
  inset: 0;
  display: block;
  border-radius: ${JELLY};
  background:
    radial-gradient(38% 20% at 30% 11%, rgba(255, 255, 255, 0.75), transparent 75%),
    radial-gradient(90% 90% at 42% 22%, color-mix(in oklab, var(--${P}-color), #fff 32%), transparent 66%),
    linear-gradient(var(--${P}-color) 48%, color-mix(in oklab, var(--${P}-color), #10002e 30%));
  box-shadow:
    inset 0 calc(var(--${P}-unit) * -0.06) calc(var(--${P}-unit) * 0.1) color-mix(in srgb, #ff9df0, transparent 62%),
    inset 0 0 0 calc(var(--${P}-unit) * 0.012) rgba(255, 255, 255, 0.16);
  transform-origin: 50% 100%;
  animation: ${P}-breathe 2.2s ease-in-out infinite alternate;
}

@keyframes ${P}-breathe {
  from { transform: scale(1.015, 0.985); }
  to { transform: scale(0.985, 1.03); }
}

.mxac-root .${P}[data-mood="exhausted"] .${P}-jelly { animation: ${P}-pant 440ms ease-in-out infinite alternate; }

@keyframes ${P}-pant {
  from { transform: scale(1.075, 0.86); }
  to { transform: scale(1.01, 0.96); }
}

.mxac-root .${P}[data-mood="caught"] .${P}-jelly { animation: ${P}-joy 520ms cubic-bezier(0.3, 0.6, 0.5, 1) infinite; }

@keyframes ${P}-joy {
  0%, 100% { transform: scale(1.1, 0.88); }
  45% { transform: translateY(-20%) scale(0.95, 1.08) rotate(4deg); }
}

.mxac-root .${P}[data-mood="caught"] .${P}-skin::before,
.mxac-root .${P}[data-mood="caught"] .${P}-skin::after { animation: ${P}-feet 520ms cubic-bezier(0.3, 0.6, 0.5, 1) infinite; }

@keyframes ${P}-feet { 45% { transform: translateY(-105%); } }

.mxac-root .${P}-face {
  position: absolute;
  top: 13%;
  left: 15%;
  display: block;
  width: 70%;
  height: 50%;
  overflow: visible;
}

.mxac-root .${P}-pupil {
  transform: translate(calc(var(--${P}-look-x, 0.5) * 6px), calc(var(--${P}-look-y, 0.55) * 7px));
}

.mxac-root .${P}-lid {
  fill: color-mix(in oklab, var(--${P}-color), #fff 14%);
  transform: translateY(-24px);
  transition: transform 260ms;
}

.mxac-root .${P}[data-mood="tired"] .${P}-lid { transform: translateY(-5px); }
.mxac-root .${P}[data-mood="exhausted"] .${P}-lid { transform: translateY(1px); }
.mxac-root .${P}-cheeks { opacity: 0.55; transition: opacity 300ms; }
.mxac-root .${P}:is([data-mood="exhausted"], [data-mood="caught"]) .${P}-cheeks { opacity: 1; }

.mxac-root .${P} :is(.${P}-happy, .${P}-mouth, .${P}-sweat) { opacity: 0; }
.mxac-root .${P}[data-mood="caught"] .${P}-eyes { opacity: 0; }
.mxac-root .${P}[data-mood="caught"] .${P}-happy { opacity: 1; }

.mxac-root .${P}[data-mood="cheeky"] .${P}-skin:not([data-fast]) [data-mouth="cheeky"],
.mxac-root .${P}[data-mood="caught"] [data-mouth="caught"],
.mxac-root .${P}[data-mood="exhausted"] [data-mouth="tired"],
.mxac-root .${P}[data-mood="tired"] .${P}-skin:not([data-fast]) [data-mouth="tired"],
.mxac-root .${P}:is([data-mood="cheeky"], [data-mood="tired"]) .${P}-skin[data-fast] [data-mouth="fast"] {
  opacity: 1;
}

.mxac-root .${P}:is([data-mood="tired"], [data-mood="exhausted"]) .${P}-sweat { opacity: 1; }

.mxac-root .${P}-text {
  position: absolute;
  right: 4%;
  bottom: 12%;
  left: 4%;
  display: block;
  font-size: min(var(--${P}-unit) * 0.235, var(--${P}-unit) * 2.15 / var(--${P}-letters));
  font-weight: 900;
  letter-spacing: -0.02em;
  line-height: 1;
  text-align: center;
  text-shadow: 0 0.07em 0 var(--${P}-deep);
  white-space: nowrap;
}

.mxac-root .${P}-bubble {
  position: absolute;
  z-index: 3;
  top: 50%;
  left: 50%;
  width: max-content;
  max-width: calc(100% - 12px);
  height: 2.4em;
  margin-top: -1.2em;
  font-size: max(12px, calc(var(--${P}-unit) * 0.155));
  pointer-events: none;
  /* Until the script has measured: right above the body. */
  transform: translate(0, calc(var(--${P}-unit) * -0.83));
  translate: -50% 0;
}

.mxac-root .${P}-phrase {
  position: relative;
  display: flex;
  height: 100%;
  align-items: center;
  padding: 0 1em;
  border-radius: 1.2em;
  background: #fff;
  box-shadow: 0 0.25em 0.9em color-mix(in srgb, var(--${P}-ink), transparent 74%);
  color: #1c0f38;
  font-weight: 800;
  white-space: nowrap;
  animation: ${P}-say 380ms cubic-bezier(0.2, 1.7, 0.4, 1);
}

@keyframes ${P}-say { from { transform: scale(0.72) rotate(-6deg); } }

/* Held still, entrances would freeze on their first frame. */
.mxac-root[data-mxac-stopped="true"] :is(.${P}-phrase, .${P}-number) { animation: none; }

.mxac-root .${P}-phrase::after {
  position: absolute;
  bottom: -0.3em;
  left: calc(50% + var(--${P}-tail, 0px));
  width: 0.9em;
  height: 0.9em;
  margin-left: -0.45em;
  border-radius: 0 0 0.25em 0;
  background: #fff;
  content: "";
  transform: rotate(45deg);
}

.mxac-root .${P}-bubble[data-below] .${P}-phrase::after {
  top: -0.3em;
  bottom: auto;
  border-radius: 0.25em 0 0 0;
}

.mxac-root .${P}-cursor {
  position: absolute;
  z-index: 4;
  top: 50%;
  left: 50%;
  width: clamp(24px, calc(var(--${P}-unit) * 0.34), 48px);
  height: clamp(24px, calc(var(--${P}-unit) * 0.34), 48px);
  filter: drop-shadow(0 3px 4px rgba(20, 16, 8, 0.34));
  pointer-events: none;
  transform: translate(min(var(--${P}-unit) * 1.75, 40cqw), min(var(--${P}-unit) * 0.68, 30cqh));
}

.mxac-root .${P}-cursor svg { display: block; transform-origin: 16% 10%; }
.mxac-root .${P}[data-mood="caught"] .${P}-cursor svg { animation: ${P}-press 360ms ease-out; }

@keyframes ${P}-press { 35% { transform: scale(0.72); } }

.mxac-root .${P}-dust {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 50%;
  pointer-events: none;
}

.mxac-root .${P}-dust span {
  position: absolute;
  top: calc(var(--${P}-unit) * 0.2);
  left: calc(var(--${P}-unit) * -0.6);
  display: block;
  width: calc(var(--${P}-unit) * 0.36);
  height: calc(var(--${P}-unit) * 0.36);
  border-radius: 50%;
  background: #fff;
  opacity: 0;
  animation: ${P}-dust 620ms cubic-bezier(0.15, 0.7, 0.4, 1);
}

.mxac-root .${P}-dust span:nth-child(2) { left: calc(var(--${P}-unit) * -0.18); animation-duration: 740ms; }
.mxac-root .${P}-dust span:nth-child(3) { left: calc(var(--${P}-unit) * 0.24); animation-duration: 540ms; }

@keyframes ${P}-dust {
  from { opacity: 0.95; transform: scale(0.5); }
  to { opacity: 0; transform: translateY(-50%) scale(1.5); }
}

.mxac-root .${P}-confetti { position: absolute; top: 50%; left: 50%; }

.mxac-root .${P}-confetti span {
  position: absolute;
  display: block;
  width: calc(var(--${P}-unit) * 0.1);
  height: calc(var(--${P}-unit) * 0.15);
  border-radius: 2px;
  background: var(--${P}-color);
  opacity: 0;
  animation: ${P}-confetti 1.1s cubic-bezier(0.1, 0.75, 0.35, 1);
}

.mxac-root .${P}-confetti span:nth-child(4n + 1) { background: #ff4f8b; }
.mxac-root .${P}-confetti span:nth-child(4n + 2) { background: #fff; }
.mxac-root .${P}-confetti span:nth-child(4n + 3) { background: #ff9f1c; border-radius: 50%; }

@keyframes ${P}-confetti {
  0% { opacity: 1; transform: translate(0, 0) scale(0.4); }
  65% { opacity: 1; }
  100% {
    opacity: 0;
    transform: translate(calc(var(--${P}-to-x) * var(--${P}-unit)), calc(var(--${P}-to-y) * var(--${P}-unit) + var(--${P}-unit) * 0.3)) rotate(var(--${P}-turn));
  }
}

.mxac-root .${P}-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@container (max-height: 230px), (max-width: 340px) {
  .mxac-root .${P} .${P}-hud { font-size: 1.1em; }
}
`,
};
