const SANS = `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

export const todoListStyles = {
  id: "todo-list",
  css: `
.mxac-root .mxac-todo-list {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(70% 90% at 50% 0%, color-mix(in srgb, var(--mxac-todo-list-color) 13%, transparent), transparent),
    var(--mxac-todo-list-bg);
  color: #eef1f8;
  font-family: ${SANS};
  font-size: clamp(13px, min(2.1cqw, 3.5cqh), 16px);
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  line-height: 1.35;
  place-items: center;
}
.mxac-root .mxac-todo-list-panel {
  display: grid;
  width: min(31em, 100% - 2em);
  height: min(36em, 100% - 2em);
  padding: 1.25em 0 1em;
  border-radius: 1.4em;
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.035) 55%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 2em 3em -2em rgba(0, 0, 0, 0.8);
  grid-template-areas: "head" "add" "list" "foot";
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto minmax(0, 1fr) auto;
}

.mxac-root .mxac-todo-list-head {
  display: flex;
  padding: 0 1.35em 1em;
  align-items: center;
  justify-content: space-between;
  gap: 1em;
  grid-area: head;
}
.mxac-root .mxac-todo-list-title {
  overflow: hidden;
  font-size: 1.5em;
  font-weight: 700;
  letter-spacing: -0.015em;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-todo-list-ring {
  position: relative;
  display: grid;
  flex: none;
  width: 2.9em;
  height: 2.9em;
  place-items: center;
}
.mxac-root .mxac-todo-list-ring svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: rgba(255, 255, 255, 0.13);
  stroke-width: 3;
  transform: rotate(-90deg);
}
.mxac-root .mxac-todo-list-ring circle + circle {
  stroke: var(--mxac-todo-list-color);
  stroke-dasharray: 100px 100px;
  stroke-dashoffset: calc(100px - var(--mxac-todo-list-progress) * 1px);
  stroke-linecap: round;
  transition:
    stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.3s ease;
}
.mxac-root .mxac-todo-list-ring[data-none] circle + circle { opacity: 0; }
.mxac-root .mxac-todo-list-ring span {
  position: relative;
  font-size: max(0.78em, 11px);
  font-variant-numeric: tabular-nums;
  font-weight: 650;
}

