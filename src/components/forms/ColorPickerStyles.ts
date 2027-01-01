const SANS = `"Avenir Next", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif`;

/** Hue on a rail beside a wide area. Used for `hue="rail"` and for every box too low for the ring. */
const railLayout = (stage: string) => `
  ${stage} .mxac-color-picker-wheel {
    display: grid;
    width: 100%;
    height: auto;
    min-height: 0;
    flex: 1;
    gap: 0.9em;
    grid-template-columns: minmax(0, 1fr) 1.5em;
  }
  ${stage} .mxac-color-picker-hues {
    position: relative;
    inset: auto;
    border-radius: 0.75em;
    background: linear-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
    grid-column: 2;
    grid-row: 1;
  }
  ${stage} .mxac-color-picker-arm {
    inset: 0;
    rotate: none;
    container-type: size;
  }
  ${stage} .mxac-color-picker-knob {
    left: 50%;
    width: 2.1em;
    height: 0.95em;
    margin: -0.475em 0 0 -1.05em;
    top: 0;
    border-radius: 0.5em;
    translate: 0 clamp(0.48em, calc(var(--mxac-color-picker-rail) * 100cqh), calc(100cqh - 0.48em));
    transition: translate var(--mxac-color-picker-glide) var(--mxac-color-picker-ease);
  }
  ${stage} .mxac-color-picker-area {
    position: relative;
    inset: auto;
    width: auto;
    height: auto;
    border-radius: 0.9em;
    grid-column: 1;
    grid-row: 1;
  }
`;

