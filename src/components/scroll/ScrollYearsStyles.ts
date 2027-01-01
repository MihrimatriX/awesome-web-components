import type { ComponentStyles } from "../core/EffectRoot";

export const PREFIX = "mxac-scroll-years";

export const styles: ComponentStyles = {
  id: "scroll-years",
  css: `
.mxac-root .${PREFIX} {
  position: absolute;
  inset: 0;
  overflow: hidden auto;
  outline: 0;
  background: var(--${PREFIX}-page);
  color: var(--${PREFIX}-line);
  font: 400 clamp(11px, min(2.1cqw, 3.9cqh), 22px)/1.4 "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", sans-serif;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
}
.mxac-root .${PREFIX}::-webkit-scrollbar { display: none; }
.mxac-root .${PREFIX}-track {
  --${PREFIX}-step: clamp(80px, 24cqh, 170px);
  position: relative;
}
.mxac-root .${PREFIX}-snap {
  position: absolute;
  top: calc(var(--${PREFIX}-at) * var(--${PREFIX}-step));
  left: 0;
  width: 1px;
  height: 100cqh;
  scroll-snap-align: start;
}
.mxac-root .${PREFIX}-stage {
  position: sticky;
  top: 0;
  height: 100cqh;
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .${PREFIX}-drum {
  position: absolute;
  inset: 0;
  font-size: min(33cqh, calc(var(--${PREFIX}-wide) * 1cqw / var(--${PREFIX}-chars)));
  font-weight: 800;
  line-height: 1;
  perspective: 3.8em;
  perspective-origin: 50% 50%;
  -webkit-mask: linear-gradient(transparent, #000 20%, #000 80%, transparent);
  mask: linear-gradient(transparent, #000 20%, #000 80%, transparent);
}
.mxac-root .${PREFIX}[data-notes] .${PREFIX}-drum { right: 37cqw; }
.mxac-root .${PREFIX}-label {
  position: absolute;
  top: calc(50% - 0.5em);
  left: 50%;
  width: max-content;
  color: var(--${PREFIX}-page);
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  white-space: pre;
  outline: 0;
  cursor: pointer;
  translate: -50%;
  -webkit-text-stroke: max(2px, 0.022em) var(--${PREFIX}-line);
  paint-order: stroke fill;
}
.mxac-root .${PREFIX}-ink {
  position: absolute;
  inset: 0;
  color: var(--${PREFIX}-color);
  letter-spacing: -0.03em;
  -webkit-text-stroke: max(2px, 0.022em) var(--${PREFIX}-color);
}
.mxac-root .${PREFIX}-pointer {
  position: absolute;
  top: 50%;
  right: 37cqw;
  width: 4cqw;
  height: 2px;
  margin-top: -1px;
  background: var(--${PREFIX}-color);
}
.mxac-root .${PREFIX}-note {
  position: absolute;
  top: 50%;
  right: 8cqw;
  left: 65.5cqw;
}
.mxac-root .${PREFIX}-note > div { translate: 0 -0.95em; }
.mxac-root .${PREFIX}-title {
  display: block;
  color: var(--${PREFIX}-color);
  font-size: 1.45em;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.015em;
  text-wrap: balance;
}
.mxac-root .${PREFIX}-text {
  display: block;
  margin-top: 0.5em;
  color: color-mix(in oklab, var(--${PREFIX}-line) 45%, #fff);
  text-wrap: pretty;
}
.mxac-root .${PREFIX}-ruler {
  position: absolute;
  top: 50%;
  right: 0;
  width: 4.4cqw;
  height: 17cqh;
  color: var(--${PREFIX}-line);
}
.mxac-root .${PREFIX}-tick {
  position: absolute;
  right: 0;
  left: 0;
  height: 100%;
  background:
    linear-gradient(currentColor 0 0) 100% 0 / 62% 2px no-repeat,
    linear-gradient(transparent calc(100% - 1px), color-mix(in srgb, currentColor 60%, transparent) 0) 100% 1px / 30% 20% repeat-y;
}
.mxac-root .${PREFIX}-tick:last-child { height: 2px; background: linear-gradient(currentColor 0 0) 100% 0 / 62% 2px no-repeat; }
.mxac-root .${PREFIX}-hand {
  position: absolute;
  top: 50%;
  right: 0;
  width: 4.4cqw;
  height: 4px;
  margin-top: -1px;
  background: var(--${PREFIX}-color);
}
.mxac-root .${PREFIX}:focus-visible .${PREFIX}-stage::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 0 3px var(--${PREFIX}-color);
}
@container (height < 210px) {
  .mxac-root .${PREFIX}-pointer { display: none; }
  .mxac-root .${PREFIX}-note { left: 62cqw; right: 6.5cqw; }
  .mxac-root .${PREFIX}-note > div { translate: 0 -50%; }
  .mxac-root .${PREFIX}-title { font-size: 1.2em; }
}
/* Wide boxes: the drum moves in, or the line to the note would hang in the air. */
@container (aspect-ratio > 2.6) {
  .mxac-root .${PREFIX}[data-notes] .${PREFIX}-drum { left: 14cqw; right: 42cqw; }
  .mxac-root .${PREFIX}-pointer { right: 41cqw; }
  .mxac-root .${PREFIX}-note { left: 61.5cqw; }
}
@container (aspect-ratio < 1.05) {
  .mxac-root .${PREFIX}[data-notes] .${PREFIX}-drum { --${PREFIX}-wide: 140; right: 4cqw; bottom: 21cqh; }
  .mxac-root .${PREFIX}-pointer { display: none; }
  .mxac-root .${PREFIX}-note { top: auto; right: 9cqw; bottom: 12cqh; left: 9cqw; text-align: center; }
  .mxac-root .${PREFIX}-note > div { translate: 0 0; }
  .mxac-root .${PREFIX}[data-notes] .${PREFIX}-ruler,
  .mxac-root .${PREFIX}[data-notes] .${PREFIX}-hand { top: 39.5cqh; width: 6cqw; }
}
@container (aspect-ratio < 1.05) and (height < 260px) {
  .mxac-root .${PREFIX}-note { display: none; }
  .mxac-root .${PREFIX}[data-notes] .${PREFIX}-drum { bottom: 0; }
  .mxac-root .${PREFIX}[data-notes] .${PREFIX}-ruler,
  .mxac-root .${PREFIX}[data-notes] .${PREFIX}-hand { top: 50%; }
}
`,
};
