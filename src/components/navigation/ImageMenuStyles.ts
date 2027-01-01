const WIPE = "var(--mxac-image-menu-time) cubic-bezier(0.56, 0, 0.12, 1) backwards";

export const imageMenuStyles = {
  id: "image-menu",
  css: `
.mxac-root .mxac-image-menu {
  /* mw, mh: room for the words. The type grows until one of them is used up. */
  --mxac-image-menu-mw: 46cqw;
  --mxac-image-menu-mh: 84cqh;
  --mxac-image-menu-size: min(
    calc(var(--mxac-image-menu-mh) / var(--mxac-image-menu-count) / 1.14),
    calc(var(--mxac-image-menu-mw) / (var(--mxac-image-menu-chars) * 0.58 + 0.8)),
    112px
  );
  --mxac-image-menu-out: cubic-bezier(0.2, 0.9, 0.25, 1);
  --mxac-image-menu-time: 0.95s;
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-image-menu-bg);
  color: var(--mxac-image-menu-ink);
  font-family: "Helvetica Neue", "Arial Nova", Arial, "Liberation Sans", sans-serif;
  -webkit-tap-highlight-color: transparent;
}

/* ---- The words ---- */
.mxac-root .mxac-image-menu-list {
  position: absolute;
  top: 50%;
  right: 0;
  left: 0;
  margin: 0;
  padding: 0;
  background: none;
  border: 0;
  font-size: var(--mxac-image-menu-size);
  font-weight: 800;
  line-height: 1.14;
  list-style: none;
  translate: 0 -50%;
}
.mxac-root .mxac-image-menu-item {
  position: relative;
  display: block;
  margin: 0;
  padding: 0;
  background: none;
  border: 0;
  list-style: none;
}
.mxac-root .mxac-image-menu-item::before,
.mxac-root .mxac-image-menu-item::marker { content: none; }
.mxac-root .mxac-image-menu-link {
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  appearance: none;
  background: none;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
  letter-spacing: -0.035em;
  outline: none;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  touch-action: manipulation;
  white-space: nowrap;
}
.mxac-root .mxac-image-menu-word {
  position: relative;
  display: inline-block;
  filter: blur(0.016em);
  opacity: 0.58;
  transform-origin: 0 55%;
  transition:
    filter 0.35s ease,
    opacity 0.35s ease,
    translate 0.55s var(--mxac-image-menu-out),
    scale 0.55s var(--mxac-image-menu-out);
}
.mxac-root .mxac-image-menu-item[data-active] .mxac-image-menu-word {
  filter: blur(0);
  opacity: 1;
}

/* ---- Pictures: the newest lies on top and is wiped in with a slanted edge ---- */
.mxac-root .mxac-image-menu-frame {
  position: absolute;
  overflow: hidden;
  background: #222;
}
.mxac-root .mxac-image-menu-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.mxac-root .mxac-image-menu-layer img {
  /* Taller than its frame: room for the picture to drift while the next one covers it. */
  position: absolute;
  top: -12%;
  left: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 124%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  transition: translate var(--mxac-image-menu-time) cubic-bezier(0.56, 0, 0.12, 1);
  user-select: none;
}
.mxac-root .mxac-image-menu-layer[data-current="false"] img { translate: 0 calc(var(--mxac-image-menu-dir) * -9%); }
.mxac-root .mxac-image-menu-layer[data-from="below"] { animation: mxac-image-menu-below ${WIPE}; }
.mxac-root .mxac-image-menu-layer[data-from="above"] { animation: mxac-image-menu-above ${WIPE}; }
.mxac-root .mxac-image-menu-layer[data-from="below"] img { animation: mxac-image-menu-rise ${WIPE}; }
.mxac-root .mxac-image-menu-layer[data-from="above"] img { animation: mxac-image-menu-sink ${WIPE}; }
/* Held still, a new picture has to be there at once. */
.mxac-root[data-mxac-stopped="true"] .mxac-image-menu-layer,
.mxac-root[data-mxac-stopped="true"] .mxac-image-menu-layer img { animation: none; }
@keyframes mxac-image-menu-below {
  from { clip-path: polygon(0 100%, 100% 122%, 100% 122%, 0 122%); }
  to { clip-path: polygon(0 -22%, 100% 0, 100% 122%, 0 122%); }
}
@keyframes mxac-image-menu-above {
  from { clip-path: polygon(0 -22%, 100% -22%, 100% 0, 0 -22%); }
  to { clip-path: polygon(0 -22%, 100% -22%, 100% 122%, 0 100%); }
}
@keyframes mxac-image-menu-rise { from { scale: 1.2; translate: 0 26%; } }
@keyframes mxac-image-menu-sink { from { scale: 1.2; translate: 0 -26%; } }

/* ---- Split: pictures on one side, words on the other ---- */
.mxac-root .mxac-image-menu[data-variant="split"] .mxac-image-menu-frame {
  top: 0;
  bottom: 0;
  left: 0;
  width: 45%;
}
.mxac-root .mxac-image-menu[data-variant="split"] .mxac-image-menu-list { left: 51%; }
.mxac-root .mxac-image-menu[data-variant="split"] .mxac-image-menu-word::before {
  content: "";
  position: absolute;
  top: 56%;
  left: -0.72em;
  width: 0.52em;
  height: max(2px, 0.085em);
  background: var(--mxac-image-menu-accent);
  scale: 0 1;
  transform-origin: 0 50%;
  transition: scale 0.5s var(--mxac-image-menu-out);
}
.mxac-root .mxac-image-menu[data-variant="split"] [data-active] .mxac-image-menu-word { translate: 0.72em 0; }
.mxac-root .mxac-image-menu[data-variant="split"] [data-active] .mxac-image-menu-word::before { scale: 1 1; }
.mxac-root .mxac-image-menu-caption {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 2147483000;
  display: flex;
  align-items: flex-end;
  gap: 0.9em;
  padding: 4em 1.5em 1.3em;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.62));
  color: #fff;
  font-size: clamp(11px, min(3.3cqh, 2.4cqw), 17px);
  font-weight: 500;
  line-height: 1.3;
}
.mxac-root .mxac-image-menu-number {
  flex: none;
  font-size: 3.1em;
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 0.86;
}
.mxac-root .mxac-image-menu-text { animation: mxac-image-menu-in 0.6s ease 0.35s backwards; }
.mxac-root[data-mxac-stopped="true"] .mxac-image-menu-text { animation: none; }
@keyframes mxac-image-menu-in { from { opacity: 0; translate: 0 0.5em; } }
@container (height < 240px) or (width < 420px) {
  .mxac-root .mxac-image-menu-caption { padding: 2em 0.9em 0.8em; }
  .mxac-root .mxac-image-menu-number { font-size: 2em; }
  .mxac-root .mxac-image-menu-text { display: none; }
}
@container (aspect-ratio > 2.8) {
  .mxac-root .mxac-image-menu[data-variant="split"] .mxac-image-menu-frame { width: 58%; }
  .mxac-root .mxac-image-menu[data-variant="split"] .mxac-image-menu-list { left: 63%; }
  .mxac-root .mxac-image-menu[data-variant="split"] { --mxac-image-menu-mw: 35cqw; }
}
@container (aspect-ratio < 0.85) {
  .mxac-root .mxac-image-menu[data-variant="split"] {
    --mxac-image-menu-mw: 88cqw;
    --mxac-image-menu-mh: 47cqh;
  }
  .mxac-root .mxac-image-menu[data-variant="split"] .mxac-image-menu-frame {
    bottom: auto;
    width: 100%;
    height: 45%;
  }
  .mxac-root .mxac-image-menu[data-variant="split"] .mxac-image-menu-list {
    top: 72.5%;
    left: 7%;
  }
  .mxac-root .mxac-image-menu-text { display: block; }
}

/*
 * ---- Follow: the words are outlines; a second, filled set lies over the picture and is
 * clipped to its four corners, so the type turns solid wherever the picture passes. ----
 */
.mxac-root .mxac-image-menu[data-variant="follow"] {
  --mxac-image-menu-mw: 90cqw;
  --mxac-image-menu-mh: 92cqh;
  --mxac-image-menu-time: 0.7s;
  background:
    radial-gradient(60cqmax 50cqmax at 50% 50%, rgba(255, 255, 255, 0.09), transparent 75%),
    var(--mxac-image-menu-bg);
}
/* Hairlines between the rows, with the number on the left and the short line on the right. */
.mxac-root .mxac-image-menu[data-variant="follow"] .mxac-image-menu-item + .mxac-image-menu-item::after {
  content: "";
  position: absolute;
  top: 0;
  right: 4cqw;
  left: 4cqw;
  height: 1px;
  background: var(--mxac-image-menu-ink);
  opacity: 0.13;
  pointer-events: none;
}
.mxac-root .mxac-image-menu[data-variant="follow"] .mxac-image-menu-solid .mxac-image-menu-item::after { display: none; }
.mxac-root .mxac-image-menu-side {
  position: absolute;
  top: 50%;
  left: 4cqw;
  display: none;
  color: var(--mxac-image-menu-ink);
  font-size: clamp(11px, 1.75cqw, 16px);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  letter-spacing: 0;
  line-height: 1.2;
  opacity: 0.55;
  pointer-events: none;
  translate: 0 -50%;
  transition:
    color 0.3s ease,
    opacity 0.3s ease;
}
.mxac-root .mxac-image-menu-side:last-child {
  right: 4cqw;
  left: auto;
}
.mxac-root [data-active] .mxac-image-menu-side {
  color: var(--mxac-image-menu-accent);
  opacity: 1;
}
@container (width >= 640px) and (height >= 240px) {
  .mxac-root .mxac-image-menu-side { display: block; }
}
.mxac-root .mxac-image-menu[data-variant="follow"] .mxac-image-menu-link { text-align: center; }
.mxac-root .mxac-image-menu[data-variant="follow"] .mxac-image-menu-word {
  color: transparent;
  -webkit-text-stroke: max(1px, 0.02em) var(--mxac-image-menu-ink);
  letter-spacing: 0;
  filter: none;
  opacity: 0.62;
  transform-origin: 50% 55%;
}
.mxac-root .mxac-image-menu[data-variant="follow"] [data-active] .mxac-image-menu-word {
  -webkit-text-stroke-color: var(--mxac-image-menu-accent);
  opacity: 1;
  scale: 1.09;
}
.mxac-root .mxac-image-menu[data-variant="follow"] .mxac-image-menu-frame {
  /* Centred on the corner of the stage; the loop moves it from there. */
  --mxac-image-menu-fh: min(54cqh, 50cqw);
  top: calc(var(--mxac-image-menu-fh) * -0.5);
  left: calc(var(--mxac-image-menu-fh) * -0.65);
  width: calc(var(--mxac-image-menu-fh) * 1.3);
  height: var(--mxac-image-menu-fh);
  pointer-events: none;
  transform: translate(50cqw, 50cqh);
  will-change: transform;
}
.mxac-root .mxac-image-menu-solid {
  position: absolute;
  inset: 0;
  clip-path: inset(50%);
  pointer-events: none;
}
.mxac-root .mxac-image-menu[data-variant="follow"] .mxac-image-menu-solid .mxac-image-menu-word {
  -webkit-text-stroke-color: transparent;
  color: #fff;
  filter: none;
  opacity: 0.62;
  text-shadow: 0 0.02em 0.16em rgba(0, 0, 0, 0.28);
}
.mxac-root .mxac-image-menu[data-variant="follow"] .mxac-image-menu-solid [data-active] .mxac-image-menu-word { opacity: 1; }

/* The filled set draws the ring of the lit word too, for the part that lies under the picture. */
.mxac-root .mxac-image-menu-list:has([data-active] :focus-visible) ~ .mxac-image-menu-solid [data-active] .mxac-image-menu-word,
.mxac-root .mxac-image-menu-link:focus-visible .mxac-image-menu-word {
  outline: max(2px, 0.045em) solid var(--mxac-image-menu-accent);
  outline-offset: 0.03em;
}
`,
};