export const colorPickerStyles = {
  id: "color-picker",
  css: `
/* Registered, so the handles and the square glide together to a colour that was picked. */
@property --mxac-color-picker-turn { syntax: "<number>"; inherits: true; initial-value: 0; }

.mxac-root .mxac-color-picker {
  --mxac-color-picker-ease: cubic-bezier(0.3, 1, 0.4, 1);
  --mxac-color-picker-glide: 0.6s;
  --mxac-color-picker-panel: #ffffff;
  --mxac-color-picker-ink: #20242e;
  --mxac-color-picker-well: #f0f1f4;
  --mxac-color-picker-line: #d5d8df;
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  overflow: hidden;
  align-items: center;
  justify-content: center;
  background-color: var(--mxac-color-picker-color);
  color: var(--mxac-color-picker-on);
  font-family: ${SANS};
  font-size: clamp(9px, min(100cqw / 47, 100cqh / 29), 22px);
  gap: 2.6em;
  grid-template-columns: 20.5em 20em;
  transition:
    background-color var(--mxac-color-picker-glide) ease,
    color 0.3s ease;
}
.mxac-root .mxac-color-picker[data-theme="dark"] {
  --mxac-color-picker-panel: #1c1f27;
  --mxac-color-picker-ink: #eceef3;
  --mxac-color-picker-well: #2a2e39;
  --mxac-color-picker-line: #434957;
}
/* A handle under the finger follows at once. */
.mxac-root .mxac-color-picker[data-dragging] { --mxac-color-picker-glide: 0s; }

/* ---- the preview ---- */
.mxac-root .mxac-color-picker-preview {
  display: flex;
  height: 26em;
  padding: 0.6em 0;
  flex-direction: column;
  align-items: flex-start;
}
.mxac-root .mxac-color-picker-contrast {
  display: block;
  font-size: max(1em, 11px);
  font-weight: 500;
  line-height: 1.3;
}
.mxac-root .mxac-color-picker-hex {
  display: block;
  margin: auto 0 0 -0.04em;
  font-size: 4.9em;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.1;
  white-space: nowrap;
}
.mxac-root .mxac-color-picker-rgb {
  display: flex;
  margin-top: 0.5em;
  font-size: max(1.15em, 11px);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  gap: 1.1em;
  line-height: 1.3;
}
.mxac-root .mxac-color-picker-rgb b {
  margin-inline-end: 0.35em;
  font-weight: 500;
  opacity: 0.85;
}
.mxac-root .mxac-color-picker-copy {
  display: inline-flex;
  width: auto;
  min-width: 7.4em;
  height: max(2.7em, 28px);
  min-height: 0;
  margin: 1.4em 0 auto;
  padding: 0 1.2em 0 1em;
  align-items: center;
  justify-content: center;
  gap: 0.55em;
  appearance: none;
  border: 0;
  border-radius: 99em;
  outline: none;
  background: var(--mxac-color-picker-on);
  box-shadow: none;
  color: color-mix(in oklab, var(--mxac-color-picker-color), #14161c 45%);
  cursor: pointer;
  font: 600 max(1.05em, 12px) / 1 ${SANS};
  letter-spacing: 0;
  text-align: center;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    transform 0.35s cubic-bezier(0.2, 1.5, 0.4, 1),
    background-color 0.3s ease;
}
/* On light colours the button is dark and its text takes a pale tint instead. */
.mxac-root .mxac-color-picker[data-on="dark"] .mxac-color-picker-copy { color: color-mix(in oklab, var(--mxac-color-picker-color), #fff 55%); }
.mxac-root .mxac-color-picker-copy:hover { transform: translateY(-0.12em) scale(1.03); }
.mxac-root .mxac-color-picker-copy:active { transform: scale(0.96); transition-duration: 0.08s; }
.mxac-root .mxac-color-picker-copy svg {
  display: block;
  flex: none;
  width: 1.2em;
  height: 1.2em;
  fill: none;
  stroke: currentColor;
  stroke-linejoin: round;
  stroke-width: 2;
}
.mxac-root .mxac-color-picker-shades {
  display: flex;
  width: 100%;
  height: 4em;
  flex: none;
  align-items: stretch;
  border-radius: 1em;
  box-shadow: 0 0 0 0.14em color-mix(in srgb, var(--mxac-color-picker-on) 28%, transparent);
}
.mxac-root .mxac-color-picker-shade {
  position: relative;
  display: block;
  width: auto;
  min-width: 0;
  height: auto;
  min-height: 0;
  margin: 0;
  padding: 0;
  flex: 1;
  appearance: none;
  border: 0;
  border-radius: 0;
  outline: none;
  box-shadow: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    flex-grow 0.35s cubic-bezier(0.3, 1.2, 0.4, 1),
    background-color var(--mxac-color-picker-glide) ease;
}
.mxac-root .mxac-color-picker-shade:first-child { border-radius: 1em 0 0 1em; }
.mxac-root .mxac-color-picker-shade:last-child { border-radius: 0 1em 1em 0; }
.mxac-root .mxac-color-picker-shade:hover { flex-grow: 1.7; }
.mxac-root .mxac-color-picker-shade[aria-current]::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0.6em;
  height: 0.6em;
  margin: -0.3em;
  border-radius: 50%;
  background: var(--mxac-color-picker-on);
}
.mxac-root .mxac-color-picker-copy:focus-visible,
.mxac-root .mxac-color-picker-shade:focus-visible {
  z-index: 1;
  box-shadow:
    0 0 0 max(2px, 0.16em) var(--mxac-color-picker-color),
    0 0 0 max(4px, 0.36em) var(--mxac-color-picker-on);
}

/* ---- the panel ---- */
.mxac-root .mxac-color-picker-card {
  display: flex;
  width: 20em;
  height: 26em;
  padding: 1.4em;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  border-radius: 1.9em;
  background: var(--mxac-color-picker-panel);
  box-shadow:
    0 0.1em 0.3em rgba(10, 14, 30, 0.16),
    0 2em 3.4em -1.2em rgba(10, 14, 30, 0.5);
  color: var(--mxac-color-picker-ink);
  gap: 1em;
}
.mxac-root .mxac-color-picker-wheel {
  --mxac-color-picker-turn: var(--mxac-color-picker-hue);
  position: relative;
  width: 17.2em;
  height: 17.2em;
  flex: none;
  transition: --mxac-color-picker-turn var(--mxac-color-picker-glide) var(--mxac-color-picker-ease);
}
.mxac-root .mxac-color-picker-hues {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  outline: none;
  cursor: pointer;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}
/* The ring is its own layer: a mask on the slider would cut off the handle. */
.mxac-root .mxac-color-picker-hues::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  -webkit-mask: radial-gradient(closest-side, transparent calc(100% - 1.85em), #000 calc(100% - 1.8em));
  mask: radial-gradient(closest-side, transparent calc(100% - 1.85em), #000 calc(100% - 1.8em));
}
.mxac-root .mxac-color-picker-arm {
  position: absolute;
  inset: 0;
  display: block;
  rotate: calc(var(--mxac-color-picker-turn) * 1deg);
  pointer-events: none;
}
.mxac-root .mxac-color-picker-knob {
  position: absolute;
  top: -0.2em;
  left: 50%;
  display: block;
  width: 2.2em;
  height: 2.2em;
  margin-left: -1.1em;
  border: 0.28em solid #fff;
  border-radius: 50%;
  background: hsl(var(--mxac-color-picker-turn) 100% 50%);
  box-shadow:
    0 0 0 1px rgba(10, 14, 30, 0.16),
    0 0.2em 0.6em rgba(10, 14, 30, 0.4);
}
.mxac-root .mxac-color-picker-area {
  position: absolute;
  inset: 3.95em;
  container-type: size;
  border-radius: 0.9em;
  outline: none;
  background:
    linear-gradient(transparent, #000),
    linear-gradient(90deg, #fff, transparent),
    hsl(var(--mxac-color-picker-turn) 100% 50%);
  cursor: crosshair;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-color-picker-thumb {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: 1.7em;
  height: 1.7em;
  margin: -0.85em;
  border: 0.24em solid #fff;
  border-radius: 50%;
  background-color: var(--mxac-color-picker-color);
  box-shadow:
    0 0 0 1px rgba(10, 14, 30, 0.2),
    0 0.2em 0.6em rgba(10, 14, 30, 0.45);
  pointer-events: none;
  translate:
    calc(var(--mxac-color-picker-s) * 100cqw)
    calc((1 - var(--mxac-color-picker-v)) * 100cqh);
  transition:
    translate var(--mxac-color-picker-glide) var(--mxac-color-picker-ease),
    background-color var(--mxac-color-picker-glide) ease;
}
.mxac-root .mxac-color-picker-hues:focus-visible .mxac-color-picker-knob,
.mxac-root .mxac-color-picker-area:focus-visible .mxac-color-picker-thumb {
  box-shadow:
    0 0 0 max(2px, 0.2em) var(--mxac-color-picker-ink),
    0 0 0 max(4px, 0.42em) var(--mxac-color-picker-panel),
    0 0.2em 0.9em rgba(10, 14, 30, 0.5);
}

.mxac-root .mxac-color-picker-field {
  display: flex;
  width: 100%;
  height: max(2.6em, 28px);
  padding: 0.25em;
  flex: none;
  border-radius: 0.85em;
  background: var(--mxac-color-picker-well);
  box-shadow: inset 0 0 0 1px var(--mxac-color-picker-line);
}
.mxac-root .mxac-color-picker-field:focus-within { box-shadow: inset 0 0 0 max(2px, 0.14em) var(--mxac-color-picker-ink); }
.mxac-root .mxac-color-picker-field:has([aria-invalid="true"]) { box-shadow: inset 0 0 0 max(2px, 0.14em) #d93a4a; }
.mxac-root .mxac-color-picker-formats { display: flex; flex: none; gap: 0.1em; }
.mxac-root .mxac-color-picker-format,
.mxac-root .mxac-color-picker-input {
  display: block;
  width: auto;
  min-width: 0;
  height: 100%;
  min-height: 0;
  margin: 0;
  padding: 0 0.65em;
  appearance: none;
  border: 0;
  border-radius: 0.72em;
  outline: none;
  background: transparent;
  box-shadow: none;
  color: var(--mxac-color-picker-ink);
  font: 600 max(0.86em, 11px) / 1 ${SANS};
  letter-spacing: 0;
  text-transform: none;
}
.mxac-root .mxac-color-picker-format {
  color: color-mix(in srgb, var(--mxac-color-picker-ink) 72%, transparent);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-color-picker-format[aria-pressed="true"] {
  background: var(--mxac-color-picker-panel);
  box-shadow: 0 1px 3px rgba(10, 14, 30, 0.2);
  color: var(--mxac-color-picker-ink);
}
.mxac-root .mxac-color-picker-format:focus-visible { box-shadow: 0 0 0 max(2px, 0.14em) var(--mxac-color-picker-ink); }
.mxac-root .mxac-color-picker-input {
  width: 0;
  flex: 1;
  cursor: text;
  font-size: max(1.05em, 12px);
  font-variant-numeric: tabular-nums;
  text-align: end;
}
@media (pointer: coarse) {
  /* iOS zooms the page into smaller inputs. */
  .mxac-root .mxac-color-picker-input { font-size: 16px; }
}

.mxac-root .mxac-color-picker-swatches {
  display: flex;
  width: 100%;
  flex: none;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.35em;
}
.mxac-root .mxac-color-picker-swatch {
  display: block;
  width: 1.75em;
  height: 1.75em;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  border-radius: 50%;
  outline: none;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14);
  cursor: pointer;
  font-size: 1em;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    transform 0.35s cubic-bezier(0.2, 1.6, 0.4, 1),
    box-shadow 0.25s ease;
}
.mxac-root .mxac-color-picker-swatch:hover { transform: scale(1.18); }
.mxac-root .mxac-color-picker-swatch[aria-pressed="true"] {
  box-shadow:
    inset 0 0 0 0.16em var(--mxac-color-picker-panel),
    0 0 0 0.16em var(--mxac-color-picker-ink);
}
.mxac-root .mxac-color-picker-swatch:focus-visible {
  box-shadow:
    0 0 0 max(2px, 0.14em) var(--mxac-color-picker-panel),
    0 0 0 max(4px, 0.34em) var(--mxac-color-picker-ink);
}
.mxac-root .mxac-color-picker-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
${railLayout('.mxac-root .mxac-color-picker[data-hue="rail"]')}
.mxac-root .mxac-color-picker[data-hue="rail"] .mxac-color-picker-hues::before { content: none; }

/* ---- upright: the preview on top ---- */
@container (max-width: 560px) and (min-height: 331px), (aspect-ratio < 1.15) and (min-height: 331px) {
  .mxac-root .mxac-color-picker {
    align-content: center;
    font-size: clamp(9px, min(100cqw / 22, 100cqh / 41.5), 20px);
    gap: 1.3em;
    grid-template-columns: 20em;
  }
  .mxac-root .mxac-color-picker-preview {
    position: relative;
    height: auto;
    padding: 0 0.3em;
  }
  .mxac-root .mxac-color-picker-hex { margin-top: 0.42em; font-size: 3.9em; }
  .mxac-root .mxac-color-picker-rgb { margin-top: 0.2em; }
  .mxac-root .mxac-color-picker-copy { position: absolute; top: -0.2em; right: 0; min-width: 0; margin: 0; }
  .mxac-root .mxac-color-picker-shades { height: 2.6em; margin-top: 1em; }
}

/* ---- low: no room for the ring ---- */
@container (max-height: 330px) {
  .mxac-root .mxac-color-picker {
    font-size: 11px;
    gap: 1.2em;
    grid-template-columns: minmax(0, 17em) minmax(0, 20em);
    grid-template-rows: minmax(0, 1fr);
    padding: 1.1em;
  }
  .mxac-root .mxac-color-picker-preview { height: 100%; padding: 0.3em 0; container-type: inline-size; }
  .mxac-root .mxac-color-picker-hex { font-size: min(4em, 23cqi); }
  .mxac-root .mxac-color-picker-rgb { gap: 0.7em; }
  .mxac-root .mxac-color-picker-rgb b { display: none; }
  .mxac-root .mxac-color-picker-copy { margin-top: 0.8em; }
  .mxac-root .mxac-color-picker-shades { height: 2.4em; }
  .mxac-root .mxac-color-picker-card { width: 100%; height: 100%; padding: 1em; border-radius: 1.4em; gap: 0.8em; }
  ${railLayout(".mxac-root .mxac-color-picker")}
  .mxac-root .mxac-color-picker-hues::before { content: none; }
  .mxac-root .mxac-color-picker-swatches { flex-wrap: nowrap; }
  .mxac-root .mxac-color-picker-swatch { height: auto; aspect-ratio: 1; flex: 0 1 1.75em; }
}
@container (max-height: 210px) {
  .mxac-root .mxac-color-picker { padding: 0.8em; }
  .mxac-root .mxac-color-picker-card { padding: 0.8em; gap: 0.7em; }
  .mxac-root .mxac-color-picker-shades,
  .mxac-root .mxac-color-picker-swatches { display: none; }
}
@container (max-width: 400px) and (max-height: 330px) {
  .mxac-root .mxac-color-picker { grid-template-columns: minmax(0, 0.72fr) minmax(0, 1fr); }
}
/* The field shows the whole code rather than the choice of its format. */
@container (max-width: 300px) and (max-height: 330px) {
  .mxac-root .mxac-color-picker-formats { display: none; }
  .mxac-root .mxac-color-picker-input { text-align: center; }
}
`,
};
