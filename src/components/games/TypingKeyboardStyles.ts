const P = "mxac-typing-keyboard";
const C = `.mxac-root .${P}`;
const S = `.${P}`;
const V = `--${P}`;

export const typingKeyboardStyles = {
  id: "typing-keyboard",
  css: `
${C} {
  ${V}-unit: min(calc(95cqw / 15.9), calc(58cqh / 5.5));
  ${V}-cap-second: color-mix(in srgb, var(${V}-cap) 66%, var(${V}-background));
  ${V}-lit: var(${V}-accent);
  ${V}-case: color-mix(in srgb, var(${V}-cap) 30%, var(${V}-background));
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: min(4.5cqh, 1.8em);
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(90cqw 90cqh at 50% 108%, color-mix(in srgb, var(${V}-accent) 34%, transparent), transparent 70%),
    linear-gradient(color-mix(in srgb, var(${V}-background), #fff 9%), color-mix(in srgb, var(${V}-background), #000 16%));
  font-family: ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  font-size: clamp(11px, min(2.2cqw, 3.6cqh), 20px);
  line-height: 1.2;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* The line being typed. */
${C}-screen {
  display: flex;
  flex: none;
  flex-direction: column;
  justify-content: center;
  gap: 0.7em;
  width: min(95cqw, calc(var(${V}-unit) * 15.9));
  padding: 0 0.4em;
  outline: none;
  color: var(${V}-text);
  cursor: text;
}

${C}-screen:focus-visible ${S}-line {
  outline: 2px solid color-mix(in srgb, var(${V}-text) 55%, transparent);
  outline-offset: 0.12em;
}

${C}-line {
  position: relative;
  max-height: 3.72em;
  border-radius: 0.24em;
  overflow: hidden;
  font-family: ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, "Liberation Mono", monospace;
  font-size: clamp(max(14px, min(2.5cqw, 4.4cqh)), min(calc(162cqw / (var(${V}-length) * 0.6)), 5.4cqw, 8.4cqh), 46px);
  font-weight: 600;
  line-height: 1.24;
  overflow-wrap: anywhere;
  text-align: center;
  text-wrap: balance;
  white-space: pre-wrap;
}

${C}-rest {
  opacity: 0.5;
}

${C}-wrong {
  border-radius: 0.14em;
  background: #d9213b;
  color: #fff;
}

/* The caret is a shadow of the next character: a box of its own, even an absolute one, would
   let the line break there and push the words about while they are typed. */
${C}-caret {
  color: color-mix(in srgb, var(${V}-text) 50%, transparent);
  box-shadow: -0.1em 0 0 var(${V}-accent);
  animation: ${P}-blink 1.1s steps(1) infinite;
}

@keyframes ${P}-blink {
  55% {
    box-shadow: none;
  }
}

${C}-stats {
  display: flex;
  justify-content: center;
  gap: 1.5em;
  font-size: max(0.86em, 11px);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  white-space: nowrap;
}

${C}-stats > span {
  opacity: 0.78;
}

${C}-stats b {
  font: inherit;
  font-weight: 800;
}

${C}-stats > ${S}-hint {
  overflow: hidden;
  text-overflow: ellipsis;
}

/* The case: a thick slab with a lip at the front. */
${C}-board {
  ${V}-row: calc(var(${V}-unit) * 0.98);
  position: relative;
  isolation: isolate;
  display: flex;
  flex: none;
  flex-direction: column;
  width: calc(var(${V}-unit) * 15.9);
  padding: 0.42em 0.42em 0.5em;
  border-radius: 0.68em;
  background: linear-gradient(color-mix(in srgb, var(${V}-case), #000 20%), color-mix(in srgb, var(${V}-case), #000 34%));
  box-shadow:
    inset 0 0 0 0.05em color-mix(in srgb, var(${V}-case), #fff 22%),
    0 0.3em 0 color-mix(in srgb, var(${V}-case), #000 56%),
    0 1em 1.5em -0.2em rgb(0 0 0 / 0.42),
    0 0.45em 0.6em rgb(0 0 0 / 0.24);
  font-size: var(${V}-unit);
  touch-action: manipulation;
}

${C}-row {
  display: flex;
  height: var(${V}-row);
}

${C}-key {
  position: relative;
  display: block;
  flex: var(${V}-width) 1 0;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(${V}-legend);
  font: inherit;
  font-size: calc(var(${V}-row) * 0.4);
  font-weight: 650;
  letter-spacing: 0;
  line-height: 1;
  text-transform: none;
  cursor: pointer;
  appearance: none;
  touch-action: manipulation;
  outline: none;
}

/* The skirt of the cap. It stays; only the top goes down. */
${C}-key::before {
  content: "";
  position: absolute;
  inset: 0.12em 0.09em 0.04em;
  border-radius: 0.42em;
  background: linear-gradient(color-mix(in srgb, var(${V}-cap), #000 14%), color-mix(in srgb, var(${V}-cap), #000 42%));
  box-shadow: 0 0.06em 0.16em rgb(0 0 0 / 0.5);
}

/* Light that leaks out from under the cap. */
${C}-key::after {
  content: "";
  position: absolute;
  z-index: -1;
  inset: -0.34em;
  border-radius: 1em;
  background: radial-gradient(closest-side, color-mix(in srgb, var(${V}-lit), #fff 20%) 45%, transparent);
  opacity: 0;
  transition: opacity 0.75s ease-out;
}

${C}-top {
  position: absolute;
  inset: 0.14em 0.2em 0.4em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 0.32em;
  background: linear-gradient(100deg, color-mix(in srgb, var(${V}-cap), #000 7%), var(${V}-cap) 30% 64%, color-mix(in srgb, var(${V}-cap), #fff 34%));
  box-shadow:
    inset 0 0.05em 0.03em color-mix(in srgb, var(${V}-cap), #fff 75%),
    inset 0 -0.08em 0.1em color-mix(in srgb, var(${V}-cap), #000 12%);
  /* Short on purpose: moving caps are what costs time in this component, and keys do snap. */
  transition: transform 0.07s ease-out;
}

/* The lit cap lies over the plain one, so only its opacity has to change. */
${C}-top::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(color-mix(in srgb, var(${V}-lit), #fff 26%), var(${V}-lit));
  box-shadow: inset 0 0.05em 0.04em rgb(255 255 255 / 0.6);
  opacity: 0;
  transition: opacity 0.75s ease-out;
}

${C}-legend {
  position: relative;
  display: block;
  /* Turns back in one step, once the light has partly faded. */
  transition: color 0s 0.2s;
}

${C}-legend[data-second] {
  margin-bottom: 0.14em;
  font-size: 0.76em;
  opacity: 0.72;
}

${C}-legend[data-second] + ${S}-legend {
  font-size: 0.86em;
}

${C}-key[data-word] ${S}-legend {
  font-size: 0.72em;
  font-weight: 600;
}

/* Letters first: the rest of the keyboard steps back a little. */
${C}-key[data-tone="second"] {
  ${V}-cap: var(${V}-cap-second);
}

${C}-key[data-tone="accent"] {
  ${V}-cap: var(${V}-accent);
  ${V}-legend: var(${V}-on-accent);
}

${C}-key:hover ${S}-top {
  transform: translateY(0.04em);
}

${C}-key[data-next] ${S}-top {
  box-shadow:
    inset 0 0 0 0.11em var(${V}-accent),
    inset 0 0 0.5em color-mix(in srgb, var(${V}-accent) 50%, transparent);
}

${C}-key:is([data-down], [data-held]) ${S}-top {
  transform: translateY(0.2em);
  transition: none;
}

${C}-key:is([data-down], [data-held])::after,
${C}-key:is([data-down], [data-held]) ${S}-top::before {
  opacity: 1;
  transition-duration: 0.03s;
}

${C}-key:is([data-down], [data-held]) ${S}-legend {
  color: var(${V}-on-accent);
  transition-delay: 0s;
}

${C}-key[data-slip] {
  ${V}-lit: #d9213b;
  ${V}-on-accent: #fff;
}

${C}-key[data-small] {
  display: none;
}

${C}-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Banner: the sentence moves beside the keyboard. */
@container (min-aspect-ratio: 27 / 10) {
  ${C} {
    ${V}-unit: min(calc(62cqw / 15.9), calc(86cqh / 5.7));
    flex-direction: row;
    gap: 3cqw;
  }

  ${C}-screen {
    flex: 0 1 30cqw;
  }

  ${C}-line {
    max-height: 7.44em;
    font-size: clamp(14px, min(2.7cqw, 11cqh), 40px);
    text-align: left;
  }

  ${C}-stats {
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 0.4em 1.5em;
  }
}

/* Phone keyboard: letters only, as wide as the box, taller than wide when there is room. */
@container (max-width: 520px) {
  ${C} {
    ${V}-unit: calc(95cqw / 11.2);
    gap: min(4cqh, 1.6em);
  }

  ${C}-board {
    ${V}-row: min(calc(var(${V}-unit) * 1.7), calc(56cqh / (4.4 + var(${V}-extra))));
    width: 96cqw;
    padding: 5px 4px 7px;
    border-radius: 12px;
    font-size: min(calc(var(${V}-unit) * 1.2), calc(var(${V}-row) * 1.1));
  }

  ${C}-screen {
    width: 95cqw;
  }

  ${C}-key {
    font-size: min(calc(var(${V}-row) * 0.44), calc(var(${V}-unit) * 0.52));
  }

  ${C}-row[data-wide],
  ${C}-key[data-wide] {
    display: none;
  }

  ${C}-row[data-inset] {
    padding: 0 3.5cqw;
  }

  ${C}-key[data-small] {
    display: block;
  }

  ${C}-line {
    max-height: 4.96em;
    font-size: clamp(14px, min(calc(250cqw / (var(${V}-length) * 0.6)), 9.2cqw, 6.4cqh), 34px);
  }
}

/* Portrait phone: the keys lie at the bottom under the thumbs, the sentence has the rest. */
@container (max-width: 520px) and (max-aspect-ratio: 4 / 5) {
  ${C} {
    gap: 0;
    padding-bottom: max(3.5cqw, 2cqh);
  }

  ${C}-board {
    ${V}-row: min(calc(var(${V}-unit) * 1.9), calc(56cqh / (4.4 + var(${V}-extra))));
  }

  ${C}-screen {
    flex: 1 1 0;
    gap: 1.1em;
    min-height: 0;
    margin-block: 0.6em;
  }

  ${C}-line {
    font-size: clamp(15px, min(calc(330cqw / (var(${V}-length) * 0.6)), 10.5cqw, 7cqh), 44px);
  }
}

@container (max-width: 520px) and (max-height: 300px) {
  ${C}-line {
    max-height: 2.48em;
    font-size: clamp(13px, min(calc(165cqw / (var(${V}-length) * 0.6)), 6cqw, 9cqh), 24px);
  }
}

@container (max-height: 200px) {
  ${C}-stats {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mxac-root:not([data-mxac-motion="always"]) ${S}-caret {
    animation: none;
  }
}
`,
};
