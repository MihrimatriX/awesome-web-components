import { STAGE, SURFACE } from "./TeaCupSteam";

export const teaCupStyles = {
  id: "tea-cup",
  css: `
.mxac-root .mxac-tea-cup {
  --mxac-tea-cup-size: min(${STAGE.width * 100}cqw, ${STAGE.height * 100}cqh);
  --mxac-tea-cup-bottom: calc((100cqh - var(--mxac-tea-cup-size) / ${STAGE.height}) * ${STAGE.lift} - var(--mxac-tea-cup-size) * ${STAGE.drop});
  --mxac-tea-cup-table: calc(var(--mxac-tea-cup-size) * 0.31 + var(--mxac-tea-cup-bottom));
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 46%, color-mix(in srgb, var(--mxac-tea-cup-wall), #ffcf94 20%) 0%, transparent 58%),
    linear-gradient(100deg,
      color-mix(in srgb, var(--mxac-tea-cup-wall), #ffbf7d 14%),
      var(--mxac-tea-cup-wall) 42%,
      color-mix(in srgb, var(--mxac-tea-cup-wall), #0c1018 52%));
}

/* Evening sun through a window, falling on the wall. */
.mxac-root .mxac-tea-cup-window {
  position: absolute;
  top: calc(100cqh - var(--mxac-tea-cup-table) - var(--mxac-tea-cup-size) * 0.66);
  left: calc(50% - var(--mxac-tea-cup-size) * 0.66);
  display: grid;
  grid-template: repeat(2, 1fr) / repeat(3, 1fr);
  gap: calc(var(--mxac-tea-cup-size) * 0.022);
  width: calc(var(--mxac-tea-cup-size) * 0.72);
  height: calc(var(--mxac-tea-cup-size) * 0.58);
  opacity: 0.5;
  filter: blur(calc(var(--mxac-tea-cup-size) * 0.007));
  transform: skew(-13deg, 7deg);
  animation: mxac-tea-cup-sun 9s ease-in-out infinite alternate;
}

.mxac-root .mxac-tea-cup-pane {
  display: block;
  background: linear-gradient(120deg, #ffbf78, #ff9450);
}

.mxac-root .mxac-tea-cup-pane:nth-child(3n) {
  opacity: 0.72;
}

.mxac-root .mxac-tea-cup-table {
  position: absolute;
  inset: auto 0 0;
  height: var(--mxac-tea-cup-table);
  background:
    linear-gradient(rgb(255 214 160 / 0.55), transparent 3%),
    radial-gradient(60% 120% at 38% 18%, rgb(255 190 120 / 0.55), transparent 70%),
    linear-gradient(#8a5433, #5d341f 62%, #472616);
}

/* Wood grain: long flat streaks. */
.mxac-root .mxac-tea-cup-table::after {
  content: "";
  position: absolute;
  inset: 4% 0 0;
  background:
    radial-gradient(38% 3% at 16% 22%, rgb(50 22 8 / 0.5), transparent),
    radial-gradient(46% 2% at 78% 34%, rgb(50 22 8 / 0.5), transparent),
    radial-gradient(30% 2.5% at 92% 62%, rgb(50 22 8 / 0.5), transparent),
    radial-gradient(34% 3% at 8% 58%, rgb(50 22 8 / 0.45), transparent),
    radial-gradient(60% 2% at 40% 92%, rgb(50 22 8 / 0.5), transparent);
}

.mxac-root .mxac-tea-cup-art {
  position: absolute;
  bottom: var(--mxac-tea-cup-bottom);
  left: calc(50% - var(--mxac-tea-cup-size) / 2);
  display: block;
  width: var(--mxac-tea-cup-size);
  height: var(--mxac-tea-cup-size);
}

.mxac-root .mxac-tea-cup-still,
.mxac-root .mxac-tea-cup-level svg,
.mxac-root .mxac-tea-cup-tag {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

/* The moving parts are boxes of their own, so the browser can move them without repainting. */
.mxac-root .mxac-tea-cup-mouth {
  position: absolute;
  top: ${(SURFACE.y - 6 - 16.4) / 4}%;
  left: ${(SURFACE.x - 77) / 4}%;
  width: ${154 / 4}%;
  height: ${32.8 / 4}%;
  overflow: hidden;
  border-radius: 50%;
}

/* The tea tips from side to side; slower and smaller than a slosh. */
.mxac-root .mxac-tea-cup-level {
  position: absolute;
  inset: 0;
  transform-origin: 50% 76%;
  will-change: transform;
  animation: mxac-tea-cup-level 3.4s ease-in-out infinite alternate;
}

.mxac-root .mxac-tea-cup-ripple {
  position: absolute;
  top: 40%;
  left: 7%;
  width: 86%;
  height: 74%;
  border: 1px solid #ffe3b8;
  border-radius: 50%;
  opacity: 0;
  animation: mxac-tea-cup-ripple 4.5s cubic-bezier(0.2, 0.6, 0.5, 1) infinite;
}

.mxac-root .mxac-tea-cup-ripple:nth-of-type(2) { animation-delay: -1.5s; }
.mxac-root .mxac-tea-cup-ripple:nth-of-type(3) { animation-delay: -3s; }

.mxac-root .mxac-tea-cup-level .mxac-tea-cup-glint {
  transform-origin: 30% 60%;
  will-change: transform;
  animation: mxac-tea-cup-glint 2.6s ease-in-out infinite alternate;
}

.mxac-root .mxac-tea-cup-tag {
  transform-origin: ${137 / 4}% ${221 / 4}%;
  will-change: transform;
  animation: mxac-tea-cup-tag 3.8s ease-in-out infinite alternate;
}

/* The steam lies over the whole picture, so its box must not paint a background. */
.mxac-root .mxac-tea-cup-steam {
  position: absolute;
  inset: 0;
}

.mxac-root .mxac-tea-cup-steam .mxac-tea-cup-surface {
  background: none;
}

@keyframes mxac-tea-cup-sun {
  from { opacity: 0.4; }
  to { opacity: 0.56; }
}

@keyframes mxac-tea-cup-level {
  from { transform: rotate(-1.5deg) scaleY(0.97); }
  to { transform: rotate(1.5deg) scaleY(1.04); }
}

@keyframes mxac-tea-cup-ripple {
  0% { opacity: 0; transform: scale(0.1); }
  25% { opacity: 0.55; }
  100% { opacity: 0; transform: scale(1); }
}

@keyframes mxac-tea-cup-glint {
  from { transform: translateX(-2%) skewX(-9deg) scaleY(0.9); }
  to { transform: translateX(2%) skewX(10deg) scaleY(1.1); }
}

@keyframes mxac-tea-cup-tag {
  from { transform: rotate(-3.5deg); }
  to { transform: rotate(4deg); }
}
`,
};
