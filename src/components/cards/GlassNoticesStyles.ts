export const glassNoticesStyles = {
  id: "glass-notices",
  css: `
.mxac-root .mxac-glass-notices {
  --mxac-glass-notices-row: 4.5em;
  --mxac-glass-notices-pitch: calc(var(--mxac-glass-notices-row) + 0.55em);
  --mxac-glass-notices-step: 3.5em;
  --mxac-glass-notices-lean: 50deg;
  --mxac-glass-notices-lift: 7em;
  --mxac-glass-notices-turn: -24deg;
  --mxac-glass-notices-width: min(100cqw - 2.4em, 27em + 7cqw);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font: 400 clamp(11px, min(100cqw / 33, 100cqh / 26.6), 21px)/1.3 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #fff;
  background: #2a1450;
}

.mxac-root .mxac-glass-notices-scene {
  position: absolute;
  inset: 0;
}

.mxac-root .mxac-glass-notices-scene svg {
  display: block;
  width: 100%;
  height: 100%;
}

.mxac-root .mxac-glass-notices-zone {
  position: absolute;
  inset: 0;
  display: flex;
  overflow: hidden auto;
  scrollbar-width: none;
  cursor: default;
}

.mxac-root .mxac-glass-notices-zone::-webkit-scrollbar {
  display: none;
}

.mxac-root .mxac-glass-notices-list {
  --mxac-glass-notices-height: calc(var(--mxac-glass-notices-n) * var(--mxac-glass-notices-pitch));
  /* Middle of the part that can be seen: the pile lies there. */
  --mxac-glass-notices-middle: calc(min(var(--mxac-glass-notices-height) + 1.4em, 100cqh) / 2 - 0.7em);
  position: relative;
  flex: none;
  width: var(--mxac-glass-notices-width);
  height: calc(var(--mxac-glass-notices-height) + 1.4em);
  margin: auto;
  padding: 0;
  list-style: none;
  perspective: 60em;
  perspective-origin: 50% var(--mxac-glass-notices-middle);
}

/* Steady ground to hover: the rows move away under the pointer while the pile opens. */
.mxac-root .mxac-glass-notices-list::before {
  content: "";
  position: absolute;
  inset: min(-0.5em, (var(--mxac-glass-notices-height) - 19em) / 2) -1.2em;
}

.mxac-root .mxac-glass-notices[data-open="false"] .mxac-glass-notices-list {
  animation: mxac-glass-notices-float 7s ease-in-out infinite alternate;
}

@keyframes mxac-glass-notices-float {
  from { transform: translateY(-0.35em) rotate(-0.7deg); }
  to { transform: translateY(0.35em) rotate(0.9deg); }
}

.mxac-root .mxac-glass-notices-item {
  position: absolute;
  top: 0.95em;
  left: 0;
  width: 100%;
  height: var(--mxac-glass-notices-row);
  margin: 0;
  padding: 0;
  list-style: none;
  transform:
    translate3d(0, calc(var(--mxac-glass-notices-i) * var(--mxac-glass-notices-pitch)), 0)
    rotateX(0deg) rotateZ(0deg) translateZ(0);
  transition: transform 0.75s cubic-bezier(0.22, 1.12, 0.36, 1) calc(var(--mxac-glass-notices-layer) * 45ms);
}

.mxac-root .mxac-glass-notices-item::marker {
  content: none;
}

.mxac-root .mxac-glass-notices[data-open="false"] .mxac-glass-notices-item {
  transform:
    translate3d(0, calc(var(--mxac-glass-notices-middle) - 0.25em - var(--mxac-glass-notices-row) / 2), var(--mxac-glass-notices-lift))
    rotateX(var(--mxac-glass-notices-lean)) rotateZ(var(--mxac-glass-notices-turn))
    translateZ(calc(((var(--mxac-glass-notices-layers) - 1) / 2 - var(--mxac-glass-notices-layer)) * var(--mxac-glass-notices-step)));
}

.mxac-root .mxac-glass-notices-glass {
  display: flex;
  align-items: center;
  gap: 0.85em;
  width: 100%;
  height: 100%;
  padding: 0 0.7em 0 0.75em;
  border: 1px solid rgb(255 255 255 / 0.3);
  border-top-color: rgb(255 255 255 / 0.62);
  border-left-color: rgb(255 255 255 / 0.5);
  border-radius: 1.15em;
  background: linear-gradient(105deg, rgb(255 255 255 / 0.24), rgb(255 255 255 / 0.06) 62%), rgb(84 18 84 / 0.44);
  -webkit-backdrop-filter: blur(0.75em) saturate(1.9);
  backdrop-filter: blur(0.75em) saturate(1.9);
  box-shadow: 0 1.1em 1.8em -0.9em rgb(16 4 40 / 0.65);
  transition:
    opacity 0.45s,
    translate 0.5s cubic-bezier(0.5, 0, 0.8, 0.4),
    background-color 0.25s;
}

.mxac-root .mxac-glass-notices[data-open="false"] .mxac-glass-notices-item[data-deep] .mxac-glass-notices-glass {
  opacity: 0;
}

.mxac-root .mxac-glass-notices-glass[data-fresh] {
  animation: mxac-glass-notices-arrive 0.8s cubic-bezier(0.2, 1.15, 0.35, 1) backwards;
}

@keyframes mxac-glass-notices-arrive {
  from { opacity: 0; transform: translate(26%, -2.4em) rotate(7deg); }
  55% { opacity: 1; }
}

.mxac-root .mxac-glass-notices-item[data-leaving] .mxac-glass-notices-glass {
  opacity: 0;
  translate: 45% 0;
}

.mxac-root .mxac-glass-notices-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.1em;
  height: 2.1em;
  border-radius: 0.66em;
  font-size: 1.28em;
  background:
    linear-gradient(150deg, rgb(255 255 255 / 0.28), transparent 55%),
    var(--mxac-glass-notices-color);
  box-shadow:
    inset 0 0 0 1px rgb(255 255 255 / 0.16),
    0 0.3em 0.6em -0.25em rgb(16 4 40 / 0.6);
}

.mxac-root .mxac-glass-notices-icon svg {
  display: block;
}

.mxac-root .mxac-glass-notices-body {
  position: relative;
  display: block;
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0.3em;
  appearance: none;
  font: inherit;
  letter-spacing: 0;
  text-align: left;
  text-transform: none;
  color: inherit;
  background: none;
  text-shadow: 0 1px 2px rgb(24 6 50 / 0.45);
}

.mxac-root button.mxac-glass-notices-body {
  cursor: pointer;
  outline-offset: 0.35em;
}

/* The whole row is the target, apart from the dismiss button above it. */
.mxac-root button.mxac-glass-notices-body::after {
  content: "";
  position: absolute;
  inset: -1em -6em -1em -4em;
}

.mxac-root .mxac-glass-notices-title,
.mxac-root .mxac-glass-notices-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-glass-notices-title {
  font-size: 1.08em;
  font-weight: 650;
  letter-spacing: -0.005em;
}

.mxac-root .mxac-glass-notices-text {
  font-size: max(11px, 0.9em);
  color: rgb(255 255 255 / 0.9);
}

.mxac-root .mxac-glass-notices-time {
  flex: none;
  align-self: flex-start;
  margin-top: 1.05em;
  font-size: max(11px, 0.78em);
  color: #fff;
  text-shadow: 0 1px 2px rgb(24 6 50 / 0.45);
}

.mxac-root .mxac-glass-notices-dismiss {
  position: relative;
  z-index: 1;
  flex: none;
  display: grid;
  place-items: center;
  width: max(24px, 2em);
  height: max(24px, 2em);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  appearance: none;
  font: inherit;
  color: #fff;
  background: rgb(255 255 255 / 0.16);
  cursor: pointer;
  opacity: 0;
  scale: 0.6;
  transition:
    opacity 0.3s,
    scale 0.4s cubic-bezier(0.25, 1.5, 0.4, 1),
    background-color 0.2s;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-glass-notices[data-open="true"] .mxac-glass-notices-dismiss {
  opacity: 1;
  scale: 1;
}

/* The first tap opens the pile; it must not hit a button nobody can see yet. */
.mxac-root .mxac-glass-notices[data-open="false"] button {
  pointer-events: none;
}

.mxac-root .mxac-glass-notices-dismiss svg {
  display: block;
  font-size: 1.05em;
}

.mxac-root .mxac-glass-notices button:focus-visible {
  outline: 2px solid #fff;
}

.mxac-root .mxac-glass-notices-empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.5em;
  font-size: 1.25em;
  font-weight: 600;
  text-shadow: 0 1px 4px rgb(24 6 50 / 0.6);
  opacity: 0;
  transition: opacity 0.5s 0.25s;
  pointer-events: none;
}

.mxac-root .mxac-glass-notices-empty[data-on="true"] {
  opacity: 1;
}

.mxac-root .mxac-glass-notices-empty svg {
  display: block;
  font-size: 2.2em;
}

@media (hover: hover) {
  .mxac-root .mxac-glass-notices-item:hover .mxac-glass-notices-glass {
    background-color: rgb(74 30 112 / 0.5);
  }

  .mxac-root .mxac-glass-notices-dismiss:hover {
    background: rgb(255 255 255 / 0.34);
  }
}

@container (max-width: 480px) {
  .mxac-root .mxac-glass-notices {
    --mxac-glass-notices-width: calc(100cqw - 2em);
    --mxac-glass-notices-lift: -4.5em;
    font-size: clamp(11px, min(100cqw / 23, 100cqh / 26.6), 17px);
  }

  .mxac-root .mxac-glass-notices-glass {
    gap: 0.7em;
  }
}

/* Tall boxes: two lines of text and a longer drop between the layers. */
@container (aspect-ratio < 0.8) {
  .mxac-root .mxac-glass-notices {
    --mxac-glass-notices-row: 5.8em;
    --mxac-glass-notices-step: 6.4em;
    --mxac-glass-notices-turn: -30deg;
  }

  .mxac-root .mxac-glass-notices-text {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    white-space: normal;
  }
}

@container (max-height: 230px) {
  .mxac-root .mxac-glass-notices {
    --mxac-glass-notices-step: 2.5em;
    --mxac-glass-notices-turn: -10deg;
  }
}
`,
};
