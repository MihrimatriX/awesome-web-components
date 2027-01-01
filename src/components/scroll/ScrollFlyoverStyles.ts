import { CLOUD_SHADOWS, CLOUDS } from "./ScrollFlyoverScene";

export const PREFIX = "mxac-scroll-flyover";

const cloudRules = CLOUDS.map(
  (uri, i) => `
.mxac-root .${PREFIX}-cloud[data-shape="${i}"] { background-image: url("${uri}"); }
.mxac-root .${PREFIX}-cloud[data-shape="${i}"][data-shadow] { background-image: url("${CLOUD_SHADOWS[i]}"); }`,
).join("");

export const styles = {
  id: "scroll-flyover",
  css: `
.mxac-root .${PREFIX} {
  position: absolute;
  inset: 0;
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  overflow: hidden auto;
  background: #0c5079;
  color: #fff;
  font: 400 clamp(11px, min(1.9cqw, 4.4cqh), 19px)/1.4 "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", sans-serif;
  scrollbar-width: none;
}
.mxac-root .${PREFIX}::-webkit-scrollbar { display: none; }
.mxac-root .${PREFIX}[data-driven] { overflow: hidden; }
.mxac-root .${PREFIX}-track { height: 420cqh; }
.mxac-root .${PREFIX}[data-driven] .${PREFIX}-track { height: 100cqh; }
.mxac-root .${PREFIX}-stage {
  position: sticky;
  top: 0;
  height: 100cqh;
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .${PREFIX}:focus-visible .${PREFIX}-stage::after {
  content: "";
  position: absolute;
  z-index: 9;
  inset: 0;
  box-shadow: inset 0 0 0 3px #fff, inset 0 0 0 5px #0b3a5c;
  pointer-events: none;
}

/* Everything outside is drawn for a flight straight up. Wide boxes turn the whole deck, so
   the plane crosses them from left to right instead. */
.mxac-root .${PREFIX}-deck {
  --${PREFIX}-along: 100cqh;
  --${PREFIX}-across: 100cqw;
  --${PREFIX}-map: max(100cqw, 46cqh);
  --${PREFIX}-travel: calc(var(--${PREFIX}-map) * 6 - var(--${PREFIX}-along));
  /* Height of the plane over the lower edge. */
  --${PREFIX}-ahead: 0.56;
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--${PREFIX}-across);
  height: var(--${PREFIX}-along);
  transform: translate(-50%, -50%);
}
@container (min-aspect-ratio: 1/1) {
  .mxac-root .${PREFIX}-deck {
    --${PREFIX}-along: 100cqw;
    --${PREFIX}-across: 100cqh;
    --${PREFIX}-map: max(100cqh, 46cqw);
    transform: translate(-50%, -50%) rotate(90deg);
  }
}
.mxac-root .${PREFIX}-layer {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: var(--${PREFIX}-map);
  height: calc(var(--${PREFIX}-map) * 6);
  margin-left: calc(var(--${PREFIX}-map) / -2);
  will-change: transform;
}
/* Land, sand and water in the right places until the detailed map has been drawn. */
.mxac-root .${PREFIX}-ground {
  background: linear-gradient(90deg, #6f9a4a 34%, #f3ddb0 37% 42%, #6ccbc1 43%, #1789a4 58%, #0c5079 76%);
}
.mxac-root .${PREFIX}-ground img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
}
.mxac-root .${PREFIX}-ground img:not([src]) { visibility: hidden; }

.mxac-root .${PREFIX}-cloud {
  position: absolute;
  bottom: calc(var(--${PREFIX}-travel) * var(--${PREFIX}-at) + var(--${PREFIX}-along) * var(--${PREFIX}-ahead));
  left: var(--${PREFIX}-x);
  width: var(--${PREFIX}-size);
  aspect-ratio: 7 / 5;
  background: center / 100% 100% no-repeat;
  transform: translate(-50%, 50%) rotate(var(--${PREFIX}-turn));
}
.mxac-root .${PREFIX}-drift {
  position: absolute;
  inset: 0;
  animation: ${PREFIX}-drift 26s ease-in-out -9s infinite alternate;
}
${cloudRules}

/* The flying layer: a zero-size point that carries the plane and its shadow. */
.mxac-root .${PREFIX}-point {
  position: absolute;
  bottom: calc(var(--${PREFIX}-along) * var(--${PREFIX}-ahead));
  left: 50%;
  width: 0;
  height: 0;
  --${PREFIX}-span: clamp(84px, 42cqmin, 260px);
  perspective: calc(var(--${PREFIX}-span) * 3);
  will-change: transform;
}
.mxac-root .${PREFIX}-craft {
  position: absolute;
  top: calc(var(--${PREFIX}-span) / -2);
  left: calc(var(--${PREFIX}-span) / -2);
  width: var(--${PREFIX}-span);
  height: var(--${PREFIX}-span);
  will-change: transform;
}
.mxac-root .${PREFIX}-craft svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.mxac-root .${PREFIX}-shadow { filter: blur(3px); }
.mxac-root .${PREFIX}-prop {
  position: absolute;
  top: 29%;
  left: 21.5%;
  width: 18%;
  height: 1.5%;
  border-radius: 50%;
  background: rgb(34 48 58 / 0.62);
  animation: ${PREFIX}-prop 0.16s linear infinite alternate;
}
.mxac-root .${PREFIX}-prop + .${PREFIX}-prop { left: 60.5%; animation-delay: -0.09s; }
.mxac-root .${PREFIX}-lamp {
  position: absolute;
  top: 50%;
  left: 2.6%;
  width: 2.6%;
  height: 2.6%;
  border-radius: 50%;
  background: #ff3b3b;
  animation: ${PREFIX}-lamp 1.5s linear infinite;
}
.mxac-root .${PREFIX}-lamp + .${PREFIX}-lamp { left: 94.8%; background: #35e38a; }

.mxac-root .${PREFIX}-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgb(3 26 44 / 0.86), rgb(3 26 44 / 0.5) 22%, transparent 46%);
}
.mxac-root .${PREFIX}-legs {
  position: absolute;
  right: 5.4em;
  bottom: max(1.3em, 6cqh);
  left: max(1.3em, 5cqw);
  display: grid;
  align-items: end;
}
.mxac-root .${PREFIX}-leg { grid-area: 1 / 1; max-width: 25em; will-change: transform, opacity; }
.mxac-root .${PREFIX}-leg span {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}
.mxac-root .${PREFIX}-leg .${PREFIX}-title {
  font-size: 2.3em;
  font-weight: 700;
  line-height: 1.08;
  padding-bottom: 0.16em;
  letter-spacing: -0.025em;
  text-wrap: balance;
}
.mxac-root .${PREFIX}-leg .${PREFIX}-text {
  margin-top: 0.15em;
  color: #dcebf2;
  text-wrap: pretty;
}
@container (min-aspect-ratio: 1/1) {
  .mxac-root .${PREFIX}-scrim {
    background: linear-gradient(to right, rgb(3 26 44 / 0.84), rgb(3 26 44 / 0.58) 22%, transparent 50%);
  }
  .mxac-root .${PREFIX}-deck { --${PREFIX}-ahead: 0.63; }
  .mxac-root .${PREFIX}-legs { top: 0; right: auto; bottom: 0; width: 34cqw; align-items: center; }
}
@container (max-width: 420px) and (min-aspect-ratio: 1/1) {
  .mxac-root .${PREFIX}-scrim {
    background: linear-gradient(to right, rgb(3 26 44 / 0.84), rgb(3 26 44 / 0.7) 34%, transparent 58%);
  }
  .mxac-root .${PREFIX}-leg .${PREFIX}-title { font-size: 1.7em; }
}
@container (max-height: 200px) {
  .mxac-root .${PREFIX}-leg .${PREFIX}-title { -webkit-line-clamp: 2; }
  .mxac-root .${PREFIX}-leg .${PREFIX}-text { -webkit-line-clamp: 3; }
}

.mxac-root .${PREFIX}-rail {
  position: absolute;
  top: max(1.1em, 7cqh);
  right: max(0.8em, 2.4cqw);
  bottom: max(1.1em, 7cqh);
  width: 4.4em;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1.3em;
}
.mxac-root .${PREFIX}-altitude {
  margin-right: -0.1em;
  padding: 0.15em 0.6em;
  border-radius: 1em;
  background: rgb(3 26 44 / 0.56);
  font-size: max(11px, 0.86em);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.mxac-root .${PREFIX}-gauge {
  position: relative;
  flex: 1;
  width: 24px;
  margin-right: 0.1em;
}
.mxac-root .${PREFIX}-gauge::before,
.mxac-root .${PREFIX}-fill {
  content: "";
  position: absolute;
  top: 0;
  left: 50%;
  width: 4px;
  height: 100%;
  margin-left: -2px;
  border-radius: 2px;
  background: rgb(255 255 255 / 0.42);
  box-shadow: 0 0 0 1px rgb(3 26 44 / 0.28);
}
.mxac-root .${PREFIX}-fill { background: var(--${PREFIX}-accent); box-shadow: none; transform-origin: 0 0; }
.mxac-root .${PREFIX}-stop {
  position: absolute;
  left: 50%;
  box-sizing: border-box;
  width: 24px;
  height: 24px;
  margin: -12px 0 0 -12px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  -webkit-appearance: none;
  appearance: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.mxac-root .${PREFIX}-stop::before {
  content: "";
  position: absolute;
  inset: 7px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgb(3 26 44 / 0.5);
  transition: transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2), box-shadow 0.2s;
}
.mxac-root .${PREFIX}-stop:is([aria-current], :hover)::before { transform: scale(1.3); }
.mxac-root .${PREFIX}-stop[aria-current]::before { box-shadow: 0 0 0 2.5px var(--${PREFIX}-accent); }
.mxac-root .${PREFIX}-stop:focus-visible { outline: 3px solid #fff; outline-offset: -1px; }

@keyframes ${PREFIX}-drift {
  from { transform: translate3d(-1.6%, 0, 0); }
  to { transform: translate3d(1.6%, 0.1%, 0); }
}
@keyframes ${PREFIX}-prop {
  from { transform: scaleX(1); }
  to { transform: scaleX(0.35); }
}
@keyframes ${PREFIX}-lamp {
  0%, 8% { opacity: 1; }
  14%, 94% { opacity: 0.15; }
}
`,
};
