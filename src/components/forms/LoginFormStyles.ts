const SANS = `"Avenir Next", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif`;

/** Paper lit from below by its flame. */
const LANTERN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 76'%3E%3Cdefs%3E%3ClinearGradient id='p' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23d9622f'/%3E%3Cstop offset='.45' stop-color='%23ff9c45'/%3E%3Cstop offset='.85' stop-color='%23ffe08a'/%3E%3Cstop offset='1' stop-color='%23fff6cf'/%3E%3C/linearGradient%3E%3ClinearGradient id='s' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0' stop-color='%23932f16' stop-opacity='.5'/%3E%3Cstop offset='.3' stop-color='%23932f16' stop-opacity='0'/%3E%3Cstop offset='.72' stop-color='%23932f16' stop-opacity='0'/%3E%3Cstop offset='1' stop-color='%23932f16' stop-opacity='.42'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath id='b' d='M4 24C4 8 16 1 30 1s26 7 26 23c0 15-7 28-9 44-5 3-29 3-34 0C11 52 4 39 4 24Z' fill='url(%23p)'/%3E%3Cpath d='M4 24C4 8 16 1 30 1s26 7 26 23c0 15-7 28-9 44-5 3-29 3-34 0C11 52 4 39 4 24Z' fill='url(%23s)'/%3E%3Cpath d='M21 2C15 20 18 48 22 70M39 2c6 18 3 46-1 68' fill='none' stroke='%23a63d17' stroke-opacity='.3'/%3E%3Cellipse cx='30' cy='68' rx='17' ry='4' fill='%23fffbe6'/%3E%3Cellipse cx='30' cy='68' rx='17' ry='4' fill='none' stroke='%238a3513' stroke-opacity='.55'/%3E%3C/svg%3E")`;

