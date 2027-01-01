/** Tilt of the scene, see rotateX(55deg) below. */
const TILT = (55 * Math.PI) / 180;
export const SIN = Math.sin(TILT);
export const COS = Math.cos(TILT);
/** How far down the screen a slab moves for every em it slides out. */
const DROP = (Math.SQRT1_2 * COS).toFixed(4);

export const styles = {
  id: "isometric-layers",
  css: `
.mxac-root .mxac-isometric-layers {
  position: relative;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  overflow: hidden;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: #c3c8d6;
  background: radial-gradient(80% 95% at 50% 45%, #343845, #1f222b 60%, #15171d);
  --mxac-isometric-layers-spread: var(--mxac-isometric-layers-wide);
  /* Height of everything above the floor when the slabs are apart. */
  --mxac-isometric-layers-rise: calc(
    (var(--mxac-isometric-layers-last) * var(--mxac-isometric-layers-spread) + var(--mxac-isometric-layers-part) + var(--mxac-isometric-layers-h)) * ${SIN.toFixed(4)}
  );
  font-size: clamp(4px, min(
    100cqw / (var(--mxac-isometric-layers-span) + 5.4),
    100cqh / (var(--mxac-isometric-layers-floor) + var(--mxac-isometric-layers-rise) + var(--mxac-isometric-layers-slide) * ${DROP} + 2.4)
  ), 34px);
  --mxac-isometric-layers-ease: cubic-bezier(.25, 1.25, .35, 1);
}
.mxac-root .mxac-isometric-layers[data-variant="stack"] { --mxac-isometric-layers-tight: 2.05; --mxac-isometric-layers-wide: 2.7; --mxac-isometric-layers-part: 2.4; --mxac-isometric-layers-lift: .3em; }
.mxac-root .mxac-isometric-layers[data-variant="menu"] { --mxac-isometric-layers-tight: 2.95; --mxac-isometric-layers-wide: 2.95; --mxac-isometric-layers-part: .9; --mxac-isometric-layers-lift: 0em; }
@container (max-aspect-ratio: 9/10) {
  .mxac-root .mxac-isometric-layers[data-variant="stack"] { --mxac-isometric-layers-tight: 2.8; --mxac-isometric-layers-wide: 4.2; --mxac-isometric-layers-part: 3.4; }
  .mxac-root .mxac-isometric-layers[data-variant="menu"] { --mxac-isometric-layers-tight: 3.5; --mxac-isometric-layers-wide: 3.5; }
}

/* Box around the whole drawing. Leaving it, not leaving a slab, puts the slabs back. */
.mxac-root .mxac-isometric-layers-scene {
  --mxac-isometric-layers-step: var(--mxac-isometric-layers-tight);
  --mxac-isometric-layers-shift: 0em;
  --mxac-isometric-layers-sink: 0em;
  --mxac-isometric-layers-room: 0;
  position: relative;
  width: calc(var(--mxac-isometric-layers-span) * 1em + 3em);
  height: calc((var(--mxac-isometric-layers-floor) + var(--mxac-isometric-layers-rise)) * 1em);
}
.mxac-root .mxac-isometric-layers-scene[data-open="true"] {
  --mxac-isometric-layers-step: var(--mxac-isometric-layers-spread);
  --mxac-isometric-layers-room: var(--mxac-isometric-layers-part);
  /* Half of how far a slab slides to the left and down, so the drawing stays centred. */
  --mxac-isometric-layers-shift: calc(var(--mxac-isometric-layers-slide) * .3536em);
  --mxac-isometric-layers-sink: calc(var(--mxac-isometric-layers-slide) * ${DROP} * .5em);
}

/* Centre of the floor. */
.mxac-root .mxac-isometric-layers-anchor {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  transform: translate(var(--mxac-isometric-layers-shift), calc(
    (var(--mxac-isometric-layers-last) * var(--mxac-isometric-layers-step) + var(--mxac-isometric-layers-room) + var(--mxac-isometric-layers-h)) * ${(SIN / 2).toFixed(4)}em - var(--mxac-isometric-layers-sink)
  ));
  transition: transform .7s var(--mxac-isometric-layers-ease);
}

/* ---- drawing ---- */
.mxac-root .mxac-isometric-layers-world {
  position: absolute;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
  transform: rotateX(55deg) rotateZ(-45deg);
  pointer-events: none;
}
.mxac-root .mxac-isometric-layers-world div { position: absolute; }
.mxac-root .mxac-isometric-layers-ground {
  width: 52em;
  height: 52em;
  left: -26em;
  top: -26em;
  transform: translateZ(-.7em);
  background:
    linear-gradient(#ffffff0d .06em, transparent .06em) 0 0 / 2.6em 2.6em,
    linear-gradient(90deg, #ffffff0d .06em, transparent .06em) 0 0 / 2.6em 2.6em;
  -webkit-mask: radial-gradient(closest-side, #000, transparent);
  mask: radial-gradient(closest-side, #000, transparent);
}
.mxac-root .mxac-isometric-layers-shade {
  width: calc(var(--mxac-isometric-layers-w) * 1em + 1.6em);
  height: calc(var(--mxac-isometric-layers-d) * 1em + 1.6em);
  left: calc(var(--mxac-isometric-layers-w) * -.5em - 1.7em);
  top: calc(var(--mxac-isometric-layers-d) * -.5em + .1em);
  transform: translateZ(-.6em);
  border-radius: 1em;
  background: #07080c;
  opacity: .62;
  filter: blur(1em);
}

.mxac-root .mxac-isometric-layers-level,
.mxac-root .mxac-isometric-layers-bob,
.mxac-root .mxac-isometric-layers-slab {
  width: calc(var(--mxac-isometric-layers-w) * 1em);
  height: calc(var(--mxac-isometric-layers-d) * 1em);
  transform-style: preserve-3d;
}
.mxac-root .mxac-isometric-layers-level {
  left: calc(var(--mxac-isometric-layers-w) * -.5em);
  top: calc(var(--mxac-isometric-layers-d) * -.5em);
  transform: translateZ(calc((var(--mxac-isometric-layers-level) * var(--mxac-isometric-layers-step) + var(--mxac-isometric-layers-raise, 0)) * 1em));
  transition: transform .7s var(--mxac-isometric-layers-ease);
}
/* The slabs above the lit one make room, so its top can be seen. */
.mxac-root .mxac-isometric-layers [data-above="true"] { --mxac-isometric-layers-raise: var(--mxac-isometric-layers-part); }
.mxac-root .mxac-isometric-layers-bob {
  inset: 0;
  animation: mxac-isometric-layers-bob 2.6s calc(var(--mxac-isometric-layers-level) * .34s - 4s) ease-in-out infinite alternate;
}
@keyframes mxac-isometric-layers-bob {
  from { transform: translateZ(-.1em); }
  to { transform: translateZ(.14em); }
}
.mxac-root .mxac-isometric-layers-slab {
  inset: 0;
  transition: transform .62s var(--mxac-isometric-layers-ease);
}
.mxac-root .mxac-isometric-layers-level[data-active="true"] .mxac-isometric-layers-slab {
  transform: translate3d(calc(var(--mxac-isometric-layers-slide) * -1em), 0, var(--mxac-isometric-layers-lift));
}

/* Lit faces are laid over the dark ones and faded in, so only opacity changes. */
.mxac-root .mxac-isometric-layers-face {
  overflow: hidden;
  background: var(--mxac-isometric-layers-dark);
}
.mxac-root .mxac-isometric-layers-face::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--mxac-isometric-layers-lit);
  opacity: 0;
  transition: opacity .45s ease;
}
.mxac-root .mxac-isometric-layers-level[data-active="true"] .mxac-isometric-layers-face::before { opacity: 1; }
.mxac-root .mxac-isometric-layers-top {
  inset: 0;
  transform: translateZ(calc(var(--mxac-isometric-layers-h) * 1em));
  --mxac-isometric-layers-dark: linear-gradient(115deg, #474d5d, #5b6275 70%, #666e83);
  --mxac-isometric-layers-lit: linear-gradient(115deg,
    color-mix(in srgb, var(--mxac-isometric-layers-tone) 92%, #000),
    color-mix(in srgb, var(--mxac-isometric-layers-tone) 78%, #fff));
}
/* The two sides overlap by a hair, or light shines through the seam between them. */
.mxac-root .mxac-isometric-layers-front {
  left: -.03em;
  top: 100%;
  width: calc(100% + .03em);
  height: calc(var(--mxac-isometric-layers-h) * 1em);
  transform-origin: 0 0;
  transform: translateZ(calc(var(--mxac-isometric-layers-h) * 1em)) rotateX(-90deg);
  --mxac-isometric-layers-dark: linear-gradient(90deg, #2c303b, #363b48);
  --mxac-isometric-layers-lit: linear-gradient(90deg,
    color-mix(in srgb, var(--mxac-isometric-layers-tone) 68%, #000),
    color-mix(in srgb, var(--mxac-isometric-layers-tone) 80%, #000));
}
.mxac-root .mxac-isometric-layers-side {
  left: 0;
  top: 0;
  width: calc(var(--mxac-isometric-layers-h) * 1em);
  height: calc(100% + .03em);
  transform-origin: 0 0;
  transform: translateZ(calc(var(--mxac-isometric-layers-h) * 1em)) rotateY(90deg);
  --mxac-isometric-layers-dark: linear-gradient(90deg, #20232c, #191c23);
  --mxac-isometric-layers-lit: linear-gradient(90deg,
    color-mix(in srgb, var(--mxac-isometric-layers-tone) 52%, #000),
    color-mix(in srgb, var(--mxac-isometric-layers-tone) 42%, #000));
}

/* Coloured light under the slab: on what lies right below it, and on the floor. */
.mxac-root .mxac-isometric-layers-glow {
  inset: -.9em;
  border-radius: 1.4em;
  background: var(--mxac-isometric-layers-tone);
  filter: blur(1.1em);
  opacity: 0;
  transform: translateZ(-.12em);
  transition: opacity .5s ease;
}
.mxac-root .mxac-isometric-layers-level[data-active="true"] .mxac-isometric-layers-glow { opacity: .6; }
.mxac-root .mxac-isometric-layers-pool {
  inset: -3em;
  background: radial-gradient(closest-side, var(--mxac-isometric-layers-tone), transparent);
  opacity: 0;
  transform: translate3d(calc(var(--mxac-isometric-layers-slide) * -.8em), 0, calc(var(--mxac-isometric-layers-level) * var(--mxac-isometric-layers-step) * -1em - .55em));
  transition: opacity .6s ease, transform .7s var(--mxac-isometric-layers-ease);
}
.mxac-root .mxac-isometric-layers-level[data-active="true"] .mxac-isometric-layers-pool { opacity: .55; }

/* ---- print on the faces ---- */
.mxac-root .mxac-isometric-layers-emblem {
  inset: .75em;
  display: grid;
  place-items: center;
  border: .1em solid #ffffff1f;
  border-radius: .7em;
  font-size: 1em;
  color: #ffffff5c;
  transition: color .4s ease, border-color .4s ease;
}
.mxac-root .mxac-isometric-layers-emblem svg { width: 4.4em; height: 4.4em; }
.mxac-root .mxac-isometric-layers-level[data-active="true"] .mxac-isometric-layers-emblem { color: #fff; border-color: #ffffff70; }
.mxac-root .mxac-isometric-layers-print {
  inset: 0;
  display: flex;
  align-items: center;
  gap: .6em;
  padding: 0 .75em;
  font-size: 1.12em;
  font-weight: 650;
  line-height: 1;
  letter-spacing: .02em;
  white-space: nowrap;
  color: #c9cedb;
  transition: color .4s ease;
}
.mxac-root .mxac-isometric-layers-print > span { letter-spacing: inherit; }
.mxac-root .mxac-isometric-layers-level[data-active="true"] .mxac-isometric-layers-print { color: #fff; }
.mxac-root .mxac-isometric-layers-word { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; padding: .2em 0; }
.mxac-root .mxac-isometric-layers-note { font-variant-numeric: tabular-nums; font-weight: 500; opacity: .5; font-size: .85em; }
.mxac-root .mxac-isometric-layers[data-variant="menu"] .mxac-isometric-layers-print { font-size: 1.28em; }
.mxac-root .mxac-isometric-layers[data-variant="menu"] .mxac-isometric-layers-print svg { flex: none; }
.mxac-root .mxac-isometric-layers[data-variant="menu"] .mxac-isometric-layers-note { opacity: 0; transform: translateX(-.6em); font-size: 1em; transition: opacity .3s ease, transform .5s var(--mxac-isometric-layers-ease); display: block; }
.mxac-root .mxac-isometric-layers[data-variant="menu"] [data-active="true"] .mxac-isometric-layers-note { opacity: 1; transform: none; }
.mxac-root .mxac-isometric-layers-level[data-focus="true"] .mxac-isometric-layers-front::after,
.mxac-root .mxac-isometric-layers-level[data-focus="true"] .mxac-isometric-layers-top::after {
  content: "";
  position: absolute;
  inset: 0;
  border: max(2px, .18em) solid #fff;
}

/* ---- buttons ---- */
.mxac-root .mxac-isometric-layers-item { list-style: none; margin: 0; padding: 0; }
.mxac-root .mxac-isometric-layers-item::before { content: none; }
.mxac-root .mxac-isometric-layers-hit {
  appearance: none;
  position: absolute;
  display: block;
  box-sizing: border-box;
  left: calc(var(--mxac-isometric-layers-span) * -.5em);
  top: calc(var(--mxac-isometric-layers-floor) * -.5em - var(--mxac-isometric-layers-h) * ${SIN.toFixed(4)}em);
  width: calc(var(--mxac-isometric-layers-span) * 1em);
  height: calc(var(--mxac-isometric-layers-total) * 1em);
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: transparent;
  font: inherit;
  font-size: 1em;
  text-decoration: none;
  cursor: pointer;
  outline: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  clip-path: var(--mxac-isometric-layers-outline);
  transform: translateY(calc((var(--mxac-isometric-layers-level) * var(--mxac-isometric-layers-step) + var(--mxac-isometric-layers-raise, 0)) * -${SIN.toFixed(4)}em));
  z-index: var(--mxac-isometric-layers-level);
}
.mxac-root .mxac-isometric-layers-hit[data-active="true"] {
  left: calc(var(--mxac-isometric-layers-span) * .5em - var(--mxac-isometric-layers-out-span) * 1em);
  width: calc(var(--mxac-isometric-layers-out-span) * 1em);
  height: calc(var(--mxac-isometric-layers-out-total) * 1em);
  clip-path: var(--mxac-isometric-layers-out-outline);
}

@container (max-height: 210px) {
  /* Too small to read: the icons carry it, and the buttons keep their names. */
  .mxac-root .mxac-isometric-layers[data-variant="stack"] .mxac-isometric-layers-print { display: none; }
}
`,
};
