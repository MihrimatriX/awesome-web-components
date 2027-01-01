import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "image-orbit",
  css: `
/* Registered lengths are worked out once on the stage; the moving pictures then inherit
   plain pixels, which makes their style update cheaper. */
@property --mxac-image-orbit-size { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --mxac-image-orbit-box { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --mxac-image-orbit-rx { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --mxac-image-orbit-ry { syntax: "<length>"; inherits: true; initial-value: 0px; }
.mxac-root .mxac-image-orbit {
  /* Width of the picture in front. */
  --mxac-image-orbit-size: calc(var(--mxac-image-orbit-share) * min(118cqh, 108cqw));
  /* Layout size of every picture, see ROOM in the component. */
  --mxac-image-orbit-box: calc(var(--mxac-image-orbit-size) * 1.28);
  --mxac-image-orbit-pad: calc(var(--mxac-image-orbit-size) * 0.16);
  /* What the box allows: pictures on the far side are smaller and need less room. */
  --mxac-image-orbit-free-x: calc(50cqw - var(--mxac-image-orbit-pad) - var(--mxac-image-orbit-size) * 0.46);
  --mxac-image-orbit-free-y: calc(50cqh - var(--mxac-image-orbit-pad) - var(--mxac-image-orbit-size) * (0.25 + 0.25 * var(--mxac-image-orbit-far)));
  --mxac-image-orbit-rx: min(var(--mxac-image-orbit-free-x), calc(var(--mxac-image-orbit-free-y) * var(--mxac-image-orbit-stretch)));
  --mxac-image-orbit-ry: min(var(--mxac-image-orbit-free-y), calc(var(--mxac-image-orbit-free-x) * var(--mxac-image-orbit-stretch)));
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--mxac-image-orbit-bg);
  color: var(--mxac-image-orbit-ink);
  font: 400 16px / 1.2 "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .mxac-image-orbit-lights > span {
  position: absolute;
  inset: 0;
  display: block;
  background:
    radial-gradient(46% 62% at 50% 44%, color-mix(in srgb, var(--mxac-image-orbit-light) 46%, transparent), transparent),
    linear-gradient(0deg, color-mix(in srgb, var(--mxac-image-orbit-light) 52%, transparent), transparent 62%);
  opacity: 0;
  transition: opacity 0.9s ease;
}
.mxac-root .mxac-image-orbit-lights > span[data-on] { opacity: 1; }

/* The centre sits a little high, because the front pictures are the large ones. */
.mxac-root :is(.mxac-image-orbit-line, .mxac-image-orbit-ring, .mxac-image-orbit-words) {
  position: absolute;
  top: calc(50% - var(--mxac-image-orbit-size) * (0.25 - 0.25 * var(--mxac-image-orbit-far)));
  left: 50%;
}
/* Its size is the two radii, which the loop reads from here. */
.mxac-root .mxac-image-orbit-ring {
  width: var(--mxac-image-orbit-rx);
  height: var(--mxac-image-orbit-ry);
}
.mxac-root .mxac-image-orbit-line {
  width: calc(var(--mxac-image-orbit-rx) * 2);
  height: calc(var(--mxac-image-orbit-ry) * 2);
  border: 1px solid color-mix(in srgb, var(--mxac-image-orbit-ink) 42%, transparent);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  -webkit-mask-image: linear-gradient(rgba(0, 0, 0, 0.3), #000);
  mask-image: linear-gradient(rgba(0, 0, 0, 0.3), #000);
}

.mxac-root .mxac-image-orbit-word {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: calc((var(--mxac-image-orbit-rx) - var(--mxac-image-orbit-size) * 0.5) * 2);
  text-align: center;
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.mxac-root .mxac-image-orbit-word > span {
  display: block;
  opacity: 0;
  transform: translateY(-0.35em);
  transition: opacity 0.22s ease, transform 0.3s ease;
}
.mxac-root .mxac-image-orbit-word > .mxac-image-orbit-text { display: -webkit-box; }
.mxac-root .mxac-image-orbit-word[data-on] > span {
  opacity: 1;
  transform: none;
  transition: opacity 0.5s ease 0.14s, transform 0.75s cubic-bezier(0.16, 1, 0.3, 1) 0.14s;
}
.mxac-root .mxac-image-orbit-word:not([data-on]) > span { transform: translateY(0.35em); }
.mxac-root .mxac-image-orbit-word[data-on] > .mxac-image-orbit-text { transition-delay: 0.24s; }
.mxac-root .mxac-image-orbit-count {
  margin-bottom: 0.5em;
  font: 600 clamp(10px, calc(var(--mxac-image-orbit-ry) * 0.085), 17px) / 1 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.12em;
}
.mxac-root .mxac-image-orbit-title {
  max-width: calc(var(--mxac-image-orbit-letters) * 0.62em);
  font-size: max(14px, min(
    calc((var(--mxac-image-orbit-rx) * 2 - var(--mxac-image-orbit-size) * 1.3) / (var(--mxac-image-orbit-letters) * 0.56)),
    calc(var(--mxac-image-orbit-ry) * (0.38 + 0.12 / var(--mxac-image-orbit-lines)) / var(--mxac-image-orbit-lines) * (0.7 + 0.3 * var(--mxac-image-orbit-lines))),
    132px
  ));
  letter-spacing: -0.03em;
  line-height: 1;
  text-wrap: balance;
}
.mxac-root .mxac-image-orbit-text {
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  max-width: 92%;
  margin-top: 0.7em;
  overflow: hidden;
  font-size: clamp(12px, min(calc(var(--mxac-image-orbit-ry) * 0.115), calc(var(--mxac-image-orbit-rx) * 0.17)), 24px);
  font-style: italic;
  line-height: 1.25;
  text-wrap: balance;
}

.mxac-root .mxac-image-orbit-item {
  -webkit-appearance: none;
  appearance: none;
  position: absolute;
  top: calc(var(--mxac-image-orbit-box) / -2);
  left: calc(var(--mxac-image-orbit-box) / -2);
  display: block;
  box-sizing: border-box;
  width: var(--mxac-image-orbit-box);
  height: var(--mxac-image-orbit-box);
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: calc(var(--mxac-image-orbit-box) * 0.035);
  border: 0;
  border-radius: 50%;
  outline: none;
  background: #fffdf8;
  box-shadow: 0 calc(var(--mxac-image-orbit-box) * 0.07) calc(var(--mxac-image-orbit-box) * 0.16) rgba(52, 32, 14, 0.3);
  cursor: pointer;
  touch-action: manipulation;
  will-change: transform;
}
.mxac-root .mxac-image-orbit-item::after {
  position: absolute;
  inset: calc(var(--mxac-image-orbit-box) * -0.045);
  border: max(1.5px, calc(var(--mxac-image-orbit-box) * 0.018)) solid var(--mxac-image-orbit-ink);
  border-radius: 50%;
  opacity: 0;
  content: "";
  transform: scale(0.9);
  transition: opacity 0.3s, transform 0.5s cubic-bezier(0.2, 1.5, 0.4, 1);
}
.mxac-root .mxac-image-orbit-active::after { opacity: 1; transform: none; }
.mxac-root .mxac-image-orbit-item:focus-visible::after { border-width: max(3px, calc(var(--mxac-image-orbit-box) * 0.035)); }
.mxac-root .mxac-image-orbit-item img {
  position: static;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  object-fit: cover;
  pointer-events: none;
  transition: opacity 0.35s;
}
.mxac-root .mxac-image-orbit[data-pointed] .mxac-image-orbit-item:not(.mxac-image-orbit-active) img { opacity: 0.45; }

@container (max-height: 230px) {
  .mxac-root .mxac-image-orbit-word > .mxac-image-orbit-text { display: none; }
  .mxac-root .mxac-image-orbit-title { font-size: max(12px, min(calc((var(--mxac-image-orbit-rx) * 2 - var(--mxac-image-orbit-size) * 1.3) / (var(--mxac-image-orbit-letters) * 0.56)), calc(var(--mxac-image-orbit-ry) * 0.72 / var(--mxac-image-orbit-lines)))); }
}
`,
};
