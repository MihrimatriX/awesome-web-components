export const smileyToggleStyles = {
  id: "smiley-toggle",
  css: `
.mxac-root .mxac-smiley-toggle {
  --mxac-smiley-toggle-roll-ease: cubic-bezier(0.45, 0.05, 0.25, 1.12);
  position: relative;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.95em;
  overflow: hidden;
  isolation: isolate;
  background: var(--mxac-smiley-toggle-background);
  font-family: ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  font-size: clamp(8px, min(7.6cqw, 9.7cqh), 64px);
}
.mxac-root .mxac-smiley-toggle[data-caption="false"] {
  font-size: clamp(8px, min(7.6cqw, 12.2cqh), 72px);
}
/* The room takes the colour of the mood. */
.mxac-root .mxac-smiley-toggle::before,
.mxac-root .mxac-smiley-toggle::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  transition: opacity 620ms ease;
}
.mxac-root .mxac-smiley-toggle::before {
  background: radial-gradient(80% 90% at 35% 45%, transparent, var(--mxac-smiley-toggle-off));
  opacity: 0.3;
}
.mxac-root .mxac-smiley-toggle::after {
  background: radial-gradient(80% 90% at 65% 45%, transparent, var(--mxac-smiley-toggle-on));
  opacity: 0;
}
.mxac-root .mxac-smiley-toggle[data-on="true"]::before {
  opacity: 0;
}
.mxac-root .mxac-smiley-toggle[data-on="true"]::after {
  opacity: 0.36;
}
.mxac-root .mxac-smiley-toggle[data-disabled] .mxac-smiley-toggle-pill {
  opacity: 0.5;
}
.mxac-root .mxac-smiley-toggle-pill {
  position: relative;
  display: block;
  flex: none;
  width: 12em;
  height: 6.4em;
  border-radius: 3.2em;
  transition: transform 320ms cubic-bezier(0.2, 1.5, 0.4, 1);
}
.mxac-root .mxac-smiley-toggle-pill:active {
  transform: scale(0.975);
}
.mxac-root .mxac-smiley-toggle-input {
  position: absolute;
  inset: 0;
  z-index: 2;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: inherit;
  appearance: none;
  background: none;
  cursor: pointer;
  outline: 0 solid transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-smiley-toggle-input:disabled {
  cursor: not-allowed;
}
.mxac-root .mxac-smiley-toggle-input:focus-visible {
  outline: max(2px, 0.09em) solid var(--mxac-smiley-toggle-text);
  outline-offset: 0.16em;
}
/* Coloured light under the pill. */
.mxac-root .mxac-smiley-toggle-pill::before,
.mxac-root .mxac-smiley-toggle-pill::after {
  content: "";
  position: absolute;
  left: 4%;
  right: 4%;
  top: 62%;
  height: 74%;
  border-radius: 50%;
  transition: opacity 620ms ease;
}
.mxac-root .mxac-smiley-toggle-pill::before {
  background: radial-gradient(closest-side, var(--mxac-smiley-toggle-off), transparent);
  opacity: 0.6;
}
.mxac-root .mxac-smiley-toggle-pill::after {
  background: radial-gradient(closest-side, var(--mxac-smiley-toggle-on), transparent);
  opacity: 0;
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-pill::before {
  opacity: 0;
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-pill::after {
  opacity: 0.6;
}
.mxac-root .mxac-smiley-toggle-track {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: block;
  overflow: hidden;
  border-radius: inherit;
  background: var(--mxac-smiley-toggle-off);
}
/* The new mood spreads from under the face; fading red into green would pass through mud. */
.mxac-root .mxac-smiley-toggle-track::before {
  content: "";
  position: absolute;
  left: -6.3em;
  top: -6.3em;
  width: 19em;
  height: 19em;
  border-radius: 50%;
  background: var(--mxac-smiley-toggle-on);
  transform: scale(0);
  transition: transform 620ms cubic-bezier(0.5, 0, 0.25, 1);
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-track::before {
  transform: none;
}
.mxac-root .mxac-smiley-toggle-track::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgba(40, 0, 20, 0.2), transparent 45%, rgba(255, 255, 255, 0.2));
  box-shadow:
    inset 0 0.28em 0.5em rgba(50, 0, 20, 0.34),
    inset 0 0 0 0.05em rgba(50, 0, 20, 0.14),
    inset 0 -0.1em 0.12em rgba(255, 255, 255, 0.45);
}
.mxac-root .mxac-smiley-toggle-bokeh {
  position: absolute;
  inset: 0 -1em;
  display: block;
  transform: translateX(0.7em);
  transition: transform 700ms var(--mxac-smiley-toggle-roll-ease);
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-bokeh {
  transform: translateX(-0.7em);
}
.mxac-root .mxac-smiley-toggle-bokeh > span {
  position: absolute;
  display: block;
  border-radius: 50%;
  background: #fff;
}
.mxac-root .mxac-smiley-toggle-knob {
  position: absolute;
  left: 0.5em;
  top: 0.5em;
  z-index: 1;
  display: block;
  width: 5.4em;
  height: 5.4em;
  transition: transform 700ms var(--mxac-smiley-toggle-roll-ease);
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-knob {
  /* In percent, so resizing the box does not start the transition. */
  transform: translateX(103.7037%);
}
.mxac-root .mxac-smiley-toggle-squash {
  position: absolute;
  inset: 0;
  display: block;
  transform-origin: 50% 90%;
}
.mxac-root .mxac-smiley-toggle[data-turn="on"] .mxac-smiley-toggle-squash {
  animation: mxac-smiley-toggle-land-on 900ms ease-out;
}
.mxac-root .mxac-smiley-toggle[data-turn="off"] .mxac-smiley-toggle-squash {
  animation: mxac-smiley-toggle-land-off 900ms ease-out;
}
@keyframes mxac-smiley-toggle-land-on {
  0% { transform: none; }
  18% { transform: scale(1.05, 0.95); }
  58% { transform: scale(0.91, 1.05); }
  76% { transform: scale(1.04, 0.965); }
  100% { transform: none; }
}
@keyframes mxac-smiley-toggle-land-off {
  0% { transform: none; }
  18% { transform: scale(1.05, 0.95); }
  58% { transform: scale(0.93, 1.03); }
  78% { transform: scale(1.06, 0.93); }
  100% { transform: none; }
}
.mxac-root .mxac-smiley-toggle-ball,
.mxac-root .mxac-smiley-toggle-gloss {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: 50%;
}
.mxac-root .mxac-smiley-toggle-ball {
  background:
    radial-gradient(34% 20% at 36% 13%, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0)),
    radial-gradient(75% 75% at 42% 30%, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0) 60%),
    var(--mxac-smiley-toggle-face);
  box-shadow: 0 0.28em 0.5em rgba(60, 5, 20, 0.38), 0 0.06em 0.1em rgba(60, 5, 20, 0.35);
}
/* Light stays put while the face under it rolls. */
.mxac-root .mxac-smiley-toggle-gloss {
  background: radial-gradient(70% 70% at 50% 42%, transparent 62%, rgba(176, 56, 0, 0.42));
  box-shadow: inset 0 -0.16em 0.3em rgba(160, 50, 0, 0.3), inset 0 0.07em 0.1em rgba(255, 255, 255, 0.7);
}
.mxac-root .mxac-smiley-toggle-roll {
  position: absolute;
  inset: 0;
  display: block;
  transition: transform 700ms var(--mxac-smiley-toggle-roll-ease);
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-roll {
  transform: rotate(360deg);
}
.mxac-root .mxac-smiley-toggle-eye {
  position: absolute;
  top: 1.42em;
  display: block;
  width: 1.08em;
  height: 1.34em;
}
.mxac-root .mxac-smiley-toggle-eye[data-side="left"] {
  left: 1.38em;
  --mxac-smiley-toggle-side: 1;
}
.mxac-root .mxac-smiley-toggle-eye[data-side="right"] {
  right: 1.38em;
  --mxac-smiley-toggle-side: -1;
}
.mxac-root .mxac-smiley-toggle-blink {
  position: absolute;
  inset: 0;
  display: block;
  animation: mxac-smiley-toggle-blink 4.6s linear infinite;
}
/* A closed eye is a dark line, not a squashed white one. */
.mxac-root .mxac-smiley-toggle-blink::after,
.mxac-root .mxac-smiley-toggle-white::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: #4a2414;
  opacity: 0;
}
.mxac-root .mxac-smiley-toggle-blink::after {
  animation: mxac-smiley-toggle-shut 4.6s linear infinite;
}
.mxac-root .mxac-smiley-toggle[data-turn="on"] .mxac-smiley-toggle-white::after {
  animation: mxac-smiley-toggle-shut-on 1150ms linear;
}
.mxac-root .mxac-smiley-toggle[data-turn="off"] .mxac-smiley-toggle-white::after {
  animation: mxac-smiley-toggle-shut-off 900ms linear;
}
@keyframes mxac-smiley-toggle-shut {
  0%, 63.3%, 64.7%, 66.9%, 68.1%, 100% { opacity: 0; }
  63.8%, 64.2%, 67.3%, 67.7% { opacity: 1; }
}
@keyframes mxac-smiley-toggle-shut-on {
  0%, 7%, 41%, 72%, 78%, 100% { opacity: 0; }
  9%, 38.5%, 74%, 76% { opacity: 1; }
}
@keyframes mxac-smiley-toggle-shut-off {
  0%, 9%, 50%, 100% { opacity: 0; }
  12%, 46% { opacity: 1; }
}
@keyframes mxac-smiley-toggle-blink {
  0%, 62%, 66%, 69.5%, 100% { transform: none; }
  64%, 67.5% { transform: scaleY(0.11); }
}
.mxac-root .mxac-smiley-toggle[data-turn="on"] .mxac-smiley-toggle-white {
  animation: mxac-smiley-toggle-wink-on 1150ms ease-in-out;
}
.mxac-root .mxac-smiley-toggle[data-turn="off"] .mxac-smiley-toggle-white {
  animation: mxac-smiley-toggle-wink-off 900ms ease-in-out;
}
@keyframes mxac-smiley-toggle-wink-on {
  0%, 48%, 66%, 84%, 100% { transform: none; }
  10%, 38%, 75% { transform: scaleY(0.11); }
}
@keyframes mxac-smiley-toggle-wink-off {
  0%, 60%, 100% { transform: none; }
  14%, 44% { transform: scaleY(0.11); }
}
.mxac-root .mxac-smiley-toggle-white {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  border-radius: 50%;
  background: #fff;
  box-shadow: inset 0 0.06em 0.12em rgba(90, 30, 0, 0.35), 0 0 0 0.045em rgba(90, 30, 0, 0.28);
}
.mxac-root .mxac-smiley-toggle-glance {
  position: absolute;
  inset: 0;
  display: block;
  animation: mxac-smiley-toggle-glance 7.4s ease-in-out infinite;
}
.mxac-root [data-mxac-smiley-toggle-look] .mxac-smiley-toggle-glance {
  animation: none;
}
@keyframes mxac-smiley-toggle-glance {
  0%, 24% { transform: translate(0.1em, 0.05em); }
  28%, 46% { transform: translate(0.2em, 0.02em); }
  50%, 66% { transform: translate(-0.19em, 0.04em); }
  70%, 84% { transform: translate(0.02em, 0.16em); }
  90%, 100% { transform: translate(0.1em, 0.05em); }
}
.mxac-root .mxac-smiley-toggle-pupil {
  position: absolute;
  left: 50%;
  top: 50%;
  display: block;
  width: 0.62em;
  height: 0.68em;
  margin: -0.3em 0 0 -0.31em;
  border-radius: 50%;
  background: radial-gradient(circle at 34% 28%, #fff 0 15%, transparent 19%), #35190f;
  transform: translate(calc(var(--mxac-smiley-toggle-x, 0) * 0.22em), calc(var(--mxac-smiley-toggle-y, 0) * 0.3em));
  transition: transform 140ms ease-out;
}
/* A lid that hangs towards the nose is what makes the eye cross. */
.mxac-root .mxac-smiley-toggle-lid {
  position: absolute;
  left: -30%;
  right: -30%;
  bottom: 66%;
  height: 100%;
  display: block;
  background: linear-gradient(rgba(190, 80, 0, 0.16), rgba(190, 80, 0, 0.3)), var(--mxac-smiley-toggle-face);
  transform: rotate(calc(var(--mxac-smiley-toggle-side) * 17deg));
  transition: transform 380ms cubic-bezier(0.3, 1.3, 0.5, 1) 120ms;
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-lid {
  transform: translateY(-0.95em);
  transition-delay: 360ms;
}
.mxac-root .mxac-smiley-toggle-brow {
  position: absolute;
  left: -0.12em;
  right: -0.12em;
  top: -0.14em;
  height: 0.27em;
  display: block;
  border-radius: 1em;
  background: #4a2414;
  transform: rotate(calc(var(--mxac-smiley-toggle-side) * 19deg));
  transition: transform 420ms cubic-bezier(0.3, 1.6, 0.5, 1) 100ms;
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-brow {
  transform: translateY(-0.42em) rotate(calc(var(--mxac-smiley-toggle-side) * -13deg)) scaleX(0.9);
  transition-delay: 400ms;
}
.mxac-root .mxac-smiley-toggle-cheek {
  position: absolute;
  top: 2.75em;
  display: block;
  width: 1.15em;
  height: 0.8em;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255, 70, 70, 0.75), transparent);
  opacity: 0;
  transition: opacity 400ms ease;
}
.mxac-root .mxac-smiley-toggle-cheek[data-side="left"] {
  left: 0.42em;
}
.mxac-root .mxac-smiley-toggle-cheek[data-side="right"] {
  right: 0.42em;
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-cheek {
  opacity: 1;
  transition-delay: 420ms;
}
.mxac-root .mxac-smiley-toggle-mouth {
  position: absolute;
  left: 1.38em;
  top: 2.92em;
  display: block;
  width: 2.64em;
  height: 1.584em;
  overflow: visible;
}
/* The frown flattens into a line before the grin opens, and the other way round. */
.mxac-root .mxac-smiley-toggle-frown {
  fill: none;
  stroke: #4a2414;
  stroke-width: 5.4;
  stroke-linecap: round;
  transform: none;
  transform-origin: 30px 18px;
  transition: transform 300ms cubic-bezier(0.3, 1.5, 0.5, 1) 300ms, opacity 60ms linear 290ms;
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-frown {
  opacity: 0;
  transform: scaleY(0.45);
  transition: transform 260ms ease-in, opacity 60ms linear 230ms;
}
.mxac-root .mxac-smiley-toggle-grin {
  transform: scale(0.75, 0);
  transform-origin: 30px 8px;
  transition: transform 220ms ease-in;
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-grin {
  transform: none;
  transition: transform 460ms cubic-bezier(0.3, 1.7, 0.45, 1) 250ms;
}
.mxac-root .mxac-smiley-toggle-caption {
  position: relative;
  display: grid;
  flex: none;
  max-width: 94cqw;
  overflow: hidden;
  color: var(--mxac-smiley-toggle-text);
  font-size: max(12px, 0.92em);
  font-weight: 750;
  line-height: 1.35;
  text-align: center;
}
.mxac-root .mxac-smiley-toggle-caption > span {
  grid-area: 1 / 1;
  display: block;
  overflow: hidden;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: transform 460ms cubic-bezier(0.3, 1.2, 0.4, 1), opacity 260ms ease;
}
.mxac-root .mxac-smiley-toggle[data-on="false"] .mxac-smiley-toggle-caption > span[data-for="on"] {
  opacity: 0;
  transform: translateY(100%);
}
.mxac-root .mxac-smiley-toggle[data-on="true"] .mxac-smiley-toggle-caption > span[data-for="off"] {
  opacity: 0;
  transform: translateY(-100%);
}
`,
};
