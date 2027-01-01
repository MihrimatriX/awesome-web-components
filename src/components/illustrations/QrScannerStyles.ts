export const styles = {
  id: "qr-scanner",
  css: `
.mxac-root .mxac-qr-scanner {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: min(5cqh, 30px);
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-qr-scanner-backdrop);
  color: #fff;
  font: 600 clamp(12px, min(3.8cqh, 4.4cqw), 19px) / 1.2 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.mxac-root .mxac-qr-scanner-code {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  color: var(--mxac-qr-scanner-ink);
  stroke-width: 0.94;
}
/* A huge crop of the same code, printed on the table. */
.mxac-root .mxac-qr-scanner-wall {
  inset: auto;
  top: 50%;
  left: 50%;
  width: max(155cqw, 200cqh);
  height: auto;
  aspect-ratio: 1;
  translate: -50% -50%;
  rotate: -14deg;
  opacity: 0.07;
}
.mxac-root .mxac-qr-scanner-frame {
  --mxac-qr-scanner-side: min(74cqh, 76cqw);
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
  width: var(--mxac-qr-scanner-side);
  height: var(--mxac-qr-scanner-side);
}
/* The view through a camera held by hand: the paper is never perfectly still. */
.mxac-root .mxac-qr-scanner-sway {
  position: relative;
  width: 80%;
  height: 80%;
  animation: mxac-qr-scanner-sway 7s ease-in-out -2s infinite alternate both;
}
@keyframes mxac-qr-scanner-sway {
  0% { transform: translate(-1.1%, 0.8%) rotate(-2.6deg); }
  35% { transform: translate(0.9%, -0.7%) rotate(-1.1deg); }
  70% { transform: translate(-0.4%, -0.9%) rotate(-3deg); }
  100% { transform: translate(1%, 0.9%) rotate(-1.6deg); }
}
.mxac-root .mxac-qr-scanner-paper,
.mxac-root .mxac-qr-scanner-fit {
  position: absolute;
  inset: 0;
  border-radius: 7%;
}
.mxac-root .mxac-qr-scanner-paper {
  background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.16), 0 1.4em 2.6em -0.5em rgb(0 0 0 / 0.38);
}
.mxac-root .mxac-qr-scanner-fit {
  inset: 8%;
  border-radius: 0;
}
.mxac-root .mxac-qr-scanner-image {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: contain;
}

/*
 * The sweep slides down with its windows and the line of light, while the code inside slides
 * up by the same distance: it stands still and only the cut moves. Transforms only, so
 * nothing is painted again.
 */
.mxac-root .mxac-qr-scanner-sweep,
.mxac-root .mxac-qr-scanner-held {
  position: absolute;
  inset: 0;
  animation: mxac-qr-scanner-down var(--mxac-qr-scanner-time) cubic-bezier(0.5, 0.05, 0.5, 0.95) var(--mxac-qr-scanner-delay, 0s) infinite alternate both;
}
.mxac-root .mxac-qr-scanner-window {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 7%;
}
.mxac-root .mxac-qr-scanner-held {
  animation-name: mxac-qr-scanner-hold;
}
@keyframes mxac-qr-scanner-down {
  0%, 4% { transform: translateY(-100%); }
  96%, 100% { transform: translateY(0); }
}
@keyframes mxac-qr-scanner-hold {
  0%, 4% { transform: translateY(100%); }
  96%, 100% { transform: translateY(0); }
}
.mxac-root .mxac-qr-scanner-held .mxac-qr-scanner-fit {
  background: #fff;
}
.mxac-root .mxac-qr-scanner-held .mxac-qr-scanner-code {
  color: var(--mxac-qr-scanner-color);
}
/* Turns the dark parts of a picture into the scan colour and leaves white alone. */
.mxac-root .mxac-qr-scanner-held .mxac-qr-scanner-image {
  filter: grayscale(1) contrast(1.3);
}
.mxac-root .mxac-qr-scanner-tint {
  position: absolute;
  inset: 0;
  background: var(--mxac-qr-scanner-color);
  mix-blend-mode: lighten;
}

/* The modules under the light swell up and turn brighter for a moment. */
.mxac-root .mxac-qr-scanner-hot {
  -webkit-mask: linear-gradient(transparent 80%, #000 94%);
  mask: linear-gradient(transparent 80%, #000 94%);
}
.mxac-root .mxac-qr-scanner-hot .mxac-qr-scanner-code {
  stroke-width: 1.3;
  color: color-mix(in srgb, var(--mxac-qr-scanner-color) 72%, #ffb300);
}

.mxac-root .mxac-qr-scanner-sweep::before,
.mxac-root .mxac-qr-scanner-sweep::after {
  z-index: 2;
  content: "";
  position: absolute;
  right: -11%;
  bottom: 0;
  left: -11%;
}
.mxac-root .mxac-qr-scanner-sweep::before {
  z-index: 1;
  height: 20%;
  background: linear-gradient(transparent, var(--mxac-qr-scanner-color));
  -webkit-mask: linear-gradient(90deg, transparent, #000 16% 84%, transparent);
  mask: linear-gradient(90deg, transparent, #000 16% 84%, transparent);
  opacity: 0.3;
  animation: mxac-qr-scanner-glow var(--mxac-qr-scanner-time) ease-in-out var(--mxac-qr-scanner-delay, 0s) infinite alternate both;
}
/* No trail above the paper before the light has entered it. */
@keyframes mxac-qr-scanner-glow {
  0%, 12% { opacity: 0; }
  38%, 100% { opacity: 0.3; }
}
.mxac-root .mxac-qr-scanner-sweep::after {
  z-index: 2;
  height: max(3px, 1.4%);
  border-radius: 99px;
  background: linear-gradient(90deg, transparent, var(--mxac-qr-scanner-color) 12%, #fff 50%, var(--mxac-qr-scanner-color) 88%, transparent);
  background-color: var(--mxac-qr-scanner-color);
  box-shadow: 0 0 1.1em var(--mxac-qr-scanner-color);
}

/* The brackets let go and close in again at every turn of the light. */
.mxac-root .mxac-qr-scanner-brackets {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: var(--mxac-qr-scanner-ink);
  stroke-width: 1.75;
  stroke-linecap: round;
  animation: mxac-qr-scanner-lock calc(2 * var(--mxac-qr-scanner-time)) ease-in-out var(--mxac-qr-scanner-delay, 0s) infinite both;
}
@keyframes mxac-qr-scanner-lock {
  0%, 50%, 100% { transform: scale(1.055); }
  5%, 55% { transform: scale(0.965); }
  9%, 59% { transform: scale(1.006); }
  13%, 45%, 63%, 95% { transform: scale(1); }
}
.mxac-root .mxac-qr-scanner-caption {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.6em;
  max-width: 90cqw;
  margin: 0;
  padding: 0.4em 1.15em 0.44em 0.95em;
  border: 0;
  border-radius: 99px;
  background: var(--mxac-qr-scanner-ink);
  color: #fff;
  font: inherit;
  text-align: left;
  text-transform: none;
  white-space: nowrap;
}
.mxac-root .mxac-qr-scanner-caption::before {
  content: "";
  flex: none;
  width: 0.58em;
  height: 0.58em;
  border-radius: 50%;
  background: var(--mxac-qr-scanner-color);
  animation: mxac-qr-scanner-blink 1.1s ease-in-out infinite alternate;
}
@keyframes mxac-qr-scanner-blink {
  from { transform: scale(1); }
  to { transform: scale(0.45); }
}
.mxac-root .mxac-qr-scanner-text {
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
}

@container (max-height: 230px) and (min-aspect-ratio: 3 / 2) {
  .mxac-root .mxac-qr-scanner {
    flex-direction: row;
    gap: 7cqw;
    font-size: clamp(12px, 7.5cqh, 17px);
  }
  .mxac-root .mxac-qr-scanner-frame {
    --mxac-qr-scanner-side: 84cqh;
  }
  .mxac-root .mxac-qr-scanner-caption {
    max-width: 48cqw;
  }
}

/* With reduced motion nothing will move, so show the scan half done. */
@media (prefers-reduced-motion: reduce) {
  .mxac-root:not([data-mxac-motion="always"]) .mxac-qr-scanner {
    --mxac-qr-scanner-delay: calc(var(--mxac-qr-scanner-time) * -0.56);
  }
}
`,
};
