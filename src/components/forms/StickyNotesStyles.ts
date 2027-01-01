const HAND = `"Segoe Print", "Bradley Hand", "Chalkboard SE", "Noteworthy", "Comic Neue", "Comic Sans MS", cursive`;
const SANS = `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

/** A seamless tile of noise, drawn once by the browser: `slope` and `cut` decide how speckled it is. */
const grain = (frequency: string, rgb: string, slope: number, cut: number) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='g' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='2' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='${rgb} ${slope} 0 0 0 ${-cut}'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23g)'/%3E%3C/svg%3E")`;

const DARK_SPECKS = grain("0.11", "0 0 0 0 0.45 0 0 0 0 0.25 0 0 0 0 0.1", 2.6, 1.32);
const LIGHT_SPECKS = grain("0.16", "0 0 0 0 0.94 0 0 0 0 0.75 0 0 0 0 0.5", 3, 1.6);
const WOOD_GRAIN = grain("0.012 0.5", "0 0 0 0 0.25 0 0 0 0 0.11 0 0 0 0 0.03", 1.6, 0.66);

export const stickyNotesStyles = {
  id: "sticky-notes",
  css: `
/* Registered, so the folded corner can grow smoothly. */
@property --mxac-sticky-notes-fold { syntax: "<length>"; inherits: true; initial-value: 0px; }

.mxac-root .mxac-sticky-notes {
  --mxac-sticky-notes-frame: clamp(7px, 2.2cqmin, 16px);
  --mxac-sticky-notes-tray: clamp(38px, 13cqh, 62px);
  --mxac-sticky-notes-size: clamp(86px, max(min(24cqw, 41cqh), min(38cqw, 22cqh)), 210px);
  --mxac-sticky-notes-room-x: calc(100cqw - 2 * var(--mxac-sticky-notes-frame) - 2 * var(--mxac-sticky-notes-inset));
  --mxac-sticky-notes-room-y: calc(100cqh - var(--mxac-sticky-notes-frame) - var(--mxac-sticky-notes-tray) - 2 * var(--mxac-sticky-notes-inset));
  --mxac-sticky-notes-inset: clamp(4px, 1.4cqmin, 10px);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    ${WOOD_GRAIN},
    linear-gradient(#c98a4b, #a8692f 30%, #b87838 84%, #8f5524);
  color: #33291f;
  font-family: ${SANS};
  font-size: 14px;
}
/* The board itself, sunk into its frame. */
.mxac-root .mxac-sticky-notes::before {
  content: "";
  position: absolute;
  inset: var(--mxac-sticky-notes-frame) var(--mxac-sticky-notes-frame) var(--mxac-sticky-notes-tray);
  border-radius: 3px;
  background:
    radial-gradient(90% 110% at 30% 0%, rgba(255, 232, 190, 0.35), transparent 60%),
    linear-gradient(transparent 60%, rgba(92, 46, 10, 0.2)),
    ${DARK_SPECKS},
    ${LIGHT_SPECKS},
    #d2a064;
  box-shadow:
    inset 0 5px 12px rgba(58, 27, 4, 0.55),
    inset 0 0 0 1px rgba(58, 27, 4, 0.5),
    0 1px 0 rgba(255, 226, 180, 0.5);
}
.mxac-root .mxac-sticky-notes[data-board="paper"] {
  background: linear-gradient(#f4f5f7, #d8dbe1 40%, #e6e8ed 80%, #bfc4cd);
}
.mxac-root .mxac-sticky-notes[data-board="paper"]::before {
  background:
    radial-gradient(circle at 50% 50%, #c7ccd8 0 1.2px, transparent 1.7px) 0 0 / 22px 22px,
    #fbfaf6;
  box-shadow:
    inset 0 3px 8px rgba(40, 50, 70, 0.22),
    inset 0 0 0 1px rgba(40, 50, 70, 0.16);
}

.mxac-root .mxac-sticky-notes-area {
  position: absolute;
  inset:
    calc(var(--mxac-sticky-notes-frame) + var(--mxac-sticky-notes-inset))
    calc(var(--mxac-sticky-notes-frame) + var(--mxac-sticky-notes-inset))
    calc(var(--mxac-sticky-notes-tray) + var(--mxac-sticky-notes-inset));
  display: block;
  margin: 0;
  padding: 0;
  list-style: none;
  isolation: isolate;
}
.mxac-root .mxac-sticky-notes-empty {
  position: absolute;
  top: 50%;
  left: 50%;
  padding: 0.5em 1em;
  border-radius: 0.4em;
  background: rgba(255, 250, 238, 0.86);
  color: #4a3a28;
  font: 500 15px / 1.3 ${SANS};
  text-align: center;
  transform: translate(-50%, -80%);
}

/* ---- a note ---- */
.mxac-root .mxac-sticky-notes-note {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: var(--mxac-sticky-notes-size);
  height: var(--mxac-sticky-notes-size);
  margin: 0;
  padding: 0;
  /* Everything drawn on the note is sized from it. */
  font-size: calc(var(--mxac-sticky-notes-size) / 10);
  list-style: none;
  translate:
    calc(var(--mxac-sticky-notes-x) * (var(--mxac-sticky-notes-room-x) - var(--mxac-sticky-notes-size)))
    calc(var(--mxac-sticky-notes-y) * (var(--mxac-sticky-notes-room-y) - var(--mxac-sticky-notes-size)));
  transition: translate 0.75s cubic-bezier(0.3, 1.18, 0.4, 1);
}
.mxac-root .mxac-sticky-notes-note[data-dragging] {
  z-index: 1000 !important;
  transition: none;
}
.mxac-root .mxac-sticky-notes-sheet {
  --mxac-sticky-notes-fold: 1.15em;
  position: relative;
  width: 100%;
  height: 100%;
  rotate: calc(var(--mxac-sticky-notes-tilt) + var(--mxac-sticky-notes-swing, 0deg));
  /* It hangs from its glued top edge. */
  transform-origin: 50% 8%;
  transition:
    --mxac-sticky-notes-fold 0.4s cubic-bezier(0.3, 1.2, 0.4, 1),
    rotate 0.45s cubic-bezier(0.3, 1.3, 0.4, 1),
    scale 0.3s cubic-bezier(0.3, 1.3, 0.4, 1),
    translate 0.4s cubic-bezier(0.5, 0, 0.9, 0.5),
    opacity 0.4s ease-in;
}
/* The shadow spreads towards the loose lower edge. */
.mxac-root .mxac-sticky-notes-sheet::before {
  content: "";
  position: absolute;
  inset: 6% 2% 1% 3%;
  background: rgba(52, 26, 6, 0.5);
  clip-path: polygon(-20% -10%, 120% -10%, 120% 130%, -20% 130%);
  filter: blur(0.42em);
  transform: translate(0.22em, 0.5em) skewX(-2.5deg);
  transition:
    transform 0.3s ease,
    opacity 0.3s ease;
}
.mxac-root .mxac-sticky-notes-paper {
  position: absolute;
  inset: 0;
  border-radius: 0.1em 0.1em 0 0.5em / 0.1em 0.1em 0 0.18em;
  background:
    linear-gradient(rgba(70, 40, 0, 0.1), rgba(70, 40, 0, 0.035) 12%, transparent 13.5%),
    linear-gradient(118deg, rgba(255, 255, 255, 0.38), transparent 46%),
    linear-gradient(315deg, rgba(90, 50, 0, 0.16), transparent 32%),
    var(--mxac-sticky-notes-paper);
  clip-path: polygon(
    0 0,
    100% 0,
    100% calc(100% - var(--mxac-sticky-notes-fold)),
    calc(100% - var(--mxac-sticky-notes-fold)) 100%,
    0 100%
  );
  transition: background-color 0.45s ease;
}
/* The corner that came loose, folded back over the sheet. */
.mxac-root .mxac-sticky-notes-sheet::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  width: var(--mxac-sticky-notes-fold);
  height: var(--mxac-sticky-notes-fold);
  border-top-left-radius: 42%;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.05) 8%, rgba(255, 255, 255, 0.62) 30%, rgba(80, 40, 0, 0.18) 49%, transparent 50%),
    linear-gradient(135deg, color-mix(in oklab, var(--mxac-sticky-notes-paper), #fff 22%) 49.5%, transparent 50%);
  filter: drop-shadow(-0.12em -0.12em 0.14em rgba(70, 36, 4, 0.34));
  pointer-events: none;
}
@media (hover: hover) {
  .mxac-root .mxac-sticky-notes-note:hover .mxac-sticky-notes-sheet { --mxac-sticky-notes-fold: 2.1em; }
}
.mxac-root .mxac-sticky-notes-note:focus-within .mxac-sticky-notes-sheet { --mxac-sticky-notes-fold: 2.1em; }
.mxac-root .mxac-sticky-notes-note[data-dragging] .mxac-sticky-notes-sheet {
  --mxac-sticky-notes-fold: 2.5em;
  scale: 1.06;
}
.mxac-root .mxac-sticky-notes-note[data-dragging] .mxac-sticky-notes-sheet::before {
  opacity: 0.66;
  transform: translate(0.7em, 1.35em) skewX(-2.5deg);
}
.mxac-root .mxac-sticky-notes-note[data-editing] .mxac-sticky-notes-sheet {
  rotate: 0deg;
  scale: 1.04;
}
@starting-style {
  .mxac-root .mxac-sticky-notes-note[data-fresh] .mxac-sticky-notes-sheet {
    opacity: 0;
    rotate: 16deg;
    scale: 0.55;
  }
}
.mxac-root .mxac-sticky-notes-note[data-falling] .mxac-sticky-notes-sheet {
  opacity: 0;
  rotate: 24deg;
  translate: 0.6em 9em;
}

.mxac-root .mxac-sticky-notes-grip,
.mxac-root .mxac-sticky-notes-text {
  position: absolute;
  inset: 0;
  display: flex;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  max-width: none;
  height: 100%;
  min-height: 0;
  margin: 0;
  padding: 1.45em 0.85em 1em 1em;
  align-items: flex-start;
  justify-content: flex-start;
  appearance: none;
  border: 0;
  border-radius: 0;
  outline: none;
  background: transparent;
  box-shadow: none;
  color: #33291f;
  font: 400 1em / 1.38 ${HAND};
  letter-spacing: 0;
  text-align: start;
  text-transform: none;
}
.mxac-root .mxac-sticky-notes-grip {
  cursor: grab;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .mxac-sticky-notes-note[data-dragging] .mxac-sticky-notes-grip { cursor: grabbing; }
.mxac-root .mxac-sticky-notes-grip span,
.mxac-root .mxac-sticky-notes-text {
  font-size: max(11.5px, calc(var(--mxac-sticky-notes-size) * var(--mxac-sticky-notes-letter)));
  line-height: 1.38;
}
.mxac-root .mxac-sticky-notes-grip span {
  display: block;
  width: 100%;
  overflow-wrap: break-word;
  white-space: pre-wrap;
}
.mxac-root .mxac-sticky-notes-grip[data-blank] span { opacity: 0.62; }
.mxac-root .mxac-sticky-notes-grip:focus-visible::after {
  content: "";
  position: absolute;
  inset: 0.35em;
  border: max(2px, 0.14em) solid #33291f;
  border-radius: 0.3em;
}
/* While writing, only the text field shows the text. */
.mxac-root .mxac-sticky-notes-note[data-editing] .mxac-sticky-notes-grip { visibility: hidden; }
.mxac-root .mxac-sticky-notes-text {
  display: block;
  overflow: hidden auto;
  /* The letters are sized apart from the note, so the padding is given in its units. */
  padding:
    calc(var(--mxac-sticky-notes-size) * 0.145)
    calc(var(--mxac-sticky-notes-size) * 0.085)
    0
    calc(var(--mxac-sticky-notes-size) * 0.1);
  height: calc(100% - max(28px, 2em));
  caret-color: #33291f;
  cursor: text;
  resize: none;
  scrollbar-width: thin;
  scrollbar-color: rgba(70, 40, 0, 0.35) transparent;
}
.mxac-root .mxac-sticky-notes-text::placeholder { color: #33291f; opacity: 0.62; }
@media (pointer: coarse) {
  .mxac-root .mxac-sticky-notes { --mxac-sticky-notes-size: clamp(106px, max(min(24cqw, 41cqh), min(38cqw, 22cqh)), 210px); }
  /* iOS zooms the page into smaller inputs. */
  .mxac-root .mxac-sticky-notes-text { font-size: max(16px, calc(var(--mxac-sticky-notes-size) * var(--mxac-sticky-notes-letter))); }
}

.mxac-root .mxac-sticky-notes-tools {
  position: absolute;
  bottom: 0.3em;
  left: 0.45em;
  display: flex;
  gap: 2px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease;
}
.mxac-root .mxac-sticky-notes-note:focus-within .mxac-sticky-notes-tools { opacity: 1; pointer-events: auto; }
@media (hover: hover) {
  .mxac-root .mxac-sticky-notes-note:hover:not([data-dragging]) .mxac-sticky-notes-tools { opacity: 1; pointer-events: auto; }
}
.mxac-root .mxac-sticky-notes-tool {
  display: grid;
  width: 1.75em;
  height: 1.75em;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  place-items: center;
  appearance: none;
  border: 0;
  border-radius: 50%;
  outline: none;
  background: rgba(255, 255, 255, 0.45);
  box-shadow: none;
  color: #3d3124;
  cursor: pointer;
  font-size: max(15px, 0.95em);
  line-height: 1;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition: background-color 0.2s ease;
}
.mxac-root .mxac-sticky-notes-tool:hover { background: rgba(255, 255, 255, 0.85); }
.mxac-root .mxac-sticky-notes-tool:focus-visible { background: #fff; box-shadow: 0 0 0 2px #33291f; }
.mxac-root .mxac-sticky-notes-tool svg { display: block; }

/* ---- the pads in the tray ---- */
.mxac-root .mxac-sticky-notes-pads {
  position: absolute;
  z-index: 2;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  height: var(--mxac-sticky-notes-tray);
  padding-bottom: calc(var(--mxac-sticky-notes-tray) * 0.06);
  align-items: center;
  justify-content: center;
  gap: clamp(8px, 2cqw, 18px);
}
.mxac-root .mxac-sticky-notes-pad {
  position: relative;
  display: grid;
  width: calc(var(--mxac-sticky-notes-tray) * 0.66);
  height: calc(var(--mxac-sticky-notes-tray) * 0.66);
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  flex: 0 1 auto;
  place-items: center;
  appearance: none;
  border: 0;
  border-radius: 2px;
  outline: none;
  background:
    linear-gradient(118deg, rgba(255, 255, 255, 0.45), transparent 60%),
    var(--mxac-sticky-notes-paper);
  /* A few more sheets below the top one. */
  box-shadow:
    0 1px 0 color-mix(in oklab, var(--mxac-sticky-notes-paper), #3a1e00 26%),
    0 2px 0 color-mix(in oklab, var(--mxac-sticky-notes-paper), #fff 20%),
    0 3px 0 color-mix(in oklab, var(--mxac-sticky-notes-paper), #3a1e00 26%),
    0 4px 0 color-mix(in oklab, var(--mxac-sticky-notes-paper), #fff 10%),
    0 5px 0 color-mix(in oklab, var(--mxac-sticky-notes-paper), #3a1e00 32%),
    0 8px 8px rgba(40, 18, 2, 0.5);
  color: rgba(51, 41, 31, 0.78);
  cursor: pointer;
  font-size: calc(var(--mxac-sticky-notes-tray) * 0.36);
  line-height: 1;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition: transform 0.3s cubic-bezier(0.3, 1.5, 0.4, 1);
}
.mxac-root .mxac-sticky-notes-pad:nth-child(odd) { transform: rotate(-2deg); }
.mxac-root .mxac-sticky-notes-pad:nth-child(even) { transform: rotate(1.6deg); }
.mxac-root .mxac-sticky-notes-pad:hover { transform: translateY(-4px) rotate(0.5deg); }
.mxac-root .mxac-sticky-notes-pad:active { transform: translateY(1px); transition-duration: 0.08s; }
.mxac-root .mxac-sticky-notes-pad:focus-visible { outline: 3px solid #fff8e6; outline-offset: 2px; }
.mxac-root .mxac-sticky-notes-pad svg { display: block; }

.mxac-root .mxac-sticky-notes-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
`,
};
