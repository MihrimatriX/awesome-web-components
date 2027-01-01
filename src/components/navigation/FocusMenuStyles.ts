export const focusMenuStyles = {
  id: "focus-menu",
  css: `
.mxac-root .mxac-focus-menu {
  /* The lit row grows by 1.3, so the longest word has to fit at that size. */
  --mxac-focus-menu-size: min(
    calc(86cqh / var(--mxac-focus-menu-count) / 1.28),
    calc(90cqw / (var(--mxac-focus-menu-chars) * 0.94)),
    96px
  );
  /* Height of a row; the rows spread out in boxes that are taller than the words need. */
  --mxac-focus-menu-step: clamp(1.28em, calc(80cqh / var(--mxac-focus-menu-count)), 1.8em);
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  align-items: center;
  overflow: hidden;
  background:
    radial-gradient(75cqmax 60cqmax at 50% 50%, rgba(120, 140, 220, 0.1), transparent 75%),
    var(--mxac-focus-menu-bg);
  color: var(--mxac-focus-menu-ink);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: var(--mxac-focus-menu-size);
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-focus-menu-body { position: relative; }
.mxac-root .mxac-focus-menu-list {
  position: relative;
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  background: none;
  border: 0;
  list-style: none;
}
.mxac-root .mxac-focus-menu-item {
  position: relative;
  display: block;
  margin: 0;
  padding: 0;
  background: none;
  border: 0;
  list-style: none;
}
.mxac-root .mxac-focus-menu-item::before,
.mxac-root .mxac-focus-menu-item::marker { content: none; }
.mxac-root .mxac-focus-menu-link {
  display: block;
  width: 100%;
  height: var(--mxac-focus-menu-step);
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  appearance: none;
  background: none;
  border: 0;
  border-radius: 0.2em;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 1em;
  font-weight: 800;
  letter-spacing: 0.015em;
  line-height: var(--mxac-focus-menu-step);
  outline: none;
  text-align: center;
  text-decoration: none;
  text-transform: uppercase;
  touch-action: manipulation;
  white-space: nowrap;
}
/* Roomier than the row, because the lit word is larger than it. */
.mxac-root .mxac-focus-menu-link:focus-visible::after {
  content: "";
  position: absolute;
  inset: -0.16em 2.5%;
  border: 2px solid var(--mxac-focus-menu-ink);
  border-radius: 0.28em;
  opacity: 0.8;
  pointer-events: none;
}

/*
 * near: 1 on the lit row, 0 one row further. far: rows away from the light. Both are written
 * every frame. The four copies of the word are as wide as the box, so the light has the same
 * horizontal position in all of them.
 */
.mxac-root .mxac-focus-menu-word {
  position: relative;
  display: block;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  filter: blur(calc(min(2.6, max(0, var(--mxac-focus-menu-far) - 0.3)) * 0.028em));
  opacity: calc(0.34 + 0.66 / (1 + var(--mxac-focus-menu-far) * var(--mxac-focus-menu-far) * 1.5));
  transform:
    perspective(9em)
    rotateX(calc(var(--mxac-focus-menu-near) * var(--mxac-focus-menu-pitch) * 1deg))
    rotateY(calc(var(--mxac-focus-menu-near) * var(--mxac-focus-menu-tilt) * 20deg))
    rotateZ(calc(var(--mxac-focus-menu-near) * -1.6deg))
    scale(calc(0.94 + var(--mxac-focus-menu-near) * 0.36));
}
.mxac-root .mxac-focus-menu-front,
.mxac-root .mxac-focus-menu-copy {
  position: relative;
  display: block;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
}
.mxac-root .mxac-focus-menu-copy {
  position: absolute;
  inset: 0;
  opacity: var(--mxac-focus-menu-near);
  pointer-events: none;
}
/* The two coloured copies lie at two depths behind the word and slide apart as it turns. */
.mxac-root .mxac-focus-menu-back {
  color: var(--mxac-focus-menu-back-color);
  transform:
    translate(
      calc(var(--mxac-focus-menu-depth) * (var(--mxac-focus-menu-tilt) * -0.075em - 0.008em)),
      calc(var(--mxac-focus-menu-depth) * var(--mxac-focus-menu-near) * 0.045em)
    )
    rotate(calc(var(--mxac-focus-menu-depth) * 0.5deg));
}
/* The lit word takes on some of the light; only the part right under it keeps its own colour. */
.mxac-root .mxac-focus-menu-front {
  color: color-mix(in srgb, var(--mxac-focus-menu-light) calc(var(--mxac-focus-menu-near) * 38%), var(--mxac-focus-menu-ink));
}
.mxac-root .mxac-focus-menu-shine {
  background: radial-gradient(
    ellipse 4em 1.6em at calc(50% + var(--mxac-focus-menu-tilt) * 38%) 50%,
    var(--mxac-focus-menu-ink) 25%,
    transparent
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* ---- The light ---- */
.mxac-root .mxac-focus-menu-beam {
  position: absolute;
  top: -1.9em;
  right: 0;
  left: 0;
  height: 3.8em;
  pointer-events: none;
  transform: translateY(calc((var(--mxac-focus-menu-row) + 0.5) * var(--mxac-focus-menu-step)));
}
.mxac-root .mxac-focus-menu-beam > * {
  position: absolute;
  border-radius: 50%;
}
/* A wide soft glow, a thin streak through the row, and the hot spot under the pointer. */
.mxac-root .mxac-focus-menu-glow {
  inset: 0 4%;
  background: radial-gradient(closest-side, var(--mxac-focus-menu-light), transparent);
  opacity: calc(0.46 + var(--mxac-focus-menu-flash) * 0.4);
  transform: translateX(calc(var(--mxac-focus-menu-tilt) * 14%));
}
.mxac-root .mxac-focus-menu-streak {
  top: calc(50% - 0.15em);
  right: 0;
  left: 0;
  height: 0.3em;
  background: radial-gradient(closest-side, #fff, var(--mxac-focus-menu-light) 22%, transparent);
  opacity: calc(0.5 + var(--mxac-focus-menu-flash) * 0.5);
  transform:
    translateX(calc(var(--mxac-focus-menu-tilt) * 30%))
    scaleY(calc(1 + var(--mxac-focus-menu-flash) * 2.5));
}
.mxac-root .mxac-focus-menu-spot {
  top: calc(50% - 1.1em);
  left: calc(50% - 3em);
  width: 6em;
  height: 2.2em;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.75), var(--mxac-focus-menu-light) 35%, transparent);
  opacity: calc(0.3 + var(--mxac-focus-menu-flash) * 0.5);
  transform: translateX(calc(var(--mxac-focus-menu-tilt) * 38cqw));
}
`,
};