/* ---- add ---- */
.mxac-root .mxac-todo-list-add {
  position: relative;
  display: flex;
  margin: 0 1.35em 0.6em;
  grid-area: add;
}
.mxac-root .mxac-todo-list-input,
.mxac-root .mxac-todo-list-edit {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: none;
  min-height: 0;
  margin: 0;
  appearance: none;
  border: 0;
  outline: none;
  box-shadow: none;
  color: #f4f6fb;
  font: 400 1em / 1.35 ${SANS};
  letter-spacing: 0;
  text-align: start;
  text-transform: none;
}
.mxac-root .mxac-todo-list-input {
  height: max(3.1em, 40px);
  padding: 0 4em 0 1.1em;
  border-radius: 1.6em;
  background: rgba(6, 9, 18, 0.45);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.09);
  text-overflow: ellipsis;
  transition: box-shadow 0.25s ease;
}
.mxac-root .mxac-todo-list-input::placeholder { color: #a0a9bd; opacity: 1; }
.mxac-root .mxac-todo-list-input:focus {
  box-shadow:
    inset 0 0 0 1.5px var(--mxac-todo-list-color),
    0 0 0 4px color-mix(in srgb, var(--mxac-todo-list-color) 18%, transparent);
}
@media (pointer: coarse) {
  /* iOS zooms the page into smaller inputs. */
  .mxac-root .mxac-todo-list-input,
  .mxac-root .mxac-todo-list-edit { font-size: 16px; }
}
.mxac-root .mxac-todo-list-button {
  display: grid;
  margin: 0;
  padding: 0;
  place-items: center;
  appearance: none;
  border: 0;
  outline: none;
  background: none;
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  font: 500 1em / 1.3 ${SANS};
  letter-spacing: 0;
  text-align: center;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.mxac-root .mxac-todo-list-plus {
  position: absolute;
  top: 50%;
  right: max(0.35em, 4px);
  width: max(2.4em, 32px);
  height: max(2.4em, 32px);
  margin-top: calc(max(2.4em, 32px) / -2);
  border-radius: 50%;
  background: linear-gradient(140deg, color-mix(in srgb, var(--mxac-todo-list-color) 70%, #fff), var(--mxac-todo-list-color) 55%);
  color: #08101f;
  font-size: 1em;
  transition: transform 0.4s cubic-bezier(0.25, 1.5, 0.4, 1);
}
.mxac-root .mxac-todo-list-plus::before {
  content: "";
  position: absolute;
  inset: -1em;
  border-radius: 50%;
  background: radial-gradient(closest-side, transparent 52%, var(--mxac-todo-list-color) 54%, transparent);
  opacity: 0.5;
  pointer-events: none;
  animation: mxac-todo-list-glow 3.4s -1.7s ease-in-out infinite;
}
@keyframes mxac-todo-list-glow {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.85; }
}
.mxac-root .mxac-todo-list-plus svg {
  display: block;
  width: 1.35em;
  height: 1.35em;
  transition: transform 0.45s cubic-bezier(0.25, 1.5, 0.4, 1);
}
.mxac-root .mxac-todo-list-plus:hover svg,
.mxac-root .mxac-todo-list-plus:focus-visible svg { transform: rotate(90deg); }
.mxac-root .mxac-todo-list-plus:active { transform: scale(0.9); transition-duration: 0.08s; }
.mxac-root .mxac-todo-list-plus:focus-visible { box-shadow: 0 0 0 2px #10141f, 0 0 0 4px #fff; }

/* ---- the list ---- */
.mxac-root .mxac-todo-list-scroll {
  position: relative;
  overflow: hidden auto;
  grid-area: list;
  padding: 0.35em 1.35em 1em;
  -webkit-mask-image: linear-gradient(transparent, #000 0.6em calc(100% - 1.2em), transparent);
  mask-image: linear-gradient(transparent, #000 0.6em calc(100% - 1.2em), transparent);
  scrollbar-color: rgba(255, 255, 255, 0.22) transparent;
  scrollbar-width: thin;
}
.mxac-root .mxac-todo-list-items {
  display: block;
  margin: 0;
  padding: 0;
  list-style: none;
}
/* A grid row going from 1fr to 0fr closes smoothly whatever the height of the text. */
.mxac-root .mxac-todo-list-item {
  display: grid;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  grid-template-rows: 1fr;
  grid-template-columns: minmax(0, 1fr);
  list-style: none;
  transition:
    grid-template-rows 0.38s cubic-bezier(0.3, 0.9, 0.3, 1),
    opacity 0.28s ease,
    transform 0.38s cubic-bezier(0.3, 0.9, 0.3, 1),
    visibility 0s;
}
.mxac-root .mxac-todo-list-item::before { content: none; }
.mxac-root .mxac-todo-list-item[data-closed] {
  grid-template-rows: 0fr;
  opacity: 0;
  visibility: hidden;
  transition-delay: 0s, 0s, 0s, 0.38s;
}
/* Leaves the time to see the tick before the filter takes the row away. */
.mxac-root .mxac-todo-list-item[data-closed="filter"] { transition-delay: 0.16s, 0.16s, 0.16s, 0.54s; }
.mxac-root .mxac-todo-list-item[data-closed="removed"] { transform: translateX(1.6em); }
@starting-style {
  .mxac-root .mxac-todo-list-item[data-new] {
    grid-template-rows: 0fr;
    opacity: 0;
    transform: translateY(-0.7em);
  }
}
.mxac-root .mxac-todo-list-clip { overflow: hidden; }
.mxac-root .mxac-todo-list-row {
  position: relative;
  display: grid;
  min-height: max(3em, 38px);
  margin-bottom: 0.45em;
  padding: 0.35em 0.4em 0.35em 0.9em;
  align-items: center;
  border-radius: 0.85em;
  background: rgba(255, 255, 255, 0.055);
  gap: 0 0.75em;
  grid-template-columns: auto minmax(0, 1fr) auto;
  transition: background-color 0.3s ease;
}
.mxac-root .mxac-todo-list-row:hover { background: rgba(255, 255, 255, 0.09); }
.mxac-root .mxac-todo-list-item[data-done] .mxac-todo-list-row { background: rgba(255, 255, 255, 0.028); }

.mxac-root .mxac-todo-list-check {
  position: relative;
  display: block;
  width: 1.5em;
  height: 1.5em;
}
.mxac-root .mxac-todo-list-checkbox {
  position: absolute;
  z-index: 1;
  display: block;
  width: auto;
  height: auto;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  border-radius: 0.5em;
  inset: -0.35em;
  outline: none;
  background: none;
  box-shadow: none;
  cursor: pointer;
  opacity: 1;
}
.mxac-root .mxac-todo-list-checkbox::before,
.mxac-root .mxac-todo-list-checkbox::after { content: none; }
.mxac-root .mxac-todo-list-checkbox:focus-visible { box-shadow: 0 0 0 2px #fff; }
.mxac-root .mxac-todo-list-check svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.mxac-root .mxac-todo-list-box { stroke: #8690a8; stroke-width: 1.7; transition: stroke 0.25s ease; }
.mxac-root .mxac-todo-list-checkbox:hover ~ svg .mxac-todo-list-box { stroke: #d6dcea; }
.mxac-root .mxac-todo-list-fill {
  fill: var(--mxac-todo-list-color);
  fill-opacity: 0;
  stroke: var(--mxac-todo-list-color);
  stroke-dasharray: 100px;
  stroke-dashoffset: 100px;
  stroke-width: 1.9;
  opacity: 0;
  transition:
    stroke-dashoffset 0.25s ease,
    fill-opacity 0.2s ease,
    opacity 0.1s 0.2s linear;
}
.mxac-root .mxac-todo-list-tick {
  stroke: #08101f;
  stroke-dasharray: 100px;
  stroke-dashoffset: 100px;
  stroke-width: 2.5;
  opacity: 0;
  transition:
    stroke-dashoffset 0.16s ease,
    opacity 0.05s 0.14s linear;
}
.mxac-root .mxac-todo-list-item[data-done] .mxac-todo-list-fill {
  fill-opacity: 1;
  stroke-dashoffset: 0;
  opacity: 1;
  transition:
    stroke-dashoffset 0.34s cubic-bezier(0.5, 0, 0.3, 1),
    fill-opacity 0.22s 0.2s ease,
    opacity 0.01s linear;
}
.mxac-root .mxac-todo-list-item[data-done] .mxac-todo-list-tick {
  stroke-dashoffset: 0;
  opacity: 1;
  transition:
    stroke-dashoffset 0.3s 0.28s cubic-bezier(0.3, 0, 0.2, 1),
    opacity 0.01s 0.28s linear;
}

.mxac-root .mxac-todo-list-text {
  display: block;
  width: auto;
  margin: 0;
  padding: 0.35em 0;
  color: #eef1f8;
  cursor: pointer;
  font: 450 1em / 1.35 ${SANS};
  letter-spacing: 0;
  overflow-wrap: anywhere;
  text-align: start;
  text-transform: none;
  transition: color 0.4s ease;
}
/* The line is a background, so it runs on from one line of text to the next. */
.mxac-root .mxac-todo-list-strike {
  background: linear-gradient(currentColor, currentColor) 0 56% / 0% 1.5px no-repeat;
  transition: background-size 0.25s ease;
}
.mxac-root .mxac-todo-list-item[data-done] .mxac-todo-list-text { color: #99a2b7; transition-delay: 0.15s; }
.mxac-root .mxac-todo-list-item[data-done] .mxac-todo-list-strike {
  background-size: 100% 1.5px;
  transition: background-size 0.5s 0.18s cubic-bezier(0.5, 0, 0.2, 1);
}
.mxac-root .mxac-todo-list-edit {
  height: 2.1em;
  margin-left: -0.5em;
  padding: 0 0.5em;
  border-radius: 0.5em;
  background: rgba(6, 9, 18, 0.5);
  box-shadow: inset 0 0 0 1.5px var(--mxac-todo-list-color);
}
.mxac-root .mxac-todo-list-tools { display: flex; }
.mxac-root .mxac-todo-list-tool {
  width: max(2.1em, 30px);
  height: max(2.1em, 30px);
  border-radius: 0.6em;
  color: #a7b0c4;
  opacity: 0.65;
  transition:
    opacity 0.2s ease,
    color 0.2s ease,
    background-color 0.2s ease;
}
.mxac-root .mxac-todo-list-tool svg { display: block; width: 1.2em; height: 1.2em; }
.mxac-root .mxac-todo-list-row:hover .mxac-todo-list-tool,
.mxac-root .mxac-todo-list-row:focus-within .mxac-todo-list-tool { opacity: 1; }
.mxac-root .mxac-todo-list-tool:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }
.mxac-root .mxac-todo-list-tool[data-danger]:hover { background: rgba(255, 90, 110, 0.16); color: #ff8b9a; }
.mxac-root .mxac-todo-list-tool:focus-visible { box-shadow: inset 0 0 0 2px #fff; color: #fff; }

.mxac-root .mxac-todo-list-empty {
  position: absolute;
  inset: 0;
  display: grid;
  padding: 1em;
  align-content: center;
  color: #a7b0c4;
  gap: 0.4em;
  justify-items: center;
  pointer-events: none;
  text-align: center;
  transition: opacity 0.4s 0.3s ease;
}
@starting-style {
  .mxac-root .mxac-todo-list-empty { opacity: 0; }
}
.mxac-root .mxac-todo-list-empty svg {
  display: block;
  width: 2em;
  height: 2em;
  color: var(--mxac-todo-list-color);
}

/* ---- footer ---- */
.mxac-root .mxac-todo-list-foot {
  display: flex;
  padding: 0.75em 1.35em 0;
  align-items: center;
  flex-wrap: wrap;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  color: #a7b0c4;
  font-size: max(0.87em, 11.5px);
  gap: 0.35em 0.9em;
  grid-area: foot;
}
.mxac-root .mxac-todo-list-filters {
  position: relative;
  display: grid;
  max-width: 100%;
  border-radius: 2em;
  background: rgba(6, 9, 18, 0.4);
  /* Three equal parts, each as wide as the longest name needs. */
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.mxac-root .mxac-todo-list-filters::before {
  content: "";
  position: absolute;
  inset: 3px auto 3px 3px;
  width: calc((100% - 6px) / 3);
  border-radius: inherit;
  background: color-mix(in srgb, var(--mxac-todo-list-color) 30%, rgba(255, 255, 255, 0.06));
  transform: translateX(calc(var(--mxac-todo-list-filter) * 100%));
  transition: transform 0.45s cubic-bezier(0.3, 1.25, 0.4, 1);
}
.mxac-root .mxac-todo-list-filter {
  position: relative;
  display: block;
  height: max(2.2em, 28px);
  min-width: 0;
  padding: 0 0.95em;
  overflow: hidden;
  border-radius: 2em;
  color: #b4bccd;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.25s ease;
}
.mxac-root .mxac-todo-list-filter:hover,
.mxac-root .mxac-todo-list-filter[aria-pressed="true"] { color: #fff; }
.mxac-root .mxac-todo-list-filter:focus-visible { box-shadow: 0 0 0 2px #fff; }
.mxac-root .mxac-todo-list-count {
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.mxac-root .mxac-todo-list-clear {
  display: flex;
  height: max(2.2em, 28px);
  margin: 0 -0.5em 0 auto;
  padding: 0 0.5em;
  align-items: center;
  border-radius: 0.6em;
  gap: 0.4em;
  white-space: nowrap;
  transition:
    opacity 0.3s ease,
    color 0.2s ease,
    visibility 0s;
}
.mxac-root .mxac-todo-list-clear svg { display: block; width: 1.25em; height: 1.25em; }
.mxac-root .mxac-todo-list-clear:hover { color: #fff; }
.mxac-root .mxac-todo-list-clear:focus-visible { box-shadow: 0 0 0 2px #fff; color: #fff; }
.mxac-root .mxac-todo-list-clear[data-idle] { opacity: 0; visibility: hidden; transition-delay: 0s, 0s, 0.3s; }

@container (max-width: 420px) {
  .mxac-root .mxac-todo-list-panel { width: calc(100% - 16px); height: min(36em, 100% - 16px); border-radius: 1.2em; }
  .mxac-root .mxac-todo-list-head,
  .mxac-root .mxac-todo-list-foot { padding-inline: 1em; }
  .mxac-root .mxac-todo-list-scroll { padding-inline: 1em; }
  .mxac-root .mxac-todo-list-add { margin-inline: 1em; }
}
/* Where the footer is narrow the bin is enough; the words stay as its accessible name. */
@container (max-width: 420px) or ((min-width: 700px) and (max-width: 960px) and (max-height: 430px)) {
  .mxac-root .mxac-todo-list-clear span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
@container (max-height: 330px) {
  .mxac-root .mxac-todo-list-panel { height: calc(100% - 16px); padding: 0.9em 0 0.7em; }
  .mxac-root .mxac-todo-list-head { padding-bottom: 0.6em; }
  .mxac-root .mxac-todo-list-title { font-size: 1.25em; }
  .mxac-root .mxac-todo-list-ring { width: 2.4em; height: 2.4em; }
  .mxac-root .mxac-todo-list-foot { padding-top: 0.55em; }
}
@container (max-height: 230px) {
  .mxac-root .mxac-todo-list-panel { padding: 8px 0 6px; }
  .mxac-root .mxac-todo-list-head { display: none; }
  .mxac-root .mxac-todo-list-add { margin-bottom: 0.1em; }
  .mxac-root .mxac-todo-list-input { height: 34px; }
  .mxac-root .mxac-todo-list-plus { width: 28px; height: 28px; margin-top: -14px; }
  .mxac-root .mxac-todo-list-row { min-height: 34px; padding-block: 0; }
  .mxac-root .mxac-todo-list-filter,
  .mxac-root .mxac-todo-list-clear { height: 24px; }
  .mxac-root .mxac-todo-list-foot { padding-top: 5px; }
}
/* Wide and low: writing on the left, the list on the right. */
@container (min-width: 700px) and (max-height: 430px) {
  .mxac-root .mxac-todo-list { font-size: clamp(13px, 4.1cqh, 16px); }
  .mxac-root .mxac-todo-list-panel {
    width: min(64em, 100% - 2.5em);
    height: calc(100% - 2.5em);
    padding: 0;
    grid-template-areas: "title list" "add list" "ring list" "foot list";
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr) auto;
  }
  /* The ring grows into the room between the field and the filters. */
  .mxac-root .mxac-todo-list-head { display: contents; }
  .mxac-root .mxac-todo-list-title { padding: 0.85em 1em 0.65em; font-size: 1.6em; grid-area: title; }
  .mxac-root .mxac-todo-list-add { margin: 0 1.6em; }
  .mxac-root .mxac-todo-list-ring {
    width: auto;
    height: min(100% - 1.8em, 8.5em);
    aspect-ratio: 1;
    grid-area: ring;
    place-self: center;
  }
  .mxac-root .mxac-todo-list-ring svg { stroke-width: 2.4; }
  .mxac-root .mxac-todo-list-ring span { font-size: 1.5em; }
  .mxac-root .mxac-todo-list-foot { padding: 0 1.6em 1.4em; border-top: 0; }
  .mxac-root .mxac-todo-list-scroll {
    padding: 1.3em 1.3em 1em;
    border-radius: 0 1.4em 1.4em 0;
    background: rgba(6, 9, 18, 0.26);
    -webkit-mask-image: none;
    mask-image: none;
  }
}
@container (min-width: 700px) and (max-width: 767px) and (max-height: 430px) {
  /* Keeps the whole footer on one line in the narrowest of these boxes. */
  .mxac-root .mxac-todo-list-foot { padding-inline: 1.2em; gap: 0.35em 0.5em; }
  .mxac-root .mxac-todo-list-filter { padding: 0 0.7em; }
}
@container (min-width: 700px) and (max-height: 290px) {
  .mxac-root .mxac-todo-list-panel { height: calc(100% - 16px); }
  .mxac-root .mxac-todo-list-ring { display: none; }
  .mxac-root .mxac-todo-list-title { padding-block: 0.6em 0.5em; font-size: 1.3em; }
  .mxac-root .mxac-todo-list-foot { padding-bottom: 1em; }
}
`,
};
