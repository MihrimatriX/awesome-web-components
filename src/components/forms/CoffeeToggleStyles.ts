export const coffeeToggleStyles = {
  id: "coffee-toggle",
  css: `
.mxac-root .mxac-coffee-toggle {
  --mxac-coffee-toggle-ease: cubic-bezier(0.5, 0, 0.2, 1.06);
  position: relative;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75em;
  overflow: hidden;
  isolation: isolate;
  background: var(--mxac-coffee-toggle-background);
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif;
  font-size: clamp(8px, min(7.3cqw, 9.9cqh), 64px);
}
.mxac-root .mxac-coffee-toggle[data-caption="false"] {
  font-size: clamp(8px, min(7.3cqw, 11.6cqh), 72px);
}
.mxac-root .mxac-coffee-toggle[data-disabled] .mxac-coffee-toggle-pill {
  opacity: 0.55;
}
.mxac-root .mxac-coffee-toggle-pill {
  position: relative;
  display: block;
  flex: none;
  width: 12.4em;
  height: 6.8em;
  border-radius: 3.4em;
}
.mxac-root .mxac-coffee-toggle-input {
  position: absolute;
  inset: 0;
  z-index: 3;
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
.mxac-root .mxac-coffee-toggle-input:disabled {
  cursor: not-allowed;
}
.mxac-root .mxac-coffee-toggle-input:focus-visible {
  outline: max(2px, 0.09em) solid var(--mxac-coffee-toggle-text);
  outline-offset: 0.18em;
}
/* An enamel tray with a raised rim. */
.mxac-root .mxac-coffee-toggle-tray {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  background: var(--mxac-coffee-toggle-off);
  box-shadow:
    0 0.12em 0.16em rgba(66, 30, 8, 0.45),
    0 0.55em 0.8em rgba(66, 30, 8, 0.32),
    0 1.1em 1.6em rgba(66, 30, 8, 0.22);
}
.mxac-root .mxac-coffee-toggle-tray::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--mxac-coffee-toggle-on);
  opacity: 0;
  transition: opacity 520ms ease 80ms;
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-tray::before {
  opacity: 1;
}
.mxac-root .mxac-coffee-toggle-tray::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(168deg, rgba(40, 14, 0, 0.3), rgba(40, 14, 0, 0.05) 40%, rgba(255, 236, 210, 0.16));
  box-shadow:
    inset 0 0 0 0.1em rgba(255, 240, 220, 0.3),
    inset 0 0 0 0.16em rgba(50, 20, 4, 0.2),
    inset 0.1em 0.4em 0.6em rgba(40, 14, 0, 0.5),
    inset 0 -0.1em 0.2em rgba(255, 240, 220, 0.3);
}
/* Where the full cup stood. */
.mxac-root .mxac-coffee-toggle-stain {
  position: absolute;
  right: 1.45em;
  top: 1.55em;
  z-index: 1;
  display: block;
  width: 3.6em;
  height: 3.6em;
  border-radius: 50%;
  background:
    radial-gradient(0.16em 0.16em at 9% 90%, rgba(74, 36, 14, 0.75) 60%, transparent),
    radial-gradient(0.1em 0.1em at 1% 77%, rgba(74, 36, 14, 0.7) 60%, transparent),
    radial-gradient(closest-side, transparent 78%, rgba(74, 36, 14, 0.3) 81%, rgba(74, 36, 14, 0.12) 88%, rgba(74, 36, 14, 0.62) 94%, transparent 97%);
  -webkit-mask: conic-gradient(from 20deg, #000 0 58%, rgba(0, 0, 0, 0.35) 70%, #000 82%, rgba(0, 0, 0, 0.5) 92%, #000);
  mask: conic-gradient(from 20deg, #000 0 58%, rgba(0, 0, 0, 0.35) 70%, #000 82%, rgba(0, 0, 0, 0.5) 92%, #000);
  transition: opacity 320ms ease 260ms;
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-stain {
  opacity: 0;
  transition-delay: 0ms;
}
.mxac-root .mxac-coffee-toggle-bean {
  position: absolute;
  z-index: 1;
  display: block;
  width: 0.98em;
  height: 1.37em;
  overflow: visible;
  opacity: 0;
  filter: drop-shadow(0.05em 0.12em 0.08em rgba(40, 10, 0, 0.55));
  transform: rotate(calc(var(--mxac-coffee-toggle-angle) - 80deg)) scale(0.2);
  transition: transform 260ms ease-in, opacity 180ms ease-in 60ms;
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-bean {
  opacity: 1;
  transform: rotate(var(--mxac-coffee-toggle-angle)) scale(var(--mxac-coffee-toggle-scale));
  transition: transform 560ms cubic-bezier(0.25, 1.6, 0.45, 1), opacity 160ms ease-out;
  transition-delay: calc(330ms + var(--mxac-coffee-toggle-order) * 80ms);
}
.mxac-root .mxac-coffee-toggle-knob {
  position: absolute;
  left: 0.4em;
  top: 0.4em;
  z-index: 2;
  display: block;
  width: 6em;
  height: 6em;
  transition: transform 760ms var(--mxac-coffee-toggle-ease);
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-knob {
  /* In percent, so resizing the box does not start the transition. */
  transform: translateX(93.3333%);
}
.mxac-root .mxac-coffee-toggle-saucer {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, transparent 88.5%, rgba(150, 74, 32, 0.55) 90% 92%, transparent 93.5%),
    radial-gradient(closest-side, rgba(90, 50, 24, 0.24) 66%, rgba(255, 255, 255, 0.28) 74%, transparent 84%),
    linear-gradient(140deg, rgba(255, 255, 255, 0.28), rgba(120, 76, 42, 0.3)),
    var(--mxac-coffee-toggle-cup);
  box-shadow:
    0 0.12em 0.16em rgba(46, 16, 0, 0.45),
    0.1em 0.38em 0.6em rgba(46, 16, 0, 0.5),
    inset 0.04em 0.06em 0.08em rgba(255, 255, 255, 0.95),
    inset -0.05em -0.08em 0.14em rgba(110, 64, 30, 0.45);
}
/* The handle and the spoon swing round while the cup slides; the light does not. */
.mxac-root .mxac-coffee-toggle-spin {
  position: absolute;
  inset: 0;
  display: block;
  transform: rotate(-38deg);
  transition: transform 820ms cubic-bezier(0.45, 0, 0.2, 1.2);
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-spin {
  transform: rotate(218deg);
}
.mxac-root .mxac-coffee-toggle-handle {
  position: absolute;
  left: 4.55em;
  top: 2.32em;
  display: block;
  box-sizing: border-box;
  width: 1.32em;
  height: 1.36em;
  border: 0.3em solid var(--mxac-coffee-toggle-cup);
  border-left-width: 0;
  border-radius: 0.2em 0.62em 0.62em 0.2em;
  box-shadow: 0 0 0 0.03em rgba(120, 74, 38, 0.4), inset 0 0 0 0.03em rgba(120, 74, 38, 0.4), 0 0 0.22em rgba(50, 20, 0, 0.4), inset 0 0 0.16em rgba(50, 20, 0, 0.4);
}
.mxac-root .mxac-coffee-toggle-spoon {
  position: absolute;
  left: 2.2em;
  top: 5.22em;
  display: block;
  width: 2.25em;
  height: 0.16em;
  border-radius: 0.1em;
  background: linear-gradient(180deg, #fff, #a9a096 60%, #6f665d);
  box-shadow: 0 0.06em 0.08em rgba(50, 20, 0, 0.5);
  transform: rotate(-3deg);
}
.mxac-root .mxac-coffee-toggle-spoon::before {
  content: "";
  position: absolute;
  right: 92%;
  top: 50%;
  width: 0.92em;
  height: 0.52em;
  border-radius: 55% 45% 45% 55% / 50%;
  background: radial-gradient(60% 60% at 42% 62%, #8d837a, #cfc8c0 62%, #f7f4f0);
  box-shadow: 0 0.06em 0.09em rgba(50, 20, 0, 0.5), inset 0 0 0 0.025em rgba(90, 70, 50, 0.45);
  transform: translateY(-50%);
}
.mxac-root .mxac-coffee-toggle-cup {
  position: absolute;
  inset: 0.92em;
  display: block;
  border-radius: 50%;
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.3), rgba(128, 82, 46, 0.22)), var(--mxac-coffee-toggle-cup);
  box-shadow:
    0.1em 0.16em 0.14em rgba(58, 24, 4, 0.35),
    0.26em 0.42em 0.5em rgba(58, 24, 4, 0.42),
    inset 0.03em 0.05em 0.05em #fff,
    inset -0.03em -0.05em 0.07em rgba(110, 64, 30, 0.5);
}
.mxac-root .mxac-coffee-toggle-bowl {
  position: absolute;
  inset: 0.24em;
  display: block;
  overflow: hidden;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, transparent 50%, rgba(116, 62, 26, 0.34) 53%, rgba(116, 62, 26, 0.05) 60%, transparent 62%),
    radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.22) 30%, transparent 42%),
    linear-gradient(140deg, rgba(104, 66, 36, 0.6), rgba(104, 66, 36, 0.16) 52%, rgba(255, 255, 255, 0.35)),
    var(--mxac-coffee-toggle-cup);
}
/* Shade of the rim; above the coffee, so the liquid sits inside the cup. */
.mxac-root .mxac-coffee-toggle-bowl::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0.14em 0.2em 0.28em rgba(40, 14, 0, 0.5),
    inset 0 0 0.06em 0.02em rgba(50, 20, 4, 0.5);
}
.mxac-root .mxac-coffee-toggle-slosh {
  position: absolute;
  inset: 0;
  display: block;
}
.mxac-root .mxac-coffee-toggle[data-turn="on"] .mxac-coffee-toggle-slosh {
  animation: mxac-coffee-toggle-slosh-on 1500ms ease-in-out;
}
.mxac-root .mxac-coffee-toggle[data-turn="off"] .mxac-coffee-toggle-slosh {
  animation: mxac-coffee-toggle-slosh-off 700ms ease-in-out;
}
@keyframes mxac-coffee-toggle-slosh-on {
  0%, 100% { transform: none; }
  22% { transform: translateX(-0.2em); }
  50% { transform: translateX(0.17em); }
  68% { transform: translateX(-0.08em); }
  84% { transform: translateX(0.03em); }
}
@keyframes mxac-coffee-toggle-slosh-off {
  0%, 100% { transform: none; }
  35% { transform: translateX(0.2em); }
}
.mxac-root .mxac-coffee-toggle-coffee {
  position: absolute;
  inset: 0.05em;
  display: block;
  overflow: hidden;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 50%, #7a421f, #4b2310 55%, #2b1107);
  box-shadow: 0 0 0 0.05em rgba(60, 26, 8, 0.55);
  opacity: 0;
  transform: scale(0.5);
  transition: transform 420ms cubic-bezier(0.5, 0, 0.8, 0.6), opacity 160ms linear 270ms;
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-coffee {
  opacity: 1;
  transform: none;
  transition: transform 900ms cubic-bezier(0.2, 0.8, 0.3, 1) 260ms, opacity 180ms linear 240ms;
}
.mxac-root .mxac-coffee-toggle-coffee svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  animation: mxac-coffee-toggle-swirl 11s linear infinite;
}
@keyframes mxac-coffee-toggle-swirl {
  to { transform: rotate(-360deg); }
}
/* The window over the table, mirrored in the coffee. */
.mxac-root .mxac-coffee-toggle-coffee::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(30% 16% at 66% 80%, rgba(255, 246, 230, 0.42), transparent), radial-gradient(70% 70% at 50% 50%, transparent 55%, rgba(30, 10, 0, 0.35));
}
.mxac-root .mxac-coffee-toggle-steam {
  position: absolute;
  left: 50%;
  top: 0.1em;
  display: block;
  width: 0;
  height: 3.6em;
  opacity: 0;
  transition: opacity 300ms ease;
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-steam {
  opacity: 1;
  transition: opacity 900ms ease 620ms;
}
.mxac-root .mxac-coffee-toggle-wisp {
  position: absolute;
  top: 0;
  display: block;
  width: 1.5em;
  height: 3.5em;
  margin-left: -0.75em;
  transform-origin: 50% 100%;
  animation: mxac-coffee-toggle-steam 4.6s linear infinite;
}
.mxac-root .mxac-coffee-toggle-wisp svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  filter: blur(0.15em);
}
@keyframes mxac-coffee-toggle-steam {
  0% { opacity: 0; transform: translateY(1.3em) scale(0.6, 0.35); }
  22% { opacity: 0.9; }
  60% { opacity: 0.6; transform: translate(0.1em, -0.1em) scale(1, 0.9); }
  100% { opacity: 0; transform: translate(-0.16em, -1.9em) scale(1.6, 1.15) skewX(-8deg); }
}
.mxac-root .mxac-coffee-toggle-caption {
  position: relative;
  display: grid;
  flex: none;
  max-width: 94cqw;
  overflow: hidden;
  color: var(--mxac-coffee-toggle-text);
  font-size: max(12px, 0.94em);
  font-weight: 700;
  font-style: italic;
  line-height: 1.35;
  text-align: center;
}
.mxac-root .mxac-coffee-toggle-caption > span {
  grid-area: 1 / 1;
  display: block;
  overflow: hidden;
  padding: 0 0.1em;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: transform 420ms cubic-bezier(0.3, 1.1, 0.4, 1) 150ms, opacity 260ms ease 150ms;
}
.mxac-root .mxac-coffee-toggle[data-on="false"] .mxac-coffee-toggle-caption > span[data-for="on"] {
  opacity: 0;
  transform: translateX(-0.9em);
  transition-duration: 150ms;
  transition-delay: 0ms;
}
.mxac-root .mxac-coffee-toggle[data-on="true"] .mxac-coffee-toggle-caption > span[data-for="off"] {
  opacity: 0;
  transform: translateX(0.9em);
  transition-duration: 150ms;
  transition-delay: 0ms;
}
`,
};
