"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import { Icon } from "../core/icons";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";
import {
  type Hsv,
  parseColor,
  shadesOf,
  textOn,
  toHex,
  toHsv,
  toRgb,
  wholeHue,
} from "./ColorPickerColor";
import { colorPickerStyles } from "./ColorPickerStyles";

export type ColorPickerFormat = "hex" | "rgb";

export interface ColorPickerLabels {
  hue: string;
  /** Name of the square for screen readers. */
  area: string;
  saturation: string;
  brightness: string;
  /** Name of the text field. */
  code: string;
  copy: string;
  copied: string;
  /** Goes before the contrast ratio of the text on the colour. */
  contrast: string;
  /** Goes before a swatch's colour in the name of its button. */
  swatch: string;
  /** Goes before the colour of a lighter or darker shade in the name of its button. */
  shade: string;
}

export interface ColorPickerProps extends Omit<BaseProps, "defaultValue"> {
  /** The chosen colour as `#rrggbb`, when you keep it yourself. Update it in `onValueChange`. */
  value?: string;
  /** Colour to start with when the component keeps it. @default "#2f6bff" */
  defaultValue?: string;
  /** Called with the new colour, always as `#rrggbb` in lower case. */
  onValueChange?: (value: string) => void;
  /** Hue handle on a ring around the square, or on a rail beside it. Low boxes always use the rail. @default "ring" */
  hue?: "ring" | "rail";
  /** Ready colours below the field, as `#rrggbb`. An empty list hides the row. */
  swatches?: readonly string[];
  /** Look of the panel. @default "light" */
  theme?: "light" | "dark";
  /** Wander through a few colours until someone uses the picker. @default false */
  autoPlay?: boolean;
  /** Any of the texts, to translate them. */
  labels?: Partial<ColorPickerLabels>;
}

const DEFAULT_COLOR = "#2f6bff";

const DEFAULT_SWATCHES = [
  "#ff5c5c",
  "#ff9f1c",
  "#ffd43b",
  "#2fbf71",
  "#12b5cb",
  "#2f6bff",
  "#d6498f",
  "#5b4636",
] as const;

const DEFAULT_LABELS: ColorPickerLabels = {
  hue: "Hue",
  area: "Saturation and brightness",
  saturation: "Saturation",
  brightness: "Brightness",
  code: "Colour code",
  copy: "Copy",
  copied: "Copied",
  contrast: "Text contrast",
  swatch: "Use",
  shade: "Shade",
};

