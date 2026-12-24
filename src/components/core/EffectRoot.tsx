"use client";

import { type CSSProperties, type ReactNode, useEffect, useImperativeHandle, useRef } from "react";
import { observeVisibility } from "./observe";
import { componentStyles } from "./styles";
import type { BaseProps } from "./types";
import { COMPONENT_ROOT_CLASS, cssSize, cx } from "./utils";

export interface EffectRootProps extends Omit<BaseProps, "paused" | "respectReducedMotion"> {
  /** Height used when the caller passes none. */
  defaultHeight: number;
  /** Announced to screen readers unless the caller passes aria-label or decorative. */
  label: string;
  /** Component-specific CSS variables, merged under the caller's style. */
  cssVars?: Record<string, string | number | undefined>;
  /** Set when reduced motion should be ignored, so the CSS fallback skips this root too. */
  motionAlways?: boolean;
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
    ? { role: "presentation", "aria-hidden": true }
    : { role: role ?? "img", "aria-label": ariaLabel ?? label };

  return (
    <div
      {...rest}
      {...a11y}
      ref={rootRef}
      className={cx(COMPONENT_ROOT_CLASS, className)}
      data-mxac-size={mode}
      data-mxac-motion={motionAlways ? "always" : undefined}
      style={{ ...sizeStyle, ...cssVars, ...style } as CSSProperties}
    >
      {/* React hoists this into <head> once per document, during SSR too. */}
      <style href="mxac-styles" precedence="mxac">
        {componentStyles}
      </style>
      {children}
    </div>
  );
}
