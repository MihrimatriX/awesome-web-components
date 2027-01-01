const ICON = ".mxac-root .mxac-menu-toggle-icon";
const on = (variant: string) => `${ICON}[data-variant="${variant}"][data-open="true"]`;
const off = (variant: string) => `${ICON}[data-variant="${variant}"]`;

/*
 * The steps of a morph are transitions with different delays on `translate`, `rotate` and
 * `scale`. The closed rule holds the timing of the way back, the open rule that of the way in.
 */
const iconCss = `
${ICON} {
  position: relative;
  display: block;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 4;
  --mxac-menu-toggle-spring: cubic-bezier(0.34, 1.5, 0.5, 1);
  --mxac-menu-toggle-drop: cubic-bezier(0.5, 0, 0.8, 0.4);
  --mxac-menu-toggle-glide: cubic-bezier(0.6, 0, 0.15, 1);
}
${ICON} g { transform-origin: 24px 24px; }
${ICON} path { transform-origin: 24px 24px; }

/* slant: two halves slide to the middle and swing up into the second stroke of the cross. */
${off("slant")} g { rotate: -45deg; }
${off("slant")} path {
  transition:
    rotate 0.3s var(--mxac-menu-toggle-glide),
    translate 0.4s 0.22s var(--mxac-menu-toggle-spring);
}
${off("slant")} path:nth-child(1) { transform-origin: 24px 14px; }
${off("slant")} path:nth-child(3) { transform-origin: 24px 34px; }
${on("slant")} path {
  transition:
    translate 0.24s var(--mxac-menu-toggle-glide),
    rotate 0.5s 0.17s var(--mxac-menu-toggle-spring);
}
${on("slant")} path:nth-child(1) { translate: 0 10px; rotate: -90deg; }
${on("slant")} path:nth-child(3) { translate: 0 -10px; rotate: -90deg; }

/* collapse: the lines fall onto a pile, the pile jumps back up as a cross. */
${off("collapse")} g { transition: translate 0.3s var(--mxac-menu-toggle-glide); }
${off("collapse")} path {
  transition:
    rotate 0.28s var(--mxac-menu-toggle-glide),
    translate 0.44s 0.26s var(--mxac-menu-toggle-spring),
    opacity 0s 0.26s;
}
${off("collapse")} path:nth-child(2) { transition-delay: 0s, 0.33s, 0.26s; }
${off("collapse")} path:nth-child(1) { transform-origin: 24px 14px; }
${off("collapse")} path:nth-child(3) { transform-origin: 24px 34px; }
${on("collapse")} g { translate: 0 -10px; transition: translate 0.46s 0.27s var(--mxac-menu-toggle-spring); }
${on("collapse")} path {
  transition:
    translate 0.24s var(--mxac-menu-toggle-drop),
    rotate 0.5s 0.27s var(--mxac-menu-toggle-spring),
    opacity 0s 0.27s;
}
${on("collapse")} path:nth-child(1) { translate: 0 20px; rotate: 45deg; }
${on("collapse")} path:nth-child(2) { translate: 0 10px; opacity: 0; transition-delay: 0.06s, 0s, 0.27s; }
${on("collapse")} path:nth-child(3) { rotate: -45deg; }

/* spin: the middle line tears in two and flies off while the rest turns half way round. */
${off("spin")} g { transition: rotate 0.6s var(--mxac-menu-toggle-glide); }
${off("spin")} path {
  transition:
    translate 0.5s var(--mxac-menu-toggle-glide),
    rotate 0.5s var(--mxac-menu-toggle-glide),
    opacity 0.25s 0.2s ease,
    stroke-dasharray 0.3s 0.2s var(--mxac-menu-toggle-glide);
}
/* Two full lines on top of each other, each cut down to its own half before they part. */
${off("spin")} path { stroke-dasharray: 32 60; }
${on("spin")} path:is(:nth-child(2), :nth-child(3)) { stroke-dasharray: 15 60; }
${off("spin")} path:nth-child(1) { transform-origin: 24px 14px; }
${off("spin")} path:nth-child(4) { transform-origin: 24px 34px; }
${on("spin")} g { rotate: 180deg; transition: rotate 0.75s var(--mxac-menu-toggle-spring); }
${on("spin")} path {
  transition:
    translate 0.5s var(--mxac-menu-toggle-glide),
    rotate 0.5s var(--mxac-menu-toggle-glide),
    opacity 0.28s ease,
    stroke-dasharray 0.12s ease;
}
${on("spin")} path:nth-child(1) { translate: 0 10px; rotate: 45deg; }
${on("spin")} path:nth-child(2) { translate: -14px 0; opacity: 0; }
${on("spin")} path:nth-child(3) { translate: 14px 0; opacity: 0; }
${on("spin")} path:nth-child(4) { translate: 0 -10px; rotate: -45deg; }

/* arrow: the outer lines shorten into the head of an arrow that turns to point back. */
${off("arrow")} g { transition: rotate 0.5s var(--mxac-menu-toggle-glide); }
${off("arrow")} path {
  stroke-dasharray: 32 60;
  transition:
    translate 0.45s var(--mxac-menu-toggle-glide),
    rotate 0.45s var(--mxac-menu-toggle-glide),
    stroke-dasharray 0.45s var(--mxac-menu-toggle-glide);
}
${off("arrow")} path:nth-child(1) { transform-origin: 40px 14px; }
${off("arrow")} path:nth-child(3) { transform-origin: 40px 34px; }
${on("arrow")} g { rotate: 180deg; transition: rotate 0.7s var(--mxac-menu-toggle-spring); }
${on("arrow")} path:nth-child(1) { translate: 0 10px; rotate: 45deg; stroke-dasharray: 18 60; }
${on("arrow")} path:nth-child(3) { translate: 0 -10px; rotate: -45deg; stroke-dasharray: 18 60; }

/* grid: dots between the corners meet in the middle, then the diagonals grow out of them. */
${off("grid")} g { transition: rotate 0.55s var(--mxac-menu-toggle-glide); }
${off("grid")} circle {
  fill: currentColor;
  stroke: none;
  transition:
    translate 0.45s 0.1s var(--mxac-menu-toggle-spring),
    scale 0.35s 0.1s var(--mxac-menu-toggle-spring);
}
${off("grid")} path { scale: 0; transition: scale 0.22s var(--mxac-menu-toggle-glide); }
${on("grid")} g { rotate: 90deg; transition: rotate 0.7s var(--mxac-menu-toggle-spring); }
${on("grid")} circle {
  translate: var(--mxac-menu-toggle-to);
  scale: 0.5;
  transition:
    translate 0.3s var(--mxac-menu-toggle-glide),
    scale 0.3s 0.1s var(--mxac-menu-toggle-glide);
}
${on("grid")} path { scale: 1; transition: scale 0.36s 0.18s var(--mxac-menu-toggle-glide); }

/* orbit: the middle line shoots off its end and runs a full circle around the cross. */
${off("orbit")} path {
  stroke-dasharray: 32 300;
  stroke-dashoffset: 0;
  transition:
    translate 0.45s var(--mxac-menu-toggle-glide),
    rotate 0.45s var(--mxac-menu-toggle-glide),
    stroke-dasharray 0.6s var(--mxac-menu-toggle-glide),
    stroke-dashoffset 0.6s var(--mxac-menu-toggle-glide);
}
${off("orbit")} path:nth-child(2) { stroke-width: 40; stroke-dasharray: 320 3000; transform-origin: 0 0; }
${off("orbit")} path:nth-child(1) { transform-origin: 24px 14px; }
${off("orbit")} path:nth-child(3) { transform-origin: 24px 34px; }
${on("orbit")} path:nth-child(1) { translate: 0 10px; rotate: 45deg; }
${on("orbit")} path:nth-child(3) { translate: 0 -10px; rotate: -45deg; }
${on("orbit")} path:is(:nth-child(1), :nth-child(3)) { stroke-dasharray: 20 300; stroke-dashoffset: -6px; }
${on("orbit")} path:nth-child(2) { stroke-dasharray: 1330 3000; stroke-dashoffset: -420px; }
`;

