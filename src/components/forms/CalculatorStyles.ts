const SANS = `"Avenir Next", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif`;
const MONO = `ui-monospace, "SF Mono", "Cascadia Mono", Consolas, Menlo, monospace`;

export const calculatorStyles = {
  id: "calculator",
  css: `
.mxac-root .mxac-calculator {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  overflow: hidden;
  place-items: center;
  /* Two hard-edged discs, a little lighter and darker than the backdrop. */
  background:
    radial-gradient(circle at 12% 104%, color-mix(in oklab, var(--mxac-calculator-bg), #fff 20%) 0 32cqmax, transparent calc(32cqmax + 1px)),
    radial-gradient(circle at 92% -8%, color-mix(in oklab, var(--mxac-calculator-bg), #b8431b 20%) 0 24cqmax, transparent calc(24cqmax + 1px)),
    var(--mxac-calculator-bg);
  color: #2a2a2e;
  font-family: ${SANS};
  font-size: clamp(9px, min(100cqw / 46, 100cqh / 28.4), 21px);
  -webkit-user-select: none;
  user-select: none;
}

/* ---- the case: paper and display on the left, keys on the right ---- */
.mxac-root .mxac-calculator-body {
  --mxac-calculator-side: color-mix(in oklab, var(--mxac-calculator-body), #4a2c10 34%);
  position: relative;
  display: grid;
  width: 42.5em;
  height: 24.6em;
  margin-top: 0.5em;
  padding: 1.5em;
  border-radius: 2em;
  background:
    linear-gradient(165deg, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0) 38%),
    var(--mxac-calculator-body);
  box-shadow:
    inset 0 0.12em 0 rgba(255, 255, 255, 0.85),
    inset 0 -0.14em 0.1em rgba(90, 50, 10, 0.14),
    0 0.7em 0 var(--mxac-calculator-side),
    0 1.5em 1.5em rgba(88, 42, 4, 0.34),
    0 0.9em 0.6em rgba(88, 42, 4, 0.22);
  gap: 1em 1.5em;
  grid-template:
    "tape keys" minmax(0, 1fr)
    "display keys" auto / minmax(0, 1fr) 21em;
}

/* ---- the paper strip ---- */
.mxac-root .mxac-calculator-tape {
  position: relative;
  margin: 0 0.7em -1em;
  grid-area: tape;
}
/* The slot the paper comes out of. */
.mxac-root .mxac-calculator-tape::after {
  content: "";
  position: absolute;
  z-index: 2;
  right: -0.5em;
  bottom: 0;
  left: -0.5em;
  height: 0.85em;
  border-radius: 0.45em;
  background: linear-gradient(#211b16, #4a4036);
  box-shadow: 0 0.1em 0 rgba(255, 255, 255, 0.75);
}
.mxac-root .mxac-calculator-tape::before {
  content: "";
  position: absolute;
  z-index: 1;
  right: 0.2em;
  bottom: 0.5em;
  left: 0.2em;
  height: 2.2em;
  background: linear-gradient(transparent, rgba(60, 36, 12, 0.32));
  pointer-events: none;
}
.mxac-root .mxac-calculator-paper {
  position: absolute;
  inset: -2.9em 0 0.4em;
  overflow: hidden;
  padding: 0 0.9em 0.55em;
  background:
    linear-gradient(90deg, rgba(120, 84, 40, 0.13), transparent 7% 92%, rgba(120, 84, 40, 0.16)),
    #fffdf6;
  clip-path: polygon(
    0 0.5em, 4% 0, 8% 0.5em, 12% 0, 16% 0.5em, 20% 0, 24% 0.5em, 28% 0, 32% 0.5em, 36% 0,
    40% 0.5em, 44% 0, 48% 0.5em, 52% 0, 56% 0.5em, 60% 0, 64% 0.5em, 68% 0, 72% 0.5em, 76% 0,
    80% 0.5em, 84% 0, 88% 0.5em, 92% 0, 96% 0.5em, 100% 0, 100% 100%, 0 100%
  );
}
.mxac-root .mxac-calculator-lines {
  position: absolute;
  right: 0.9em;
  bottom: 0.8em;
  left: 0.9em;
  display: block;
  margin: 0;
  padding: 0;
  list-style: none;
  transition: transform 0.45s cubic-bezier(0.25, 0.8, 0.3, 1);
}
/* The list is new after every result: it starts one line lower and is fed upwards. */
@starting-style {
  .mxac-root .mxac-calculator-lines { transform: translateY(2.6em); }
}
.mxac-root .mxac-calculator-line {
  display: block;
  margin: 0;
  padding: 0;
  border-top: 1px dashed rgba(110, 84, 50, 0.28);
}
.mxac-root .mxac-calculator-entry {
  display: flex;
  width: 100%;
  min-width: 0;
  height: 2.5em;
  margin: 0;
  padding: 0 0.3em;
  align-items: center;
  justify-content: space-between;
  gap: 1em;
  appearance: none;
  border: 0;
  border-radius: 0.3em;
  outline: none;
  background: transparent;
  box-shadow: none;
  color: #6b5f50;
  cursor: pointer;
  font: 500 max(0.92em, 11px) / 1.2 ${MONO};
  letter-spacing: 0;
  text-align: start;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-calculator-entry span:first-child {
  overflow: hidden;
  flex: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-calculator-entry span:last-child {
  color: #2a2420;
  font-weight: 700;
  white-space: nowrap;
}
.mxac-root .mxac-calculator-entry:hover { background: rgba(238, 190, 90, 0.28); }
.mxac-root .mxac-calculator-entry:focus-visible { box-shadow: inset 0 0 0 2px #2b3546; }

/* ---- the display ---- */
.mxac-root .mxac-calculator-display {
  position: relative;
  container-type: inline-size;
  height: 9.2em;
  padding: 0.85em 1.1em;
  border-radius: 0.95em;
  background:
    linear-gradient(118deg, rgba(255, 255, 255, 0.34) 0 24%, transparent 24.3% 60%, rgba(255, 255, 255, 0.14) 60.3% 68%, transparent 68.3%),
    linear-gradient(#bccaa6, #cfdabb);
  box-shadow:
    inset 0 0.35em 0.7em rgba(30, 44, 20, 0.5),
    inset 0 0 0 0.1em rgba(30, 44, 20, 0.28),
    0 0.14em 0 rgba(255, 255, 255, 0.85);
  color: #1d2a1b;
  grid-area: display;
}
.mxac-root .mxac-calculator-display:focus-within {
  box-shadow:
    inset 0 0.35em 0.7em rgba(30, 44, 20, 0.5),
    inset 0 0 0 0.1em rgba(30, 44, 20, 0.28),
    0 0 0 max(2px, 0.16em) #2b3546;
}
.mxac-root .mxac-calculator-input {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  outline: none;
  cursor: default;
  font-size: 16px;
  opacity: 0;
}
.mxac-root .mxac-calculator-screen {
  position: relative;
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: stretch;
  font-family: ${MONO};
  font-variant-numeric: tabular-nums;
  pointer-events: none;
  text-align: right;
  text-shadow: 0.07em 0.09em 0 rgba(29, 42, 27, 0.16);
  white-space: nowrap;
}
.mxac-root .mxac-calculator-last {
  display: none;
  overflow: hidden;
  height: 1.3em;
  flex: none;
  color: rgba(29, 42, 27, 0.78);
  font-size: max(0.85em, 11px);
  line-height: 1.3;
  text-overflow: ellipsis;
}
/* Both lines shrink with their length; the big one is the sum while typing and the result after =. */
.mxac-root .mxac-calculator-sum,
.mxac-root .mxac-calculator-result {
  display: flex;
  overflow: hidden;
  min-height: 0;
  align-items: center;
  justify-content: flex-end;
  flex: 1.5;
  line-height: 1.15;
}
.mxac-root .mxac-calculator-sum span,
.mxac-root .mxac-calculator-result span { flex: none; }
/* Only for the change of places after =: sizes that moved with every digit would cost a layout per frame. */
.mxac-root .mxac-calculator-display:is([data-phase="done"], [data-phase="error"]) :is(.mxac-calculator-sum, .mxac-calculator-result) {
  transition: flex-grow 0.3s cubic-bezier(0.3, 1, 0.4, 1);
}
.mxac-root .mxac-calculator-display[data-phase="done"] :is(.mxac-calculator-sum, .mxac-calculator-result) span {
  transition:
    font-size 0.3s cubic-bezier(0.3, 1.2, 0.4, 1),
    opacity 0.3s ease;
}
.mxac-root .mxac-calculator-sum span {
  font-size: clamp(1.1em, calc(94cqi / (var(--mxac-calculator-length) * 0.6)), 2.9em);
  font-weight: 600;
}
/* A sum too long for the smallest letters fades out at its start; shorter ones end before this. */
.mxac-root .mxac-calculator-sum {
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 5cqi);
  mask-image: linear-gradient(90deg, transparent, #000 5cqi);
}
.mxac-root .mxac-calculator-result { flex: 1; }
.mxac-root .mxac-calculator-result span {
  font-size: clamp(0.9em, calc(94cqi / (var(--mxac-calculator-length) * 0.6)), 1.6em);
  opacity: 0.72;
}
.mxac-root .mxac-calculator-display:is([data-phase="done"], [data-phase="error"]) .mxac-calculator-sum { flex-grow: 1; }
.mxac-root .mxac-calculator-display:is([data-phase="done"], [data-phase="error"]) .mxac-calculator-sum span {
  font-size: clamp(0.9em, calc(94cqi / (var(--mxac-calculator-length) * 0.6)), 1.5em);
  opacity: 0.75;
}
.mxac-root .mxac-calculator-display:is([data-phase="done"], [data-phase="error"]) .mxac-calculator-result { flex-grow: 1.6; }
.mxac-root .mxac-calculator-display:is([data-phase="done"], [data-phase="error"]) .mxac-calculator-result span {
  font-size: clamp(1.1em, calc(94cqi / (var(--mxac-calculator-length) * 0.6)), 3em);
  font-weight: 700;
  opacity: 1;
}
.mxac-root .mxac-calculator-display[data-phase="error"] .mxac-calculator-result span {
  max-width: 100%;
  overflow: hidden;
  color: #8f1d12;
  font-family: ${SANS};
  text-overflow: ellipsis;
  transition: transform 0.6s linear(0, 1.6 12%, -0.9 28%, 1.7 44%, 0.5 62%, 1.2 80%, 1);
}
@starting-style {
  .mxac-root .mxac-calculator-display[data-phase="error"] .mxac-calculator-result span { transform: translateX(-0.5em); }
}
.mxac-root .mxac-calculator-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ---- the keys ---- */
.mxac-root .mxac-calculator-keys {
  display: grid;
  gap: 0.62em 0.68em;
  grid-area: keys;
  grid-template:
    "clear sign percent divide" 1fr
    "n7 n8 n9 multiply" 1fr
    "n4 n5 n6 subtract" 1fr
    "n1 n2 n3 add" 1fr
    "n0 point back equals" 1fr / minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
}
.mxac-root .mxac-calculator-key {
  --mxac-calculator-cap: #fffaf0;
  --mxac-calculator-ink: #33302d;
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  height: auto;
  min-height: 0;
  margin: 0;
  padding: 0 0 0.42em;
  appearance: none;
  border: 0;
  border-radius: 0.95em;
  outline: none;
  /* The skirt of the key cap, seen below its face. */
  background: color-mix(in oklab, var(--mxac-calculator-cap), #2b1606 30%);
  box-shadow:
    0 0 0 0.14em rgba(74, 44, 14, 0.2),
    0 0.3em 0.34em rgba(74, 44, 14, 0.34);
  color: var(--mxac-calculator-ink);
  cursor: pointer;
  font: 600 1em / 1 ${SANS};
  letter-spacing: 0;
  text-align: center;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.mxac-root .mxac-calculator-key[data-tone="tool"] { --mxac-calculator-cap: #d8c9ae; --mxac-calculator-ink: #463a2b; }
.mxac-root .mxac-calculator-key[data-tone="operator"] { --mxac-calculator-cap: #34425a; --mxac-calculator-ink: #fff3da; }
.mxac-root .mxac-calculator-key[data-tone="equals"] { --mxac-calculator-cap: var(--mxac-calculator-color); --mxac-calculator-ink: #fff; }
.mxac-root .mxac-calculator-cap {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  border-radius: inherit;
  /* A shallow dish: shaded at the top, catching light at the lower edge. */
  background:
    radial-gradient(78% 74% at 50% 46%, rgba(60, 30, 0, 0.03), transparent 100%),
    linear-gradient(rgba(70, 40, 10, 0.05), rgba(255, 255, 255, 0.24)),
    var(--mxac-calculator-cap);
  box-shadow:
    inset 0 0.09em 0 rgba(255, 255, 255, 0.55),
    inset 0 -0.06em 0 rgba(255, 255, 255, 0.24);
  font-size: 1.62em;
  transition:
    transform 0.22s cubic-bezier(0.2, 1.7, 0.4, 1),
    filter 0.2s ease;
}
.mxac-root .mxac-calculator-key[data-tone="operator"] .mxac-calculator-cap,
.mxac-root .mxac-calculator-key[data-tone="equals"] .mxac-calculator-cap {
  box-shadow:
    inset 0 0.07em 0 rgba(255, 255, 255, 0.3),
    inset 0 -0.06em 0 rgba(255, 255, 255, 0.12);
  font-size: 1.9em;
  font-weight: 500;
}
.mxac-root .mxac-calculator-key[data-tone="tool"] .mxac-calculator-cap { font-size: 1.4em; }
.mxac-root .mxac-calculator-cap svg {
  display: block;
  width: 1.25em;
  height: 1.25em;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.9;
}
@media (hover: hover) {
  .mxac-root .mxac-calculator-key:hover .mxac-calculator-cap { filter: brightness(1.05); }
}
.mxac-root .mxac-calculator-key:active .mxac-calculator-cap,
.mxac-root .mxac-calculator-key[data-down] .mxac-calculator-cap {
  filter: brightness(0.95);
  transform: translateY(0.2em);
  transition-duration: 0.05s;
}
.mxac-root .mxac-calculator-key:focus-visible {
  box-shadow:
    0 0 0 max(2px, 0.14em) var(--mxac-calculator-body),
    0 0 0 max(4px, 0.32em) #2b3546;
}

/* ---- upright: a pocket calculator, the last result moves into the display ---- */
@container (max-width: 560px) and (min-height: 301px), (aspect-ratio < 1.12) and (min-height: 301px) {
  .mxac-root .mxac-calculator { font-size: clamp(9px, min(100cqw / 23, 100cqh / 37), 21px); }
  .mxac-root .mxac-calculator-body {
    width: 21em;
    height: 34.4em;
    margin-top: 0;
    padding: 1.2em 1.2em 1.35em;
    gap: 1.2em;
    grid-template:
      "display" 8.6em
      "keys" minmax(0, 1fr) / minmax(0, 1fr);
  }
  .mxac-root .mxac-calculator-tape { display: none; }
  .mxac-root .mxac-calculator-last { display: block; }
  .mxac-root .mxac-calculator-display { height: auto; }
}

/* ---- low: three rows of keys under a flat display ---- */
@container (max-height: 300px) {
  .mxac-root .mxac-calculator { font-size: clamp(8px, min(100cqw / 32, 100cqh / 20), 15px); }
  .mxac-root .mxac-calculator-body {
    width: min(100cqw - 1.6em, 38em);
    height: calc(100cqh - 2em);
    margin: 0 0 0.5em;
    padding: 0.9em 0.9em 1em;
    border-radius: 1.5em;
    gap: 0.9em;
    grid-template:
      "display" minmax(0, 0.95fr)
      "keys" minmax(0, 2.4fr) / minmax(0, 1fr);
  }
  .mxac-root .mxac-calculator-tape { display: none; }
  .mxac-root .mxac-calculator-display { height: auto; padding: 0.3em 0.9em; }
  .mxac-root .mxac-calculator-screen { flex-direction: row; align-items: center; justify-content: flex-end; gap: 0.8em; }
  /* Side by side, both only as wide as their text; a sum that is too long fades out at its start. */
  .mxac-root .mxac-calculator-screen :is(.mxac-calculator-sum, .mxac-calculator-result) { transition: none !important; }
  .mxac-root .mxac-calculator-display[data-phase] .mxac-calculator-sum {
    flex: 0 1 auto;
    padding-left: 1.4em;
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 1.4em);
    mask-image: linear-gradient(90deg, transparent, #000 1.4em);
  }
  .mxac-root .mxac-calculator-display[data-phase] .mxac-calculator-result { flex: none; max-width: 70%; }
  .mxac-root .mxac-calculator-sum span { font-size: clamp(1.1em, calc(56cqi / (var(--mxac-calculator-length) * 0.6)), 2.1em); }
  .mxac-root .mxac-calculator-result span { font-size: 1.5em; }
  .mxac-root .mxac-calculator-display:is([data-phase="done"], [data-phase="error"]) .mxac-calculator-result span {
    font-size: clamp(1.1em, calc(56cqi / (var(--mxac-calculator-length) * 0.6)), 2.1em);
  }
  .mxac-root .mxac-calculator-keys {
    gap: 0.6em 0.55em;
    grid-template:
      "n7 n8 n9 divide multiply clear back" 1fr
      "n4 n5 n6 subtract add percent sign" 1fr
      "n1 n2 n3 n0 point equals equals" 1fr / 1fr 1fr 1fr 1fr 1fr 1fr 1fr;
  }
  .mxac-root .mxac-calculator-key { border-radius: 0.8em; }
}
`,
};
