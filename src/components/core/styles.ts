export const componentStyles = `
.mxac-root {
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  contain: layout paint style;
  position: relative;
  height: var(--mxac-component-height, 360px);
  min-height: var(--mxac-min-height, 160px);
  /* Size container: children scale with cqw / cqh, so text and digits fit any box. */
  container-type: size;
  font-synthesis: none;
  isolation: isolate;
  letter-spacing: 0;
  line-height: normal;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

/* Set by EffectRoot while the component is scrolled away, paused or asked to hold still. */
.mxac-root:is([data-mxac-offscreen], [data-mxac-stopped="true"]) *,
.mxac-root:is([data-mxac-offscreen], [data-mxac-stopped="true"]) *::before,
.mxac-root:is([data-mxac-offscreen], [data-mxac-stopped="true"]) *::after {
  animation-play-state: paused !important;
}

.mxac-root[data-mxac-size="ratio"] {
  height: auto;
}

.mxac-root[data-mxac-size="fill"] {
  height: 100%;
  min-height: var(--mxac-min-height, 0px);
}

/* Not "inherit": Chrome then restyles every child of an animated element on every frame. */
.mxac-root *,
.mxac-root *::before,
.mxac-root *::after {
  box-sizing: border-box;
}

.mxac-root :where(div, span, canvas, svg) {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.mxac-root :where(div, span) {
  font: inherit;
  color: inherit;
  letter-spacing: 0;
  text-decoration: none;
  text-transform: none;
}

.mxac-root :where(div) {
  display: block;
}

.mxac-root :where(span) {
  position: static;
  display: inline;
}

.mxac-root .mxac-effect,
.mxac-root .mxac-three-host {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #111;
  isolation: isolate;
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

/* Sideways drags steer the effect; vertical swipes keep scrolling the page. */
.mxac-root .mxac-follows-pointer {
  touch-action: pan-y pinch-zoom;
}

.mxac-root .mxac-effect canvas,
.mxac-root .mxac-three-host canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  /* While a resize settles the last frame is scaled up, not squashed. */
  object-fit: cover;
  vertical-align: middle;
}

.mxac-root .mxac-racing-lines {
  background: #000;
}

.mxac-root .mxac-racing-lines.mxac-follows-pointer {
  cursor: crosshair;
}

.mxac-root .mxac-chill-lion {
  background: #ebe5e7;
}

.mxac-root .mxac-chill-lion.mxac-follows-pointer {
  cursor: grab;
}

.mxac-root .mxac-chill-instructions {
  position: absolute;
  z-index: 2;
  top: 50%;
  right: 0;
  left: 0;
  margin-top: min(18cqh, 15cqw);
  padding-inline: 0.5rem;
  color: #653f4c;
  font-family: "Open Sans", ui-sans-serif, system-ui, sans-serif;
  font-size: clamp(0.58rem, min(2.4cqw, 8cqh), 1.1rem);
  font-weight: 700;
  line-height: 1.35;
  text-align: center;
  text-transform: uppercase;
  text-wrap: balance;
  pointer-events: none;
}

.mxac-root .mxac-chill-light {
  display: block;
  color: #993f4c;
  font-size: 0.8em;
  font-weight: 700;
  text-transform: uppercase;
}

.mxac-root .mxac-rain-screen {
  background:
    radial-gradient(circle at 24% 18%, rgba(123, 163, 185, 0.28), transparent 28%),
    radial-gradient(circle at 78% 28%, rgba(195, 153, 105, 0.18), transparent 24%),
    linear-gradient(135deg, #111820 0%, #243240 45%, #0c1015 100%);
}

.mxac-root .mxac-rainbow-transfer {
  background: #222;
}

.mxac-root .mxac-chill-lion.mxac-follows-pointer:active {
  cursor: grabbing;
}

.mxac-root .mxac-random-words {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  background: hsl(var(--mxac-word-hue, 350), 100%, 50%);
}

.mxac-root .mxac-random-words svg {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  overflow: visible;
}

/* Animates the whole <svg>, which the compositor can scale without repainting the text.
   The negative delay starts on a visible word, so a paused one is never blank. */
.mxac-root .mxac-random-words-layer {
  animation: mxac-pop-out var(--mxac-word-duration, 2s) ease-in-out infinite;
  animation-delay: calc(var(--mxac-word-duration, 2s) * -0.26);
  animation-play-state: var(--mxac-word-play-state, running);
}

.mxac-root .mxac-random-words text {
  font-family: Bangers, Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif;
  font-size: min(calc(84cqw / var(--mxac-word-ems, 5)), 46cqh);
  font-style: italic;
  font-weight: 900;
  letter-spacing: 0.035em;
  text-transform: uppercase;
  fill: #fff;
  stroke: #222;
  stroke-width: 0.13em;
  stroke-linejoin: round;
  paint-order: stroke;
}

@keyframes mxac-pop-out {
  0% {
    opacity: 1;
    transform: scale3d(0, 0, 1);
  }

  25% {
    opacity: 1;
    transform: scale3d(1, 1, 1);
  }

  58% {
    opacity: 1;
    transform: scale3d(1, 1, 1);
  }

  100% {
    opacity: 0;
    transform: scale3d(1.45, 1.45, 1);
  }
}

.mxac-root .mxac-slide-clock {
  --mxac-slide-size: min(calc(84cqw / var(--mxac-slide-ems, 4.76)), 27cqh);
  display: grid;
  width: 100%;
  height: 100%;
  place-items: stretch center;
  overflow: hidden;
  background: #131415;
  color: rgba(224, 230, 235, 0.89);
  font-family:
    "Roboto Condensed", "Arial Narrow", ui-sans-serif, system-ui, sans-serif;
  font-weight: 300;
}

.mxac-root .mxac-slide-clock-inner {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  height: 100%;
  font-size: var(--mxac-slide-size);
  line-height: 1;
}

.mxac-root .mxac-slide-clock-part {
  display: flex;
  align-items: flex-start;
  height: 100%;
}

.mxac-root .mxac-slide-column {
  display: grid;
  width: 0.68em;
  text-align: center;
  /* Centre the active digit vertically, whatever the box height. */
  transform: translateY(calc(50cqh - var(--mxac-digit, 0) * 1em - 0.5em));
  transition: transform 300ms ease;
}

.mxac-root .mxac-slide-num {
  display: block;
  width: 100%;
  height: 1em;
  text-align: center;
  opacity: 0.025;
  transition: opacity 500ms ease;
}

.mxac-root .mxac-slide-num.visible {
  opacity: 1;
  text-shadow: 0.015em 0.015em 0 #336699;
}

.mxac-root .mxac-slide-num.close {
  opacity: 0.35;
}

.mxac-root .mxac-slide-num.far {
  opacity: 0.15;
}

.mxac-root .mxac-slide-num.distant {
  opacity: 0.1;
}

.mxac-root .mxac-slide-colon {
  display: inline-grid;
  width: 0.34em;
  height: 100%;
  align-items: flex-start;
  justify-items: center;
  transform: translateY(calc(50cqh - .52em));
  transition: transform 300ms ease;
}

.mxac-root .mxac-digital-clock {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(circle at 48% 42%, rgba(40, 116, 130, 0.58), transparent 42%),
    linear-gradient(135deg, #07101b 0%, #14202c 42%, #241836 100%);
  perspective: 1000px;
}

.mxac-root .mxac-digital-clock > .mxac-root {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.mxac-root .mxac-digital-network {
  position: absolute;
  inset: 0;
  height: 100%;
  min-height: 0;
  background: transparent;
}

.mxac-root .mxac-digital-time {
  /* Digit width: as wide as the box allows, but never taller than it. */
  --mxac-digit-w: min(calc(80cqw / var(--mxac-clock-digits, 7.38)), 26cqh);
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  transform:
    translateZ(20px)
    rotateX(calc(var(--mxac-mouse-y, 0) * 34deg))
    rotateY(calc(var(--mxac-mouse-x, 0) * 34deg));
  transform-style: preserve-3d;
  transition: transform 160ms ease-out;
}

.mxac-root .mxac-digital-slot {
  position: relative;
  display: flex;
  margin-right: calc(var(--mxac-digit-w) * 0.14);
}

.mxac-root .mxac-digital-slot.mxac-has-colon {
  margin-right: calc(var(--mxac-digit-w) * 0.48);
}

.mxac-root .mxac-digital-slot:last-child {
  margin-right: 0;
}

.mxac-root .mxac-seven-digit {
  position: relative;
  display: block;
  width: var(--mxac-digit-w);
  aspect-ratio: 0.52;
  transform-style: preserve-3d;
}

.mxac-root .mxac-seven-segment {
  position: absolute;
  border-radius: 999px;
  background: #fff;
  opacity: 0.12;
  box-shadow:
    0 0 calc(var(--mxac-digit-w) * 0.25) rgba(11, 253, 253, 0.55),
    inset 0 0 calc(var(--mxac-digit-w) * 0.055) #0bfdfd;
  transition:
    opacity 300ms ease,
    transform 600ms cubic-bezier(0.5, 0, 0.5, 1);
  transform: translateZ(calc(var(--mxac-digit-w) * -0.25));
}

.mxac-root .mxac-seven-segment.mxac-active {
  opacity: 1;
  transform: translateZ(calc(var(--mxac-digit-w) * 0.25));
}

.mxac-root .mxac-seven-segment:nth-child(1),
.mxac-root .mxac-seven-segment:nth-child(4),
.mxac-root .mxac-seven-segment:nth-child(7) {
  left: 16%;
  width: 68%;
  height: 7%;
}

.mxac-root .mxac-seven-segment:nth-child(1) {
  top: 3%;
}

.mxac-root .mxac-seven-segment:nth-child(4) {
  top: 47%;
}

.mxac-root .mxac-seven-segment:nth-child(7) {
  bottom: 3%;
}

.mxac-root .mxac-seven-segment:nth-child(2),
.mxac-root .mxac-seven-segment:nth-child(3),
.mxac-root .mxac-seven-segment:nth-child(5),
.mxac-root .mxac-seven-segment:nth-child(6) {
  width: 10%;
  height: 39%;
}

.mxac-root .mxac-seven-segment:nth-child(2),
.mxac-root .mxac-seven-segment:nth-child(3) {
  top: 8%;
}

.mxac-root .mxac-seven-segment:nth-child(5),
.mxac-root .mxac-seven-segment:nth-child(6) {
  bottom: 8%;
}

.mxac-root .mxac-seven-segment:nth-child(2),
.mxac-root .mxac-seven-segment:nth-child(5) {
  left: 4%;
}

.mxac-root .mxac-seven-segment:nth-child(3),
.mxac-root .mxac-seven-segment:nth-child(6) {
  right: 4%;
}

.mxac-root .mxac-digital-colon {
  position: absolute;
  top: 32%;
  left: calc(100% + var(--mxac-digit-w) * 0.16);
  width: calc(var(--mxac-digit-w) * 0.18);
  height: calc(var(--mxac-digit-w) * 0.18);
  border-radius: 999px;
  background: #fff;
  box-shadow:
    0 0 calc(var(--mxac-digit-w) * 0.25) #0bfdfd,
    inset 0 0 calc(var(--mxac-digit-w) * 0.07) #0bfdfd;
  animation: mxac-colon-pulse 1s alternate cubic-bezier(0.5, 0, 0.5, 1) infinite;
  animation-play-state: var(--mxac-colon-play-state, running);
}

.mxac-root .mxac-digital-colon::after {
  position: absolute;
  top: calc(var(--mxac-digit-w) * 0.82);
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: inherit;
  box-shadow: inherit;
  content: "";
}

@keyframes mxac-colon-pulse {
  to {
    opacity: 0.45;
  }
}

.mxac-root .mxac-campfire {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  background: radial-gradient(circle at 50% 52%, #550d39 0%, #270537 72%);
}

.mxac-root .mxac-campfire-stage {
  /* Everything below is a share of this side, so the fire looks the same at any size. */
  --mxac-fire-side: min(86cqw, 100cqh);
  position: relative;
  width: var(--mxac-fire-side);
  aspect-ratio: 1;
}

.mxac-root .mxac-campfire-core {
  position: absolute;
  inset: 0;
  transform: translateY(7%) scale(var(--mxac-campfire-core-scale, 0.76));
  transform-origin: center;
}

.mxac-root .mxac-campfire-core::before {
  position: absolute;
  inset: 8% 4% -4%;
  border-radius: 50%;
  background:
    radial-gradient(
      circle,
      rgba(255, 138, 34, 0.5),
      rgba(255, 104, 34, 0.24) 30%,
      rgba(255, 71, 33, 0.07) 52%,
      transparent 70%
    );
  content: "";
  transform: translateY(12%);
}

.mxac-root .mxac-logs,
.mxac-root .mxac-sticks,
.mxac-root .mxac-fire,
.mxac-root .mxac-sparks {
  position: absolute;
  inset: 0;
}

.mxac-root .mxac-log {
  position: absolute;
  bottom: 18%;
  left: 30%;
  width: 40%;
  height: 12%;
  overflow: hidden;
  border-radius: 999px;
  background: #781e20;
  box-shadow: 0 0 0 calc(var(--mxac-fire-side) * 0.003) rgba(0, 0, 0, 0.15);
}

.mxac-root .mxac-log::before {
  position: absolute;
  top: 50%;
  left: 16%;
  width: 4%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #b35050;
  box-shadow:
    0 0 0 calc(var(--mxac-fire-side) * 0.009) #781e20,
    0 0 0 calc(var(--mxac-fire-side) * 0.036) #b35050,
    0 0 0 calc(var(--mxac-fire-side) * 0.045) #781e20,
    0 0 0 calc(var(--mxac-fire-side) * 0.078) #b35050,
    0 0 0 calc(var(--mxac-fire-side) * 0.087) #781e20;
  content: "";
  transform: translate(-50%, -50%);
}

.mxac-root .mxac-log:nth-child(1) {
  transform: rotate(150deg) scaleX(0.75);
  z-index: 22;
}

.mxac-root .mxac-log:nth-child(2) {
  bottom: 21%;
  left: 35%;
  transform: rotate(110deg) scaleX(0.75);
  z-index: 12;
}

.mxac-root .mxac-log:nth-child(3) {
  bottom: 18%;
  left: 22%;
  transform: rotate(50deg) scaleX(0.75);
  z-index: 18;
}

.mxac-root .mxac-log:nth-child(4) {
  bottom: 23%;
  left: 28%;
  transform: rotate(20deg) scaleX(0.74);
  z-index: 14;
}

.mxac-root .mxac-log:nth-child(5) {
  bottom: 22%;
  left: 38%;
  transform: rotate(-32deg) scaleX(0.72);
  z-index: 13;
}

.mxac-root .mxac-log:nth-child(6) {
  bottom: 15%;
  left: 35%;
  transform: rotate(-12deg) scaleX(0.77);
  z-index: 24;
}

.mxac-root .mxac-log:nth-child(7) {
  bottom: 16%;
  left: 25%;
  transform: rotate(12deg) scaleX(0.75);
  z-index: 24;
}

.mxac-root .mxac-log-streak {
  position: absolute;
  height: 3%;
  border-radius: 999px;
  background: #b35050;
}

.mxac-root .mxac-log-streak:nth-child(1) {
  top: 16%;
  left: 18%;
  width: 38%;
}

.mxac-root .mxac-log-streak:nth-child(2) {
  top: 16%;
  left: 61%;
  width: 24%;
}

.mxac-root .mxac-log-streak:nth-child(3) {
  top: 34%;
  left: 16%;
  width: 58%;
}

.mxac-root .mxac-log-streak:nth-child(4) {
  top: 50%;
  left: 44%;
  width: 50%;
}

.mxac-root .mxac-log-streak:nth-child(5) {
  top: 68%;
  left: 28%;
  width: 42%;
}

.mxac-root .mxac-log-streak:nth-child(6) {
  top: 34%;
  left: 76%;
  width: 12%;
}

.mxac-root .mxac-log-streak:nth-child(7) {
  top: 49%;
  left: 15%;
  width: 18%;
}

.mxac-root .mxac-log-streak:nth-child(8) {
  top: 50%;
  left: 72%;
  width: 18%;
}

.mxac-root .mxac-log-streak:nth-child(9) {
  top: 68%;
  left: 74%;
  width: 16%;
}

.mxac-root .mxac-log-streak:nth-child(10) {
  top: 82%;
  left: 38%;
  width: 38%;
}

.mxac-root .mxac-stick {
  position: absolute;
  bottom: 26%;
  left: 46%;
  width: 4%;
  height: 28%;
  border-radius: 999px;
  background: #b35050;
  transform-origin: bottom center;
}

.mxac-root .mxac-stick:nth-child(1) {
  transform: rotate(22deg);
}

.mxac-root .mxac-stick:nth-child(2) {
  transform: rotate(-22deg);
}

.mxac-root .mxac-stick:nth-child(3) {
  left: 52%;
  transform: rotate(41deg);
}

.mxac-root .mxac-stick:nth-child(4) {
  left: 42%;
  transform: rotate(-43deg);
}

.mxac-root .mxac-fire {
  bottom: 24%;
  top: auto;
  height: 48%;
  transform-origin: bottom center;
}

.mxac-root .mxac-flame {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 13%;
  height: 42%;
  border-radius: 48% 52% 50% 50%;
  clip-path: polygon(50% 0, 88% 32%, 78% 78%, 50% 100%, 22% 78%, 12% 32%);
  transform: translateX(-50%) translateY(0) scaleX(1) scaleY(1);
  transform-origin: 50% 100%;
  animation: mxac-flame var(--mxac-campfire-flame-duration, 1.25s) ease-in-out infinite;
  animation-play-state: var(--mxac-campfire-play-state, running);
}

.mxac-root .mxac-fire-red .mxac-flame {
  background: #e83921;
}

.mxac-root .mxac-fire-orange .mxac-flame {
  background: #ff8b24;
}

.mxac-root .mxac-fire-yellow .mxac-flame {
  background: #ffd04d;
}

.mxac-root .mxac-fire-white .mxac-flame {
  background: #fff8d8;
}

.mxac-root .mxac-fire-red .mxac-flame:nth-child(1) {
  left: 36%;
  height: 58%;
  animation-delay: -0.2s;
}

.mxac-root .mxac-fire-red .mxac-flame:nth-child(2) {
  left: 46%;
  height: 72%;
  animation-delay: -0.9s;
}

.mxac-root .mxac-fire-red .mxac-flame:nth-child(3) {
  left: 57%;
  height: 63%;
  animation-delay: -0.55s;
}

.mxac-root .mxac-fire-red .mxac-flame:nth-child(4) {
  left: 64%;
  height: 42%;
}

.mxac-root .mxac-fire-red .mxac-flame:nth-child(n + 5) {
  opacity: 0.72;
}

.mxac-root .mxac-fire-orange {
  transform: scale(0.76);
}

.mxac-root .mxac-fire-yellow {
  transform: scale(0.52);
}

.mxac-root .mxac-fire-white {
  transform: scale(0.32);
}

.mxac-root .mxac-fire-orange .mxac-flame:nth-child(2),
.mxac-root .mxac-fire-yellow .mxac-flame:nth-child(2),
.mxac-root .mxac-fire-white .mxac-flame:nth-child(2) {
  left: 42%;
  height: 70%;
}

.mxac-root .mxac-fire-orange .mxac-flame:nth-child(3),
.mxac-root .mxac-fire-yellow .mxac-flame:nth-child(3),
.mxac-root .mxac-fire-white .mxac-flame:nth-child(3) {
  left: 58%;
  height: 62%;
  animation-delay: -0.45s;
}

.mxac-root .mxac-fire-orange .mxac-flame:nth-child(n + 4),
.mxac-root .mxac-fire-yellow .mxac-flame:nth-child(n + 4),
.mxac-root .mxac-fire-white .mxac-flame:nth-child(n + 4) {
  opacity: 0.72;
}

@keyframes mxac-flame {
  0%,
  100% {
    transform: translateX(-50%) translateY(0) scaleX(1) scaleY(1);
  }

  50% {
    transform: translateX(-50%) translateY(-8%) scaleX(0.88) scaleY(1.18);
  }
}

.mxac-root .mxac-spark {
  position: absolute;
  bottom: 48%;
  left: 50%;
  width: 2%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #ffd04d;
  opacity: 0;
  animation: mxac-spark var(--mxac-campfire-spark-duration, 2s) linear infinite;
  animation-play-state: var(--mxac-campfire-play-state, running);
}

.mxac-root .mxac-spark:nth-child(1) {
  animation-delay: -0.1s;
}

.mxac-root .mxac-spark:nth-child(2) {
  left: 45%;
  animation-delay: -0.4s;
}

.mxac-root .mxac-spark:nth-child(3) {
  left: 56%;
  animation-delay: -0.8s;
}

.mxac-root .mxac-spark:nth-child(4) {
  left: 42%;
  animation-delay: -1.1s;
}

.mxac-root .mxac-spark:nth-child(5) {
  left: 59%;
  animation-delay: -1.35s;
}

.mxac-root .mxac-spark:nth-child(6) {
  left: 49%;
  animation-delay: -1.65s;
}

.mxac-root .mxac-spark:nth-child(7) {
  left: 54%;
  animation-delay: -1.85s;
}

.mxac-root .mxac-spark:nth-child(8) {
  left: 39%;
  animation-delay: -2.05s;
}

@keyframes mxac-spark {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0);
  }

  20% {
    opacity: 1;
    transform: translate(calc(var(--mxac-fire-side) * 0.036), calc(var(--mxac-fire-side) * -0.1)) scale(1);
  }

  100% {
    opacity: 0;
    transform: translate(calc(var(--mxac-fire-side) * -0.072), calc(var(--mxac-fire-side) * -0.48)) scale(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mxac-root[data-mxac-stopped]:not([data-mxac-motion="always"]) *,
  .mxac-root[data-mxac-stopped]:not([data-mxac-motion="always"]) *::before,
  .mxac-root[data-mxac-stopped]:not([data-mxac-motion="always"]) *::after {
    transition-property: none !important;
  }

  .mxac-root:not([data-mxac-motion="always"]) :is(.mxac-random-words-layer, .mxac-digital-colon, .mxac-flame, .mxac-spark) {
    animation: none !important;
  }

  .mxac-root:not([data-mxac-motion="always"]) :is(.mxac-slide-column, .mxac-slide-num, .mxac-digital-time, .mxac-seven-segment) {
    transition-property: none !important;
  }
}
`;
