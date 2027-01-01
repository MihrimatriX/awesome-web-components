export const analogClockStyles = {
  id: "analog-clock",
  css: `
.mxac-root .mxac-analog-clock {
  --mxac-analog-clock-wall: #dbe3f0;
  --mxac-analog-clock-top: #f3f7fd;
  --mxac-analog-clock-base: #d3dceb;
  --mxac-analog-clock-lit: rgb(255 255 255 / 0.95);
  --mxac-analog-clock-shade: rgb(116 134 170 / 0.55);
  --mxac-analog-clock-face: radial-gradient(circle at 42% 30%, #ffffff, #eef3fa 58%, #dde5f1);
  --mxac-analog-clock-ink: #25304a;
  --mxac-analog-clock-mark: #8693ae;
  --mxac-analog-clock-drop: rgb(52 70 110 / 0.24);
  --mxac-analog-clock-glass: linear-gradient(#b9c6b8, #cbd6c6);
  --mxac-analog-clock-segment: #1d2a2a;
  --mxac-analog-clock-ghost: rgb(29 42 42 / 0.075);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  font-size: min(calc(89cqh / 13.3), calc(84cqw / 10.4));
  background: radial-gradient(130% 130% at 22% 0%, #eaf0f9, var(--mxac-analog-clock-wall) 52%, #c6d1e4);
  -webkit-user-select: none;
  user-select: none;
}

.mxac-root .mxac-analog-clock[data-theme="dark"] {
  --mxac-analog-clock-wall: #262a33;
  --mxac-analog-clock-top: #363b47;
  --mxac-analog-clock-base: #20242c;
  --mxac-analog-clock-lit: rgb(126 140 170 / 0.17);
  --mxac-analog-clock-shade: rgb(4 6 10 / 0.66);
  --mxac-analog-clock-face: radial-gradient(circle at 42% 28%, #262b35, #171a21 62%, #101218);
  --mxac-analog-clock-ink: #f0f3fa;
  --mxac-analog-clock-mark: #78839a;
  --mxac-analog-clock-drop: rgb(0 0 0 / 0.5);
  --mxac-analog-clock-glass: linear-gradient(#0a0b0e, #14161b);
  --mxac-analog-clock-segment: color-mix(in srgb, var(--mxac-analog-clock-accent) 88%, #fff);
  --mxac-analog-clock-ghost: rgb(255 255 255 / 0.045);
  background: radial-gradient(130% 130% at 22% 0%, #333844, var(--mxac-analog-clock-wall) 52%, #181b21);
}

.mxac-root .mxac-analog-clock-wall {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
}

.mxac-root .mxac-analog-clock-block {
  position: absolute;
  top: calc(var(--mxac-analog-clock-y) * 1em);
  left: calc(var(--mxac-analog-clock-x) * 1em);
  width: calc(var(--mxac-analog-clock-side) * 1em);
  height: calc(var(--mxac-analog-clock-side) * 1em);
  border-radius: 0.72em;
  background: linear-gradient(145deg, var(--mxac-analog-clock-top), var(--mxac-analog-clock-base));
  box-shadow:
    -0.16em -0.16em 0.4em var(--mxac-analog-clock-lit),
    0.24em 0.26em 0.55em var(--mxac-analog-clock-shade);
}

.mxac-root .mxac-analog-clock-block[data-hollow] {
  background: linear-gradient(145deg, var(--mxac-analog-clock-base), var(--mxac-analog-clock-wall));
  box-shadow:
    inset 0.16em 0.18em 0.42em var(--mxac-analog-clock-shade),
    inset -0.14em -0.14em 0.34em var(--mxac-analog-clock-lit);
}

.mxac-root .mxac-analog-clock-block[data-stand="wide"] {
  display: none;
}

.mxac-root .mxac-analog-clock-frame {
  position: relative;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  width: 10.4em;
  height: 13.3em;
  padding: 0.8em 0 0.95em;
  border-radius: 2.7em;
  background: linear-gradient(145deg, var(--mxac-analog-clock-top), var(--mxac-analog-clock-base));
  box-shadow:
    inset 0.07em 0.07em 0.1em var(--mxac-analog-clock-lit),
    inset -0.07em -0.09em 0.16em var(--mxac-analog-clock-shade),
    -0.36em -0.36em 0.9em var(--mxac-analog-clock-lit),
    0.3em 0.34em 0.6em var(--mxac-analog-clock-shade),
    0.95em 1.15em 2.1em var(--mxac-analog-clock-shade);
}

.mxac-root .mxac-analog-clock-dial {
  position: relative;
  flex: none;
  width: 8.8em;
  height: 8.8em;
  border-radius: 50%;
  background: linear-gradient(145deg, var(--mxac-analog-clock-base), var(--mxac-analog-clock-top));
  box-shadow:
    inset 0.1em 0.12em 0.22em var(--mxac-analog-clock-shade),
    inset -0.1em -0.1em 0.2em var(--mxac-analog-clock-lit);
}

.mxac-root .mxac-analog-clock-dial::before,
.mxac-root .mxac-analog-clock-dial::after {
  content: "";
  position: absolute;
  inset: 0.34em;
  border-radius: 50%;
}

.mxac-root .mxac-analog-clock-dial::before {
  background: var(--mxac-analog-clock-face);
  box-shadow:
    inset 0.26em 0.34em 0.62em var(--mxac-analog-clock-shade),
    inset -0.08em -0.1em 0.3em var(--mxac-analog-clock-lit);
}

/* The glass: one broad, faint reflection. */
.mxac-root .mxac-analog-clock-dial::after {
  z-index: 3;
  background: linear-gradient(128deg, rgb(255 255 255 / 0.34), rgb(255 255 255 / 0.05) 34%, transparent 46%);
  pointer-events: none;
}

.mxac-root .mxac-analog-clock[data-theme="dark"] .mxac-analog-clock-dial::after {
  opacity: 0.28;
}

.mxac-root .mxac-analog-clock-marks,
.mxac-root .mxac-analog-clock-hand {
  position: absolute;
  inset: 0.34em;
  display: block;
  width: calc(100% - 0.68em);
  height: calc(100% - 0.68em);
  overflow: visible;
}

.mxac-root .mxac-analog-clock-marks text {
  fill: var(--mxac-analog-clock-ink);
  font-family: inherit;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.4px;
  text-anchor: middle;
}

/* The shadow falls the same way whatever the hand's angle, so it is a second, shifted copy. */
.mxac-root .mxac-analog-clock-hand {
  color: var(--mxac-analog-clock-ink);
  transition:
    transform 0.9s cubic-bezier(0.3, 1.3, 0.45, 1),
    opacity 0.5s ease-out;
}

.mxac-root .mxac-analog-clock-hand[data-shadow] {
  color: var(--mxac-analog-clock-drop);
  translate: 0.06em 0.12em;
}

.mxac-root .mxac-analog-clock-hand[data-hand="minute"][data-shadow] {
  translate: 0.09em 0.16em;
}

.mxac-root .mxac-analog-clock-hand[data-hand="second"] {
  color: var(--mxac-analog-clock-accent);
  transition-duration: 0.26s, 0.5s;
  transition-timing-function: cubic-bezier(0.3, 2.1, 0.5, 1), ease-out;
}

.mxac-root .mxac-analog-clock-hand[data-hand="second"][data-shadow] {
  color: var(--mxac-analog-clock-drop);
  translate: 0.13em 0.22em;
}

.mxac-root .mxac-analog-clock-hand[data-sweep] {
  transition: opacity 0.5s ease-out;
  will-change: transform;
}

.mxac-root .mxac-analog-clock[data-blank] .mxac-analog-clock-hand {
  opacity: 0;
}

.mxac-root .mxac-analog-clock-window {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 0.16em;
  height: 2.05em;
  padding: 0 0.62em;
  border-radius: 0.68em;
  background: var(--mxac-analog-clock-glass);
  box-shadow:
    inset 0.08em 0.12em 0.26em rgb(20 28 40 / 0.5),
    0 0.05em 0.05em var(--mxac-analog-clock-lit),
    0 0 0 0.16em var(--mxac-analog-clock-base),
    -0.03em -0.05em 0.1em 0.16em var(--mxac-analog-clock-shade),
    0.05em 0.07em 0.1em 0.16em var(--mxac-analog-clock-lit);
}

.mxac-root .mxac-analog-clock-digit {
  display: block;
  flex: none;
  width: 0.68em;
  height: 1.16em;
  overflow: visible;
  transform: skewX(-5deg);
}

.mxac-root .mxac-analog-clock-digit :is(path, circle) {
  fill: var(--mxac-analog-clock-ghost);
}

.mxac-root .mxac-analog-clock-digit [data-on] {
  fill: var(--mxac-analog-clock-segment);
}

.mxac-root .mxac-analog-clock[data-theme="dark"] .mxac-analog-clock-window {
  background:
    radial-gradient(90% 100% at 50% 50%, color-mix(in srgb, var(--mxac-analog-clock-accent) 20%, transparent), transparent),
    var(--mxac-analog-clock-glass);
}

.mxac-root .mxac-analog-clock-colon {
  width: 0.24em;
}

.mxac-root .mxac-analog-clock-meridiem {
  align-self: flex-end;
  margin: 0 0 0.56em 0.14em;
  color: var(--mxac-analog-clock-segment);
  font-size: 0.66em;
  font-weight: 700;
  line-height: 1;
}

.mxac-root .mxac-analog-clock-grille {
  display: none;
}

/* Wide boxes: the clock lies down, with the window beside the dial. */
@container (min-aspect-ratio: 19 / 10) {
  .mxac-root .mxac-analog-clock {
    font-size: min(calc(87cqh / 10), calc(90cqw / 18.6));
  }

  .mxac-root .mxac-analog-clock-frame {
    display: grid;
    grid-template: 1fr auto 1.9em 1fr / 8.8em 1fr;
    gap: 0.72em 0.95em;
    align-items: center;
    justify-items: center;
    width: 18.6em;
    height: 10em;
    padding: 0 0.95em 0 0.6em;
  }

  .mxac-root .mxac-analog-clock-dial {
    grid-row: 1 / -1;
  }

  .mxac-root .mxac-analog-clock-window {
    grid-area: 2 / 2;
    width: 100%;
    height: 3em;
    gap: 0.19em;
    padding: 0;
  }

  .mxac-root .mxac-analog-clock-digit {
    width: 0.8em;
    height: 1.37em;
  }

  .mxac-root .mxac-analog-clock-window .mxac-analog-clock-digit.mxac-analog-clock-colon {
    width: 0.23em;
  }

  .mxac-root .mxac-analog-clock-block[data-stand="tall"] {
    display: none;
  }

  .mxac-root .mxac-analog-clock-block[data-stand="wide"] {
    display: block;
  }

  .mxac-root .mxac-analog-clock-window[data-long] {
    gap: 0.14em;
  }

  .mxac-root .mxac-analog-clock-window[data-long] .mxac-analog-clock-digit:not(.mxac-analog-clock-colon) {
    width: 0.67em;
    height: 1.16em;
  }

  .mxac-root .mxac-analog-clock-grille {
    display: block;
    grid-area: 3 / 2;
    width: 7.2em;
    height: 1.8em;
    background: radial-gradient(
        circle at 42% 38%,
        var(--mxac-analog-clock-shade) 0 0.115em,
        var(--mxac-analog-clock-lit) 0.135em 0.16em,
        transparent 0.19em
      )
      0 0 / 0.6em 0.6em;
  }
}
`,
};
