import type { ComponentStyles } from "../core/EffectRoot";

/** Moments of one picture, in turns. 0 is when its circle starts to open. */
const PEEK_START = -0.64;
const PEEK_DONE = -0.5;
const DISC_OPEN = 0.3;
const SLIDE_OPEN = 0.27;

/**
 * Keyframes for a show of `count` pictures. One run of them is the whole show, so the
 * percentages depend on the count; the length of a turn stays a CSS variable.
 */
function keyframes(count: number): string {
  const name = `mxac-circle-slider-${count}`;
  const at = (turns: number) => `${((((turns + count) % count) / count) * 100).toFixed(3)}%`;
  const small =
    "circle(var(--mxac-circle-slider-lens) at var(--mxac-circle-slider-x) var(--mxac-circle-slider-y))";
  const inner =
    "circle(calc(var(--mxac-circle-slider-lens) - var(--mxac-circle-slider-rim)) at var(--mxac-circle-slider-x) var(--mxac-circle-slider-y))";
  const none = "circle(0px at var(--mxac-circle-slider-x) var(--mxac-circle-slider-y))";
  const full =
    "circle(var(--mxac-circle-slider-full) at var(--mxac-circle-slider-x) var(--mxac-circle-slider-y))";
  const open = "cubic-bezier(0.68, 0, 0.26, 1)";
  const pop = "cubic-bezier(0.3, 1.5, 0.5, 1)";
  const rise = "cubic-bezier(0.16, 1, 0.3, 1)";
  const leave = "cubic-bezier(0.6, 0, 0.9, 0.4)";

  const view = (scale: number) => {
    const shift = (axis: string) =>
      `calc((var(--mxac-circle-slider-${axis}) - 50%) * ${scale < 1 ? scale : 0})`;
    return `translate(${shift("x")}, ${shift("y")}) scale(${scale})`;
  };

  return `
@keyframes ${name}-slide {
  0% { clip-path: ${small}; z-index: 3; animation-timing-function: ${open}; }
  ${at(SLIDE_OPEN)} { clip-path: ${full}; z-index: 3; }
  ${at(DISC_OPEN)} { clip-path: ${full}; z-index: 3; animation-timing-function: step-start; }
  ${at(DISC_OPEN + 0.002)} { clip-path: ${full}; z-index: 1; }
  ${at(1 + DISC_OPEN)} { clip-path: ${full}; z-index: 1; animation-timing-function: step-start; }
  ${at(1 + DISC_OPEN + 0.002)} { clip-path: ${none}; z-index: 3; }
  ${at(PEEK_START)} { clip-path: ${none}; z-index: 3; animation-timing-function: ${pop}; }
  ${at(PEEK_DONE)}, 100% { clip-path: ${small}; z-index: 3; }
}
/* The picture follows its coloured circle a beat later, which leaves a rim between them. */
@keyframes ${name}-disc {
  0% { clip-path: ${inner}; animation-timing-function: cubic-bezier(0.7, 0, 0.28, 1); }
  ${at(DISC_OPEN)}, ${at(1 + DISC_OPEN)} { clip-path: ${full}; animation-timing-function: step-start; }
  ${at(1 + DISC_OPEN + 0.002)}, 100% { clip-path: ${inner}; }
}
/* The lens shows the middle of the view, small; it is full size before the circle outgrows it. */
@keyframes ${name}-view {
  0% { transform: ${view(0.5)}; animation-timing-function: cubic-bezier(0.5, 0, 0.3, 1); }
  ${at(0.13)} { transform: ${view(1)}; animation-timing-function: linear; }
  ${at(1 + DISC_OPEN)} { transform: ${view(1.1)}; animation-timing-function: step-start; }
  ${at(1 + DISC_OPEN + 0.002)}, ${at(PEEK_START)} { transform: ${view(0.4)}; animation-timing-function: ease-out; }
  100% { transform: ${view(0.5)}; }
}
@keyframes ${name}-line {
  0%, ${at(0.13)} { transform: translateY(115%) rotate(4deg); animation-timing-function: ${rise}; }
  ${at(0.36)}, ${at(0.93)} { transform: none; animation-timing-function: ${leave}; }
  ${at(1.03)} { transform: translateY(-115%); animation-timing-function: step-start; }
  ${at(1.032)}, 100% { transform: translateY(115%) rotate(4deg); }
}
@keyframes ${name}-fill {
  0%, ${at(0.04)} { transform: translateX(-101%); animation-timing-function: linear; }
  ${at(1)} { transform: none; }
  ${at(1.14)} { transform: none; opacity: 1; }
  ${at(1.18)} { transform: none; opacity: 0; animation-timing-function: step-start; }
  ${at(1.182)}, 100% { transform: translateX(-101%); opacity: 0; }
}
.mxac-root .mxac-circle-slider[data-count="${count}"] { --mxac-circle-slider-show: calc(var(--mxac-circle-slider-turn) * ${count}); }
${[
  ["slide", "slide"],
  ["disc", "disc"],
  ["disc img", "view"],
  ["line > span", "line"],
  ["dots > span > span", "fill"],
]
  .map(
    ([part, animation]) =>
      `.mxac-root .mxac-circle-slider[data-count="${count}"] .mxac-circle-slider-${part} { animation-name: ${name}-${animation}; }`,
  )
  .join("\n")}
`;
}

