"use client";

import {
  forwardRef,
  useInsertionEffect,
  type CSSProperties,
  type ReactNode,
} from "react";
import { COMPONENT_ROOT_CLASS } from "./classNames";
import { ensureComponentStyles } from "./styles";
import type { BaseProps } from "./types";
import { cssSize, cx } from "./utils";

export interface EffectRootProps
  extends Omit<BaseProps, "paused" | "respectReducedMotion"> {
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
  if (aspectRatio !== undefined && aspectRatio !== null && aspectRatio !== "")
    return "ratio";
  return "height";
}

/**
 * The root `<div>` every component renders. It owns sizing (height, aspect ratio
 * or fill-parent), the accessible name, prop pass-through and style injection,
 * so individual components only draw their content.
 */
export const EffectRoot = forwardRef<HTMLDivElement, EffectRootProps>(
  function EffectRoot(
    {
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
      "aria-label": ariaLabel,
      ...rest
    },
    ref,
  ) {
    // Inserted before layout effects run and never on the server, so importing a
    // component has no side effects and SSR output stays clean.
    useInsertionEffect(ensureComponentStyles, []);

    const mode = sizeMode(fill, aspectRatio);
    const sizeStyle: Record<string, string | number | undefined> = {
      "--mxac-component-height":
        mode === "height" ? cssSize(height ?? defaultHeight) : undefined,
      "--mxac-min-height": cssSize(minHeight),
      aspectRatio: mode === "ratio" ? aspectRatio : undefined,
    };

    return (
      <div
        {...rest}
        ref={ref}
        className={cx(COMPONENT_ROOT_CLASS, className)}
        data-mxac-size={mode}
        data-mxac-motion={motionAlways ? "always" : undefined}
        style={{ ...sizeStyle, ...cssVars, ...style } as CSSProperties}
        role={decorative ? "presentation" : (role ?? "img")}
        aria-label={decorative ? undefined : (ariaLabel ?? label)}
        aria-hidden={decorative ? true : rest["aria-hidden"]}
      >
        {children}
      </div>
    );
  },
);
