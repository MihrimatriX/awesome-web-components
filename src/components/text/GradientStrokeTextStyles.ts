/** One period of a wave, filled below. Only its shape counts: it is used as a mask. */
export const WAVE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 10' preserveAspectRatio='none'%3E%3Cpath d='M0 5C10 5 10 0 20 0S35 10 45 10 52 5 60 5V11H0Z'/%3E%3C/svg%3E")`;

export const styles = {
  id: "gradient-stroke-text",
  css: `
.mxac-root .mxac-gradient-stroke-text {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 0;
  appearance: none;
  background: var(--mxac-gradient-stroke-text-paper);
  box-shadow: none;
  color: inherit;
  cursor: pointer;
  outline: none;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-gradient-stroke-text:focus-visible::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 3px solid var(--mxac-gradient-stroke-text-focus);
  border-radius: 14px;
  pointer-events: none;
}
.mxac-root .mxac-gradient-stroke-text-words {
  position: absolute;
  inset: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  /* The echoes reach down and to the right: this centres the whole stack. */
  padding: 0 calc(3cqw + 0.14em) 0.15em 3cqw;
  font-family: "Arial Black", "Segoe UI Black", "Helvetica Neue", "Roboto", Arial, system-ui, sans-serif;
  font-size: var(--mxac-gradient-stroke-text-fit);
  font-weight: 900;
  font-kerning: none;
  font-variant-ligatures: none;
  line-height: 1.04;
  text-transform: none;
  white-space: nowrap;
}
.mxac-root .mxac-gradient-stroke-text-word {
  /* Must not shrink: the font size is worked out from its width. */
  flex: none;
  display: block;
  padding: 0 0.03em;
}
.mxac-root .mxac-gradient-stroke-text-letter {
  position: relative;
  display: inline-block;
  padding: 0 0.028em;
}
/* The outline is a gradient behind slightly fattened letters; the paper-coloured letters on
   top leave only its rim, so the line is clean wherever strokes or contours meet. */
.mxac-root .mxac-gradient-stroke-text-outline {
  background: var(--mxac-gradient-stroke-text-run) 0 0 / 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-stroke: calc(0.05em * var(--mxac-gradient-stroke-text-stroke)) transparent;
}
.mxac-root .mxac-gradient-stroke-text-body .mxac-gradient-stroke-text-letter {
  color: var(--mxac-gradient-stroke-text-paper);
}
.mxac-root .mxac-gradient-stroke-text-letter[data-char]::before,
.mxac-root .mxac-gradient-stroke-text-letter[data-char]::after {
  --mxac-gradient-stroke-text-top: calc((1 - var(--mxac-gradient-stroke-text-level)) * 1.52em - 0.1em);
  content: attr(data-char);
  position: absolute;
  inset: -0.25em 0;
  padding: 0.25em 0.028em;
  color: var(--mxac-gradient-stroke-text-ink);
  /* Closes the hairline of paper between the colour and the outline. */
  -webkit-text-stroke: 0.01em var(--mxac-gradient-stroke-text-ink);
  -webkit-mask:
    var(--mxac-gradient-stroke-text-wave) calc(var(--mxac-gradient-stroke-text-sway) * 0.96em) var(--mxac-gradient-stroke-text-top) / 0.96em 0.13em repeat-x,
    linear-gradient(#000, #000) 0 calc(var(--mxac-gradient-stroke-text-top) + 0.125em) / 100% 2em no-repeat;
  mask:
    var(--mxac-gradient-stroke-text-wave) calc(var(--mxac-gradient-stroke-text-sway) * 0.96em) var(--mxac-gradient-stroke-text-top) / 0.96em 0.13em repeat-x,
    linear-gradient(#000, #000) 0 calc(var(--mxac-gradient-stroke-text-top) + 0.125em) / 100% 2em no-repeat;
}
/* A paler wave runs a little ahead of the full colour. */
.mxac-root .mxac-gradient-stroke-text-letter[data-char]::before {
  --mxac-gradient-stroke-text-top: calc((1 - var(--mxac-gradient-stroke-text-level)) * 1.52em - 0.18em);
  color: color-mix(in srgb, var(--mxac-gradient-stroke-text-ink) 42%, var(--mxac-gradient-stroke-text-paper));
  -webkit-text-stroke: 0;
  -webkit-mask-position:
    calc(var(--mxac-gradient-stroke-text-sway) * -0.96em + 0.4em) var(--mxac-gradient-stroke-text-top),
    0 calc(var(--mxac-gradient-stroke-text-top) + 0.125em);
  mask-position:
    calc(var(--mxac-gradient-stroke-text-sway) * -0.96em + 0.4em) var(--mxac-gradient-stroke-text-top),
    0 calc(var(--mxac-gradient-stroke-text-top) + 0.125em);
}
/* Copies that recede behind the headline, each hiding the one further back. */
.mxac-root .mxac-gradient-stroke-text-echo {
  color: var(--mxac-gradient-stroke-text-paper);
  -webkit-text-stroke: calc(0.042em * var(--mxac-gradient-stroke-text-stroke)) var(--mxac-gradient-stroke-text-line);
  paint-order: stroke fill;
}
@media (forced-colors: active) {
  .mxac-root .mxac-gradient-stroke-text {
    forced-color-adjust: none;
  }
}
`,
};