const base = `
.mxac-root .mxac-circle-slider {
  /* Where the lens sits, its radius, its rim, and a circle that reaches the far corner. */
  --mxac-circle-slider-x: 83%;
  --mxac-circle-slider-y: 50%;
  --mxac-circle-slider-lens: min(8.5cqw, 21cqh);
  --mxac-circle-slider-rim: max(2px, calc(var(--mxac-circle-slider-lens) * 0.05));
  --mxac-circle-slider-full: 122%;
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #10151c;
  color: #fff;
  font: 500 clamp(11px, min(1.1cqw + 5.5px, 4.2cqh), 20px) / 1.45 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
}
.mxac-root .mxac-circle-slider[data-hold]:hover *,
.mxac-root .mxac-circle-slider[data-hold]:hover *::after { animation-play-state: paused; }
/* Scripts normally see to this; here it also holds without them. */
@media (prefers-reduced-motion: reduce) {
  .mxac-root:not([data-mxac-motion="always"]) .mxac-circle-slider * { animation-play-state: paused; }
}

.mxac-root .mxac-circle-slider-slide,
.mxac-root .mxac-circle-slider-disc {
  position: absolute;
  inset: 0;
}
.mxac-root .mxac-circle-slider-slide { background: var(--mxac-circle-slider-accent); }
.mxac-root :is(.mxac-circle-slider-slide, .mxac-circle-slider-disc, .mxac-circle-slider-disc img, .mxac-circle-slider-line > span, .mxac-circle-slider-dots > span > span) {
  animation-duration: var(--mxac-circle-slider-show);
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  animation-delay: calc(var(--mxac-circle-slider-turn) * (var(--mxac-circle-slider-late, 0) - var(--mxac-circle-slider-at)));
}
.mxac-root .mxac-circle-slider-disc img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  transform-origin: var(--mxac-circle-slider-x) var(--mxac-circle-slider-y);
}
.mxac-root .mxac-circle-slider-shade {
  position: absolute;
  z-index: 4;
  inset: 0;
  background:
    radial-gradient(74% 96% at 0% 100%, rgba(5, 15, 26, 0.8), rgba(5, 15, 26, 0.52) 50%, rgba(5, 15, 26, 0.18) 80%, transparent),
    linear-gradient(0deg, rgba(5, 15, 26, 0.38), transparent 46%);
  pointer-events: none;
}

.mxac-root .mxac-circle-slider-words {
  position: absolute;
  z-index: 5;
  bottom: calc(max(14px, 8cqh) + 2em);
  left: max(16px, 5.5cqw);
  width: 62cqw;
}
.mxac-root .mxac-circle-slider-line { overflow: hidden; }
.mxac-root .mxac-circle-slider-line > span { display: block; transform-origin: 0 100%; }
.mxac-root .mxac-circle-slider-title > span { --mxac-circle-slider-late: 0.022; }
.mxac-root .mxac-circle-slider-text > span { --mxac-circle-slider-late: 0.05; }
.mxac-root .mxac-circle-slider-count {
  color: var(--mxac-circle-slider-accent);
  font-size: max(11px, 0.86em);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.mxac-root .mxac-circle-slider-count > span { letter-spacing: 0.1em; }
.mxac-root .mxac-circle-slider-title {
  margin: 0 0 -0.03em -0.04em;
  font-family: "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
  /* One line as large as fits; a long title takes two smaller ones. */
  font-size: clamp(19px, min(12cqw, 28cqh, max(136cqw / var(--mxac-circle-slider-letters, 1), min(6.4cqw, 13cqh))), 170px);
  font-weight: 400;
  font-style: italic;
  line-height: 1.1;
  text-shadow: 0 0.02em 0.3em rgba(5, 15, 26, 0.3);
}
.mxac-root .mxac-circle-slider-title > span { padding: 0 0.14em 0.17em 0.03em; letter-spacing: -0.035em; }
.mxac-root :is(.mxac-circle-slider-title, .mxac-circle-slider-text) > span {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.mxac-root .mxac-circle-slider-text { max-width: 32em; color: rgba(255, 255, 255, 0.94); font-size: 1.06em; text-shadow: 0 1px 0.5em rgba(5, 15, 26, 0.5); }

.mxac-root .mxac-circle-slider-ring {
  position: absolute;
  z-index: 5;
  top: var(--mxac-circle-slider-y);
  left: var(--mxac-circle-slider-x);
  display: block;
  width: calc(var(--mxac-circle-slider-lens) * 2.44);
  height: calc(var(--mxac-circle-slider-lens) * 2.44);
  margin: calc(var(--mxac-circle-slider-lens) * -1.22) 0 0 calc(var(--mxac-circle-slider-lens) * -1.22);
  overflow: visible;
  animation: mxac-circle-slider-ring var(--mxac-circle-slider-turn) linear calc(var(--mxac-circle-slider-turn) * -0.56) infinite;
}
.mxac-root .mxac-circle-slider-ring circle { fill: none; stroke: rgba(255, 255, 255, 0.3); stroke-width: 1; }
.mxac-root .mxac-circle-slider-ring circle + circle {
  stroke: var(--mxac-circle-slider-accent);
  stroke-width: 2.4;
  stroke-dasharray: 1.01;
  transform: rotate(-90deg);
  transform-origin: 50% 50%;
  animation: mxac-circle-slider-charge var(--mxac-circle-slider-turn) linear calc(var(--mxac-circle-slider-turn) * -0.56) infinite;
}
/* A full ring lets go: it runs ahead of the opening circle and fades. */
@keyframes mxac-circle-slider-ring {
  0% { transform: none; opacity: 1; animation-timing-function: cubic-bezier(0.3, 0, 0.5, 1); }
  14% { transform: scale(2.3); opacity: 0; animation-timing-function: step-start; }
  14.2% { transform: scale(0.8); opacity: 0; }
  32% { transform: scale(0.8); opacity: 0; animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1); }
  46%, 100% { transform: none; opacity: 1; }
}
@keyframes mxac-circle-slider-charge {
  0%, 14% { stroke-dashoffset: 0; animation-timing-function: step-start; }
  14.2%, 38% { stroke-dashoffset: 1.01; }
  100% { stroke-dashoffset: 0; }
}

.mxac-root .mxac-circle-slider-dots {
  position: absolute;
  z-index: 5;
  bottom: max(14px, 8cqh);
  right: max(16px, 5.5cqw);
  left: max(16px, 5.5cqw);
  display: flex;
  gap: 0.7em;
  font-size: max(6px, 0.5em);
}
.mxac-root .mxac-circle-slider-dots > span {
  display: block;
  flex: 0 1 2.9em;
  height: max(3px, 0.5em);
  overflow: hidden;
  border-radius: 1em;
  background: rgba(255, 255, 255, 0.42);
}
.mxac-root .mxac-circle-slider-dots > span > span {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: var(--mxac-circle-slider-accent);
}

/* Upright boxes: the lens hangs over the top half, the words sit below it. */
@container (aspect-ratio < 1) {
  .mxac-root .mxac-circle-slider {
    --mxac-circle-slider-x: 72%;
    --mxac-circle-slider-y: 22%;
    --mxac-circle-slider-lens: min(17cqw, 12cqh);
    --mxac-circle-slider-full: 114%;
    font-size: clamp(12px, min(4.6cqw, 2.8cqh), 20px);
  }
  .mxac-root .mxac-circle-slider-shade { background: linear-gradient(0deg, rgba(8, 11, 16, 0.84), rgba(8, 11, 16, 0.4) 38%, transparent 64%); }
  .mxac-root .mxac-circle-slider-words { width: auto; right: 16px; }
  .mxac-root .mxac-circle-slider-title { font-size: clamp(22px, min(21cqw, 15cqh, max(190cqw / var(--mxac-circle-slider-letters, 1), min(11cqw, 7cqh))), 170px); }
  .mxac-root .mxac-circle-slider-text > span { -webkit-line-clamp: 4; }
}
@container (max-height: 200px) {
  .mxac-root .mxac-circle-slider-words { bottom: calc(max(12px, 8cqh) + 1.3em); }
}
`;

const cache = new Map<number, ComponentStyles>();

/** One stylesheet per picture count, so sliders of different lengths share a page. */
export function circleSliderStyles(count: number): ComponentStyles {
  let styles = cache.get(count);
  if (!styles) {
    styles = {
      id: `circle-slider-${count}`,
      css: count > 1 ? base + keyframes(count) : base,
    };
    cache.set(count, styles);
  }
  return styles;
}
