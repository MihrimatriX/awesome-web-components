"use client";

import { type CSSProperties, type ReactNode, useEffect, useImperativeHandle, useRef } from "react";
import { observeVisibility } from "./observe";
import { componentStyles } from "./styles";
import type { BaseProps } from "./types";
import { COMPONENT_ROOT_CLASS, cssSize, cx } from "./utils";

/** CSS owned by one component. Kept next to it, so unused components ship no styles. */
export interface ComponentStyles {
  /** Unique kebab-case name, used to add the stylesheet to the page only once. */
  id: string;
  css: string;
}

export interface EffectRootProps extends Omit<BaseProps, "paused" | "respectReducedMotion"> {
  /** Height used when the caller passes none. */
  defaultHeight: number;
  /** Announced to screen readers unless the caller passes aria-label or decorative. */
  label: string;
  /** Component-specific CSS variables, merged under the caller's style. */
  cssVars?: Record<string, string | number | undefined>;
  /** Set when reduced motion should be ignored, so the CSS fallback skips this root too. */
  motionAlways?: boolean;
  /** The component's own stylesheet, on top of the shared one. Define it at module level. */
  styles?: ComponentStyles;
  /**
   * Result of `useMotionPaused`. While true every CSS animation inside holds its frame.
   * Passing it (true or false) also shortens transitions for reduced-motion users.
   */
  stopped?: boolean;
  /**
   * `"group"` for components with buttons, links or inputs inside: an `"img"` hides its
   * children from assistive tech. A decorative group is inert as well. @default "img"
   */
  defaultRole?: "img" | "group";
  children?: ReactNode;
}

type SizeMode = "height" | "ratio" | "fill";

function sizeMode(fill?: boolean, aspectRatio?: number | string): SizeMode {
  if (fill) return "fill";
  if (aspectRatio !== undefined && aspectRatio !== "") return "ratio";
  return "height";
}

/**
 * The root `<div>` every component renders. It owns sizing (height, aspect ratio
 * or fill-parent), the accessible name, prop pass-through and the stylesheet, so
 * individual components only draw their content.
 */
export function EffectRoot({
  defaultHeight,
  label,
  cssVars,
  motionAlways,
  styles,
  stopped,
  defaultRole = "img",
  height,
  aspectRatio,
  fill,
  minHeight,
  decorative,
  className,
  style,
  children,
  role,
  ref,
  "aria-label": ariaLabel,
  ...rest
}: EffectRootProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

  // The stylesheet pauses CSS animations under this attribute. It is set directly on the
  // element so scrolling never re-renders React.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    return observeVisibility(root, (visible) => {
      root.toggleAttribute("data-mxac-offscreen", !visible);
    });
  }, []);

  const mode = sizeMode(fill, aspectRatio);
  const sizeStyle = {
    "--mxac-component-height": mode === "height" ? cssSize(height ?? defaultHeight) : undefined,
    "--mxac-min-height": cssSize(minHeight),
    aspectRatio: mode === "ratio" ? aspectRatio : undefined,
  };

  const a11y = decorative
    ? {
        role: "presentation",
        "aria-hidden": true,
        // Nothing focusable may stay reachable inside an aria-hidden box.
        inert: defaultRole === "group" ? true : undefined,
      }
    : { role: role ?? defaultRole, "aria-label": ariaLabel ?? label };

  return (
    <div
      {...rest}
      {...a11y}
      ref={rootRef}
      className={cx(COMPONENT_ROOT_CLASS, className)}
      data-mxac-size={mode}
      data-mxac-motion={motionAlways ? "always" : undefined}
      data-mxac-stopped={stopped}
      style={{ ...sizeStyle, ...cssVars, ...style } as CSSProperties}
    >
      {/* React hoists this into <head> once per document, during SSR too. */}
      <style href="mxac-styles" precedence="mxac">
        {componentStyles}
      </style>
      {styles ? (
        <style href={`mxac-${styles.id}`} precedence="mxac">
          {styles.css}
        </style>
      ) : null}
      {children}
    </div>
  );
}
