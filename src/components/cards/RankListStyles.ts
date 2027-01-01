export const rankListStyles = {
  id: "rank-list",
  css: `
.mxac-root .mxac-rank-list {
  --mxac-rank-list-ease: cubic-bezier(0.25, 1.3, 0.4, 1);
  --mxac-rank-list-width: 40em;
  /* One row and the gap under it. */
  --mxac-rank-list-pitch: clamp(3.7em, (100cqh - 2.6em) / var(--mxac-rank-list-n), 5.4em);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font: 500 clamp(11px, min(100cqw / 31, 100cqh / (var(--mxac-rank-list-n) * 3.9 + 2.8)), 24px)/1.25 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #171a33;
  background:
    radial-gradient(70% 90% at 82% 8%, color-mix(in oklab, var(--mxac-rank-list-bg) 62%, #fff) 0%, transparent 70%),
    radial-gradient(80% 80% at 10% 105%, color-mix(in oklab, var(--mxac-rank-list-bg) 70%, #0a0330) 0%, transparent 75%),
    var(--mxac-rank-list-bg);
}

.mxac-root .mxac-rank-list-numeral {
  position: absolute;
  top: 50%;
  left: 3cqw;
  height: 1em;
  overflow: hidden;
  translate: 0 -50%;
  font-size: min(128cqh, 62cqw);
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.08em;
  color: #fff;
  opacity: 0.05;
  transition: opacity 0.5s;
  pointer-events: none;
}

.mxac-root .mxac-rank-list-numeral[data-on="true"] {
  opacity: 0.13;
}

.mxac-root .mxac-rank-list-numeral > div {
  transition: transform 0.8s cubic-bezier(0.5, 0, 0.1, 1);
}

.mxac-root .mxac-rank-list-numeral span {
  display: block;
  height: 1em;
  padding-right: 0.1em;
}

.mxac-root .mxac-rank-list-scroll {
  position: absolute;
  inset: 0;
  display: flex;
  overflow: hidden auto;
  scrollbar-width: none;
}

.mxac-root .mxac-rank-list-scroll::-webkit-scrollbar {
  display: none;
}

.mxac-root .mxac-rank-list-rows {
  position: relative;
  width: min(100% - 4.6em, var(--mxac-rank-list-width));
  margin: auto;
  padding: 1.3em 0;
  list-style: none;
}

.mxac-root .mxac-rank-list-item {
  position: relative;
  height: var(--mxac-rank-list-pitch);
  margin: 0;
  padding: 0.24em 0;
  list-style: none;
  perspective: 34em;
}

.mxac-root .mxac-rank-list-item::before,
.mxac-root .mxac-rank-list-item::marker {
  content: none;
}

.mxac-root .mxac-rank-list-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.85em;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0 1.15em 0 0.6em;
  border: 0;
  border-radius: 1.05em;
  appearance: none;
  font: inherit;
  letter-spacing: 0;
  text-align: left;
  text-transform: none;
  color: inherit;
  background: #fff;
  box-shadow: 0 0.35em 0.9em -0.45em rgb(8 8 60 / 0.5);
  outline: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    transform 0.6s var(--mxac-rank-list-ease),
    opacity 0.45s,
    filter 0.45s,
    box-shadow 0.45s;
}

/* The others lean away from the chosen row like slats on a wheel. */
.mxac-root .mxac-rank-list-rows[data-focus="true"] .mxac-rank-list-card {
  transform:
    translate3d(0, calc(var(--mxac-rank-list-side) * (0.62em - var(--mxac-rank-list-away) * 0.16em)), calc(var(--mxac-rank-list-away) * -2.3em))
    rotateX(calc(var(--mxac-rank-list-side) * var(--mxac-rank-list-away) * -7deg));
  opacity: calc(0.94 - var(--mxac-rank-list-away) * 0.13);
  filter: blur(calc(var(--mxac-rank-list-away) * 0.032em));
}

.mxac-root .mxac-rank-list-rows[data-focus="true"] .mxac-rank-list-item[data-active="true"] .mxac-rank-list-card {
  transform: translate3d(0, 0, 2.5em);
  opacity: 1;
  filter: none;
  box-shadow:
    0 1.7em 2.6em -1em rgb(6 4 50 / 0.62),
    0 0.3em 0.8em -0.3em rgb(6 4 50 / 0.35);
}

.mxac-root .mxac-rank-list-card:focus-visible {
  outline: 0.18em solid #171a33;
  outline-offset: -0.34em;
}

.mxac-root .mxac-rank-list-card:active {
  translate: 0 0.08em;
}

.mxac-root .mxac-rank-list-face {
  position: relative;
  flex: none;
  width: 2.55em;
  height: 2.55em;
  transition: transform 0.6s var(--mxac-rank-list-ease);
}

.mxac-root .mxac-rank-list-item[data-active="true"] .mxac-rank-list-face {
  transform: scale(1.1) rotate(-5deg);
}

.mxac-root .mxac-rank-list-avatar {
  display: block;
  width: 100%;
  height: 100%;
}

.mxac-root .mxac-rank-list-avatar text {
  font: 750 15.5px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  letter-spacing: 0.2px;
  fill: #fff;
}

.mxac-root .mxac-rank-list-crown {
  position: absolute;
  top: -0.62em;
  left: 50%;
  display: block;
  width: 1.5em;
  height: 1em;
  margin-left: -0.75em;
  opacity: 0;
  transform: translateY(-0.5em) rotate(20deg) scale(0.4);
  transition:
    transform 0.6s 0.15s var(--mxac-rank-list-ease),
    opacity 0.3s 0.15s;
}

.mxac-root .mxac-rank-list-crown[data-on="true"] {
  opacity: 1;
  transform: rotate(-4deg);
}

.mxac-root .mxac-rank-list-crown svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: #ffc42e;
  stroke: #fff;
  stroke-width: 2.4;
  stroke-linejoin: round;
  paint-order: stroke;
}

.mxac-root .mxac-rank-list-who {
  display: block;
  flex: 1;
  overflow: hidden;
}

.mxac-root .mxac-rank-list-name,
.mxac-root .mxac-rank-list-detail {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-rank-list-name {
  font-size: 1.08em;
  font-weight: 680;
  letter-spacing: -0.01em;
}

.mxac-root .mxac-rank-list-detail {
  font-size: max(11px, 0.8em);
  color: #676c88;
}

.mxac-root .mxac-rank-list-score {
  flex: none;
  display: flex;
  align-items: baseline;
  gap: 0.3em;
  font-weight: 620;
  font-variant-numeric: tabular-nums;
  color: #3a3f5f;
}

.mxac-root .mxac-rank-list-unit {
  font-size: max(11px, 0.74em);
  font-weight: 500;
  color: #676c88;
}

.mxac-root .mxac-rank-list-trend {
  display: flex;
  align-items: center;
  gap: 0.28em;
  margin-right: 0.35em;
  font-size: max(11px, 0.76em);
  font-weight: 700;
  opacity: 0;
  transition: opacity 0.4s;
}

.mxac-root .mxac-rank-list-trend::before {
  content: "";
  width: 0.72em;
  height: 0.6em;
  background: currentColor;
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}

.mxac-root .mxac-rank-list-trend[data-way] {
  opacity: 1;
}

.mxac-root .mxac-rank-list-trend[data-way="up"] {
  color: #08804f;
}

.mxac-root .mxac-rank-list-trend[data-way="down"] {
  color: #c02a45;
}

.mxac-root .mxac-rank-list-trend[data-way="down"]::before {
  rotate: 180deg;
}

.mxac-root .mxac-rank-list-rank {
  flex: none;
  display: grid;
  place-items: center end;
  width: 3.1em;
  height: 100%;
}

.mxac-root .mxac-rank-list-rank > span {
  display: block;
  font-size: 3.2em;
  font-weight: 850;
  line-height: 1;
  letter-spacing: -0.06em;
  font-variant-numeric: tabular-nums;
  color: #a9adc4;
  transform: scale(0.46);
  transform-origin: 100% 50%;
  transition:
    transform 0.6s var(--mxac-rank-list-ease),
    color 0.3s;
}

.mxac-root .mxac-rank-list-item[data-active="true"] .mxac-rank-list-rank > span {
  color: var(--mxac-rank-list-color);
  transform: none;
}

/* Tall and narrow: bigger rows, and the score moves under the name. */
@container (max-width: 430px) {
  .mxac-root .mxac-rank-list {
    font-size: clamp(11px, min(100cqw / 23.5, 100cqh / (var(--mxac-rank-list-n) * 3.9 + 2.4)), 18px);
    --mxac-rank-list-pitch: clamp(3.7em, (100cqh - 2.6em) / var(--mxac-rank-list-n), 6.4em);
  }

  .mxac-root .mxac-rank-list-rows {
    width: calc(100% - 3.3em);
  }

  .mxac-root .mxac-rank-list-unit,
  .mxac-root .mxac-rank-list-trend:not([data-way]) {
    display: none;
  }

  .mxac-root .mxac-rank-list-trend {
    margin-right: 0.1em;
  }

  .mxac-root .mxac-rank-list-rank {
    width: 2.1em;
  }

  .mxac-root .mxac-rank-list-card {
    gap: 0.65em;
    padding-right: 0.9em;
  }
}
`,
};
