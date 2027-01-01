/*
 * The corner lines are dashes on a rect whose pathLength is 100: a centrally symmetric shape,
 * so 0 and 50 are always opposite corners, whatever the card's size is.
 */
export const styles = {
  id: "service-cards",
  css: `
.mxac-root .mxac-service-cards {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: auto;
  /* Only shows when there are more cards than fit. */
  scrollbar-width: thin;
  scrollbar-color: #ffffff30 transparent;
  display: flex;
  box-sizing: border-box;
  padding: 1em;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: clamp(11px, min(2cqw, 4.4cqh, 7cqw / var(--mxac-service-cards-count)), 20px);
  line-height: 1.5;
  color: #f3f4f8;
  background:
    radial-gradient(60% 70% at 18% 0%, color-mix(in srgb, var(--mxac-service-cards-a) 9%, transparent), transparent),
    radial-gradient(60% 70% at 82% 100%, color-mix(in srgb, var(--mxac-service-cards-b) 9%, transparent), transparent),
    #121317;
}

.mxac-root .mxac-service-cards-list {
  list-style: none;
  margin: auto;
  padding: 0;
  width: 100%;
  max-width: calc(var(--mxac-service-cards-count) * 17em);
  height: 100%;
  max-height: 19em;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(7.6em, 1fr);
  gap: clamp(8px, 1.2em, 28px);
}

.mxac-root .mxac-service-cards-card {
  position: relative;
  margin: 0;
  padding: 0;
  min-width: 0;
  min-height: 0;
  list-style: none;
  text-align: center;
  --mxac-service-cards-ease: cubic-bezier(.3, 1.25, .4, 1);
  --mxac-service-cards-time: .62s;
}
.mxac-root .mxac-service-cards-card::before { content: none; }
.mxac-root .mxac-service-cards-card::marker { content: ""; }

/* ---- the card's box: one SVG, so panel, border and corner lines open together ---- */
.mxac-root .mxac-service-cards-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.mxac-root .mxac-service-cards-frame rect {
  x: 0;
  y: 18%;
  width: 100%;
  height: 64%;
  rx: .9em;
  fill: none;
  transition:
    x var(--mxac-service-cards-time) var(--mxac-service-cards-ease),
    y var(--mxac-service-cards-time) var(--mxac-service-cards-ease),
    width var(--mxac-service-cards-time) var(--mxac-service-cards-ease),
    height var(--mxac-service-cards-time) var(--mxac-service-cards-ease),
    opacity .5s ease,
    stroke-dashoffset 1.1s cubic-bezier(.65, 0, .16, 1),
    stroke-dasharray 1.1s cubic-bezier(.65, 0, .16, 1);
}
.mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-frame rect {
  y: 0%;
  height: 100%;
}
.mxac-root .mxac-service-cards-frame .mxac-service-cards-panel {
  stroke: #ffffff17;
  stroke-width: 1px;
}
.mxac-root .mxac-service-cards-frame .mxac-service-cards-tint { opacity: 0; }
.mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-tint { opacity: 1; }

.mxac-root .mxac-service-cards-frame .mxac-service-cards-line {
  stroke: var(--mxac-service-cards-tone);
  stroke-width: 2px;
  stroke-linecap: round;
  stroke-dasharray: 9 91;
  stroke-dashoffset: calc(5.4 - var(--mxac-service-cards-at));
}
.mxac-root .mxac-service-cards-frame .mxac-service-cards-halo {
  stroke-width: 7px;
  filter: blur(5px);
  opacity: .28;
}
.mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-line {
  stroke-dasharray: 17 83;
  stroke-dashoffset: calc(9.4 - 50 - var(--mxac-service-cards-at));
}
.mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-halo { opacity: .75; }
.mxac-root .mxac-service-cards-a { --mxac-service-cards-tone: var(--mxac-service-cards-a); --mxac-service-cards-at: 0; }
.mxac-root .mxac-service-cards-b { --mxac-service-cards-tone: var(--mxac-service-cards-b); --mxac-service-cards-at: 50; }

/* ---- contents ----
   Closed, the head sits in the middle of the card. 50% of the whole content minus 50% of the
   head is exactly that distance for any text length, without measuring or animating layout. */
.mxac-root .mxac-service-cards-window {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  /* clip, not hidden: focusing the button of a closed card must not scroll anything. */
  overflow: clip;
}
.mxac-root .mxac-service-cards-content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .7em;
  padding: 0 1.1em;
  transform: translateY(50%);
  transition: transform var(--mxac-service-cards-time) var(--mxac-service-cards-ease);
}
.mxac-root .mxac-service-cards-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .75em;
  max-width: 100%;
  transform: translateY(-50%);
  transition: transform var(--mxac-service-cards-time) var(--mxac-service-cards-ease);
}
.mxac-root .mxac-service-cards-card[data-open="true"] :is(.mxac-service-cards-content, .mxac-service-cards-head) {
  transform: none;
}

.mxac-root .mxac-service-cards-tile {
  position: relative;
  display: grid;
  place-items: center;
  width: 3.9em;
  height: 3.9em;
  border-radius: .7em;
  color: #c9ccd8;
  background: linear-gradient(145deg, #2c2e37, #1b1c22);
  box-shadow: 0 .6em 1.4em -.5em #000c, inset 0 1px 0 #ffffff1c;
  transform: scale(1.14);
  transform-origin: 50% 100%;
  transition: transform var(--mxac-service-cards-time) var(--mxac-service-cards-ease), color .4s ease;
}
.mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-tile {
  transform: none;
  color: #fff;
}
.mxac-root .mxac-service-cards-icon { display: grid; font-size: 1.85em; }
.mxac-root .mxac-service-cards-orbit {
  position: absolute;
  inset: -.32em;
  width: calc(100% + .64em);
  height: calc(100% + .64em);
  overflow: visible;
}
.mxac-root .mxac-service-cards-orbit rect {
  fill: none;
  stroke: var(--mxac-service-cards-tone);
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-dasharray: 11 89;
  stroke-dashoffset: calc(8 - var(--mxac-service-cards-at));
  animation: mxac-service-cards-orbit 7s var(--mxac-service-cards-delay, 0s) infinite cubic-bezier(.75, 0, .2, 1);
}
/* Hold at a corner, run to the next one. */
@keyframes mxac-service-cards-orbit {
  0%, 12% { stroke-dashoffset: calc(8 - var(--mxac-service-cards-at)); }
  25%, 37% { stroke-dashoffset: calc(-17 - var(--mxac-service-cards-at)); }
  50%, 62% { stroke-dashoffset: calc(-42 - var(--mxac-service-cards-at)); }
  75%, 87% { stroke-dashoffset: calc(-67 - var(--mxac-service-cards-at)); }
  100% { stroke-dashoffset: calc(-92 - var(--mxac-service-cards-at)); }
}

.mxac-root .mxac-service-cards-title {
  margin: 0;
  padding: 0;
  font: inherit;
  font-size: 1.16em;
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: .01em;
  color: inherit;
  text-transform: none;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  max-width: 100%;
  overflow: hidden;
  overflow-wrap: anywhere;
  /* Room for descenders inside the clipped box. */
  padding-bottom: .12em;
  margin-bottom: -.12em;
}

.mxac-root .mxac-service-cards-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .8em;
  max-width: 100%;
}
.mxac-root .mxac-service-cards-text {
  margin: 0;
  padding: 0;
  font: inherit;
  font-size: max(11px, .84em);
  line-height: 1.45;
  letter-spacing: 0;
  color: #a9adbd;
  text-wrap: balance;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  overflow: hidden;
}
.mxac-root .mxac-service-cards-button {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: .45em;
  box-sizing: border-box;
  margin: 0;
  padding: .5em 1em;
  border: 1px solid color-mix(in srgb, var(--mxac-service-cards-b) 55%, transparent);
  border-radius: 99em;
  background: color-mix(in srgb, var(--mxac-service-cards-b) 12%, transparent);
  color: #f3f4f8;
  font: inherit;
  font-size: max(11px, .8em);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: .01em;
  text-decoration: none;
  text-transform: none;
  max-width: 100%;
  cursor: pointer;
  pointer-events: none;
}
.mxac-root .mxac-service-cards-action { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mxac-root .mxac-service-cards-button svg { flex: none; transition: transform .3s cubic-bezier(.3, 1.6, .5, 1); }
.mxac-root .mxac-service-cards-button:hover { background: color-mix(in srgb, var(--mxac-service-cards-b) 30%, transparent); }
.mxac-root .mxac-service-cards-button:hover svg { transform: translateX(.25em); }
.mxac-root .mxac-service-cards-button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-button { pointer-events: auto; }

.mxac-root .mxac-service-cards-reveal {
  max-width: 100%;
  opacity: 0;
  transform: translateY(.9em);
  transition: opacity .16s ease, transform .3s ease;
}
.mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-reveal {
  opacity: 1;
  transform: none;
  transition: opacity .4s ease, transform .55s cubic-bezier(.2, .9, .3, 1);
  transition-delay: calc(.14s + var(--mxac-service-cards-step) * .08s);
}

/* Narrow cards: every letter of the label counts. */
@container (max-width: 480px) and (min-aspect-ratio: 9/10) {
  .mxac-root .mxac-service-cards-content { padding: 0 .7em; }
  .mxac-root .mxac-service-cards-button svg { display: none; }
}
/* Low boxes: icon, title and button only. */
@container (max-height: 300px) {
  .mxac-root .mxac-service-cards-content { padding: 0 .7em; }
  .mxac-root .mxac-service-cards-list { max-height: 21.5em; }
}
@container (max-height: 225px) and (min-aspect-ratio: 9/10) {
  .mxac-root .mxac-service-cards-text { display: none; }
  .mxac-root .mxac-service-cards { padding: .8em; }
  .mxac-root .mxac-service-cards-tile { width: 3.3em; height: 3.3em; }
  .mxac-root .mxac-service-cards-title { font-size: 1.05em; -webkit-line-clamp: 1; }
  .mxac-root .mxac-service-cards-button { padding: .4em .8em; }
  .mxac-root .mxac-service-cards-button svg { display: none; }
}

/* Tall boxes: a column of cards that open sideways. */
@container (max-aspect-ratio: 9/10) {
  .mxac-root .mxac-service-cards { font-size: clamp(11px, min(4.5cqw, 2.7cqh), 20px); }
  .mxac-root .mxac-service-cards-list {
    grid-auto-flow: row;
    grid-auto-columns: auto;
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: minmax(8.6em, 1fr);
    max-width: 27em;
    max-height: calc(var(--mxac-service-cards-count) * 13.4em);
  }
  .mxac-root .mxac-service-cards-card { text-align: left; }
  .mxac-root .mxac-service-cards-frame rect { x: 20%; y: 0; width: 60%; height: 100%; }
  .mxac-root .mxac-service-cards-card[data-open="true"] .mxac-service-cards-frame rect { x: 0%; width: 100%; }
  .mxac-root .mxac-service-cards-content {
    flex-direction: row;
    gap: .9em;
    padding: 0 1em;
    transform: translateX(50%);
  }
  .mxac-root .mxac-service-cards-head { flex: 0 0 auto; transform: translateX(-50%); min-width: 6.6em; max-width: 46%; text-align: center; }
  /* The head starts 1em in, behind the padding. */
  .mxac-root .mxac-service-cards-card:not([data-open="true"]) .mxac-service-cards-head { margin: 0 1em 0 -1em; }
  .mxac-root .mxac-service-cards-body { flex: 1 1 0; align-items: flex-start; }
  .mxac-root .mxac-service-cards-text { text-wrap: pretty; }
}
`,
};
