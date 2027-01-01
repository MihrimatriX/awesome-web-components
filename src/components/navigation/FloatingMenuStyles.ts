export const floatingMenuStyles = {
  id: "floating-menu",
  css: `
.mxac-root .mxac-floating-menu {
  --mxac-floating-menu-cell: 2.6em;
  --mxac-floating-menu-pitch: 3em;
  --mxac-floating-menu-across: var(--mxac-floating-menu-columns);
  --mxac-floating-menu-ease: cubic-bezier(0.25, 1.35, 0.4, 1);
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden auto;
  scrollbar-width: none;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: clamp(9px, min(100cqw / (var(--mxac-floating-menu-columns) * 9 + 1.2), 100cqh / (var(--mxac-floating-menu-items) * 3 + 3.6)), 26px);
  background:
    radial-gradient(60% 80% at 12% 0%, #ffe3d3, transparent 72%),
    radial-gradient(70% 90% at 96% 12%, #d3ecff, transparent 70%),
    radial-gradient(80% 80% at 60% 112%, #ffdbee, transparent 72%),
    #e9e3fb;
}

.mxac-root .mxac-floating-menu::-webkit-scrollbar {
  display: none;
}

.mxac-root .mxac-floating-menu-row {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-evenly;
  align-content: space-evenly;
  align-items: center;
  gap: 0.6em 0;
  width: 100%;
  margin: auto 0;
  padding: 0.9em 0;
}

.mxac-root .mxac-floating-menu-column {
  position: relative;
  display: flex;
  justify-content: center;
  width: 9em;
}

/* Light of the open colour on the backdrop, behind the capsule. */
.mxac-root .mxac-floating-menu-glow {
  position: absolute;
  top: calc((var(--mxac-floating-menu-open) + 0.5) * var(--mxac-floating-menu-pitch) + 0.7em);
  left: 50%;
  display: block;
  width: 15em;
  height: 11em;
  margin: -5.5em 0 0 -7.5em;
  background-color: var(--mxac-floating-menu-glow);
  -webkit-mask-image: radial-gradient(closest-side, #000, transparent);
  mask-image: radial-gradient(closest-side, #000, transparent);
  opacity: 0.34;
  transition: background-color 0.6s;
  pointer-events: none;
}

.mxac-root .mxac-floating-menu-pill {
  position: relative;
  left: calc(var(--mxac-floating-menu-way) * -2em);
  width: calc(var(--mxac-floating-menu-cell) + 1em);
  padding: 0.7em 0.5em;
  border-radius: 99em;
  background: linear-gradient(#fff, #fbfaff);
  box-shadow:
    inset 0 -0.15em 0.3em rgb(90 70 160 / 0.08),
    0 0.1em 0.3em rgb(70 50 140 / 0.1),
    0 1.3em 2.2em -0.9em rgb(70 50 140 / 0.38);
  animation: mxac-floating-menu-float 6.5s ease-in-out var(--mxac-floating-menu-phase) infinite alternate;
}

@keyframes mxac-floating-menu-float {
  from { transform: translateY(-0.28em); }
  to { transform: translateY(0.28em); }
}

.mxac-root .mxac-floating-menu-item {
  position: relative;
  z-index: 1;
  display: block;
  width: var(--mxac-floating-menu-cell);
  height: var(--mxac-floating-menu-pitch);
  margin: 0;
  padding: 0;
  border: 0;
  appearance: none;
  font: inherit;
  letter-spacing: 0;
  text-align: left;
  text-decoration: none;
  text-transform: none;
  color: #4a4763;
  background: none;
  outline: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-floating-menu-item[data-open="true"] {
  z-index: 2;
}

/* The shadow sits one level up, or the capsule's own clipping would cut it off. */
.mxac-root .mxac-floating-menu-shade {
  position: absolute;
  top: calc((var(--mxac-floating-menu-pitch) - var(--mxac-floating-menu-cell)) / 2);
  left: 0;
  display: block;
  height: var(--mxac-floating-menu-cell);
  color: var(--mxac-floating-menu-on);
  transform: scale(0.3);
  transform-origin: calc(var(--mxac-floating-menu-cell) / 2) 50%;
  opacity: 0;
  transition:
    transform 0.45s cubic-bezier(0.3, 0, 0.3, 1),
    opacity 0.25s 0.12s;
}

.mxac-root .mxac-floating-menu-item:is([data-open="true"], [data-chosen="true"]) .mxac-floating-menu-shade {
  transform: none;
  opacity: 1;
  transition:
    transform 0.5s var(--mxac-floating-menu-ease),
    opacity 0.15s;
}

.mxac-root .mxac-floating-menu-item[data-open="true"] .mxac-floating-menu-shade {
  transform: translateX(calc(var(--mxac-floating-menu-way) * -0.35em)) scale(1.1);
  filter: drop-shadow(0 0.42em 0.45em color-mix(in srgb, var(--mxac-floating-menu-color) 48%, transparent));
}

.mxac-root .mxac-floating-menu-capsule {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 1em 0 calc(var(--mxac-floating-menu-cell) - 0.15em);
  border-radius: 99em;
  background:
    linear-gradient(rgb(255 255 255 / 0.2), transparent 55%),
    var(--mxac-floating-menu-color);
  clip-path: inset(0 calc(100% - var(--mxac-floating-menu-cell)) 0 0 round 99em);
  transition: clip-path 0.42s cubic-bezier(0.4, 0, 0.2, 1);
}

.mxac-root .mxac-floating-menu-item[data-open="true"] .mxac-floating-menu-capsule {
  clip-path: inset(0 0 0 0 round 99em);
  transition: clip-path 0.6s cubic-bezier(0.25, 1.2, 0.35, 1) 0.06s;
}

.mxac-root .mxac-floating-menu-label {
  display: block;
  /* Up to the next pill, or to the edge of the box. */
  max-width: calc(100cqw / var(--mxac-floating-menu-across) / 2.2);
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: max(10.1px, 0.9em);
  font-weight: 680;
  line-height: 1.2;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(calc(var(--mxac-floating-menu-way) * -0.9em));
  transition:
    transform 0.3s,
    opacity 0.15s;
}

.mxac-root .mxac-floating-menu-item[data-open="true"] .mxac-floating-menu-label {
  opacity: 1;
  transform: none;
  transition:
    transform 0.55s var(--mxac-floating-menu-ease) 0.1s,
    opacity 0.3s 0.12s;
}

.mxac-root .mxac-floating-menu-icon {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transform: translateY(calc(var(--mxac-floating-menu-shift) * 0.3em)) scale(calc(0.9 + var(--mxac-floating-menu-near) * 0.1));
  transition:
    transform 0.5s var(--mxac-floating-menu-ease),
    color 0.25s;
  pointer-events: none;
}

.mxac-root .mxac-floating-menu-icon > span {
  display: block;
  width: 1em;
  height: 1em;
  font-size: 1.36em;
}

.mxac-root .mxac-floating-menu-icon svg {
  display: block;
}

.mxac-root .mxac-floating-menu-item:is([data-open="true"], [data-chosen="true"]) .mxac-floating-menu-icon {
  color: var(--mxac-floating-menu-on);
}

/* A chosen icon keeps its disc centred, so it does not give way. */
.mxac-root .mxac-floating-menu-item[data-chosen="true"]:not([data-open="true"]) .mxac-floating-menu-icon {
  transform: none;
}

.mxac-root .mxac-floating-menu-item[data-open="true"] .mxac-floating-menu-icon {
  transform: translateX(calc(var(--mxac-floating-menu-way) * -0.35em)) scale(1.1);
}

.mxac-root .mxac-floating-menu-item:active .mxac-floating-menu-icon > span {
  scale: 0.88;
}

.mxac-root .mxac-floating-menu-item:focus-visible .mxac-floating-menu-shade::after {
  content: "";
  position: absolute;
  inset: 0.16em;
  border: 2px solid var(--mxac-floating-menu-on);
  border-radius: 99em;
}

/* Capsules that open to the left are the same thing in a mirror. */
.mxac-root .mxac-floating-menu[data-side="left"] .mxac-floating-menu-shade {
  right: 0;
  left: auto;
  transform-origin: calc(100% - var(--mxac-floating-menu-cell) / 2) 50%;
}

.mxac-root .mxac-floating-menu[data-side="left"] .mxac-floating-menu-capsule {
  padding: 0 calc(var(--mxac-floating-menu-cell) - 0.15em) 0 1em;
}

.mxac-root .mxac-floating-menu[data-side="left"] .mxac-floating-menu-item:not([data-open="true"]) .mxac-floating-menu-capsule {
  clip-path: inset(0 0 0 calc(100% - var(--mxac-floating-menu-cell)) round 99em);
}

/* Tall boxes: two rows of pills. */
@container (aspect-ratio < 0.8) {
  .mxac-root .mxac-floating-menu {
    --mxac-floating-menu-across: var(--mxac-floating-menu-tall-columns);
    font-size: clamp(9px, min(100cqw / (var(--mxac-floating-menu-tall-columns) * 9 + 0.6), 100cqh / (var(--mxac-floating-menu-tall-rows) * (var(--mxac-floating-menu-items) * 3 + 2.4) + 1.6)), 26px);
  }

  .mxac-root .mxac-floating-menu-row {
    justify-content: center;
    gap: 1em 0;
  }

  .mxac-root .mxac-floating-menu-column {
    width: calc(100% / var(--mxac-floating-menu-tall-columns));
  }
}
`,
};
