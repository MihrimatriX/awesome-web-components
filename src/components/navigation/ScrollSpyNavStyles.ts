import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "scroll-spy-nav",
  css: `
.mxac-root .mxac-scroll-spy-nav {
  --mxac-scroll-spy-nav-curve: 0.85em;
  --mxac-scroll-spy-nav-least: 5.6em;
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--mxac-scroll-spy-nav-bar);
  font: 500 clamp(11px, min(1.9cqw, 4.6cqh), 18px) / 1.4 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-scroll-spy-nav-bar {
  position: relative;
  z-index: 1;
  flex: none;
  display: flex;
  align-items: flex-end;
  gap: 1.5em;
  box-sizing: border-box;
  height: 3.5em;
  margin: 0;
  padding: 0 1.6em;
  border: 0;
  background: none;
  color: var(--mxac-scroll-spy-nav-bar-ink);
}
.mxac-root .mxac-scroll-spy-nav-logo {
  flex: none;
  align-self: center;
  max-width: 30%;
  overflow: hidden;
  font-size: 1.3em;
  font-weight: 750;
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* Scrolls sideways when there are more links than fit. The padding keeps the tab's corners visible. */
.mxac-root .mxac-scroll-spy-nav-links {
  flex: 1;
  box-sizing: border-box;
  height: calc(2.85em + 1px);
  max-width: calc(var(--mxac-scroll-spy-nav-count) * 7.4em + 2 * var(--mxac-scroll-spy-nav-curve));
  margin: 0 calc(var(--mxac-scroll-spy-nav-curve) * -1) -1px auto;
  padding: 0 var(--mxac-scroll-spy-nav-curve) 1px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}
.mxac-root .mxac-scroll-spy-nav-links::-webkit-scrollbar { display: none; }
.mxac-root .mxac-scroll-spy-nav-track {
  position: relative;
  display: flex;
  width: max(100%, var(--mxac-scroll-spy-nav-count) * var(--mxac-scroll-spy-nav-least));
  height: 100%;
}
.mxac-root .mxac-scroll-spy-nav-link {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  margin: 0;
  padding: 0 0.3em;
  border: 0;
  border-radius: 0.8em 0.8em 0 0;
  outline: none;
  background: none;
  color: color-mix(in srgb, var(--mxac-scroll-spy-nav-bar-ink) 74%, transparent);
  font: inherit;
  font-weight: 600;
  text-decoration: none;
  transition: color 0.3s ease;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-scroll-spy-nav-link > span {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mxac-root .mxac-scroll-spy-nav-link[aria-current] { color: var(--mxac-scroll-spy-nav-to-ink); }
@media (hover: hover) {
  .mxac-root .mxac-scroll-spy-nav-link:not([aria-current]):hover { color: var(--mxac-scroll-spy-nav-bar-ink); }
}
.mxac-root .mxac-scroll-spy-nav-link:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -0.35em;
  border-radius: 0.8em;
}
.mxac-root .mxac-scroll-spy-nav-tab {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: block;
  width: calc(100% / var(--mxac-scroll-spy-nav-count));
  transform: translateX(calc(var(--mxac-scroll-spy-nav-active) * 100%));
  transition: transform 0.55s cubic-bezier(0.3, 1.28, 0.4, 1);
  pointer-events: none;
}
.mxac-root .mxac-scroll-spy-nav-shape {
  position: absolute;
  inset: 0 0 -1px;
  display: block;
  overflow: hidden;
  border-radius: var(--mxac-scroll-spy-nav-curve) var(--mxac-scroll-spy-nav-curve) 0 0;
  background: var(--mxac-scroll-spy-nav-from);
}
/* The colour of the section below wells up into the tab with a round surface. */
.mxac-root .mxac-scroll-spy-nav-pour {
  position: absolute;
  right: -15%;
  bottom: 0;
  left: -15%;
  display: block;
  height: 160%;
  border-radius: 50% 50% 0 0 / 34% 34% 0 0;
  background: var(--mxac-scroll-spy-nav-to);
  animation: mxac-scroll-spy-nav-pour 0.5s cubic-bezier(0.25, 0.7, 0.3, 1) both;
}
@keyframes mxac-scroll-spy-nav-pour {
  from { transform: translateY(92%); }
}
/* A held animation would leave the old colour in the tab. */
.mxac-root[data-mxac-stopped="true"] .mxac-scroll-spy-nav-pour { animation: none; }
/* Inverted corners. They reach under the tab and below the bar so no seam shows. */
.mxac-root .mxac-scroll-spy-nav-tab::before,
.mxac-root .mxac-scroll-spy-nav-tab::after {
  content: "";
  position: absolute;
  right: calc(100% - 1px);
  bottom: -1px;
  width: calc(var(--mxac-scroll-spy-nav-curve) + 1px);
  height: var(--mxac-scroll-spy-nav-curve);
  background: radial-gradient(circle at 0 0, transparent calc(var(--mxac-scroll-spy-nav-curve) - 1px), var(--mxac-scroll-spy-nav-to) var(--mxac-scroll-spy-nav-curve));
}
.mxac-root .mxac-scroll-spy-nav-tab::after {
  right: auto;
  left: calc(100% - 1px);
  transform: scaleX(-1);
}

.mxac-root .mxac-scroll-spy-nav-page {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  outline: none;
  scrollbar-width: none;
}
.mxac-root .mxac-scroll-spy-nav-page::-webkit-scrollbar { display: none; }
.mxac-root .mxac-scroll-spy-nav:has(.mxac-scroll-spy-nav-page:focus-visible)::after {
  content: "";
  position: absolute;
  z-index: 2;
  inset: 3.5em 0 0;
  box-shadow: inset 0 0 0 2px #fff, inset 0 0 0 4px #15171c;
  pointer-events: none;
}
.mxac-root .mxac-scroll-spy-nav-section {
  position: relative;
  display: flex;
  box-sizing: border-box;
  min-height: 100%;
  margin: 0;
  padding: 1.4em 2.2em;
  border: 0;
  overflow: hidden;
  background: var(--mxac-scroll-spy-nav-color);
  color: var(--mxac-scroll-spy-nav-ink);
}
.mxac-root .mxac-scroll-spy-nav-content {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2em;
  max-width: 62em;
  margin: 0 auto;
}
.mxac-root .mxac-scroll-spy-nav-copy {
  flex: 0 1 30em;
  transform: translateY(calc(var(--mxac-scroll-spy-nav-offset, 0) * 3.5em));
}
.mxac-root .mxac-scroll-spy-nav-title {
  margin: 0;
  padding: 0;
  border: 0;
  color: inherit;
  font: 800 clamp(20px, min(6.6cqw, 15cqh), 68px) / 1.02 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  letter-spacing: -0.035em;
  text-transform: none;
  text-wrap: balance;
}
.mxac-root .mxac-scroll-spy-nav-text {
  max-width: 30em;
  margin: 0.9em 0 0;
  padding: 0;
  color: inherit;
  font: inherit;
  font-size: max(12px, 1.08em);
  text-wrap: pretty;
}
.mxac-root .mxac-scroll-spy-nav-art {
  flex: none;
  display: block;
  width: min(34cqw, 62cqh);
  height: min(34cqw, 62cqh);
  overflow: visible;
  transform: translateY(calc(var(--mxac-scroll-spy-nav-offset, 0) * -2.5em)) rotate(calc(var(--mxac-scroll-spy-nav-offset, 0) * 14deg));
}
.mxac-root .mxac-scroll-spy-nav-fold { stroke: var(--mxac-scroll-spy-nav-color); }

@container (max-width: 560px) {
  .mxac-root .mxac-scroll-spy-nav { --mxac-scroll-spy-nav-curve: 0.7em; --mxac-scroll-spy-nav-least: 4.6em; }
  .mxac-root .mxac-scroll-spy-nav-bar { gap: 0; padding: 0 0.9em; }
  .mxac-root .mxac-scroll-spy-nav-logo { display: none; }
  .mxac-root .mxac-scroll-spy-nav-links { max-width: none; margin-left: calc(var(--mxac-scroll-spy-nav-curve) * -1); }
  .mxac-root .mxac-scroll-spy-nav-link { padding: 0; }
  .mxac-root .mxac-scroll-spy-nav-section { padding: 1.2em 1.5em; }
}
/* Tall boxes have room for the logo on a line of its own, and for the drawing above the text. */
@container (max-width: 560px) and (min-height: 380px) {
  .mxac-root .mxac-scroll-spy-nav { font-size: clamp(11px, 3.4cqw, 16px); }
  .mxac-root .mxac-scroll-spy-nav-bar { flex-direction: column; align-items: stretch; height: 6em; }
  .mxac-root .mxac-scroll-spy-nav-links { flex: none; }
  .mxac-root .mxac-scroll-spy-nav-logo { display: block; flex: 1; align-self: flex-start; max-width: 100%; padding: 0.5em 0.3em 0; }
  .mxac-root .mxac-scroll-spy-nav:has(.mxac-scroll-spy-nav-page:focus-visible)::after { top: 6em; }
  .mxac-root .mxac-scroll-spy-nav-content { flex-direction: column-reverse; align-items: flex-start; justify-content: center; }
  .mxac-root .mxac-scroll-spy-nav-copy { flex: none; }
  .mxac-root .mxac-scroll-spy-nav-title { font-size: clamp(24px, 12cqw, 60px); }
  .mxac-root .mxac-scroll-spy-nav-art { align-self: center; width: min(62cqw, 42cqh); height: min(62cqw, 42cqh); }
}
@container (max-height: 200px) {
  .mxac-root .mxac-scroll-spy-nav-bar { height: 2.9em; }
  .mxac-root .mxac-scroll-spy-nav-links { height: calc(2.5em + 1px); }
  .mxac-root .mxac-scroll-spy-nav:has(.mxac-scroll-spy-nav-page:focus-visible)::after { top: 2.9em; }
  .mxac-root .mxac-scroll-spy-nav-section { padding-block: 0.6em; }
  .mxac-root .mxac-scroll-spy-nav-text { margin-top: 0.4em; }
}
`,
};