export const loginFormStyles = {
  id: "login-form",
  css: `
.mxac-root .mxac-login-form {
  /* The colour for letters and lines on the glass, which has to be light whatever was picked. */
  --mxac-login-form-tint: color-mix(in oklab, var(--mxac-login-form-color), #fff 30%);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a4661;
  color: #fff;
  font-family: ${SANS};
  font-size: clamp(12.5px, min(3.9cqw, 3.4cqh), 17px);
  line-height: 1.3;
}
@supports (color: oklch(from red l c h)) {
  .mxac-root .mxac-login-form { --mxac-login-form-tint: oklch(from var(--mxac-login-form-color) max(l, 0.8) c h); }
}

/* ---- the scene ---- */
.mxac-root .mxac-login-form-scene {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.mxac-root .mxac-login-form-land {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.mxac-root .mxac-login-form-rise {
  --mxac-login-form-wide: calc(clamp(26px, 7.4cqmin + 1cqw, 62px) * var(--mxac-login-form-size));
  position: absolute;
  top: 0;
  width: var(--mxac-login-form-wide);
  aspect-ratio: 60 / 76;
  margin-left: calc(var(--mxac-login-form-wide) / -2);
  transform-origin: 50% 0;
  animation:
    mxac-login-form-rise 40s linear infinite,
    mxac-login-form-sway 9s ease-in-out infinite;
}
/* They start small over the far shore and come closer as they climb. */
@keyframes mxac-login-form-rise {
  0% { opacity: 0; scale: 0.45; translate: 0 80cqh; }
  9% { opacity: 1; }
  92% { opacity: 1; }
  100% { opacity: 0; scale: 1.08; translate: var(--mxac-login-form-drift) -24cqh; }
}
@keyframes mxac-login-form-sway {
  0%, 100% { rotate: -5deg; }
  50% { rotate: 5deg; }
}
/* Nearly three times as wide as its parent, which leaves room for the halo. */
.mxac-root .mxac-login-form-lantern {
  position: absolute;
  inset: -75% -95%;
  background:
    ${LANTERN} center / 34.5% 40% no-repeat,
    radial-gradient(closest-side, rgba(255, 178, 84, 0.5), rgba(255, 150, 70, 0.16) 48%, transparent);
}

/* ---- the panel: two sides that turn on their own, each with its own glass ---- */
.mxac-root .mxac-login-form-scroll {
  position: absolute;
  inset: 0;
  display: grid;
  overflow: hidden auto;
  overscroll-behavior: auto;
  scrollbar-width: none;
}
.mxac-root .mxac-login-form-panel {
  display: grid;
  width: min(23.5em, 100cqw - 24px);
  margin: auto;
  padding: 10px 0;
}
.mxac-root .mxac-login-form-face {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 1.55em 1.6em 1.25em;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.95em;
  border: 0;
  border-radius: 1.7em;
  background:
    linear-gradient(140deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.03) 42%, rgba(255, 255, 255, 0.09)),
    rgba(10, 36, 54, 0.5);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.2),
    inset 0 1.5px 0 rgba(255, 255, 255, 0.45),
    0 1.6em 3.4em -0.9em rgba(4, 16, 28, 0.66);
  color: #fff;
  grid-area: 1 / 1;
  -webkit-backdrop-filter: blur(15px) saturate(1.45);
  backdrop-filter: blur(15px) saturate(1.45);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform: perspective(64em) rotateY(0deg);
  transition:
    transform 0.85s cubic-bezier(0.45, 0.05, 0.2, 1),
    visibility 0s;
}
.mxac-root .mxac-login-form-face:not([data-shown]) {
  visibility: hidden;
  transition-delay: 0s, 0.85s;
}
.mxac-root .mxac-login-form-face[data-side="login"]:not([data-shown]) { transform: perspective(64em) rotateY(180deg); }
.mxac-root .mxac-login-form-face[data-side="register"]:not([data-shown]) { transform: perspective(64em) rotateY(-180deg); }

.mxac-root .mxac-login-form-head {
  display: flex;
  align-items: center;
  gap: 0.85em;
}
.mxac-root .mxac-login-form-logo {
  display: grid;
  width: 2.9em;
  height: 2.9em;
  flex: none;
  place-items: center;
  border-radius: 0.95em;
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.08));
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.24);
  color: var(--mxac-login-form-tint);
}
.mxac-root .mxac-login-form-logo svg {
  display: block;
  width: 1.75em;
  height: 1.75em;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.6;
}
.mxac-root .mxac-login-form-title {
  outline: none;
  font-size: 1.5em;
  font-weight: 650;
  letter-spacing: -0.01em;
  line-height: 1.2;
}
.mxac-root .mxac-login-form-subtitle {
  color: rgba(255, 255, 255, 0.86);
  font-size: max(0.92em, 11.5px);
}

/* ---- fields ---- */
.mxac-root .mxac-login-form-fields { display: grid; gap: 0.7em; }
.mxac-root .mxac-login-form-field {
  position: relative;
  height: max(3.35em, 44px);
}
.mxac-root .mxac-login-form-input {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: none;
  height: 100%;
  min-height: 0;
  margin: 0;
  padding: 1.05em 0.95em 0;
  appearance: none;
  border: 1.5px solid rgba(255, 255, 255, 0.26);
  border-radius: 0.95em;
  outline: none;
  background: rgba(6, 26, 40, 0.34);
  box-shadow: none;
  color: #fff;
  caret-color: var(--mxac-login-form-tint);
  font: 500 1.03em / 1.3 ${SANS};
  letter-spacing: 0;
  text-align: start;
  text-overflow: ellipsis;
  text-transform: none;
  transition:
    border-color 0.25s ease,
    background-color 0.25s ease,
    box-shadow 0.25s ease;
}
.mxac-root .mxac-login-form-field[data-secret] .mxac-login-form-input { padding-inline-end: 2.9em; }
.mxac-root .mxac-login-form-input::placeholder { color: transparent; opacity: 0; }
.mxac-root .mxac-login-form-input::-ms-reveal { display: none; }
.mxac-root .mxac-login-form-input:hover { border-color: rgba(255, 255, 255, 0.5); }
.mxac-root .mxac-login-form-input:focus,
.mxac-root .mxac-login-form-field[data-active] .mxac-login-form-input {
  border-color: var(--mxac-login-form-tint);
  background: rgba(6, 26, 40, 0.52);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mxac-login-form-color) 28%, transparent);
}
.mxac-root .mxac-login-form-field[data-wrong] .mxac-login-form-input { border-color: #ff9d8f; }
.mxac-root .mxac-login-form-field[data-wrong] .mxac-login-form-input:focus { box-shadow: 0 0 0 3px rgba(255, 140, 124, 0.32); }
/* The browser paints its own pale box behind filled-in values; a delay that never ends holds it off. */
.mxac-root .mxac-login-form-input:-webkit-autofill {
  -webkit-text-fill-color: #fff;
  transition: background-color 99999s 99999s, border-color 0.25s ease, box-shadow 0.25s ease;
}
@media (pointer: coarse) {
  /* iOS zooms the page into smaller inputs. */
  .mxac-root .mxac-login-form-input { font-size: 16px; }
}
.mxac-root .mxac-login-form-label {
  position: absolute;
  top: 50%;
  left: calc(1em + 1.5px);
  display: block;
  width: auto;
  margin: 0;
  padding: 0;
  color: rgba(255, 255, 255, 0.9);
  cursor: text;
  font: 500 1.03em / 1.3 ${SANS};
  letter-spacing: 0;
  pointer-events: none;
  text-transform: none;
  transform: translateY(-50%);
  transform-origin: 0 50%;
  transition:
    transform 0.32s cubic-bezier(0.25, 1.1, 0.4, 1),
    color 0.25s ease;
  white-space: nowrap;
}
.mxac-root .mxac-login-form-input:focus + .mxac-login-form-label,
.mxac-root .mxac-login-form-input:not(:placeholder-shown) + .mxac-login-form-label,
.mxac-root .mxac-login-form-field[data-float] .mxac-login-form-label {
  transform: translateY(calc(-50% - 0.82em)) scale(0.8);
}
.mxac-root .mxac-login-form-input:-webkit-autofill + .mxac-login-form-label { transform: translateY(calc(-50% - 0.82em)) scale(0.8); }
.mxac-root .mxac-login-form-input:focus + .mxac-login-form-label,
.mxac-root .mxac-login-form-field[data-active] .mxac-login-form-label { color: var(--mxac-login-form-tint); }
.mxac-root .mxac-login-form-error {
  position: absolute;
  top: 0.55em;
  right: 1.1em;
  color: #ffc0b5;
  font-size: max(0.82em, 11px);
  font-weight: 600;
  line-height: 1.3;
  pointer-events: none;
}
.mxac-root .mxac-login-form-field[data-secret] .mxac-login-form-error { right: 4.1em; }
.mxac-root .mxac-login-form-example {
  position: absolute;
  right: 3em;
  bottom: 0.58em;
  left: calc(0.98em + 1.5px);
  overflow: hidden;
  font-size: 1.03em;
  font-weight: 500;
  line-height: 1.3;
  pointer-events: none;
  white-space: nowrap;
}
.mxac-root .mxac-login-form-field[data-active] .mxac-login-form-example::after {
  content: "";
  display: inline-block;
  width: 1.5px;
  height: 1.1em;
  margin-inline-start: 1px;
  background: var(--mxac-login-form-color);
  vertical-align: -0.16em;
}
.mxac-root .mxac-login-form-eye {
  position: absolute;
  top: 50%;
  right: 0.45em;
  display: grid;
  width: max(2.5em, 32px);
  height: max(2.5em, 32px);
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  place-items: center;
  appearance: none;
  border: 0;
  border-radius: 0.7em;
  outline: none;
  background: transparent;
  box-shadow: none;
  color: rgba(255, 255, 255, 0.86);
  cursor: pointer;
  font-size: 1em;
  line-height: 1;
  transform: translateY(-50%);
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.mxac-root .mxac-login-form-eye svg { display: block; width: 1.35em; height: 1.35em; }
.mxac-root .mxac-login-form-eye:hover { background: rgba(255, 255, 255, 0.14); color: #fff; }
.mxac-root .mxac-login-form-eye:focus-visible { box-shadow: 0 0 0 2px var(--mxac-login-form-tint); color: #fff; }

/* ---- below the fields ---- */
.mxac-root .mxac-login-form-row {
  display: flex;
  min-height: 1.5em;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.2em 1em;
  color: rgba(255, 255, 255, 0.92);
  font-size: max(0.92em, 11.5px);
}
.mxac-root .mxac-login-form-remember {
  display: inline-flex;
  width: auto;
  margin: 0;
  padding: 0;
  align-items: center;
  gap: 0.6em;
  color: inherit;
  cursor: pointer;
  font: inherit;
  letter-spacing: 0;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-login-form-box {
  position: static;
  display: grid;
  width: 1.35em;
  height: 1.35em;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  flex: none;
  place-items: center;
  appearance: none;
  border: 1.5px solid rgba(255, 255, 255, 0.6);
  border-radius: 0.4em;
  outline: none;
  background: rgba(6, 26, 40, 0.34);
  box-shadow: none;
  cursor: pointer;
  font-size: 1em;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}
.mxac-root .mxac-login-form-box::before {
  content: "";
  width: 0.34em;
  height: 0.66em;
  margin-top: -0.14em;
  border: solid var(--mxac-login-form-on);
  border-width: 0 0.15em 0.15em 0;
  opacity: 0;
  transform: rotate(42deg) scale(0.4);
  transition:
    transform 0.3s cubic-bezier(0.2, 1.7, 0.4, 1),
    opacity 0.15s ease;
}
.mxac-root .mxac-login-form-box:checked { border-color: var(--mxac-login-form-tint); background: var(--mxac-login-form-color); }
.mxac-root .mxac-login-form-box:checked::before { opacity: 1; transform: rotate(42deg) scale(1); }
.mxac-root .mxac-login-form-box:focus-visible { box-shadow: 0 0 0 3px color-mix(in srgb, var(--mxac-login-form-color) 60%, transparent); }
.mxac-root .mxac-login-form-failed { color: #ffc0b5; font-weight: 600; }
.mxac-root .mxac-login-form-failed:empty { display: none; }

.mxac-root .mxac-login-form-submit {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  height: max(3.1em, 40px);
  min-height: 0;
  margin: 0;
  padding: 0 1em;
  flex: none;
  flex-direction: row-reverse;
  align-items: center;
  justify-content: center;
  gap: 0.6em;
  appearance: none;
  border: 0;
  border-radius: 0.95em;
  outline: none;
  background:
    linear-gradient(rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 60%),
    var(--mxac-login-form-color);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 0.7em 1.5em -0.6em color-mix(in srgb, var(--mxac-login-form-color) 75%, transparent);
  color: var(--mxac-login-form-on);
  cursor: pointer;
  font: 650 1.05em / 1.2 ${SANS};
  letter-spacing: 0;
  text-align: center;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    transform 0.35s cubic-bezier(0.2, 1.4, 0.4, 1),
    filter 0.25s ease;
}
.mxac-root .mxac-login-form-submit:is([data-status="pending"], [data-status="done"]) { flex-direction: row; cursor: default; }
.mxac-root .mxac-login-form-submit:not([aria-disabled]):hover { filter: brightness(1.07); transform: translateY(-1px); }
.mxac-root .mxac-login-form-submit:not([aria-disabled]):active { transform: scale(0.985); transition-duration: 0.08s; }
.mxac-root .mxac-login-form-submit:focus-visible { box-shadow: 0 0 0 3px rgba(8, 30, 46, 0.9), 0 0 0 5px #fff; }
.mxac-root .mxac-login-form-submit svg {
  display: block;
  flex: none;
  width: 1.25em;
  height: 1.25em;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2.1;
  transition: transform 0.35s cubic-bezier(0.2, 1.4, 0.4, 1);
}
.mxac-root .mxac-login-form-submit:not([aria-disabled]):hover svg { transform: translateX(0.25em); }
.mxac-root .mxac-login-form-submit .mxac-login-form-spin { animation: mxac-login-form-spin 0.9s linear infinite; }
@keyframes mxac-login-form-spin { to { transform: rotate(360deg); } }
.mxac-root .mxac-login-form-tick { stroke-dasharray: 22; stroke-dashoffset: 0; transition: stroke-dashoffset 0.45s cubic-bezier(0.4, 0, 0.2, 1); }
@starting-style {
  .mxac-root .mxac-login-form-tick { stroke-dashoffset: 22; }
}
.mxac-root .mxac-login-form-foot {
  color: rgba(255, 255, 255, 0.9);
  font-size: max(0.95em, 11.5px);
  text-align: center;
}
.mxac-root .mxac-login-form-turn {
  display: inline;
  width: auto;
  min-width: 0;
  height: auto;
  min-height: 0;
  margin: 0;
  padding: 0.3em 0.25em;
  appearance: none;
  border: 0;
  border-radius: 0.4em;
  outline: none;
  background: none;
  box-shadow: none;
  color: var(--mxac-login-form-tint);
  cursor: pointer;
  font: 650 1em / 1.3 ${SANS};
  letter-spacing: 0;
  text-decoration: underline transparent;
  text-transform: none;
  text-underline-offset: 0.22em;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition: text-decoration-color 0.2s ease;
}
.mxac-root .mxac-login-form-turn:hover { text-decoration-color: currentColor; }
.mxac-root .mxac-login-form-turn:focus-visible { box-shadow: 0 0 0 2px var(--mxac-login-form-tint); }
.mxac-root .mxac-login-form-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ---- low boxes: a tighter panel, with the fields side by side where that fits ---- */
@container (max-height: 380px) {
  .mxac-root .mxac-login-form { font-size: 13px; }
  .mxac-root .mxac-login-form-face { padding: 1.1em 1.25em 0.8em; gap: 0.6em; border-radius: 1.4em; }
  .mxac-root .mxac-login-form-logo { width: 2.3em; height: 2.3em; border-radius: 0.75em; }
  .mxac-root .mxac-login-form-fields { gap: 0.55em; }
  .mxac-root .mxac-login-form-field { height: 42px; }
  .mxac-root .mxac-login-form-submit { height: 38px; }
}
@container (max-height: 300px) {
  .mxac-root .mxac-login-form-logo,
  .mxac-root .mxac-login-form-subtitle { display: none; }
  .mxac-root .mxac-login-form-title { font-size: 1.2em; }
  .mxac-root .mxac-login-form-face { padding-top: 0.8em; gap: 0.45em; }
  .mxac-root .mxac-login-form-field { height: 39px; }
  .mxac-root .mxac-login-form-submit { height: 34px; }
  .mxac-root .mxac-login-form-panel { padding: 6px 0; }
  .mxac-root .mxac-login-form-face[data-side="register"] .mxac-login-form-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mxac-root .mxac-login-form-face[data-side="register"] .mxac-login-form-field[data-secret] { grid-column: 1 / -1; }
}
@container (max-height: 200px) {
  .mxac-root .mxac-login-form-panel { width: min(38em, 100cqw - 16px); padding: 6px 0; }
}
@container (max-height: 200px) and (min-width: 300px) {
  .mxac-root .mxac-login-form-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
`,
};
