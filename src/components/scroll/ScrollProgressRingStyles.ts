import type { ComponentStyles } from "../core/EffectRoot";

export const PREFIX = "mxac-scroll-progress-ring";

const P = `var(--${PREFIX}-at)`;
const SIZE = `var(--${PREFIX}-size)`;
const COLOR = `var(--${PREFIX}-color)`;
const PAGE = `var(--${PREFIX}-page)`;
const EASE = "cubic-bezier(0.3, 1.35, 0.4, 1)";

export const styles: ComponentStyles = {
  id: "scroll-progress-ring",
  css: `
/* Written every frame on the few elements that use it, so it must not cascade into the digits. */
@property --${PREFIX}-at { syntax: "<number>"; inherits: false; initial-value: 0; }
.mxac-root .${PREFIX} {
  --${PREFIX}-x: 78cqw;
  --${PREFIX}-y: 50cqh;
  --${PREFIX}-size: min(54cqh, 30cqw);
  position: absolute;
  inset: 0;
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  overflow: hidden auto;
  background: ${PAGE};
  color: #2b2119;
  font: 400 clamp(12px, min(2.15cqw, 4cqh), 20px)/1.55 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
  scrollbar-width: none;
}
@supports (color: oklab(from red l a b)) {
  .mxac-root .${PREFIX} {
    --${PREFIX}-disc: oklab(from ${PAGE} calc(l + 0.03) calc(a * 0.7) calc(b * 0.7));
    /* A black or white that has taken on a little of the page. */
    color: color-mix(in oklab, ${PAGE} 16%, oklab(from ${PAGE} clamp(0.13, (0.6 - l) * 1000, 0.99) calc(a * 2) calc(b * 2)));
  }
}
.mxac-root .${PREFIX}::-webkit-scrollbar { display: none; }
.mxac-root .${PREFIX}[data-driven] { overflow: hidden; }
/* Both take no room in the article and stay in view while it scrolls between them. */
.mxac-root .${PREFIX}-layer,
.mxac-root .${PREFIX}-back { position: sticky; top: 0; z-index: 2; height: 0; pointer-events: none; }
.mxac-root .${PREFIX}-back { z-index: 0; }
.mxac-root .${PREFIX}-wood { position: absolute; inset: 0 0 auto; height: 100cqh; overflow: hidden; }
/* Keeps the lines faint where they pass behind the text. */
.mxac-root .${PREFIX}-wood::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, ${PAGE} 46%, transparent 68%);
  opacity: 0.88;
}
.mxac-root .${PREFIX}-veil,
.mxac-root .${PREFIX}-focus { position: absolute; inset: 0 0 auto; height: 100cqh; }
.mxac-root .${PREFIX}-veil {
  background:
    linear-gradient(${PAGE} 4%, transparent) 0 0 / 100% 11cqh no-repeat,
    linear-gradient(transparent, ${PAGE} 96%) 0 100% / 100% 15cqh no-repeat;
}
.mxac-root .${PREFIX}:focus-visible .${PREFIX}-focus { box-shadow: inset 0 0 0 3px ${COLOR}; }

.mxac-root .${PREFIX}-trunk {
  position: absolute;
  top: calc(var(--${PREFIX}-y) - ${SIZE} * 1.9);
  left: calc(var(--${PREFIX}-x) - ${SIZE} * 1.9);
  display: block;
  width: calc(${SIZE} * 3.8);
  height: calc(${SIZE} * 3.8);
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-linejoin: round;
  opacity: 0.34;
  will-change: transform;
}

.mxac-root .${PREFIX}-article {
  position: relative;
  z-index: 1;
  width: min(51cqw, 34em);
  margin: 0;
  padding: 11cqh 0 22cqh;
  margin-left: max(6cqw, 50cqw - 27em);
}
.mxac-root .${PREFIX}-article :is(h1, h2, h3, h4, p) {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: 0;
  text-align: left;
  text-transform: none;
}
.mxac-root .${PREFIX}-article :is(h1, h2) {
  margin-bottom: 0.42em;
  font-size: min(2.85em, 10.5cqw);
  font-weight: 700;
  line-height: 1.02;
  letter-spacing: -0.028em;
  text-wrap: balance;
}
.mxac-root .${PREFIX}-article :is(h3, h4) {
  margin: 1.7em 0 0.35em;
  font-size: 1.32em;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.012em;
}
.mxac-root .${PREFIX}-article p { margin-bottom: 0.9em; text-wrap: pretty; }
.mxac-root .${PREFIX}-article :is(h1, h2) + p { font-size: 1.18em; font-style: italic; line-height: 1.45; }
.mxac-root .${PREFIX}-article p:last-child { margin: 1.8em 0 0; font-style: italic; }
.mxac-root .${PREFIX}-article a { color: ${COLOR}; }
.mxac-root .${PREFIX}-article img { display: block; max-width: 100%; height: auto; }

.mxac-root .${PREFIX}-dial {
  position: absolute;
  top: calc(var(--${PREFIX}-y) - ${SIZE} / 2);
  left: calc(var(--${PREFIX}-x) - ${SIZE} / 2);
  display: block;
  width: ${SIZE};
  height: ${SIZE};
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  outline: 0;
  appearance: none;
  background: none;
  color: inherit;
  font: 700 calc(${SIZE} * 0.315)/1 "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", sans-serif;
  letter-spacing: 0;
  text-align: center;
  cursor: pointer;
  pointer-events: auto;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .${PREFIX}-dial > span { position: absolute; inset: 0; border-radius: 50%; }
.mxac-root .${PREFIX}-disc {
  background: var(--${PREFIX}-disc, ${PAGE});
  box-shadow: 0 0.12em 0.5em -0.08em color-mix(in srgb, ${COLOR} 20%, rgb(60 35 15 / 0.3));
}
.mxac-root .${PREFIX}-flood {
  background: ${COLOR};
  opacity: 0;
  transform: scale(0.3);
  transition: transform 0.55s cubic-bezier(0.2, 0.9, 0.25, 1), opacity 0.25s;
}
.mxac-root .${PREFIX}-arc {
  background: conic-gradient(
    color-mix(in oklab, ${COLOR} 42%, #ffc247),
    ${COLOR} calc(${P} * 1turn),
    color-mix(in oklab, ${COLOR} 15%, ${PAGE}) 0
  );
  -webkit-mask: radial-gradient(closest-side, transparent calc(86% - 0.5px), #000 86%);
  mask: radial-gradient(closest-side, transparent calc(86% - 0.5px), #000 86%);
}
/* Nothing to scroll, nothing to measure. */
.mxac-root .${PREFIX}[data-fits] :is(.${PREFIX}-dial, .${PREFIX}-chapter, .${PREFIX}-track, [role="progressbar"]) { display: none; }
/* Round ends; the leading one carries a little light. */
.mxac-root .${PREFIX}-tip { transform: rotate(calc(${P} * 1turn)); }
.mxac-root .${PREFIX}-tip::before,
.mxac-root .${PREFIX}-notch::before {
  content: "";
  position: absolute;
  top: 0;
  left: 46.5%;
  width: 7%;
  height: 7%;
  border-radius: 50%;
  background: ${COLOR};
}
.mxac-root .${PREFIX}-tip[data-start] { transform: none; }
.mxac-root .${PREFIX}-tip[data-start]::before { background: color-mix(in oklab, ${COLOR} 42%, #ffc247); }
.mxac-root .${PREFIX}-tip:not([data-start])::before { box-shadow: 0 0 0.3em color-mix(in srgb, ${COLOR} 70%, transparent); }
.mxac-root .${PREFIX}-tip:not([data-start])::after {
  content: "";
  position: absolute;
  top: 2%;
  left: 48.5%;
  width: 3%;
  height: 3%;
  border-radius: 50%;
  background: #fff;
}
.mxac-root .${PREFIX}-notch::before {
  top: -0.5%;
  left: 49.2%;
  width: 1.6%;
  height: 8%;
  border-radius: 1px;
  background: var(--${PREFIX}-disc, ${PAGE});
}
.mxac-root .${PREFIX}-face { overflow: hidden; }
.mxac-root .${PREFIX}-count,
.mxac-root .${PREFIX}-up {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.6s ${EASE}, opacity 0.25s;
}
.mxac-root .${PREFIX}-digits {
  display: flex;
  height: 1em;
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  -webkit-mask: linear-gradient(transparent, #000 13%, #000 90%, transparent);
  mask: linear-gradient(transparent, #000 13%, #000 90%, transparent);
}
.mxac-root .${PREFIX}-column { display: block; will-change: transform; }
.mxac-root .${PREFIX}-column > span { display: block; height: 1em; line-height: 1; }
.mxac-root .${PREFIX}-unit { margin: 0 -0.1em 0 0.08em; font-size: 0.46em; opacity: 0.62; }
.mxac-root .${PREFIX}-up { color: ${PAGE}; font-size: 1.35em; transform: translateY(90%); opacity: 0; }
.mxac-root .${PREFIX}-up svg { display: block; width: 1em; height: 1em; }
.mxac-root .${PREFIX}-wave { border: max(2px, 0.03em) solid ${COLOR}; opacity: 0; }
.mxac-root .${PREFIX}-dial[data-done] .${PREFIX}-wave { animation: ${PREFIX}-wave 1.9s cubic-bezier(0.1, 0.6, 0.3, 1) infinite; }

.mxac-root .${PREFIX}-dial:is([data-done], :focus-visible) .${PREFIX}-flood { opacity: 1; transform: scale(0.8); }
.mxac-root .${PREFIX}-dial:is([data-done], :focus-visible) .${PREFIX}-count { transform: translateY(-90%); opacity: 0; }
.mxac-root .${PREFIX}-dial:is([data-done], :focus-visible) .${PREFIX}-up { transform: none; opacity: 1; }
@media (hover: hover) {
  .mxac-root .${PREFIX}-dial:hover .${PREFIX}-flood { opacity: 1; transform: scale(0.8); }
  .mxac-root .${PREFIX}-dial:hover .${PREFIX}-count { transform: translateY(-90%); opacity: 0; }
  .mxac-root .${PREFIX}-dial:hover .${PREFIX}-up { transform: none; opacity: 1; }
}
.mxac-root .${PREFIX}-dial:active .${PREFIX}-up { transform: translateY(-12%); }
.mxac-root .${PREFIX}-dial:focus-visible { box-shadow: 0 0 0 3px ${PAGE}, 0 0 0 6px ${COLOR}; }

.mxac-root .${PREFIX}-chapter {
  position: absolute;
  top: calc(var(--${PREFIX}-y) + ${SIZE} * 0.57);
  left: calc(var(--${PREFIX}-x) - 19cqw);
  width: 38cqw;
  font-size: 1em;
  font-style: italic;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;
}
/* A label of paper, or the year rings would strike the words through. */
.mxac-root .${PREFIX}-chapter > span { display: inline-block; max-width: 100%; padding: 0.2em 0.8em 0.28em; border-radius: 1em; background: ${PAGE}; animation: ${PREFIX}-in 0.5s cubic-bezier(0.2, 0.8, 0.3, 1) both; }
.mxac-root .${PREFIX}[data-variant="ring"] .${PREFIX}-track { display: none; }

.mxac-root .${PREFIX}[data-variant="bar"] { --${PREFIX}-x: 100cqw; --${PREFIX}-y: 108cqh; --${PREFIX}-size: 58cqmin; }
.mxac-root .${PREFIX}[data-variant="bar"] .${PREFIX}-article { width: min(84cqw, 36em); margin: 0 auto; padding-top: max(16cqh, 4em); }
.mxac-root .${PREFIX}[data-variant="bar"] :is(.${PREFIX}-disc, .${PREFIX}-arc, .${PREFIX}-tip, .${PREFIX}-dial .${PREFIX}-notch, .${PREFIX}-wave, .${PREFIX}-chapter) { display: none; }
.mxac-root .${PREFIX}[data-variant="bar"] .${PREFIX}-veil { background-size: 100% max(17cqh, 4.2em), 100% 15cqh; }
.mxac-root .${PREFIX}[data-variant="bar"] .${PREFIX}-wood::after { background: ${PAGE}; opacity: 0.55; }
.mxac-root .${PREFIX}-track {
  position: absolute;
  inset: 0 0 auto;
  height: 0.62em;
  overflow: hidden;
  background: color-mix(in srgb, currentColor 12%, ${PAGE});
}
.mxac-root .${PREFIX}-track::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, color-mix(in oklab, ${COLOR} 42%, #ffc247), ${COLOR});
  --${PREFIX}-at: inherit;
  transform: scaleX(${P});
  transform-origin: 0 50%;
}
.mxac-root .${PREFIX}-track i { position: absolute; top: 0; bottom: 0; width: 3px; margin-left: -1.5px; background: ${PAGE}; }
.mxac-root .${PREFIX}[data-variant="bar"] .${PREFIX}-dial {
  top: 0.3em;
  left: 0;
  width: 3.5em;
  height: 1.9em;
  border-radius: 1em;
  font-size: max(13px, 1.06em);
  background: ${COLOR};
  color: ${PAGE};
  box-shadow: 0 0.3em 0.8em -0.25em color-mix(in srgb, ${COLOR} 65%, #301000);
}
.mxac-root .${PREFIX}[data-variant="bar"] .${PREFIX}-dial > span { border-radius: inherit; }
.mxac-root .${PREFIX}[data-variant="bar"] .${PREFIX}-flood { display: none; }
.mxac-root .${PREFIX}[data-variant="bar"] .${PREFIX}-unit { font-size: 0.75em; opacity: 0.8; }

@container (max-width: 560px) or (aspect-ratio < 1.15) {
  .mxac-root .${PREFIX}[data-variant="ring"] {
    --${PREFIX}-size: clamp(66px, 25cqmin, 120px);
    --${PREFIX}-x: calc(100cqw - ${SIZE} / 2 - 3.2cqmin);
    --${PREFIX}-y: calc(100cqh - ${SIZE} / 2 - 3.2cqmin);
  }
  .mxac-root .${PREFIX} { font-size: clamp(12.5px, min(4.4cqw, 5cqh), 19px); }
  .mxac-root .${PREFIX}[data-variant="ring"] .${PREFIX}-article { width: auto; margin: 0 7cqw; padding: max(7cqh, 1em) 0 calc(${SIZE} + 9cqh); }
  .mxac-root .${PREFIX}-chapter { display: none; }
  .mxac-root .${PREFIX}-trunk { opacity: 0.16; }
}
@container (max-width: 560px) and (aspect-ratio > 1.15) {
  .mxac-root .${PREFIX}[data-variant="ring"] .${PREFIX}-article { margin-right: calc(${SIZE} + 7cqw); padding-bottom: 20cqh; }
}
@keyframes ${PREFIX}-wave {
  from { opacity: 0.75; transform: scale(0.82); }
  70%, to { opacity: 0; transform: scale(1.36); }
}
@keyframes ${PREFIX}-in {
  from { opacity: 0; transform: translateY(0.7em); }
}
`,
};
