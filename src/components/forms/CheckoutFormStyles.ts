const SANS = `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

export const checkoutFormStyles = {
  id: "checkout-form",
  css: `
/*
 * Registered, so the card fades from one network's colours to the next. Only the surfaces that
 * show them fade: an inherited transition would restyle the whole form on every frame.
 */
@property --mxac-checkout-form-a { syntax: "<color>"; inherits: false; initial-value: #4b5bd6; }
@property --mxac-checkout-form-b { syntax: "<color>"; inherits: false; initial-value: #9a4bdc; }
@property --mxac-checkout-form-c { syntax: "<color>"; inherits: false; initial-value: #f27aa8; }

.mxac-root .mxac-checkout-form {
  --mxac-checkout-form-tone-a: var(--mxac-checkout-form-from);
  --mxac-checkout-form-tone-b: var(--mxac-checkout-form-to);
  --mxac-checkout-form-tone-c: color-mix(in srgb, var(--mxac-checkout-form-to) 45%, #ffc2b0);
  --mxac-checkout-form-card: min(40cqw, (100cqh - 64px) * 1.586, 400px);
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden auto;
  background: var(--mxac-checkout-form-bg);
  color: #1d2340;
  font-family: ${SANS};
  font-size: clamp(13px, min(1.7cqw, 3.9cqh), 16px);
  line-height: 1.3;
}
.mxac-root .mxac-checkout-form[data-network="aurora"] {
  --mxac-checkout-form-tone-a: #2b3bbf;
  --mxac-checkout-form-tone-b: #7a3ce0;
  --mxac-checkout-form-tone-c: #e85fb4;
}
.mxac-root .mxac-checkout-form[data-network="ember"] {
  --mxac-checkout-form-tone-a: #55206f;
  --mxac-checkout-form-tone-b: #b83a80;
  --mxac-checkout-form-tone-c: #ffa08c;
}
.mxac-root .mxac-checkout-form[data-network="slate"] {
  --mxac-checkout-form-tone-a: #1b2336;
  --mxac-checkout-form-tone-b: #3c4c6e;
  --mxac-checkout-form-tone-c: #7d93ba;
}
.mxac-root .mxac-checkout-form[data-network="lagoon"] {
  --mxac-checkout-form-tone-a: #0a4f63;
  --mxac-checkout-form-tone-b: #0b8480;
  --mxac-checkout-form-tone-c: #62cf9c;
}

.mxac-root .mxac-checkout-form-side,
.mxac-root .mxac-checkout-form-code,
.mxac-root .mxac-checkout-form-submit {
  --mxac-checkout-form-a: var(--mxac-checkout-form-tone-a);
  --mxac-checkout-form-b: var(--mxac-checkout-form-tone-b);
  --mxac-checkout-form-c: var(--mxac-checkout-form-tone-c);
  transition:
    --mxac-checkout-form-a 0.7s ease,
    --mxac-checkout-form-b 0.7s ease,
    --mxac-checkout-form-c 0.7s ease;
}

.mxac-root .mxac-checkout-form-layout {
  display: grid;
  width: min(60em, 100cqw - 2.5em);
  margin: auto;
  padding: 10px 0;
  align-items: center;
  grid-template-columns: var(--mxac-checkout-form-card) minmax(0, 1fr);
}

/* ---- the card ---- */
.mxac-root .mxac-checkout-form-scene {
  position: relative;
  z-index: 1;
  width: var(--mxac-checkout-form-card);
  aspect-ratio: 1.586;
  /* Everything on the card is sized from its width. */
  font-size: calc(var(--mxac-checkout-form-card) / 21);
  perspective: 60em;
  pointer-events: none;
}
.mxac-root .mxac-checkout-form-float {
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  animation: mxac-checkout-form-float 7s -2.1s ease-in-out infinite;
}
@keyframes mxac-checkout-form-float {
  0%, 100% { transform: translateY(-0.22em) rotateX(1.5deg) rotateY(-4deg); }
  50% { transform: translateY(0.22em) rotateX(-1.5deg) rotateY(4deg); }
}
.mxac-root .mxac-checkout-form-card {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.85s cubic-bezier(0.3, 1.25, 0.4, 1);
}
.mxac-root .mxac-checkout-form-card[data-flipped] {
  transform: rotateY(180deg);
}
.mxac-root .mxac-checkout-form-side {
  position: absolute;
  inset: 0;
  overflow: hidden;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  border-radius: 1.15em;
  background:
    radial-gradient(90% 130% at 100% 0%, var(--mxac-checkout-form-c), transparent 62%),
    linear-gradient(120deg, var(--mxac-checkout-form-a), var(--mxac-checkout-form-b));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.35),
    0 1.6em 2em -1.3em color-mix(in srgb, var(--mxac-checkout-form-a) 75%, transparent);
  color: #fff;
}
.mxac-root .mxac-checkout-form-back {
  transform: rotateY(180deg);
}
.mxac-root .mxac-checkout-form-lines {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: rgba(255, 255, 255, 0.17);
  stroke-width: 0.7;
}
.mxac-root .mxac-checkout-form-sheen {
  position: absolute;
  top: -20%;
  left: -45%;
  width: 34%;
  height: 140%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transform: translateX(0) rotate(14deg);
  animation: mxac-checkout-form-sheen 7s -1.1s ease-in-out infinite;
}
@keyframes mxac-checkout-form-sheen {
  0%, 45% { transform: translateX(0) rotate(14deg); }
  80%, 100% { transform: translateX(540%) rotate(14deg); }
}
.mxac-root .mxac-checkout-form-chip {
  position: absolute;
  top: 2.6em;
  left: 1.5em;
  display: block;
  width: 2.9em;
  height: 2.2em;
}
.mxac-root .mxac-checkout-form-waves {
  position: absolute;
  top: 2.95em;
  left: 4.9em;
  display: block;
  width: 1.5em;
  height: 1.5em;
  fill: none;
  stroke: rgba(255, 255, 255, 0.85);
  stroke-linecap: round;
  stroke-width: 2;
}
.mxac-root .mxac-checkout-form-mark {
  position: absolute;
  top: 1.25em;
  right: 1.4em;
  display: block;
  width: 3.9em;
  height: 2.4em;
  overflow: visible;
}
.mxac-root .mxac-checkout-form-mark circle {
  fill: rgba(255, 255, 255, 0.5);
  transition: transform 0.7s cubic-bezier(0.3, 1.4, 0.4, 1);
}
.mxac-root .mxac-checkout-form-mark circle + circle { fill: rgba(255, 255, 255, 0.32); }
.mxac-root .mxac-checkout-form-mark path { fill: rgba(255, 255, 255, 0.55); transition: opacity 0.4s ease; }
/* Until a number is known the two circles are one. */
.mxac-root .mxac-checkout-form[data-network="standard"] .mxac-checkout-form-mark circle { transform: translateX(7.5px); }
.mxac-root .mxac-checkout-form[data-network="standard"] .mxac-checkout-form-mark circle + circle { transform: translateX(-7.5px); }
.mxac-root .mxac-checkout-form[data-network="standard"] .mxac-checkout-form-mark path { opacity: 0; }

.mxac-root .mxac-checkout-form-slot {
  position: absolute;
  color: #fff;
  text-shadow: 0 1px 2px rgba(10, 8, 40, 0.28);
}
.mxac-root .mxac-checkout-form-slot::before {
  content: "";
  position: absolute;
  inset: -0.45em -0.6em;
  border: 1px solid rgba(255, 255, 255, 0.75);
  border-radius: 0.5em;
  background: rgba(255, 255, 255, 0.09);
  opacity: 0;
  transform: scale(1.06, 1.2);
  transition:
    opacity 0.25s ease,
    transform 0.45s cubic-bezier(0.2, 1.1, 0.3, 1);
}
.mxac-root .mxac-checkout-form-slot[data-active]::before {
  opacity: 1;
  transform: none;
}
.mxac-root .mxac-checkout-form-digits {
  top: 6.15em;
  right: 1.5em;
  left: 1.5em;
  display: flex;
  justify-content: space-between;
  font-family: ui-monospace, "SF Mono", "Cascadia Mono", Consolas, Menlo, monospace;
  font-weight: 500;
}
.mxac-root .mxac-checkout-form-digits span {
  font-size: 1.42em;
  line-height: 1.25;
}
.mxac-root .mxac-checkout-form-digits[data-long] span { font-size: 1.2em; line-height: 1.48; }
.mxac-root .mxac-checkout-form-digits .mxac-checkout-form-digit {
  display: inline-block;
  font-size: 1em;
  line-height: inherit;
  transition:
    opacity 0.25s ease,
    transform 0.4s cubic-bezier(0.2, 1.4, 0.4, 1);
}
@starting-style {
  .mxac-root .mxac-checkout-form-digit[data-on] {
    opacity: 0;
    transform: translateY(0.45em);
  }
}
.mxac-root .mxac-checkout-form-digit:not([data-on]) { opacity: 0.55; }
.mxac-root .mxac-checkout-form-caption {
  display: block;
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.66em;
  line-height: 1.3;
}
.mxac-root .mxac-checkout-form-value {
  display: block;
  overflow: hidden;
  font-size: 0.98em;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-checkout-form-value:not([data-on]) { opacity: 0.62; }
.mxac-root .mxac-checkout-form-holder {
  bottom: 1.2em;
  left: 1.5em;
  max-width: 12.6em;
}
.mxac-root .mxac-checkout-form-expiry {
  right: 1.5em;
  bottom: 1.2em;
}
.mxac-root .mxac-checkout-form-stripe {
  position: absolute;
  top: 1.5em;
  right: 0;
  left: 0;
  height: 2.5em;
  background: linear-gradient(#17162a, #2b2941 60%, #1b1a2f);
}
.mxac-root .mxac-checkout-form-strip {
  position: absolute;
  top: 5.4em;
  right: 1.5em;
  left: 1.5em;
  display: flex;
  height: 2.3em;
  align-items: center;
  justify-content: flex-end;
  border-radius: 0.3em;
  background: repeating-linear-gradient(-12deg, #fff 0 0.28em, #ece9f6 0.28em 0.56em);
}
.mxac-root .mxac-checkout-form-code {
  display: flex;
  min-width: 4em;
  height: 100%;
  padding: 0 0.8em;
  align-items: center;
  justify-content: center;
  border-radius: 0 0.3em 0.3em 0;
  background: #fff;
  box-shadow: inset 0 0 0 0.12em var(--mxac-checkout-form-b);
  color: #1d2340;
  font: 600 1.15em / 1 ui-monospace, "SF Mono", "Cascadia Mono", Consolas, Menlo, monospace;
  letter-spacing: 0.1em;
}
.mxac-root .mxac-checkout-form-code-name {
  position: absolute;
  top: 9em;
  right: 2em;
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.85em;
}
.mxac-root .mxac-checkout-form-back .mxac-checkout-form-mark { top: auto; bottom: 1.1em; right: auto; left: 1.4em; }

/* ---- the form ---- */
.mxac-root .mxac-checkout-form-panel {
  display: grid;
  margin: 0 0 0 -2.4em;
  padding: 1.35em 1.6em 1.5em 4.2em;
  border: 0;
  border-radius: 1.3em;
  background: #fff;
  box-shadow:
    0 0 0 1px rgba(40, 48, 110, 0.06),
    0 1.6em 3em -1.8em rgba(40, 48, 110, 0.5);
  gap: 0.85em 1em;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.mxac-root .mxac-checkout-form-row { position: relative; }
.mxac-root .mxac-checkout-form-wide { grid-column: 1 / -1; }
.mxac-root .mxac-checkout-form-head {
  display: flex;
  margin-bottom: 0.35em;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.6em;
}
.mxac-root .mxac-checkout-form-label,
.mxac-root .mxac-checkout-form-error {
  display: block;
  width: auto;
  margin: 0;
  padding: 0;
  font: 600 max(0.82em, 11px) / 1.3 ${SANS};
  letter-spacing: 0;
  text-align: start;
  text-transform: none;
  white-space: nowrap;
}
.mxac-root .mxac-checkout-form-label { color: #454d73; cursor: pointer; }
.mxac-root .mxac-checkout-form-error {
  overflow: hidden;
  color: #c2203c;
  font-weight: 500;
  text-overflow: ellipsis;
}
.mxac-root .mxac-checkout-form-input {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: none;
  height: max(2.55em, 36px);
  min-height: 0;
  margin: 0;
  padding: 0 0.8em;
  appearance: none;
  border: 1.5px solid #d3d8ec;
  border-radius: 0.65em;
  outline: none;
  background: #f8f9fe;
  box-shadow: none;
  color: #171c36;
  font: 500 1em / 1.3 ${SANS};
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
  text-align: start;
  text-overflow: ellipsis;
  text-transform: none;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}
.mxac-root .mxac-checkout-form-input::placeholder { color: #727a9c; font-weight: 400; opacity: 1; }
.mxac-root .mxac-checkout-form-input:hover { border-color: #b3bbdd; }
.mxac-root .mxac-checkout-form-input:focus {
  /* Not the card's colours: those may look like the error state. */
  border-color: var(--mxac-checkout-form-from);
  background: #fff;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mxac-checkout-form-from) 20%, transparent);
}
.mxac-root .mxac-checkout-form-input[aria-invalid="true"] { border-color: #d6405a; background: #fff6f7; }
.mxac-root .mxac-checkout-form-input[aria-invalid="true"]:focus { box-shadow: 0 0 0 3px rgba(214, 64, 90, 0.2); }
.mxac-root .mxac-checkout-form-input:-webkit-autofill {
  -webkit-box-shadow: inset 0 0 0 60px #f1f3ff;
  -webkit-text-fill-color: #171c36;
}
@media (pointer: coarse) {
  /* iOS zooms the page into smaller inputs. */
  .mxac-root .mxac-checkout-form-input { font-size: 16px; }
}
.mxac-root .mxac-checkout-form-submit {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  height: max(2.9em, 40px);
  margin: 0.25em 0 0;
  padding: 0 1em;
  align-items: center;
  justify-content: center;
  gap: 0.6em;
  appearance: none;
  border: 0;
  border-radius: 0.75em;
  outline: none;
  background: linear-gradient(100deg, var(--mxac-checkout-form-a), var(--mxac-checkout-form-b));
  box-shadow: 0 0.8em 1.3em -0.9em var(--mxac-checkout-form-b);
  color: #fff;
  cursor: pointer;
  font: 600 1em / 1.2 ${SANS};
  grid-column: 1 / -1;
  letter-spacing: 0;
  text-align: center;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    --mxac-checkout-form-a 0.7s ease,
    --mxac-checkout-form-b 0.7s ease,
    transform 0.35s cubic-bezier(0.2, 1.2, 0.3, 1),
    filter 0.25s ease;
}
.mxac-root .mxac-checkout-form-submit:hover { filter: brightness(1.1); transform: translateY(-1px); }
.mxac-root .mxac-checkout-form-submit:active { transform: scale(0.985); transition-duration: 0.08s; }
.mxac-root .mxac-checkout-form-submit:focus-visible { box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--mxac-checkout-form-b); }
.mxac-root .mxac-checkout-form-submit[aria-disabled="true"] { cursor: default; filter: none; transform: none; }
.mxac-root .mxac-checkout-form-submit svg {
  display: block;
  flex: none;
  width: 1.2em;
  height: 1.2em;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}
.mxac-root .mxac-checkout-form-spin { animation: mxac-checkout-form-spin 0.9s linear infinite; }
@keyframes mxac-checkout-form-spin { to { transform: rotate(360deg); } }
.mxac-root .mxac-checkout-form-tick { stroke-dasharray: 22; stroke-dashoffset: 0; transition: stroke-dashoffset 0.45s cubic-bezier(0.4, 0, 0.2, 1); }
@starting-style {
  .mxac-root .mxac-checkout-form-tick { stroke-dashoffset: 22; }
}
.mxac-root .mxac-checkout-form-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Tall and narrow: the card lies over the top edge of the form. */
@container (max-width: 620px) {
  .mxac-root .mxac-checkout-form {
    --mxac-checkout-form-card: min(100cqw - 52px, (100cqh - 296px) * 1.586, 330px);
    font-size: 14px;
  }
  .mxac-root .mxac-checkout-form-layout {
    width: min(27em, 100cqw - 24px);
    padding: 12px 0;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
  }
  .mxac-root .mxac-checkout-form-panel {
    width: 100%;
    margin: calc(var(--mxac-checkout-form-card) / 1.586 * -0.34) 0 0;
    padding: calc(var(--mxac-checkout-form-card) / 1.586 * 0.34 + 1.1em) 1em 1em;
    gap: 0.7em 0.8em;
  }
}

/* No room for a whole card: it becomes a strip that stays in view while the form scrolls. */
@container (max-width: 620px) and (max-height: 425px), (max-height: 300px) {
  .mxac-root .mxac-checkout-form { font-size: 13px; }
  .mxac-root .mxac-checkout-form-layout {
    width: min(38em, 100cqw - 16px);
    margin: auto;
    padding: 0 0 8px;
    align-content: start;
    grid-template-columns: minmax(0, 1fr);
    justify-items: stretch;
  }
  .mxac-root .mxac-checkout-form-scene {
    position: sticky;
    top: 0;
    width: 100%;
    height: 62px;
    padding-top: 8px;
    aspect-ratio: auto;
    font-size: 13px;
  }
  /* Covers the form that scrolls away behind the strip. */
  .mxac-root .mxac-checkout-form-scene::before {
    content: "";
    position: absolute;
    inset: 0 -8px 50%;
    background: var(--mxac-checkout-form-bg);
  }
  .mxac-root .mxac-checkout-form-float { animation: none; }
  .mxac-root .mxac-checkout-form-card[data-flipped] { transform: rotateX(180deg); }
  .mxac-root .mxac-checkout-form-back { transform: rotateX(180deg); }
  .mxac-root .mxac-checkout-form-side { border-radius: 12px; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22), 0 6px 10px -6px rgba(25, 25, 70, 0.55); }
  .mxac-root .mxac-checkout-form-chip,
  .mxac-root .mxac-checkout-form-waves,
  .mxac-root .mxac-checkout-form-caption,
  .mxac-root .mxac-checkout-form-slot::before { display: none; }
  .mxac-root .mxac-checkout-form-digits { top: 7px; right: auto; left: 12px; gap: 0.5em; }
  .mxac-root .mxac-checkout-form-digits span,
  .mxac-root .mxac-checkout-form-digits[data-long] span { font-size: 15px; line-height: 20px; }
  .mxac-root .mxac-checkout-form-holder { bottom: 7px; left: 12px; max-width: 60%; }
  .mxac-root .mxac-checkout-form-expiry { right: 12px; bottom: 7px; }
  .mxac-root .mxac-checkout-form-value { font-size: 12px; line-height: 16px; }
  .mxac-root .mxac-checkout-form-mark { top: 8px; right: 12px; width: 30px; height: 18px; }
  .mxac-root .mxac-checkout-form-stripe { top: 0; right: auto; left: 52px; width: 26px; height: 100%; }
  .mxac-root .mxac-checkout-form-strip { top: 12px; right: 12px; left: 96px; height: 30px; }
  .mxac-root .mxac-checkout-form-code { min-width: 54px; font-size: 15px; }
  .mxac-root .mxac-checkout-form-code-name { display: none; }
  .mxac-root .mxac-checkout-form-back .mxac-checkout-form-mark { top: 18px; bottom: auto; left: 12px; }
  .mxac-root .mxac-checkout-form-panel {
    margin: 8px 0 0;
    padding: 0.9em 1em 1em;
    border-radius: 12px;
    gap: 0.6em 0.8em;
  }
  /* Focusing a field must not leave it under the strip. */
  .mxac-root .mxac-checkout-form-input { scroll-margin-top: 92px; scroll-margin-bottom: 8px; }
}
`,
};
