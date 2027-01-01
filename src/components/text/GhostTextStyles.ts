export const styles = {
  id: "ghost-text",
  css: `
.mxac-root .mxac-ghost-text {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--mxac-ghost-text-room);
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-ghost-text-fog {
  position: absolute;
  inset: -20%;
  background:
    radial-gradient(ellipse 38% 34% at 50% 52%, var(--mxac-ghost-text-color), transparent 100%),
    radial-gradient(ellipse 26% 20% at 24% 66%, var(--mxac-ghost-text-color), transparent 100%),
    radial-gradient(ellipse 24% 22% at 78% 38%, var(--mxac-ghost-text-color), transparent 100%);
  opacity: 0.24;
  animation: mxac-ghost-text-fog 17s ease-in-out -4s infinite alternate;
}
.mxac-root .mxac-ghost-text-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 75% 85% at center, transparent 30%, rgba(0, 0, 0, 0.72) 100%);
}
.mxac-root .mxac-ghost-text-words {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  max-width: 92cqw;
  font-family: "Arial Narrow", "Avenir Next Condensed", "Roboto Condensed", "Helvetica Neue", Arial, system-ui, sans-serif;
  font-size: var(--mxac-ghost-text-fit);
  font-style: italic;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}
.mxac-root .mxac-ghost-text-word {
  display: inline-flex;
}
.mxac-root .mxac-ghost-text-letter {
  position: relative;
  display: inline-block;
  margin-inline: 0.035em;
}
.mxac-root .mxac-ghost-text-core {
  display: inline-block;
  will-change: transform, opacity;
}
.mxac-root .mxac-ghost-text-core::before {
  content: attr(data-char);
  position: absolute;
  inset: 0;
  color: transparent;
  text-shadow:
    0 0 0.06em var(--mxac-ghost-text-color),
    0 0 0.2em var(--mxac-ghost-text-color),
    0 0 0.55em var(--mxac-ghost-text-color);
  opacity: 0.85;
}
.mxac-root .mxac-ghost-text-tube {
  position: relative;
  display: block;
  color: var(--mxac-ghost-text-color);
}
.mxac-root .mxac-ghost-text-wisp {
  position: absolute;
  inset: 0;
  display: block;
  color: var(--mxac-ghost-text-color);
  text-align: center;
  transform-origin: 50% 70%;
  will-change: transform, opacity;
}
/* Filters sit one level below the moving layers, so they are rasterised once. */
.mxac-root .mxac-ghost-text-smoke {
  display: block;
}
.mxac-root .mxac-ghost-text-filters {
  position: absolute;
  width: 0;
  height: 0;
}
@keyframes mxac-ghost-text-fog {
  from { transform: translate3d(-5%, 3%, 0) scale(1); }
  to { transform: translate3d(5%, -4%, 0) scale(1.16); }
}
/* Rising smoke thins out before it meets the edge of a flat box. */
.mxac-root .mxac-ghost-text::after {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 20cqh;
  background: linear-gradient(color-mix(in srgb, var(--mxac-ghost-text-room) 40%, #000), transparent);
  pointer-events: none;
}
`,
};
