export const passwordStrengthStyles = {
  id: "password-strength",
  css: `
.mxac-root .mxac-password-strength {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden auto;
  background: var(--mxac-password-strength-bg);
  /*
   * The level sets one colour here and everything that glows takes it. Each of those fades on its
   * own: a fading inherited colour would restyle the whole panel on every frame.
   */
  color: var(--mxac-password-strength-color);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(12px, min(3.4cqw, 4.7cqh), 20px);
  line-height: 1.3;
}
.mxac-root .mxac-password-strength-haze {
  position: absolute;
  inset: 0;
  background: radial-gradient(46% 58% at 50% 46%, currentColor, transparent);
  opacity: 0;
  pointer-events: none;
  transition:
    color 0.35s ease,
    opacity 0.9s ease;
}
.mxac-root .mxac-password-strength[data-score="1"] .mxac-password-strength-haze { opacity: 0.07; }
.mxac-root .mxac-password-strength[data-score="2"] .mxac-password-strength-haze { opacity: 0.08; }
.mxac-root .mxac-password-strength[data-score="3"] .mxac-password-strength-haze { opacity: 0.09; }
.mxac-root .mxac-password-strength[data-score="4"] .mxac-password-strength-haze { opacity: 0.14; }

.mxac-root .mxac-password-strength-panel {
  position: relative;
  width: min(30em, 100% - 2.4em);
  margin: auto;
  padding: 1em 0;
}
.mxac-root .mxac-password-strength-label {
  display: block;
  margin: 0 0 0.7em 0.2em;
  padding: 0;
  color: #e9edf3;
  font: 600 0.95em / 1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: 0.01em;
  text-align: start;
  text-transform: none;
  cursor: pointer;
}

.mxac-root .mxac-password-strength-field {
  position: relative;
  display: grid;
  height: max(3.3em, 42px);
  align-items: center;
  grid-template-columns: max(3.1em, 38px) minmax(0, 1fr) max(3em, 42px);
  border-radius: 0.95em;
  background: linear-gradient(#101217, #191c22);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.09),
    inset 0 0.35em 0.9em rgba(0, 0, 0, 0.55),
    0 1.1em 2em -1.2em rgba(0, 0, 0, 0.9);
}
/* The rest of the outline brightens with the keyboard focus; the coloured part shows the score. */
.mxac-root .mxac-password-strength-field::after {
  content: "";
  position: absolute;
  inset: -4px;
  border: 1.5px solid rgba(233, 237, 243, 0.55);
  border-radius: calc(0.95em + 4px);
  opacity: 0;
  pointer-events: none;
  transform: scale(1.012, 1.08);
  transition:
    opacity 0.25s ease,
    transform 0.45s cubic-bezier(0.2, 1.1, 0.3, 1);
}
.mxac-root .mxac-password-strength-field:has(.mxac-password-strength-input:focus)::after {
  opacity: 1;
  transform: none;
}
.mxac-root .mxac-password-strength-edge {
  position: absolute;
  inset: 1px;
  display: block;
  width: calc(100% - 2px);
  height: calc(100% - 2px);
  overflow: visible;
  opacity: 0;
  pointer-events: none;
  transition:
    color 0.35s ease,
    opacity 0.45s ease;
}
.mxac-root .mxac-password-strength-edge rect {
  fill: none;
  stroke: currentColor;
  stroke-dasharray: 100px 100px;
  stroke-dashoffset: calc(100px - var(--mxac-password-strength-percent) * 1px);
  stroke-linecap: round;
  stroke-width: 2px;
  transition: stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
.mxac-root .mxac-password-strength:not([data-score="0"]) .mxac-password-strength-edge {
  opacity: 1;
}
.mxac-root .mxac-password-strength-glow {
  filter: blur(0.42em);
}
.mxac-root .mxac-password-strength-glow rect {
  stroke-width: 0.5em;
}
.mxac-root .mxac-password-strength[data-score="4"] .mxac-password-strength-glow {
  animation: mxac-password-strength-breathe 3.2s -1.6s ease-in-out infinite;
}
@keyframes mxac-password-strength-breathe {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

.mxac-root .mxac-password-strength-lock {
  display: block;
  justify-self: center;
  width: 1.5em;
  height: 1.5em;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
  transition: color 0.35s ease;
}
.mxac-root .mxac-password-strength-shackle {
  transform: translate(0, -2.6px) rotate(24deg);
  transform-origin: 15.5px 11px;
  transition: transform 0.55s cubic-bezier(0.5, -0.4, 0.3, 1.5);
}
.mxac-root .mxac-password-strength-body {
  fill: currentColor;
  fill-opacity: 0;
  transition: fill-opacity 0.4s ease;
}
.mxac-root .mxac-password-strength-tick {
  stroke: #0f1a15;
  stroke-dasharray: 10;
  stroke-dashoffset: 10;
  stroke-width: 2;
  transition: stroke-dashoffset 0.25s ease;
}
.mxac-root .mxac-password-strength-hole {
  transition: opacity 0.2s ease;
}
.mxac-root .mxac-password-strength[data-score="4"] .mxac-password-strength-shackle { transform: none; }
.mxac-root .mxac-password-strength[data-score="4"] .mxac-password-strength-body { fill-opacity: 1; transition-delay: 0.3s; }
.mxac-root .mxac-password-strength[data-score="4"] .mxac-password-strength-hole { opacity: 0; transition-delay: 0.3s; }
.mxac-root .mxac-password-strength[data-score="4"] .mxac-password-strength-tick {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.4s 0.42s cubic-bezier(0.3, 0, 0.2, 1);
}

.mxac-root .mxac-password-strength-entry {
  position: relative;
  height: 100%;
}
.mxac-root .mxac-password-strength-input,
.mxac-root .mxac-password-strength-ghost {
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  font: 500 max(1.1em, 15px) / 1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: 0.06em;
}
.mxac-root .mxac-password-strength-input {
  min-width: 0;
  max-width: none;
  min-height: 0;
  appearance: none;
  border: 0;
  border-radius: 0;
  outline: none;
  background: none;
  box-shadow: none;
  caret-color: currentColor;
  color: #f4f6fa;
  text-align: start;
  text-overflow: ellipsis;
  text-transform: none;
}
.mxac-root .mxac-password-strength-input::placeholder {
  color: #8b93a1;
  font-weight: 400;
  letter-spacing: 0;
  opacity: 1;
}
.mxac-root .mxac-password-strength[data-demo] .mxac-password-strength-input::placeholder {
  opacity: 0;
}
/* Edge draws its own reveal button next to ours. */
.mxac-root .mxac-password-strength-input::-ms-reveal,
.mxac-root .mxac-password-strength-input::-ms-clear {
  display: none;
}
.mxac-root .mxac-password-strength-input:-webkit-autofill {
  -webkit-box-shadow: inset 0 0 0 60px #15181d;
  -webkit-text-fill-color: #f4f6fa;
  caret-color: #f4f6fa;
}
@media (pointer: coarse) {
  /* iOS zooms the page into smaller inputs. */
  .mxac-root .mxac-password-strength-input { font-size: max(1.1em, 16px); }
}
.mxac-root .mxac-password-strength-ghost {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  overflow: hidden;
  color: #f4f6fa;
  letter-spacing: 0.1em;
  pointer-events: none;
  white-space: nowrap;
}
.mxac-root .mxac-password-strength-ghost::after {
  content: "";
  width: 1.5px;
  height: 1.25em;
  margin-left: 0.1em;
  background: var(--mxac-password-strength-color);
}

.mxac-root .mxac-password-strength-eye {
  display: grid;
  width: max(2.3em, 34px);
  height: max(2.3em, 34px);
  margin: 0;
  padding: 0;
  place-items: center;
  appearance: none;
  border: 0;
  border-radius: 0.65em;
  outline: none;
  background: transparent;
  box-shadow: none;
  color: #98a1b0;
  cursor: pointer;
  font: inherit;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}
.mxac-root .mxac-password-strength-eye:hover,
.mxac-root .mxac-password-strength-eye[aria-pressed="true"] {
  color: #f4f6fa;
}
.mxac-root .mxac-password-strength-eye:hover { background: rgba(255, 255, 255, 0.07); }
.mxac-root .mxac-password-strength-eye:focus-visible { box-shadow: 0 0 0 2px #e9edf3; color: #f4f6fa; }
.mxac-root .mxac-password-strength-eye svg {
  display: block;
  width: 1.45em;
  height: 1.45em;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}
.mxac-root .mxac-password-strength-pupil {
  transform-origin: 12px 12px;
  transition: transform 0.35s cubic-bezier(0.3, 1.5, 0.5, 1);
}
.mxac-root .mxac-password-strength-slash {
  stroke-dasharray: 20;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.35s cubic-bezier(0.5, 0, 0.2, 1);
}
.mxac-root .mxac-password-strength-eye:not([aria-pressed="true"]) .mxac-password-strength-pupil { transform: scale(0.72); }
.mxac-root .mxac-password-strength-eye[aria-pressed="true"] .mxac-password-strength-slash {
  stroke-dashoffset: 20;
}

.mxac-root .mxac-password-strength-meter {
  display: grid;
  margin: 0.95em 0.2em 0;
  align-items: center;
  gap: 1em;
  grid-template-columns: minmax(0, 1fr) auto;
}
.mxac-root .mxac-password-strength-bars {
  display: grid;
  gap: 0.35em;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  transition: color 0.35s ease;
}
.mxac-root .mxac-password-strength-bar {
  display: block;
  height: 4px;
  overflow: hidden;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
}
.mxac-root .mxac-password-strength-bar::before {
  content: "";
  display: block;
  height: 100%;
  border-radius: inherit;
  background: currentColor;
  transform: translateX(-102%);
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--mxac-password-strength-i) * 50ms);
}
.mxac-root .mxac-password-strength-bar[data-on]::before {
  transform: none;
}
/* All names share one cell, so the bars keep their length when the word changes. */
.mxac-root .mxac-password-strength-level {
  display: grid;
  font-size: max(0.85em, 11px);
  font-weight: 650;
  justify-items: end;
}
.mxac-root .mxac-password-strength-level span {
  grid-area: 1 / 1;
  opacity: 0;
  transform: translateY(0.35em);
  transition:
    color 0.35s ease,
    opacity 0.25s ease,
    transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
.mxac-root .mxac-password-strength-level span[data-on] {
  opacity: 1;
  transform: none;
}

.mxac-root .mxac-password-strength-hints {
  display: grid;
  margin: 1.15em 0.2em 0;
  padding: 0;
  gap: 0.5em 1.1em;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  list-style: none;
}
.mxac-root .mxac-password-strength-hint {
  display: flex;
  margin: 0;
  padding: 0;
  align-items: center;
  gap: 0.6em;
  border: 0;
  background: none;
  color: #a3abb9;
  font: 400 max(0.84em, 11px) / 1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  list-style: none;
  text-align: start;
  transition: color 0.35s ease;
}
/* An odd last hint takes the whole row, so its longer text stays on one line. */
.mxac-root .mxac-password-strength-hint:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}
.mxac-root .mxac-password-strength-hint::before {
  content: none;
}
.mxac-root .mxac-password-strength-hint[data-met] {
  color: #eef1f6;
}
.mxac-root .mxac-password-strength-mark {
  flex: none;
  display: block;
  width: 1.3em;
  height: 1.3em;
  overflow: visible;
  color: var(--mxac-password-strength-color);
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: color 0.35s ease;
}
.mxac-root .mxac-password-strength-mark circle {
  stroke: rgba(255, 255, 255, 0.24);
  stroke-width: 1.4;
}
.mxac-root .mxac-password-strength-mark circle + circle {
  fill: currentColor;
  fill-opacity: 0.16;
  stroke: currentColor;
  transform: scale(0);
  transform-origin: 10px 10px;
  transition: transform 0.45s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.mxac-root .mxac-password-strength-mark path {
  stroke: currentColor;
  stroke-dasharray: 12;
  stroke-dashoffset: 12;
  stroke-width: 2;
  opacity: 0;
  transition:
    stroke-dashoffset 0.3s 0.1s cubic-bezier(0.3, 0, 0.2, 1),
    opacity 0.1s 0.1s linear;
}
.mxac-root .mxac-password-strength-hint[data-met] circle + circle { transform: none; }
.mxac-root .mxac-password-strength-hint[data-met] path { opacity: 1; stroke-dashoffset: 0; }

.mxac-root .mxac-password-strength-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@container (max-height: 300px) {
  .mxac-root .mxac-password-strength-panel { padding: 0.7em 0; }
  .mxac-root .mxac-password-strength-label { margin-bottom: 0.5em; }
  .mxac-root .mxac-password-strength-meter { margin-top: 0.75em; }
  .mxac-root .mxac-password-strength-hints { margin-top: 0.85em; gap: 0.35em 0.8em; }
}
@container (max-height: 200px) {
  /* The input keeps its name through the hidden label. */
  .mxac-root .mxac-password-strength-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .mxac-root .mxac-password-strength-hints { gap: 0.2em 0.8em; margin-top: 0.7em; }
}
@container (max-width: 340px) and (min-height: 380px) {
  .mxac-root .mxac-password-strength { font-size: 14px; }
  .mxac-root .mxac-password-strength-hints { gap: 0.75em; grid-template-columns: minmax(0, 1fr); }
}
`,
};
