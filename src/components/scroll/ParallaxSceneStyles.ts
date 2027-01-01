import type { ComponentStyles } from "../core/EffectRoot";
import { STARS } from "./ParallaxSceneArt";

export const PREFIX = "mxac-parallax-scene";

/** `at` is the scroll position and `dusk` the evening, both 0-1; one write a frame moves it all. */
const AT = `var(--${PREFIX}-at)`;
const DUSK = `var(--${PREFIX}-dusk)`;
const DEPTH = `var(--${PREFIX}-depth)`;

/** How far the ground in front comes up, in cqh. */
const GROUND = 47;
/** At depth 0 every layer rises with the ground, as one flat picture would. */
const rise = (own: number) => `calc(${AT} * (${GROUND - own} * ${DEPTH} - ${GROUND}) * 1cqh)`;
/** Nearer layers climb faster and grow more, so the valley opens up. */
const climb = (name: string, own: number, zoom: number) => `
.mxac-root .${PREFIX}-${name} {
  transform: translate3d(0, ${rise(own)}, 0) scale(calc(1 + ${AT} * ${DEPTH} * ${zoom}));
}`;

export const styles: ComponentStyles = {
  id: "parallax-scene",
  css: `
/* Registered, so the many calculations below read a number instead of parsing text every frame. */
@property --${PREFIX}-at { syntax: "<number>"; inherits: true; initial-value: 0; }
@property --${PREFIX}-dusk { syntax: "<number>"; inherits: true; initial-value: 0; }
.mxac-root .${PREFIX} {
  position: absolute;
  inset: 0;
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  overflow: hidden auto;
  background: #120f2e;
  color: #fff;
  font: 400 clamp(11px, min(2.1cqw, 3.7cqh), 21px)/1.5 "Segoe UI", ui-sans-serif, system-ui, -apple-system, "Helvetica Neue", sans-serif;
  scrollbar-width: none;
}
.mxac-root .${PREFIX}::-webkit-scrollbar { display: none; }
.mxac-root .${PREFIX}[data-driven] { overflow: hidden; }
.mxac-root .${PREFIX}-track { height: 300%; }
.mxac-root .${PREFIX}[data-driven] .${PREFIX}-track { height: 100%; }
.mxac-root .${PREFIX}[data-driven] .${PREFIX}-stage { height: 100% !important; }
.mxac-root .${PREFIX}-stage {
  position: sticky;
  top: 0;
  height: calc(100% / 3);
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
}
.mxac-root .${PREFIX}:focus-visible .${PREFIX}-stage::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  box-shadow: inset 0 0 0 3px #2c6fff, inset 0 0 0 5px #fff;
}

.mxac-root .${PREFIX}-layer,
.mxac-root .${PREFIX}-layer > img,
.mxac-root .${PREFIX}-sky {
  position: absolute;
  inset: 0;
}
.mxac-root .${PREFIX}-layer,
.mxac-root .${PREFIX}-front,
.mxac-root .${PREFIX}-side { transform-origin: 50% 100%; will-change: transform; }
.mxac-root .${PREFIX} img {
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
  object-position: 50% 100%;
}
.mxac-root .${PREFIX} img:not([src]) { visibility: hidden; }
.mxac-root .${PREFIX} img.${PREFIX}-evening { opacity: ${DUSK}; }
/* On its own surface the evening only fades; otherwise every frame would draw both pictures again. */
.mxac-root .${PREFIX}-evening { will-change: opacity; }

.mxac-root .${PREFIX}-sky { background: linear-gradient(#3f97cf, #8ccbe2 34%, #dcefe4 58%, #fdf0cf 72%); }
.mxac-root .${PREFIX}-sky.${PREFIX}-evening {
  opacity: ${DUSK};
  background: linear-gradient(#171344, #3d2466 13%, #87386f 24%, #dd5f5c 33%, #ffa355 41%, #ffc77b 50%);
}
.mxac-root .${PREFIX}-stars {
  position: absolute;
  inset: 0 0 72%;
  opacity: calc((${DUSK} - 0.5) * 2);
  background: ${STARS};
  -webkit-mask: linear-gradient(#000 30%, transparent);
  mask: linear-gradient(#000 30%, transparent);
}
.mxac-root .${PREFIX}-sun {
  position: absolute;
  top: 32cqh;
  left: 71cqw;
  width: 15cqh;
  height: 15cqh;
  border-radius: 50%;
  background: #fffbe6;
  transform: translate3d(calc(-50% - ${AT} * 11cqw), ${rise(7)}, 0);
  will-change: transform;
}
.mxac-root .${PREFIX}-sun::before,
.mxac-root .${PREFIX}-sun::after {
  content: "";
  position: absolute;
  inset: -210%;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgb(255 250 220 / 0.85) 14%, rgb(255 244 200 / 0.28) 34%, transparent);
  opacity: calc(1 - ${DUSK} * 0.55);
}
.mxac-root .${PREFIX}-sun::after {
  inset: 0;
  opacity: ${DUSK};
  background: linear-gradient(#ffe49a, #ff9a5a);
}

.mxac-root .${PREFIX}-drift { position: absolute; inset: 0; transform: translate3d(0, ${rise(3)}, 0); }
.mxac-root .${PREFIX}-cloud {
  position: absolute;
  opacity: calc(0.92 - ${DUSK} * 0.62);
  animation: ${PREFIX}-drift 46s ease-in-out infinite alternate;
}
.mxac-root .${PREFIX}-cloud svg { display: block; width: 100%; height: auto; overflow: visible; fill: #fff; }
.mxac-root .${PREFIX}-birds {
  position: absolute;
  top: 38cqh;
  left: 31cqw;
  width: 11cqh;
  color: #2c5f76;
  opacity: calc(0.85 - ${DUSK} * 0.3);
  animation: ${PREFIX}-fly 38s linear -9s infinite;
}
.mxac-root .${PREFIX}-birds svg { display: block; width: 100%; height: auto; overflow: visible; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
.mxac-root .${PREFIX}-birds path { transform-box: fill-box; transform-origin: 50% 70%; animation: ${PREFIX}-flap 0.9s ease-in-out infinite alternate; }
.mxac-root .${PREFIX}-birds path:nth-child(2n) { animation-duration: 0.74s; animation-delay: -0.4s; }

.mxac-root .${PREFIX}-title {
  position: absolute;
  top: 24cqh;
  right: 0;
  left: 0;
  display: grid;
  justify-items: center;
  gap: 0.5em;
  text-align: center;
  transform: translate3d(0, calc(-50% + ${rise(-30)}), 0);
  will-change: transform;
}
.mxac-root .${PREFIX}-name {
  display: block;
  max-width: min(92cqw, calc(var(--${PREFIX}-length) * 0.72em));
  /* Keeps the line below clear of a g or y. */
  padding-bottom: 0.1em;
  font-size: min(calc(150cqw / var(--${PREFIX}-length)), calc(19cqh / var(--${PREFIX}-lines)), 150px);
  font-weight: 800;
  line-height: 0.95;
  letter-spacing: -0.035em;
  text-wrap: balance;
  text-shadow: 0 0.03em 0.28em rgb(20 62 96 / 0.34);
}
.mxac-root .${PREFIX}-tagline {
  display: block;
  max-width: 76cqw;
  font-size: max(11px, 1.02em);
  font-weight: 600;
  line-height: 1.3;
  text-shadow: 0 0 0.7em rgb(20 62 96 / 0.75), 0 1px 2px rgb(20 62 96 / 0.4);
}
${climb("far", 4, 0.04)}
${climb("mid", 10, 0.08)}
${climb("near", 23, 0.12)}
${climb("hills", 32, 0.18)}
${climb("forest", 41, 0.24)}
.mxac-root .${PREFIX}-front {
  position: absolute;
  top: 91cqh;
  right: 0;
  left: 0;
  height: 60cqh;
  transform: translate3d(0, calc(${AT} * -${GROUND}cqh), 0);
}
.mxac-root .${PREFIX}-grass {
  position: absolute;
  top: -2.5cqh;
  right: -4cqw;
  left: -4cqw;
  height: 13.4cqh;
  transform: scale(calc(1 + ${AT} * ${DEPTH} * 0.3));
  transform-origin: 50% 60%;
}
.mxac-root .${PREFIX}-grass img { position: absolute; inset: 0; object-position: 50% 0; }
.mxac-root .${PREFIX}-ground { position: absolute; inset: 9cqh 0 0; background: #0b2c2b; }
.mxac-root .${PREFIX}-ground.${PREFIX}-evening { opacity: ${DUSK}; background: linear-gradient(#0d0b24 14%, #17133d); }
.mxac-root .${PREFIX}-side {
  position: absolute;
  bottom: -5cqh;
  left: -7cqh;
  width: min(47cqh, 33cqw);
  height: 97cqh;
  transform: translate3d(calc(${AT} * ${DEPTH} * -72%), ${rise(6)}, 0) scale(calc(1 + ${AT} * ${DEPTH} * 0.34));
}
.mxac-root .${PREFIX}-side img { position: absolute; inset: 0; object-fit: contain; object-position: 0 100%; }
.mxac-root .${PREFIX}-side.${PREFIX}-right {
  right: -7cqh;
  left: auto;
  transform: translate3d(calc(${AT} * ${DEPTH} * 72%), ${rise(6)}, 0) scale(calc(1 + ${AT} * ${DEPTH} * 0.34));
}
.mxac-root .${PREFIX}-side.${PREFIX}-right img { object-position: 100% 100%; transform: scaleX(-1); object-position: 0 100%; }

.mxac-root .${PREFIX}-fly {
  position: absolute;
  width: 0.34em;
  height: 0.34em;
  border-radius: 50%;
  background: #ffe9a0;
  box-shadow: 0 0 0.8em 0.25em rgb(255 200 90 / 0.65);
  animation: ${PREFIX}-glow 3.4s ease-in-out infinite alternate;
}
.mxac-root .${PREFIX}-flies { position: absolute; inset: 38cqh 0 50cqh; opacity: calc((${DUSK} - 0.6) * 2.5); }

.mxac-root .${PREFIX}-words {
  position: absolute;
  top: 12cqh;
  right: 0;
  bottom: 12cqh;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.55em;
  padding: 0 7cqw;
  text-align: center;
}
.mxac-root .${PREFIX}-heading,
.mxac-root .${PREFIX}-text {
  display: block;
  text-wrap: balance;
  opacity: var(--${PREFIX}-seen);
  transform: translate3d(0, calc((1 - var(--${PREFIX}-seen)) * 1.6em), 0);
}
.mxac-root .${PREFIX}-heading {
  --${PREFIX}-seen: clamp(0, calc((${AT} - 0.56) * 4), 1);
  font-size: clamp(16px, min(6.4cqw, 9.5cqh), 64px);
  font-weight: 750;
  line-height: 1.06;
  letter-spacing: -0.025em;
  color: #ffd9a0;
}
.mxac-root .${PREFIX}-text {
  --${PREFIX}-seen: clamp(0, calc((${AT} - 0.66) * 4), 1);
  max-width: 36em;
  color: #cfc8e8;
}
.mxac-root .${PREFIX}-cue {
  position: absolute;
  bottom: 2.6cqh;
  left: 50%;
  width: max(15px, 1.15em);
  height: max(24px, 1.9em);
  margin-left: calc(max(15px, 1.15em) / -2);
  border: 1.5px solid rgb(255 255 255 / 0.75);
  border-radius: 2em;
  opacity: calc(1 - ${AT} * 9);
}
.mxac-root .${PREFIX}-cue::after {
  content: "";
  position: absolute;
  top: 20%;
  left: 50%;
  width: 2px;
  height: 24%;
  margin-left: -1px;
  border-radius: 2px;
  background: #fff;
  animation: ${PREFIX}-cue 1.9s cubic-bezier(0.5, 0, 0.2, 1) -0.5s infinite;
}
@container (aspect-ratio > 2.7) {
  .mxac-root .${PREFIX}-sun { top: 15cqh; }
  .mxac-root .${PREFIX}-title { top: 22cqh; }
}
/* The small line under the title is relatively long here and would end on the sun. */
@container (max-width: 480px) and (aspect-ratio >= 1) {
  .mxac-root .${PREFIX}-sun { top: 36cqh; left: 77cqw; }
}
@container (aspect-ratio < 1) {
  .mxac-root .${PREFIX}-side { left: -15cqw; width: 44cqw; height: 84cqh; }
  .mxac-root .${PREFIX}-side.${PREFIX}-right { right: -15cqw; }
  .mxac-root .${PREFIX}-sun { width: 17cqw; height: 17cqw; }
  .mxac-root .${PREFIX}-cloud { width: 32cqw !important; }
  .mxac-root .${PREFIX}-heading { font-size: clamp(16px, 9.4cqw, 64px); }
  .mxac-root .${PREFIX}-words { font-size: 1.2em; }
}
@keyframes ${PREFIX}-drift {
  from { transform: translate3d(-5cqw, 0, 0); }
  to { transform: translate3d(7cqw, 0, 0); }
}
@keyframes ${PREFIX}-fly {
  from { transform: translate3d(-45cqw, 5cqh, 0); }
  to { transform: translate3d(85cqw, -12cqh, 0); }
}
@keyframes ${PREFIX}-flap {
  from { transform: scaleY(1.1); }
  to { transform: scaleY(0.25); }
}
@keyframes ${PREFIX}-glow {
  from { opacity: 0.1; transform: translate3d(-0.9em, 0.5em, 0); }
  to { opacity: 1; transform: translate3d(0.9em, -0.9em, 0); }
}
@keyframes ${PREFIX}-cue {
  0% { transform: none; opacity: 0; }
  30% { opacity: 1; }
  80%, 100% { transform: translateY(160%); opacity: 0; }
}
`,
};
