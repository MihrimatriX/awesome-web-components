export const styles = {
  id: "fingerprint-scan",
  css: `
.mxac-root .mxac-fingerprint-scan {
  --mxac-fingerprint-scan-state: var(--mxac-fingerprint-scan-color);
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: min(4.5cqh, 26px);
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-fingerprint-scan-backdrop);
  color: #fff;
  font: 600 clamp(12px, min(4.2cqh, 4.6cqw), 21px) / 1.2 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.mxac-root .mxac-fingerprint-scan[data-state="success"] {
  --mxac-fingerprint-scan-state: var(--mxac-fingerprint-scan-success);
}
.mxac-root .mxac-fingerprint-scan[data-state="error"] {
  --mxac-fingerprint-scan-state: var(--mxac-fingerprint-scan-error);
}
/* Tints the whole box with the result. */
.mxac-root .mxac-fingerprint-scan::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(closest-side, transparent 30%, var(--mxac-fingerprint-scan-state) 190%);
  opacity: 0.5;
  transition: opacity 0.5s;
}
.mxac-root .mxac-fingerprint-scan[data-state="success"]::before,
.mxac-root .mxac-fingerprint-scan[data-state="error"]::before {
  opacity: 0.85;
}

.mxac-root .mxac-fingerprint-scan-ridges {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: var(--mxac-fingerprint-scan-state);
  stroke-width: 22;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.mxac-root .mxac-fingerprint-scan-wall {
  inset: auto;
  top: 50%;
  left: 50%;
  width: max(190cqw, 250cqh);
  height: auto;
  aspect-ratio: 1000 / 1270;
  translate: -50% -48%;
  stroke: var(--mxac-fingerprint-scan-color);
  opacity: 0.055;
}

.mxac-root .mxac-fingerprint-scan-print {
  position: relative;
  flex: none;
  height: min(75cqh, 88cqw);
  aspect-ratio: 1000 / 1270;
}
.mxac-root .mxac-fingerprint-scan-base {
  stroke: color-mix(in srgb, var(--mxac-fingerprint-scan-color) 24%, var(--mxac-fingerprint-scan-backdrop));
}

/*
 * The sweep slides down with its windows and the line of light, while the ridges inside slide
 * up by the same distance: they stand still and only the cut moves. Transforms only, so
 * nothing is painted again.
 */
.mxac-root .mxac-fingerprint-scan-sweep {
  position: absolute;
  inset: -4% -14%;
  animation: mxac-fingerprint-scan-down var(--mxac-fingerprint-scan-time) cubic-bezier(0.45, 0.05, 0.55, 0.95) var(--mxac-fingerprint-scan-delay, 0s) infinite alternate both;
}
.mxac-root .mxac-fingerprint-scan-window {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.mxac-root .mxac-fingerprint-scan-held {
  position: absolute;
  inset: 0;
  animation: mxac-fingerprint-scan-hold var(--mxac-fingerprint-scan-time) cubic-bezier(0.45, 0.05, 0.55, 0.95) var(--mxac-fingerprint-scan-delay, 0s) infinite alternate both;
}
/* Back to the size of the print inside the larger window. */
.mxac-root .mxac-fingerprint-scan-held > .mxac-fingerprint-scan-ridges {
  inset: auto;
  top: 3.7037%;
  left: 10.9375%;
  width: 78.125%;
  height: 92.5926%;
}
@keyframes mxac-fingerprint-scan-down {
  from { transform: translateY(-100%); }
  to { transform: translateY(0); }
}
@keyframes mxac-fingerprint-scan-hold {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

/* The fresh ridges right behind the line: thicker, in the colour of the light. */
.mxac-root .mxac-fingerprint-scan-hot {
  -webkit-mask: linear-gradient(transparent 82%, #000 97%);
  mask: linear-gradient(transparent 82%, #000 97%);
}
.mxac-root .mxac-fingerprint-scan-hot .mxac-fingerprint-scan-ridges {
  stroke: var(--mxac-fingerprint-scan-accent);
  stroke-width: 31;
}
.mxac-root .mxac-fingerprint-scan-sweep::before,
.mxac-root .mxac-fingerprint-scan-sweep::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
}
.mxac-root .mxac-fingerprint-scan-sweep::before {
  height: 17%;
  background: linear-gradient(transparent, var(--mxac-fingerprint-scan-accent));
  -webkit-mask: linear-gradient(90deg, transparent, #000 28% 72%, transparent);
  mask: linear-gradient(90deg, transparent, #000 28% 72%, transparent);
  opacity: 0.24;
}
.mxac-root .mxac-fingerprint-scan-sweep::after {
  height: max(3px, 1.1%);
  border-radius: 99px;
  background: var(--mxac-fingerprint-scan-accent);
  box-shadow: 0 0.2em 1.1em var(--mxac-fingerprint-scan-accent);
}

/* The result: every ridge in one colour, laid over the scan. */
.mxac-root .mxac-fingerprint-scan-result {
  opacity: 0;
  transition: opacity 0.45s, stroke 0.3s;
}
.mxac-root .mxac-fingerprint-scan-sweep {
  transition: opacity 0.3s;
}
.mxac-root .mxac-fingerprint-scan:not([data-state="scanning"]) .mxac-fingerprint-scan-result {
  opacity: 1;
}
.mxac-root .mxac-fingerprint-scan:not([data-state="scanning"]) .mxac-fingerprint-scan-sweep {
  opacity: 0;
}
.mxac-root .mxac-fingerprint-scan:not([data-state="scanning"]) :is(.mxac-fingerprint-scan-sweep, .mxac-fingerprint-scan-held) {
  animation-play-state: paused;
}

.mxac-root .mxac-fingerprint-scan-badge {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 46%;
  aspect-ratio: 1;
  translate: -50% -50%;
  border-radius: 50%;
  background: var(--mxac-fingerprint-scan-state);
  box-shadow: 0 0 0 min(1.6cqmin, 11px) var(--mxac-fingerprint-scan-backdrop);
  opacity: 0;
  transform: scale(0.3) rotate(-24deg);
  transition: transform 0.25s ease-in, opacity 0.2s, background-color 0.3s;
}
.mxac-root .mxac-fingerprint-scan:not([data-state="scanning"]) .mxac-fingerprint-scan-badge {
  opacity: 1;
  transform: none;
  transition: transform 0.6s cubic-bezier(0.3, 1.7, 0.5, 1) 0.12s, opacity 0.2s 0.12s;
}
.mxac-root .mxac-fingerprint-scan-mark {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: #fff;
  stroke-width: 9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.mxac-root .mxac-fingerprint-scan-mark path {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0;
}
.mxac-root .mxac-fingerprint-scan[data-state="success"] .mxac-fingerprint-scan-check,
.mxac-root .mxac-fingerprint-scan[data-state="error"] .mxac-fingerprint-scan-cross {
  stroke-dashoffset: 0;
  opacity: 1;
  transition: stroke-dashoffset 0.4s cubic-bezier(0.6, 0, 0.2, 1) 0.34s, opacity 0.01s 0.34s;
}
.mxac-root .mxac-fingerprint-scan[data-state="success"] .mxac-fingerprint-scan-badge::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 0.22em solid var(--mxac-fingerprint-scan-state);
  opacity: 0;
  animation: mxac-fingerprint-scan-ring 1s cubic-bezier(0.1, 0.6, 0.3, 1) 0.3s both;
}
@keyframes mxac-fingerprint-scan-ring {
  0% { opacity: 0; transform: scale(1); }
  12% { opacity: 0.75; }
  100% { opacity: 0; transform: scale(2.7); }
}
.mxac-root .mxac-fingerprint-scan[data-state="error"] .mxac-fingerprint-scan-print {
  animation: mxac-fingerprint-scan-shake 0.5s ease-out both;
}
@keyframes mxac-fingerprint-scan-shake {
  0%, 100% { transform: none; }
  18% { transform: translateX(-4.5%); }
  38% { transform: translateX(3.8%); }
  58% { transform: translateX(-2.4%); }
  78% { transform: translateX(1.2%); }
}

.mxac-root .mxac-fingerprint-scan-status {
  position: relative;
  max-width: 90cqw;
  margin: 0;
  padding: 0.32em 1.1em 0.36em;
  overflow: hidden;
  border: 0;
  border-radius: 99px;
  background: var(--mxac-fingerprint-scan-state);
  color: #fff;
  font: inherit;
  line-height: 1.4;
  letter-spacing: 0.01em;
  text-align: center;
  text-overflow: ellipsis;
  text-transform: none;
  white-space: nowrap;
  transition: background-color 0.3s;
}

@container (max-height: 230px) and (min-aspect-ratio: 3 / 2) {
  .mxac-root .mxac-fingerprint-scan {
    flex-direction: row;
    gap: 7cqw;
    font-size: clamp(13px, 7.5cqh, 18px);
  }
  .mxac-root .mxac-fingerprint-scan-print {
    height: 84cqh;
  }
  .mxac-root .mxac-fingerprint-scan-status {
    max-width: 46cqw;
  }
}

/* With reduced motion nothing will move, so show the scan half done. */
@media (prefers-reduced-motion: reduce) {
  .mxac-root:not([data-mxac-motion="always"]) .mxac-fingerprint-scan {
    --mxac-fingerprint-scan-delay: calc(var(--mxac-fingerprint-scan-time) * -0.56);
  }
}
`,
};
