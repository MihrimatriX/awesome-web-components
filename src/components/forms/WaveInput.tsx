"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { WaveInputField } from "./WaveInputField";
import { waveInputStyles } from "./WaveInputStyles";

export interface WaveInputFieldItem {
  /** Name of the input, different for every field. Also the key in `value`. */
  name: string;
  label: string;
  /** @default "text" */
  type?: "text" | "email" | "tel" | "url" | "search";
  required?: boolean;
  /** What the browser may fill in, such as `"email"`. @default "off" */
  autoComplete?: string;
  /** Faint sample in the empty, focused field. The automatic demo types it. */
  example?: string;
  /** Shown when someone leaves the field with a value the browser rejects. Falls back to the browser's own text. */
  invalidText?: string;
  /** An error of your own, for instance from the server. Shown as long as it is set. */
  error?: string;
}

export interface WaveInputProps extends Omit<BaseProps, "defaultValue"> {
  /** Line above the fields. Pass an empty string to leave it out. @default "Swim with us" */
  heading?: string;
  /** The fields, from top to bottom. */
  fields?: readonly WaveInputFieldItem[];
  /** The texts by field name when you control them. */
  value?: Readonly<Record<string, string>>;
  /** Texts the fields start with, by field name. */
  defaultValue?: Readonly<Record<string, string>>;
  /** Called on every change with all texts and the name of the field that changed. */
  onValueChange?: (value: Record<string, string>, name: string) => void;
  /** First and last colour of the focused label and its line. */
  colors?: readonly [string, string];
  /** Colour of an error. @default "#c8203c" */
  errorColor?: string;
  /** Text colour. @default "#0c3847" */
  color?: string;
  /** Backdrop colour. @default "#e2f2f4" */
  background?: string;
  /** Act out the fields being filled in until the visitor uses them. The inputs stay empty. @default false */
  autoPlay?: boolean;
}

const DEFAULT_FIELDS: readonly WaveInputFieldItem[] = [
  { name: "name", label: "Your name", autoComplete: "name", example: "Marina Voss" },
  {
    name: "email",
    label: "Email address",
    type: "email",
    autoComplete: "email",
    example: "marina@example.com",
    invalidText: "This address ends a little early",
  },
  { name: "beach", label: "Favourite beach", example: "Anywhere with waves" },
];

const DEFAULT_COLORS = ["#007f9c", "#d01f72"] as const;
const DEMO_BEAT_MS = 95;

interface DemoFrame {
  active: number;
  error: number;
  texts: readonly string[];
}

/** The whole demo as a list of beats: type each example, once stumble over a field that can be wrong, clear, repeat. */
function demoFrames(fields: readonly WaveInputFieldItem[]): { frames: DemoFrame[]; still: number } {
  const frames: DemoFrame[] = [];
  const texts = fields.map(() => "");
  const add = (beats: number, active = -1, error = -1) => {
    for (let beat = 0; beat < beats; beat++) frames.push({ active, error, texts: [...texts] });
  };
  let still = 0;
  add(1);
  fields.forEach((field, index) => {
    const example = field.example ?? "";
    const stumble = field.invalidText ? Math.ceil(example.length * 0.4) : 0;
    add(4, index);
    for (let count = 1; count <= example.length; count++) {
      texts[index] = example.slice(0, count);
      add(1, index, stumble && count > stumble && count < example.length ? index : -1);
      if (index === Math.min(1, fields.length - 1) && count <= 6) still = frames.length - 1;
      if (count === stumble) {
        add(4, index);
        add(17, -1, index);
        add(3, index, index);
      }
    }
    add(3, index);
  });
  add(24);
  texts.fill("");
  add(9);
  return { frames, still };
}

/** Text fields whose label rolls up letter by letter like a wave, above a line that swings like a plucked string. */
export function WaveInput({
  heading = "Swim with us",
  fields = DEFAULT_FIELDS,
  value,
  defaultValue,
  onValueChange,
  colors = DEFAULT_COLORS,
  errorColor = "#c8203c",
  color = "#0c3847",
  background = "#e2f2f4",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: WaveInputProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const stageRef = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<Readonly<Record<string, string>>>(defaultValue ?? {});
  const [used, setUsed] = useState(false);
  const [beat, setBeat] = useState(0);
  const [round, setRound] = useState(0);

  const texts = value ?? own;
  const demo = autoPlay && !used && fields.every((field) => !texts[field.name]);
  const script = useMemo(() => (demo ? demoFrames(fields) : null), [demo, fields]);
  useDemoTimer(stageRef, () => setBeat((current) => current + 1), {
    playing: demo && !stopped,
    everyMs: DEMO_BEAT_MS,
  });
  const frame = script?.frames[stopped ? script.still : beat % script.frames.length];

  // A reset of the form around it brings back the first texts and clears the errors.
  const reset = useLatest(() => {
    setUsed(true);
    setOwn(defaultValue ?? {});
    setRound((current) => current + 1);
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onReset = (event: Event) => {
      if (event.defaultPrevented || !(event.target as Element).contains(stageRef.current)) return;
      timer = setTimeout(() => reset.current());
    };
    document.addEventListener("reset", onReset);
    return () => {
      document.removeEventListener("reset", onReset);
      clearTimeout(timer);
    };
  }, [reset]);

  const change = (name: string, text: string) => {
    const next = { ...texts, [name]: text };
    setOwn(next);
    onValueChange?.(next, name);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Form fields with waving labels"
      defaultRole="group"
      styles={waveInputStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-wave-input-from": colors[0],
        "--mxac-wave-input-to": colors[1],
        "--mxac-wave-input-error": errorColor,
        "--mxac-wave-input-color": color,
        "--mxac-wave-input-bg": background,
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices that someone is here */}
      <div
        ref={stageRef}
        className="mxac-wave-input"
        onPointerDown={() => setUsed(true)}
        onFocus={() => setUsed(true)}
      >
        <div className="mxac-wave-input-sea" aria-hidden="true">
          {[0, 1].map((layer) => (
            <div key={layer} className="mxac-wave-input-swell">
              <svg viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 40C100 40 200 10 300 10S500 40 600 40 800 10 900 10 1100 40 1200 40V100H0Z" />
              </svg>
            </div>
          ))}
        </div>
        <div className="mxac-wave-input-form">
          {heading ? <div className="mxac-wave-input-heading">{heading}</div> : null}
          <div className="mxac-wave-input-fields">
            {fields.map((field, index) => (
              <WaveInputField
                key={`${round}-${field.name}`}
                field={field}
                text={texts[field.name] ?? ""}
                colors={colors}
                stopped={stopped}
                demo={
                  frame && {
                    text: frame.texts[index] ?? "",
                    active: frame.active === index,
                    error: frame.error === index,
                  }
                }
                onText={(text) => change(field.name, text)}
              />
            ))}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