export const menuToggleStyles = {
  id: "menu-toggle",
  css: `
.mxac-root .mxac-menu-toggle {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  color: var(--mxac-menu-toggle-ink);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-menu-toggle-wall {
  display: grid;
  width: 100%;
  height: 100%;
  grid-auto-rows: minmax(0, 1fr);
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
@container (min-aspect-ratio: 11/4) {
  .mxac-root .mxac-menu-toggle-wall { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}
@container (max-aspect-ratio: 9/10) {
  .mxac-root .mxac-menu-toggle-wall { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

/* ---- One coloured tile with a big button ---- */
.mxac-root .mxac-menu-toggle-tile {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  place-items: center;
  overflow: hidden;
  appearance: none;
  background: var(--mxac-menu-toggle-back);
  border: 0;
  border-radius: 0;
  box-shadow: none;
  color: var(--mxac-menu-toggle-ink);
  container-type: size;
  cursor: pointer;
  font: inherit;
  letter-spacing: normal;
  outline: none;
  text-transform: none;
  touch-action: manipulation;
}
.mxac-root .mxac-menu-toggle-tile > * { grid-area: 1 / 1; }
.mxac-root .mxac-menu-toggle-tile .mxac-menu-toggle-icon {
  width: 52cqmin;
  height: 52cqmin;
  transition:
    color 0.3s ease,
    scale 0.35s cubic-bezier(0.34, 1.5, 0.5, 1);
}
.mxac-root .mxac-menu-toggle-disc {
  display: block;
  width: 70cqmin;
  height: 70cqmin;
  background: var(--mxac-menu-toggle-ink);
  border-radius: 50%;
  opacity: 0;
  transform: scale(0.3);
  transition:
    opacity 0.25s ease,
    transform 0.5s cubic-bezier(0.34, 1.35, 0.5, 1);
}
.mxac-root .mxac-menu-toggle-tile[aria-expanded="true"] .mxac-menu-toggle-disc {
  opacity: 1;
  transform: none;
}
.mxac-root .mxac-menu-toggle-tile[aria-expanded="true"] .mxac-menu-toggle-icon {
  color: var(--mxac-menu-toggle-back);
  scale: 0.92;
}
@media (hover: hover) {
  .mxac-root .mxac-menu-toggle-tile[aria-expanded="false"]:hover .mxac-menu-toggle-disc {
    opacity: 0.1;
    transform: none;
  }
  .mxac-root .mxac-menu-toggle-tile[aria-expanded="true"]:hover .mxac-menu-toggle-disc {
    transform: scale(1.05);
  }
}
.mxac-root .mxac-menu-toggle-tile:active .mxac-menu-toggle-icon { scale: 0.82; }
.mxac-root .mxac-menu-toggle-tile:focus-visible::after {
  content: "";
  position: absolute;
  inset: 8px;
  border: 3px solid var(--mxac-menu-toggle-ink);
  border-radius: 12px;
  pointer-events: none;
}
.mxac-root .mxac-menu-toggle-name {
  align-self: end;
  justify-self: start;
  padding: 0 0 clamp(6px, 6cqmin, 16px) clamp(8px, 7cqmin, 18px);
  font-size: clamp(11px, 8cqmin, 18px);
  font-weight: 600;
  line-height: 1.2;
}
/* Room for the name, which the open disc would touch otherwise. */
.mxac-root .mxac-menu-toggle-wall .mxac-menu-toggle-tile > :not(.mxac-menu-toggle-name) { margin-bottom: 9cqmin; }
@container (max-height: 105px) {
  .mxac-root .mxac-menu-toggle-name { display: none; }
  .mxac-root .mxac-menu-toggle-wall .mxac-menu-toggle-tile > :not(.mxac-menu-toggle-name) { margin-bottom: 0; }
  .mxac-root .mxac-menu-toggle-tile:focus-visible::after { inset: 2px; border-width: 2px; border-radius: 8px; }
  .mxac-root .mxac-menu-toggle-tile .mxac-menu-toggle-icon { width: 58cqmin; height: 58cqmin; }
  .mxac-root .mxac-menu-toggle-disc { width: 84cqmin; height: 84cqmin; }
}

/* ---- One button with its menu ---- */
.mxac-root .mxac-menu-toggle-single {
  --mxac-menu-toggle-h: 3.5em;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  background: var(--mxac-menu-toggle-back);
  font-size: clamp(13px, min(5.4cqw, 5.1cqh), 27px);
}
.mxac-root .mxac-menu-toggle-card {
  display: flex;
  flex-direction: column;
  width: min(17em, 100cqw - 24px);
  max-height: calc(100cqh - 20px);
  background: var(--mxac-menu-toggle-ink);
  color: var(--mxac-menu-toggle-back);
  /* Closed, only the head shows, in the middle of the box: no layout moves, the card is cut. */
  clip-path: inset(0 0 calc(100% - var(--mxac-menu-toggle-h)) 0 round 1.15em);
  transform: translateY(calc(50% - var(--mxac-menu-toggle-h) / 2));
  transition:
    clip-path 0.42s 0.08s cubic-bezier(0.6, 0, 0.2, 1),
    transform 0.42s 0.08s cubic-bezier(0.6, 0, 0.2, 1);
}
.mxac-root .mxac-menu-toggle-card[data-open="true"] {
  clip-path: inset(0 0 0 0 round 1.15em);
  transform: none;
  transition:
    clip-path 0.55s cubic-bezier(0.2, 0.9, 0.25, 1),
    transform 0.55s cubic-bezier(0.2, 0.9, 0.25, 1);
}
.mxac-root .mxac-menu-toggle-head {
  display: flex;
  width: 100%;
  height: var(--mxac-menu-toggle-h);
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 0.8em;
  margin: 0;
  padding: 0 1.05em 0 1.35em;
  appearance: none;
  background: none;
  border: 0;
  border-radius: 1.15em;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: 650 1em / 1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: normal;
  outline: none;
  text-align: start;
  text-transform: none;
  touch-action: manipulation;
}
.mxac-root .mxac-menu-toggle-head:focus-visible,
.mxac-root .mxac-menu-toggle-link:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -5px;
}
.mxac-root .mxac-menu-toggle-head .mxac-menu-toggle-icon {
  width: 1.9em;
  height: 1.9em;
  flex: none;
  transition: scale 0.35s cubic-bezier(0.34, 1.5, 0.5, 1);
}
.mxac-root .mxac-menu-toggle-head:active .mxac-menu-toggle-icon { scale: 0.86; }
.mxac-root .mxac-menu-toggle-words {
  display: grid;
  height: 1.3em;
  overflow: hidden;
  grid-template-columns: minmax(0, 1fr);
}
.mxac-root .mxac-menu-toggle-words > span {
  display: block;
  grid-area: 1 / 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: transform 0.42s cubic-bezier(0.6, 0, 0.15, 1);
}
.mxac-root .mxac-menu-toggle-card[data-open="false"] .mxac-menu-toggle-words > span:last-child { transform: translateY(110%); }
.mxac-root .mxac-menu-toggle-card[data-open="true"] .mxac-menu-toggle-words > span:first-child { transform: translateY(-110%); }

.mxac-root .mxac-menu-toggle-links {
  display: grid;
  min-height: 0;
  flex: 1 1 auto;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  padding: 0.1em 0.5em 0.5em;
  overflow: hidden auto;
  list-style: none;
  overscroll-behavior: contain;
  scrollbar-width: none;
  visibility: hidden;
  transition: visibility 0s 0.45s;
}
.mxac-root .mxac-menu-toggle-card[data-open="true"] .mxac-menu-toggle-links {
  visibility: visible;
  transition-delay: 0s;
}
.mxac-root .mxac-menu-toggle-entry {
  display: block;
  margin: 0;
  padding: 0;
  list-style: none;
  opacity: 0;
  transform: translateY(1.1em);
  transition:
    opacity 0.2s ease,
    transform 0.3s ease;
}
.mxac-root .mxac-menu-toggle-entry::before,
.mxac-root .mxac-menu-toggle-entry::marker { content: none; }
.mxac-root .mxac-menu-toggle-card[data-open="true"] .mxac-menu-toggle-entry {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.35s ease,
    transform 0.6s cubic-bezier(0.2, 1.1, 0.3, 1);
  transition-delay: calc(0.13s + var(--mxac-menu-toggle-i) * 0.05s);
}
.mxac-root .mxac-menu-toggle-link {
  display: flex;
  width: 100%;
  min-height: 2.7em;
  align-items: center;
  gap: 0.8em;
  margin: 0;
  padding: 0 0.85em;
  appearance: none;
  background: transparent;
  border: 0;
  border-radius: 0.8em;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: 500 1em / 1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  letter-spacing: normal;
  outline: none;
  text-align: start;
  text-decoration: none;
  text-transform: none;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}
.mxac-root .mxac-menu-toggle-link > span {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-menu-toggle-link svg { flex: none; font-size: 1.15em; }
.mxac-root .mxac-menu-toggle-go {
  opacity: 0;
  transform: translateX(-0.5em);
  transition:
    opacity 0.2s ease,
    transform 0.35s cubic-bezier(0.34, 1.5, 0.5, 1);
}
.mxac-root .mxac-menu-toggle-link:is(:hover, :focus-visible) {
  background: var(--mxac-menu-toggle-back);
  color: var(--mxac-menu-toggle-ink);
}
.mxac-root .mxac-menu-toggle-link:is(:hover, :focus-visible) .mxac-menu-toggle-go {
  opacity: 1;
  transform: none;
}
/* Flat boxes: the entries stand in two columns. */
@container (max-height: 250px) and (min-width: 300px) {
  .mxac-root .mxac-menu-toggle-single { --mxac-menu-toggle-h: 3.1em; }
  .mxac-root .mxac-menu-toggle-card { width: min(23em, 100cqw - 24px); }
  .mxac-root .mxac-menu-toggle-links { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
${iconCss}`,
};
