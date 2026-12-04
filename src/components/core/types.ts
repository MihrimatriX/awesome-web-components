import type { CSSProperties, HTMLAttributes, Ref } from "react";

/** A number is read as pixels; a string is any CSS length (`"50vh"`, `"clamp(240px, 40vw, 420px)"`). */
export type CssSize = number | string;

/**
 * Render budget for canvas and WebGL effects.
 * - `"auto"`: picks from the box size (smaller boxes draw fewer particles at a lower pixel ratio).
 * - `"low"` / `"medium"` / `"high"`: fixed budgets, handy for low-end devices or hero sections.
 */
export type Quality = "auto" | "low" | "medium" | "high";

export interface SizeProps {
  /**
   * Height of the box. Ignored when `aspectRatio` or `fill` is set.
   * The width always follows the parent, so the component never overflows it.
   */
  height?: CssSize;
  /** Keep a width / height ratio instead of a fixed height, e.g. `16 / 9` or `"4 / 3"`. */
  aspectRatio?: number | string;
  /** Take the full height of the parent. The parent needs a height of its own. */
  fill?: boolean;
  /** Smallest height the box may shrink to. Defaults to 160px (0 when `fill` is set). */
  minHeight?: CssSize;
}

export interface MotionProps {
  /** Freeze the animation on its current frame. */
  paused?: boolean;
  /**
   * Follow the operating system's "reduce motion" setting by showing a still frame.
   * Set to `false` only when the motion is the point of the page and users opted in.
   * @default true
   */
  respectReducedMotion?: boolean;
}

export interface SpeedProps {
  /** Animation speed multiplier. `1` is normal, `0.5` half speed, `2` double. Changing it never restarts the animation. */
  speed?: number;
}

export interface InteractiveProps {
  /** React to pointer / touch input. */
  interactive?: boolean;
}

type NativeDivProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "style">;

/** Props every component in the library accepts. Unknown props (id, data-*, aria-*, event handlers) go to the root `<div>`. */
export interface BaseProps extends SizeProps, MotionProps, NativeDivProps {
  ref?: Ref<HTMLDivElement>;
  /** Extra class on the root element. Library styles stay scoped under `.mxac-root`. */
  className?: string;
  /** Inline styles and CSS variables for the root element. */
  style?: CSSProperties;
  /**
   * Mark the component as pure decoration (a page background, say): it is hidden from
   * screen readers instead of being announced as an image.
   */
  decorative?: boolean;
}

/** Props shared by the canvas effects. */
export interface CanvasEffectProps extends BaseProps, SpeedProps {
  /** Particle and pixel-ratio budget. @default "auto" */
  quality?: Quality;
}
