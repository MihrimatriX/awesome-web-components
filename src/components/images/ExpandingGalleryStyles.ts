import type { ComponentStyles } from "../core/EffectRoot";

export const styles: ComponentStyles = {
  id: "expanding-gallery",
  css: `
.mxac-root .mxac-expanding-gallery {
  --mxac-expanding-gallery-pad: clamp(10px, 4.5cqmin, 36px);
  --mxac-expanding-gallery-gap: clamp(4px, 1.5cqmin, 12px);
  --mxac-expanding-gallery-round: clamp(6px, 2.6cqmin, 20px);
  /* The direction the slices are laid out in, and the one across it. */
  --mxac-expanding-gallery-main: calc(100cqw - 2 * var(--mxac-expanding-gallery-pad));
  --mxac-expanding-gallery-cross: calc(100cqh - 2 * var(--mxac-expanding-gallery-pad));
  --mxac-expanding-gallery-free: calc(
    var(--mxac-expanding-gallery-main) - (var(--mxac-expanding-gallery-n) - 1) * var(--mxac-expanding-gallery-gap)
  );
  --mxac-expanding-gallery-even: calc(var(--mxac-expanding-gallery-free) / var(--mxac-expanding-gallery-n));
  --mxac-expanding-gallery-open: max(
    var(--mxac-expanding-gallery-even),
    min(var(--mxac-expanding-gallery-main) * 0.56, var(--mxac-expanding-gallery-cross) * 1.55)
  );
  --mxac-expanding-gallery-slim: calc(
    (var(--mxac-expanding-gallery-free) - var(--mxac-expanding-gallery-open)) / max(1, var(--mxac-expanding-gallery-n) - 1)
  );
  --mxac-expanding-gallery-ease: cubic-bezier(0.28, 0.9, 0.2, 1);
  position: relative;
  height: 100%;
  overflow: clip;
  background: var(--mxac-expanding-gallery-backdrop);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: #fff;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.mxac-root .mxac-expanding-gallery-list {
  position: absolute;
  inset: var(--mxac-expanding-gallery-pad);
  margin: 0;
  padding: 0;
  list-style: none;
}

.mxac-root .mxac-expanding-gallery-item {
  margin: 0;
  padding: 0;
  list-style: none;
}

.mxac-root .mxac-expanding-gallery-item::marker {
  content: "";
}

/* The open picture lights the wall: a tiny blurred copy, scaled up. */
.mxac-root .mxac-expanding-gallery-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 14cqw;
  height: 14cqh;
  margin: -7cqh 0 0 -7cqw;
  overflow: hidden;
  border-radius: 50%;
  filter: blur(1.6cqmax);
  opacity: 0;
  transform: scale(8.5);
  transition: opacity 0.9s;
}

.mxac-root .mxac-expanding-gallery-item[data-open="true"] .mxac-expanding-gallery-glow {
  opacity: 0.4;
}

.mxac-root .mxac-expanding-gallery-glow img {
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
}

/*
 * Every slice always has the size of an open picture. Closed ones are cut to a strip, so
 * opening and closing repaints, but never lays anything out again.
 */
.mxac-root .mxac-expanding-gallery-slice {
  --mxac-expanding-gallery-size: calc(
    var(--mxac-expanding-gallery-on) * var(--mxac-expanding-gallery-open)
    + (1 - var(--mxac-expanding-gallery-on)) * (
      var(--mxac-expanding-gallery-any) * var(--mxac-expanding-gallery-slim)
      + (1 - var(--mxac-expanding-gallery-any)) * var(--mxac-expanding-gallery-even)
    )
  );
  --mxac-expanding-gallery-start: calc(
    var(--mxac-expanding-gallery-i) * (
      var(--mxac-expanding-gallery-any) * var(--mxac-expanding-gallery-slim)
      + (1 - var(--mxac-expanding-gallery-any)) * var(--mxac-expanding-gallery-even)
      + var(--mxac-expanding-gallery-gap)
    )
    + var(--mxac-expanding-gallery-after) * (var(--mxac-expanding-gallery-open) - var(--mxac-expanding-gallery-slim))
  );
  --mxac-expanding-gallery-cut: calc(var(--mxac-expanding-gallery-open) - var(--mxac-expanding-gallery-size));
  --mxac-expanding-gallery-a: calc((1 - var(--mxac-expanding-gallery-on)) * var(--mxac-expanding-gallery-before-edge));
  --mxac-expanding-gallery-b: calc((1 - var(--mxac-expanding-gallery-on)) * var(--mxac-expanding-gallery-after-edge));
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  display: block;
  width: var(--mxac-expanding-gallery-open);
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 0;
  outline: 0;
  appearance: none;
  background: #26292e;
  box-shadow: none;
  color: inherit;
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transform: translateX(var(--mxac-expanding-gallery-start));
  clip-path: inset(
    var(--mxac-expanding-gallery-a) var(--mxac-expanding-gallery-cut) var(--mxac-expanding-gallery-b) 0
    round var(--mxac-expanding-gallery-round)
  );
  transition:
    transform 0.85s var(--mxac-expanding-gallery-ease),
    clip-path 0.85s var(--mxac-expanding-gallery-ease);
}

.mxac-root .mxac-expanding-gallery-image {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
  filter: grayscale(1) brightness(0.82) contrast(1.08);
  /* A strip shows the middle of its picture, a little closer. */
  transform: translateX(calc(var(--mxac-expanding-gallery-cut) / -2)) scale(1.12);
  transition:
    transform 0.85s var(--mxac-expanding-gallery-ease),
    filter 0.7s;
}

.mxac-root .mxac-expanding-gallery-slice[aria-expanded="true"] .mxac-expanding-gallery-image,
.mxac-root .mxac-expanding-gallery-item[data-open="true"] .mxac-expanding-gallery-image {
  filter: none;
  transform: none;
}

.mxac-root .mxac-expanding-gallery-shade {
  position: absolute;
  /* A hair past the picture, whose bright edge would show as a line otherwise. */
  inset: -1px;
  background: linear-gradient(0deg, rgba(5, 8, 12, 0.82), rgba(5, 8, 12, 0.34) 34%, transparent 58%);
  opacity: 0.9;
}

/* Name on a closed slice, reading upwards. */
.mxac-root .mxac-expanding-gallery-name {
  position: absolute;
  bottom: calc(var(--mxac-expanding-gallery-after-edge) + 1.1em);
  left: calc(var(--mxac-expanding-gallery-size) / 2);
  display: block;
  max-height: 62%;
  overflow: hidden;
  font-size: clamp(11px, 3.6cqmin, 21px);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
  writing-mode: vertical-rl;
  transform: translateX(-50%) rotate(180deg);
  transition:
    opacity 0.35s 0.3s,
    left 0s;
}

.mxac-root .mxac-expanding-gallery-item[data-open="true"] .mxac-expanding-gallery-name {
  left: calc(var(--mxac-expanding-gallery-slim) / 2);
  opacity: 0;
  transition-duration: 0.16s, 0s;
  transition-delay: 0s;
}

.mxac-root .mxac-expanding-gallery-copy {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: block;
  padding: clamp(10px, 5cqmin, 34px);
}

.mxac-root .mxac-expanding-gallery-copy > * {
  display: block;
  opacity: 0;
  transform: translateY(1.4em);
  transition:
    opacity 0.2s,
    transform 0s 0.25s;
}

.mxac-root .mxac-expanding-gallery-item[data-open="true"] .mxac-expanding-gallery-copy > * {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.5s var(--mxac-expanding-gallery-late),
    transform 0.7s cubic-bezier(0.2, 0.9, 0.25, 1) var(--mxac-expanding-gallery-late);
}

.mxac-root .mxac-expanding-gallery-copy .mxac-expanding-gallery-count {
  --mxac-expanding-gallery-late: 0.18s;
  color: var(--mxac-expanding-gallery-accent);
  font-size: clamp(11px, 3.1cqmin, 17px);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
}

.mxac-root .mxac-expanding-gallery-copy .mxac-expanding-gallery-title {
  --mxac-expanding-gallery-late: 0.24s;
  padding-bottom: 0.12em;
  overflow: hidden;
  font-size: clamp(17px, 11cqmin, 58px);
  font-weight: 750;
  line-height: 1.12;
  letter-spacing: -0.028em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mxac-root .mxac-expanding-gallery-copy .mxac-expanding-gallery-text {
  --mxac-expanding-gallery-late: 0.31s;
  max-width: 34em;
  margin-top: 0.12em;
  font-size: clamp(11px, 3.7cqmin, 19px);
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.86);
}

/* Focus opens the slice, so the whole ring shows; it is inside because the slice is cut. */
.mxac-root .mxac-expanding-gallery-slice:focus-visible::after {
  content: "";
  position: absolute;
  inset: 0;
  border: max(3px, 0.8cqmin) solid var(--mxac-expanding-gallery-accent);
  border-radius: var(--mxac-expanding-gallery-round);
}

@container (max-height: 200px) {
  .mxac-root .mxac-expanding-gallery-copy .mxac-expanding-gallery-text {
    display: none;
  }
}

/* Tall boxes: the slices lie on top of each other and open downwards. */
@container (aspect-ratio < 0.95) {
  .mxac-root .mxac-expanding-gallery {
    --mxac-expanding-gallery-main: calc(100cqh - 2 * var(--mxac-expanding-gallery-pad));
    --mxac-expanding-gallery-cross: calc(100cqw - 2 * var(--mxac-expanding-gallery-pad));
    --mxac-expanding-gallery-open: max(
      var(--mxac-expanding-gallery-even),
      min(var(--mxac-expanding-gallery-main) * 0.5, var(--mxac-expanding-gallery-cross) * 1.2)
    );
  }

  .mxac-root .mxac-expanding-gallery-slice {
    width: 100%;
    height: var(--mxac-expanding-gallery-open);
    transform: translateY(var(--mxac-expanding-gallery-start));
    clip-path: inset(
      0 var(--mxac-expanding-gallery-b) var(--mxac-expanding-gallery-cut) var(--mxac-expanding-gallery-a)
      round var(--mxac-expanding-gallery-round)
    );
  }

  .mxac-root .mxac-expanding-gallery-image {
    transform: translateY(calc(var(--mxac-expanding-gallery-cut) / -2)) scale(1.06);
  }

  .mxac-root .mxac-expanding-gallery-name {
    top: calc(var(--mxac-expanding-gallery-size) / 2);
    bottom: auto;
    left: calc(var(--mxac-expanding-gallery-before-edge) + 1.1em);
    max-width: 60%;
    font-size: clamp(11px, 4.6cqmin, 21px);
    writing-mode: horizontal-tb;
    transform: translateY(-50%);
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.7);
  }

  .mxac-root .mxac-expanding-gallery-item[data-open="true"] .mxac-expanding-gallery-name {
    top: calc(var(--mxac-expanding-gallery-slim) / 2);
    left: calc(var(--mxac-expanding-gallery-before-edge) + 1.1em);
  }
}
`,
};