const DEMO_COLORS = ["#ff7a59", "#f7c843", "#1fa37a", "#123a5c", "#e3568c", DEFAULT_COLOR];
const FORMATS = ["hex", "rgb"] as const satisfies readonly ColorPickerFormat[];
const COPIED_MS = 1500;

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** A colour picker that paints its whole box in the chosen colour, with a hue ring around the saturation square. */
export function ColorPicker({
  value,
  defaultValue = DEFAULT_COLOR,
  onValueChange,
  hue = "ring",
  swatches = DEFAULT_SWATCHES,
  theme = "light",
  autoPlay = false,
  labels,
  paused,
  respectReducedMotion,
  ...rest
}: ColorPickerProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const codeId = useId();
  const text = { ...DEFAULT_LABELS, ...labels };

  const [own, setOwn] = useState<Hsv>(() =>
    toHsv(parseColor(value ?? defaultValue) ?? parseColor(DEFAULT_COLOR)!),
  );
  // The handles keep more detail than a hex code holds, so the own state wins while both agree.
  const given = value === undefined ? undefined : parseColor(value);
  const color = given && toHex(given) !== toHex(toRgb(own)) ? toHsv(given, own) : own;
  const rgb = toRgb(color);
  const hex = toHex(rgb);
  const degrees = Math.round(wholeHue(color.h)) % 360;

  const [format, setFormat] = useState<ColorPickerFormat>("hex");
  const [draft, setDraft] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [used, setUsed] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef(0);
  const demoStep = useRef(0);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  useDemoTimer(
    stageRef,
    () => {
      const next = parseColor(DEMO_COLORS[demoStep.current % DEMO_COLORS.length])!;
      demoStep.current++;
      setOwn((current) => toHsv(next, current));
    },
    {
      playing: autoPlay && !used && !stopped && value === undefined,
      everyMs: 1900,
      firstMs: 2600,
    },
  );

  const change = (next: Hsv) => {
    setUsed(true);
    setCopied(false);
    setOwn(next);
    const nextHex = toHex(toRgb(next));
    if (nextHex !== hex) onValueChange?.(nextHex);
  };

  const pick = (code: string) => {
    const next = parseColor(code);
    if (!next) return;
    setDraft(undefined);
    change(toHsv(next, color));
  };

  const onHueDrag = (event: PointerEvent<HTMLDivElement>, start: boolean) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    // The stylesheet decides between ring and rail, the shape tells which one it is.
    if (box.height > box.width * 1.5) {
      change({ ...color, h: clamp((y / box.height + 0.5) * 359, 0, 359) });
      return true;
    }
    // The gap between the ring and the square is not part of the slider.
    if (start && Math.hypot(x, y) < box.width * 0.36) return false;
    const h = (Math.atan2(x, -y) * 180) / Math.PI;
    change({ ...color, h: h + Math.round((color.h - h) / 360) * 360 });
    return true;
  };

  const onAreaDrag = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    change({
      ...color,
      s: clamp((event.clientX - box.left) / box.width, 0, 1),
      v: clamp(1 - (event.clientY - box.top) / box.height, 0, 1),
    });
    return true;
  };

  const dragHandlers = (
    drag: (event: PointerEvent<HTMLDivElement>, start: boolean) => boolean,
  ) => ({
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || !event.isPrimary || !drag(event, true)) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) drag(event, false);
    },
    onLostPointerCapture: () => setDragging(false),
  });

  const onHueKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 1;
    const moves: Record<string, number> = {
      ArrowUp: color.h + step,
      ArrowRight: color.h + step,
      ArrowDown: color.h - step,
      ArrowLeft: color.h - step,
      PageUp: color.h + 30,
      PageDown: color.h - 30,
      Home: 0,
      End: 359,
    };
    const next = moves[event.key];
    if (next === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    change({ ...color, h: Math.round(next) });
  };

  const onAreaKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.01;
    const { s, v } = color;
    const moves: Record<string, [number, number]> = {
      ArrowRight: [s + step, v],
      ArrowLeft: [s - step, v],
      ArrowUp: [s, v + step],
      ArrowDown: [s, v - step],
      PageUp: [s, v + 0.1],
      PageDown: [s, v - 0.1],
      Home: [0, v],
      End: [1, v],
    };
    const next = moves[event.key];
    if (!next || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    change({ ...color, s: clamp(next[0], 0, 1), v: clamp(next[1], 0, 1) });
  };

  const code = format === "hex" ? hex.toUpperCase() : rgb.join(", ");

  const copy = async () => {
    setUsed(true);
    try {
      await navigator.clipboard.writeText(format === "hex" ? hex : `rgb(${rgb.join(", ")})`);
    } catch {
      // No permission or no HTTPS: the code is selected, ready for Ctrl+C.
      codeRef.current?.focus({ preventScroll: true });
      return;
    }
    setCopied(true);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  };

  const on = textOn(rgb);
  const shades = useMemo(() => shadesOf(parseColor(hex)!), [hex]);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Colour picker"
      defaultRole="group"
      styles={colorPickerStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-color-picker-color": hex,
        "--mxac-color-picker-on": on.color,
        "--mxac-color-picker-hue": color.h.toFixed(2),
        "--mxac-color-picker-rail": (wholeHue(color.h) / 360).toFixed(4),
        "--mxac-color-picker-s": color.s.toFixed(4),
        "--mxac-color-picker-v": color.v.toFixed(4),
      }}
    >
      <div
        ref={stageRef}
        className="mxac-color-picker"
        data-hue={hue === "rail" ? "rail" : "ring"}
        data-theme={theme === "dark" ? "dark" : "light"}
        data-on={on.color === "#ffffff" ? "light" : "dark"}
        data-dragging={dragging || undefined}
      >
        <div className="mxac-color-picker-preview">
          <span className="mxac-color-picker-contrast">
            {text.contrast} {on.contrast.toFixed(1)}:1
          </span>
          <span className="mxac-color-picker-hex" aria-hidden="true">
            {hex.toUpperCase()}
          </span>
          <span className="mxac-color-picker-rgb" aria-hidden="true">
            {rgb.map((channel, index) => (
              <span key={index}>
                <b>{"RGB"[index]}</b>
                {channel}
              </span>
            ))}
          </span>
          <button type="button" className="mxac-color-picker-copy" onClick={copy}>
            {copied ? (
              <Icon name="check" strokeWidth={2.4} />
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9" />
              </svg>
            )}
            <span>{copied ? text.copied : text.copy}</span>
          </button>
          <div className="mxac-color-picker-shades">
            {shades.map((shade, index) => (
              <button
                key={index}
                type="button"
                className="mxac-color-picker-shade"
                style={{ backgroundColor: shade }}
                aria-label={`${text.shade} ${shade}`}
                aria-current={index === 3 || undefined}
                onClick={() => pick(shade)}
              />
            ))}
          </div>
        </div>

        <div className="mxac-color-picker-card">
          <div className="mxac-color-picker-wheel">
            <div
              className="mxac-color-picker-hues"
              role="slider"
              tabIndex={0}
              aria-label={text.hue}
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={degrees}
              aria-valuetext={`${degrees}°`}
              onKeyDown={onHueKey}
              {...dragHandlers(onHueDrag)}
            >
              <span className="mxac-color-picker-arm">
                <span className="mxac-color-picker-knob" />
              </span>
            </div>
            <div
              className="mxac-color-picker-area"
              role="slider"
              tabIndex={0}
              aria-label={text.area}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(color.s * 100)}
              aria-valuetext={`${text.saturation} ${percent(color.s)}, ${text.brightness} ${percent(color.v)}`}
              onKeyDown={onAreaKey}
              {...dragHandlers(onAreaDrag)}
            >
              <span className="mxac-color-picker-thumb" />
            </div>
          </div>

          <div className="mxac-color-picker-field">
            {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own border and legend */}
            <div className="mxac-color-picker-formats" role="group" aria-labelledby={codeId}>
              {FORMATS.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="mxac-color-picker-format"
                  aria-pressed={format === name}
                  onClick={() => {
                    setUsed(true);
                    setDraft(undefined);
                    setFormat(name);
                  }}
                >
                  {name.toUpperCase()}
                </button>
              ))}
            </div>
            <input
              ref={codeRef}
              id={codeId}
              className="mxac-color-picker-input"
              type="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label={text.code}
              aria-invalid={(draft !== undefined && !parseColor(draft)) || undefined}
              value={draft ?? code}
              onFocus={(event) => {
                setUsed(true);
                event.currentTarget.select();
              }}
              onChange={(event) => {
                const typed = event.currentTarget.value;
                setDraft(typed);
                const next = parseColor(typed);
                if (next) change(toHsv(next, color));
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== "Escape") return;
                event.preventDefault();
                setDraft(undefined);
              }}
              onBlur={() => setDraft(undefined)}
            />
          </div>

          {swatches.length ? (
            <div className="mxac-color-picker-swatches">
              {swatches.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  className="mxac-color-picker-swatch"
                  style={{ backgroundColor: swatch }}
                  aria-label={`${text.swatch} ${swatch}`}
                  aria-pressed={swatch.toLowerCase() === hex}
                  onClick={() => pick(swatch)}
                />
              ))}
            </div>
          ) : null}
        </div>
        <span className="mxac-color-picker-sr" role="status">
          {copied ? text.copied : ""}
        </span>
      </div>
    </EffectRoot>
  );
}
