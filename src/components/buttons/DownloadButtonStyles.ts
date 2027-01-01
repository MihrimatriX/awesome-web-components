export const styles = {
  id: "download-button",
  css: `
.mxac-root .mxac-download-button {
  --mxac-download-button-size: min(61cqh, 37cqw);
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  /* Keeps the words clear of the outer ring. */
  gap: calc(var(--mxac-download-button-size) * 0.2);
  overflow: hidden;
  background: var(--mxac-download-button-background);
  color: var(--mxac-download-button-ink);
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  line-height: 1.1;
}
.mxac-root .mxac-download-button[data-caption="off"] {
  --mxac-download-button-size: min(68cqh, 68cqw);
}
.mxac-root .mxac-download-button-dial {
  position: relative;
  display: block;
  flex: none;
  width: var(--mxac-download-button-size);
  height: var(--mxac-download-button-size);
  /* One em is a tenth of the disc. */
  font-size: calc(var(--mxac-download-button-size) / 10);
}
/* Two soft rings on the stage that open up with the state. */
.mxac-root .mxac-download-button-halo {
  position: absolute;
  inset: -0.75em;
  display: block;
  border-radius: 50%;
  background: var(--mxac-download-button-ink);
  opacity: 0.07;
  transform: scale(0.94);
  transition: transform 700ms cubic-bezier(0.2, 1.5, 0.4, 1);
  pointer-events: none;
}
.mxac-root .mxac-download-button-halo + .mxac-download-button-halo {
  inset: -1.65em;
  transition-delay: 60ms;
}
.mxac-root .mxac-download-button:is([data-state="busy"], [data-state="done"]) .mxac-download-button-halo {
  transform: scale(1);
}
.mxac-root .mxac-download-button-disc {
  position: absolute;
  inset: 0;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  appearance: none;
  background: var(--mxac-download-button-ink);
  box-shadow: 0 0.6em 1.2em -0.7em rgba(0, 0, 0, 0.6);
  color: #fff;
  cursor: pointer;
  font: inherit;
  letter-spacing: 0;
  text-align: center;
  text-transform: none;
  outline: 0 solid transparent;
  outline-offset: 0.32em;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
  transition: transform 460ms cubic-bezier(0.2, 1.9, 0.4, 1);
}
.mxac-root .mxac-download-button-disc:hover {
  transform: scale(1.03);
}
.mxac-root .mxac-download-button-disc:active {
  transform: scale(0.94);
  transition-duration: 90ms;
}
.mxac-root .mxac-download-button-disc[aria-disabled="true"] {
  cursor: progress;
  transform: none;
}
.mxac-root .mxac-download-button-disc:focus-visible {
  outline: max(2.5px, 0.2em) solid var(--mxac-download-button-ink);
}
.mxac-root .mxac-download-button-art {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}
.mxac-root .mxac-download-button-liquid {
  fill: #fff;
  opacity: 0.13;
  transition: fill 400ms ease, opacity 400ms ease;
}
.mxac-root .mxac-download-button[data-state="done"] .mxac-download-button-liquid {
  fill: var(--mxac-download-button-tone);
  opacity: 0.24;
}
/* Only while it can be seen: the waves repaint the disc on every frame. */
.mxac-root .mxac-download-button[data-state="busy"] .mxac-download-button-wave {
  animation: mxac-download-button-wave 2.6s linear infinite;
}
.mxac-root .mxac-download-button-wave + .mxac-download-button-wave {
  opacity: 0.75;
}
.mxac-root .mxac-download-button[data-state="busy"] .mxac-download-button-wave + .mxac-download-button-wave {
  animation-duration: 3.9s;
  animation-direction: reverse;
}
.mxac-root .mxac-download-button-track {
  stroke: #fff;
  stroke-opacity: 0.13;
  stroke-width: 9;
}
.mxac-root .mxac-download-button-arc {
  stroke: var(--mxac-download-button-tone);
  stroke-width: 9;
  stroke-dasharray: 100 100;
  stroke-dashoffset: 100;
  transition: stroke-dashoffset 420ms cubic-bezier(0.4, 0, 0.2, 1), stroke 300ms ease, opacity 260ms ease;
}
.mxac-root .mxac-download-button[data-state="idle"] .mxac-download-button-arc {
  opacity: 0;
}
.mxac-root .mxac-download-button .mxac-download-button-arc[data-empty] {
  opacity: 0;
}
/* The loop moves the arc while it counts. */
.mxac-root .mxac-download-button[data-state="busy"] .mxac-download-button-arc {
  transition: stroke 300ms ease, opacity 120ms ease;
}
.mxac-root .mxac-download-button-sign {
  stroke: #fff;
  stroke-width: 10;
}
.mxac-root .mxac-download-button-arrow {
  opacity: 0;
  transform: translateY(-64px);
  transition: none;
}
.mxac-root .mxac-download-button[data-state="idle"] .mxac-download-button-arrow {
  opacity: 1;
  transform: translateY(0);
  transition: transform 620ms cubic-bezier(0.25, 1.45, 0.45, 1) 120ms, opacity 200ms ease 120ms;
}
/* On a press the arrow drops out of the disc; it comes back from above. */
.mxac-root .mxac-download-button[data-state="busy"] .mxac-download-button-arrow {
  transform: translateY(74px);
  transition: transform 360ms cubic-bezier(0.6, -0.45, 0.8, 0.5), opacity 110ms ease 200ms;
}
.mxac-root .mxac-download-button[data-state="idle"] .mxac-download-button-bob {
  animation: mxac-download-button-bob 1.9s cubic-bezier(0.45, 0, 0.3, 1) infinite;
}
.mxac-root .mxac-download-button-tray {
  stroke: var(--mxac-download-button-tone);
  opacity: 0;
  transform: scaleX(0.2);
  transform-origin: 100px 138px;
  transition: transform 300ms cubic-bezier(0.5, 0, 0.3, 1), opacity 200ms ease;
}
.mxac-root .mxac-download-button[data-state="idle"] .mxac-download-button-tray {
  opacity: 1;
  transform: none;
  transition: transform 520ms cubic-bezier(0.25, 1.6, 0.45, 1) 220ms, opacity 160ms ease 220ms;
}
.mxac-root .mxac-download-button-check,
.mxac-root .mxac-download-button-cross {
  stroke-width: 12;
  stroke-dasharray: 1 1;
  stroke-dashoffset: 1;
  opacity: 0;
  transition: stroke-dashoffset 200ms ease, opacity 140ms ease;
}
.mxac-root .mxac-download-button-check {
  stroke: var(--mxac-download-button-tone);
}
.mxac-root .mxac-download-button[data-state="done"] .mxac-download-button-check,
.mxac-root .mxac-download-button[data-state="error"] .mxac-download-button-cross {
  stroke-dashoffset: 0;
  opacity: 1;
  transition: stroke-dashoffset 460ms cubic-bezier(0.5, 0, 0.2, 1) 200ms, opacity 60ms linear 200ms;
}
.mxac-root .mxac-download-button[data-state="error"] .mxac-download-button-cross + .mxac-download-button-cross {
  transition-delay: 380ms;
}
.mxac-root .mxac-download-button-number {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: translateY(-1.8em) scale(0.8);
  transition: transform 260ms ease, opacity 160ms ease;
  pointer-events: none;
  font-size: 2.9em;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
}
.mxac-root .mxac-download-button-number span + span {
  margin: 0.34em 0 0 0.08em;
  align-self: center;
  color: var(--mxac-download-button-tone);
  font-size: 0.5em;
  letter-spacing: 0;
}
.mxac-root .mxac-download-button[data-state="busy"] .mxac-download-button-number {
  opacity: 1;
  transform: none;
  transition: transform 480ms cubic-bezier(0.25, 1.5, 0.45, 1) 290ms, opacity 180ms ease 290ms;
}
.mxac-root .mxac-download-button[data-state="done"] .mxac-download-button-number {
  transform: scale(0.5);
}
.mxac-root .mxac-download-button[data-state="done"] .mxac-download-button-face {
  animation: mxac-download-button-pop 620ms cubic-bezier(0.3, 0, 0.3, 1);
}
.mxac-root .mxac-download-button[data-state="error"] .mxac-download-button-face {
  animation: mxac-download-button-shake 520ms cubic-bezier(0.3, 0, 0.5, 1);
}
.mxac-root .mxac-download-button-face {
  position: absolute;
  inset: 0;
  display: block;
  border-radius: inherit;
  background: var(--mxac-download-button-ink);
  pointer-events: none;
}
.mxac-root .mxac-download-button-burst {
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
}
.mxac-root .mxac-download-button-shock,
.mxac-root .mxac-download-button-bit {
  position: absolute;
  display: block;
  opacity: 0;
}
.mxac-root .mxac-download-button-shock {
  inset: 0;
  border: 0.5em solid var(--mxac-download-button-ink);
  border-radius: 50%;
}
.mxac-root .mxac-download-button-bit {
  top: 50%;
  left: 50%;
  width: 0.3em;
  height: 0.3em;
  margin: -0.15em;
  border-radius: 1em;
  background: var(--mxac-download-button-bit);
}
.mxac-root .mxac-download-button[data-state="done"] .mxac-download-button-shock {
  animation: mxac-download-button-shock 760ms cubic-bezier(0.15, 0.7, 0.3, 1) 260ms backwards;
}
.mxac-root .mxac-download-button[data-state="done"] .mxac-download-button-bit {
  animation: mxac-download-button-bit 1050ms cubic-bezier(0.12, 0.75, 0.3, 1) calc(260ms + var(--mxac-download-button-wait)) backwards;
}
.mxac-root .mxac-download-button-caption {
  display: grid;
  min-width: 0;
  max-width: calc(95cqw - var(--mxac-download-button-size) * 1.37);
  font-size: clamp(13px, min((91cqw - var(--mxac-download-button-size) * 1.37) / var(--mxac-download-button-unit), 15cqh), 92px);
}
.mxac-root .mxac-download-button-status,
.mxac-root .mxac-download-button-detail {
  grid-column: 1;
  min-width: 0;
  overflow: hidden;
}
.mxac-root .mxac-download-button-status {
  display: block;
  grid-row: 1;
  /* Room for the tails of g and y inside the clipped line. */
  padding-bottom: 0.14em;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 900;
  letter-spacing: -0.025em;
  opacity: 0;
  transform: translateY(0.5em);
  transition: transform 200ms ease, opacity 130ms ease;
}
.mxac-root .mxac-download-button-status[data-shown] {
  opacity: 1;
  transform: none;
  transition: transform 480ms cubic-bezier(0.2, 1.4, 0.4, 1) 90ms, opacity 200ms ease 90ms;
}
.mxac-root .mxac-download-button-detail {
  display: -webkit-box;
  grid-row: 2;
  margin-top: 0.1em;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-height: 1.25;
  overflow-wrap: anywhere;
  font-size: max(11.5px, 0.42em);
  font-weight: 600;
  opacity: 0.78;
}
.mxac-root .mxac-download-button-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@container (max-aspect-ratio: 5/4) {
  .mxac-root .mxac-download-button {
    --mxac-download-button-size: min(52cqh, 68cqw);
    flex-direction: column;
    gap: clamp(16px, calc(var(--mxac-download-button-size) * 0.22), 80px);
  }
  .mxac-root .mxac-download-button-caption {
    max-width: 92cqw;
    justify-items: center;
    text-align: center;
    font-size: clamp(13px, min(84cqw / var(--mxac-download-button-unit), 9cqh), 72px);
  }
}
@keyframes mxac-download-button-bob {
  0%, 100% { transform: translateY(-5px); }
  45% { transform: translateY(7px); }
  60% { transform: translateY(4px); }
}
@keyframes mxac-download-button-wave {
  to { transform: translateX(-100px); }
}
@keyframes mxac-download-button-pop {
  0%, 100% { transform: none; }
  30% { transform: scale(0.93); }
  58% { transform: scale(1.07); }
  80% { transform: scale(0.99); }
}
@keyframes mxac-download-button-shake {
  0%, 100% { transform: none; }
  18% { transform: translateX(-0.5em) rotate(-4deg); }
  40% { transform: translateX(0.42em) rotate(3deg); }
  62% { transform: translateX(-0.26em) rotate(-2deg); }
  82% { transform: translateX(0.12em) rotate(1deg); }
}
@keyframes mxac-download-button-shock {
  0% { opacity: 0; transform: scale(0.96); }
  12% { opacity: 0.45; }
  100% { opacity: 0; transform: scale(1.5); }
}
@keyframes mxac-download-button-bit {
  0% { opacity: 0; transform: rotate(var(--mxac-download-button-angle)) translateY(-4.4em) scaleY(1); }
  10% { opacity: 1; }
  40% { transform: rotate(var(--mxac-download-button-angle)) translateY(calc(var(--mxac-download-button-far) * -0.8)) scaleY(var(--mxac-download-button-long)); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: rotate(var(--mxac-download-button-angle)) translateY(calc(var(--mxac-download-button-far) * -1)) scale(0.4); }
}
`,
};
