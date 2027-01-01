"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  memo,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useLatest, useMotionPaused } from "../core/hooks";
import type { BaseProps, SpeedProps } from "../core/types";
import { readableOn, toNumber } from "../core/utils";
import {
  type DemoStep,
  demoSteps,
  type KeyboardLayout,
  type Keycap,
  keyboardModel,
} from "./TypingKeyboardLayouts";
import { typingKeyboardStyles } from "./TypingKeyboardStyles";
import {
  accuracyOf,
  begin,
  fillIn,
  isUntouched,
  runsOf,
  type Typing,
  wpmOf,
} from "./TypingKeyboardTyping";

export interface TypingKeyboardLabels {
  /** Unit of the typing speed. */
  wpm: string;
  accuracy: string;
  /** Invitation shown while the keyboard types by itself. */
  hint: string;
  /** Shown when a sentence is finished. */
  next: string;
}

export interface TypingKeyboardResult {
  text: string;
  /** Right key presses out of all, 0 to 100. */
  accuracy: number;
  /** Words (of five characters) per minute. */
  wpm: number;
}

export interface TypingKeyboardProps extends BaseProps, SpeedProps {
  /** Sentence to type, or several to go through. Defaults to three that suit the layout. */
  text?: string | readonly string[];
  /** Key arrangement: US English or Turkish Q. @default "en" */
  layout?: KeyboardLayout;
  /** Colour of a pressed key, its glow and the Enter key. @default "#ff7a3d" */
  accent?: string;
  /** Colour of the letter keys. The other keys are tinted with the background. @default "#fbf4e6" */
  keyColor?: string;
  /** Colour of the desk. @default "#1f6f78" */
  background?: string;
  /** Type by itself until someone starts typing. @default true */
  autoPlay?: boolean;
  /** Your own texts, for example in another language. */
  labels?: Partial<TypingKeyboardLabels>;
  /** Called when the visitor finishes a sentence. */
  onComplete?: (result: TypingKeyboardResult) => void;
}

const DEFAULT_TEXTS: Record<KeyboardLayout, readonly string[]> = {
  en: [
    "Good ideas start with a single key.",
    "Type slowly, then surprise yourself.",
    "Every quiet click builds a loud story.",
  ],
  tr: [
    "Pijamalı hasta yağız şoföre çabucak güvendi.",
    "İyi fikirler tek bir tuşla başlar.",
    "Önce yavaş yaz, sonra kendine şaşır.",
  ],
};

const DEFAULT_LABELS: TypingKeyboardLabels = {
  wpm: "WPM",
  accuracy: "accuracy",
  hint: "Press any key to try it",
  next: "Press Enter for the next one",
};

const BEAT_MS = 30;
const TAP_MS = 95;

interface KeyProps {
  keycap: Keycap;
  held: boolean;
  next: boolean;
  /** Keep the key on the phone-sized keyboard: the sentence needs it. */
  needed: boolean;
}

/** Memoised: a key press re-renders the one or two keys whose state it changes. */
const Key = memo(function Key({ keycap, held, next, needed }: KeyProps) {
  const { code, chars, label, name, width, wideOnly, smallOnly } = keycap;
  const [plain, shifted] = chars ?? ["", ""];
  const letter = plain.toLowerCase() !== plain.toUpperCase();
  const tone = code === "Enter" ? "accent" : label && code !== "Space" ? "second" : undefined;
  return (
    <button
      type="button"
      className="mxac-typing-keyboard-key"
      // One Tab stop for the whole keyboard: the line above, where real keys are read.
      tabIndex={-1}
      aria-label={name ?? (plain || label)}
      data-code={code}
      data-tone={tone}
      data-word={label && label.length > 1 ? true : undefined}
      data-wide={(wideOnly && !needed) || undefined}
      data-small={smallOnly}
      data-held={held || undefined}
      data-next={next || undefined}
      style={{ "--mxac-typing-keyboard-width": width } as CSSProperties}
    >
      <span className="mxac-typing-keyboard-top">
        {chars && !letter && code !== "Space" ? (
          <span className="mxac-typing-keyboard-legend" data-second>
            {shifted}
          </span>
        ) : null}
        <span className="mxac-typing-keyboard-legend">{label ?? (letter ? shifted : plain)}</span>
      </span>
    </button>
  );
});

/** A chunky keyboard that types a sentence by itself, keys dipping and lighting up, until the visitor takes over. */
export function TypingKeyboard({
  text,
  layout = "en",
  accent = "#ff7a3d",
  keyColor = "#fbf4e6",
  background = "#1f6f78",
  autoPlay = true,
  speed = 1,
  labels,
  onComplete,
  paused,
  respectReducedMotion,
  ...rest
}: TypingKeyboardProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const model = keyboardModel(layout === "tr" ? "tr" : "en");
  const names = { ...DEFAULT_LABELS, ...labels };

  const given = (typeof text === "string" ? [text] : (text ?? [])).filter((line) => line.trim());
  const sentences = given.length > 0 ? given : DEFAULT_TEXTS[layout === "tr" ? "tr" : "en"];
  const session = `${layout}\n${sentences.join("\n")}`;

  const start = (index: number) =>
    begin(session, index, fillIn([], Array.from(sentences[index % sentences.length]!), model));
  const [stored, setTyping] = useState(() => start(0));
  let typing = stored;
  if (typing.session !== session) {
    typing = start(0);
    setTyping(typing);
  }
  const typingRef = useLatest(typing);
  /** The visitor has taken over from the demo. */
  const [practising, setPractising] = useState(false);
  /** Shift tapped on screen: it counts for the next key. */
  const [shifted, setShifted] = useState(false);

  const sentence = sentences[typing.sentence % sentences.length]!;
  const chars = useMemo(() => Array.from(sentence), [sentence]);
  // A still picture shows the finished line; a demo paused halfway keeps its place.
  const still = stopped && !practising && isUntouched(typing);
  const typed = still ? chars : typing.typed;
  const finished = typed.length >= chars.length;

  const screenRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const downRef = useRef(new Map<string, ReturnType<typeof setTimeout> | undefined>());
  /** Physical key -> the key that lit up for it, which differs when the layouts do. */
  const physicalRef = useRef(new Map<string, string>());
  const demoRef = useRef<{ session: string; steps: DemoStep[]; at: number; waited: number } | null>(
    null,
  );

  const keyNodes = (code: string) =>
    boardRef.current?.querySelectorAll<HTMLElement>(`[data-code="${CSS.escape(code)}"]`) ?? [];

  const release = (code: string) => {
    clearTimeout(downRef.current.get(code));
    downRef.current.delete(code);
    for (const node of keyNodes(code)) node.removeAttribute("data-down");
  };

  /** Pushes a key down. Without `hold` it comes up again by itself. */
  const press = (code: string, { hold = false, slip = false } = {}) => {
    clearTimeout(downRef.current.get(code));
    for (const node of keyNodes(code)) {
      node.toggleAttribute("data-slip", slip);
      node.setAttribute("data-down", "");
    }
    downRef.current.set(code, hold ? undefined : setTimeout(() => release(code), TAP_MS));
  };

  const releaseAll = () => {
    for (const code of [...downRef.current.keys()]) release(code);
    physicalRef.current.clear();
  };

  /** Keys under a finger that slid off. Tapped ones come up by themselves. */
  const releaseHeld = () => {
    for (const [code, timer] of [...downRef.current]) if (timer === undefined) release(code);
  };

  useEffect(() => {
    const down = downRef.current;
    return () => {
      for (const timer of down.values()) clearTimeout(timer);
      down.clear();
    };
  }, []);

  const update = (next: Typing) => {
    typingRef.current = next;
    setTyping(next);
  };

  /** Whether `char` is the wrong key right now. */
  const isSlip = (char: string) => {
    const { typed: soFar } = typingRef.current;
    return soFar.length < chars.length && chars[soFar.length] !== char;
  };

  /** Types one character, "Backspace" or "Enter" into the line. */
  const apply = (key: string, byVisitor: boolean) => {
    const now = typingRef.current;
    const ended = now.typed.length >= chars.length;
    if (key === "Enter") {
      if (ended) update(start((now.sentence + 1) % sentences.length));
      return;
    }
    if (ended) return;
    if (key === "Backspace") {
      // What was filled in goes together with the key before it.
      let last = now.typed.length - 1;
      while (last > 0 && !model.find(chars[last]!)) last -= 1;
      update({ ...now, typed: fillIn(now.typed.slice(0, Math.max(0, last)), chars, model) });
      return;
    }

    const time = performance.now();
    const startedAt = isUntouched(now) ? time : now.startedAt;
    const right = chars[now.typed.length] === key;
    const line = fillIn([...now.typed, key], chars, model);
    const next: Typing = {
      ...now,
      typed: line,
      hits: now.hits + (right ? 1 : 0),
      misses: now.misses + (right ? 0 : 1),
      startedAt,
      ms: time - startedAt,
    };
    update(next);
    if (byVisitor && line.length >= chars.length) {
      onComplete?.({ text: sentence, accuracy: accuracyOf(next), wpm: wpmOf(next) });
    }
  };

  const takeOver = () => {
    if (practising) return;
    demoRef.current = null;
    setPractising(true);
    update(start(typingRef.current.sentence));
  };

  useDemoTimer(
    screenRef,
    () => {
      let demo = demoRef.current;
      if (!demo || demo.session !== `${session}#${typing.sentence}`) {
        demo = {
          session: `${session}#${typing.sentence}`,
          steps: demoSteps(sentence, model, 11 + typing.sentence),
          at: 0,
          waited: 0,
        };
        demoRef.current = demo;
        if (!isUntouched(typing)) update(start(typing.sentence));
      }
      const step = demo.steps[demo.at];
      demo.waited += BEAT_MS * toNumber(speed, 1, 0.1, 5);
      if (!step || demo.waited < step.wait) return;
      demo.waited = 0;
      demo.at += 1;
      const found = model.find(step.key);
      if (found?.shift) press("ShiftLeft");
      press(found?.code ?? step.key, { slip: found ? isSlip(step.key) : false });
      apply(step.key, false);
    },
    { playing: autoPlay && !practising && !stopped, everyMs: BEAT_MS, firstMs: 120 },
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key, code } = event;
    const chord =
      (event.ctrlKey || event.altKey || event.metaKey) && !event.getModifierState("AltGraph");
    const types = Array.from(key).length === 1 || key === "Backspace" || key === "Enter";
    const found = model.find(key);
    const lit = found?.code ?? code;
    if (chord || event.nativeEvent.isComposing || !types) {
      if (!event.repeat && code) {
        physicalRef.current.set(code, code);
        press(code, { hold: true });
      }
      return;
    }
    // Space would scroll the page, and ' or / opens the quick search of some browsers.
    event.preventDefault();
    if (event.repeat && key !== "Backspace") return;
    physicalRef.current.set(code, lit);
    press(lit, { hold: true, slip: Array.from(key).length === 1 && isSlip(key) });
    apply(key, true);
    setShifted(false);
  };

  const handleKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    const lit = physicalRef.current.get(event.code);
    physicalRef.current.delete(event.code);
    // macOS reports no key-up for keys that were held together with Command.
    if (event.key === "Meta") releaseAll();
    // Fast typists lift a key before the next frame: keep it down long enough to be seen.
    if (lit)
      downRef.current.set(
        lit,
        setTimeout(() => release(lit), 70),
      );
  };

  const handleBlur = () => {
    releaseAll();
    // Nothing typed: the demo may go on.
    if (isUntouched(typingRef.current)) setPractising(false);
  };

  const findKey = (target: EventTarget) => {
    const code = (target as Element).closest<HTMLElement>("[data-code]")?.dataset.code;
    return model.rows.flat().find((keycap) => keycap.code === code);
  };

  /** A key clicked or tapped on screen. */
  const tap = (keycap: Keycap) => {
    takeOver();
    screenRef.current?.focus({ preventScroll: true });
    if (keycap.code.startsWith("Shift")) setShifted(!shifted);
    else if (keycap.chars) {
      const char = keycap.chars[shifted ? 1 : 0];
      if (isSlip(char)) press(keycap.code, { slip: true });
      apply(char, true);
      setShifted(false);
    } else if (keycap.code === "Enter" || keycap.code === "Backspace") apply(keycap.code, true);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const keycap = findKey(event.target);
    if (!keycap || event.button !== 0) return;
    press(keycap.code, { hold: event.pointerType !== "mouse" });
    // A finger may be about to scroll the page, so its key counts when it is lifted.
    if (event.pointerType === "mouse") tap(keycap);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    const keycap = findKey(event.target);
    if (!keycap) return;
    press(keycap.code);
    tap(keycap);
  };

  // Long texts scroll inside the line, with the caret kept in the middle.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after every typed character
  useLayoutEffect(() => {
    const line = lineRef.current;
    if (line && line.scrollHeight > line.clientHeight + 1) {
      const caretAt = caretRef.current?.offsetTop ?? line.scrollHeight;
      line.scrollTop = caretAt - line.clientHeight / 2;
    }
  }, [typed.length, sentence]);

  const upcoming = practising && !finished ? model.find(chars[typed.length]!) : undefined;
  const neededCodes = useMemo(() => {
    const codes = new Set(chars.map((char) => model.find(char)?.code));
    // One digit alone in a row would look lost: show them all.
    const digits = [...codes].some((code) => code?.startsWith("Digit"));
    return { has: (code: string) => codes.has(code) || (digits && code.startsWith("Digit")) };
  }, [chars, model]);
  const numberRow = model.rows[0]!.some((keycap) => neededCodes.has(keycap.code));
  const stillCodes = useMemo(() => {
    const word = sentence.trim().split(/\s+/).pop() ?? "";
    return new Set(Array.from(word, (char) => model.find(char)?.code));
  }, [sentence, model]);

  const isHeld = useCallback(
    (code: string) => (still ? stillCodes.has(code) : shifted && code.startsWith("Shift")),
    [still, stillCodes, shifted],
  );

  const shownStats = still || finished || typing.hits + typing.misses >= 5;
  const wpm = still ? 64 : wpmOf(typing);
  const accuracy = accuracyOf(typing);
  const ink = readableOn(background);

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Typing keyboard"
      defaultRole="group"
      styles={typingKeyboardStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-typing-keyboard-accent": accent,
        "--mxac-typing-keyboard-on-accent": readableOn(accent),
        "--mxac-typing-keyboard-background": background,
        "--mxac-typing-keyboard-text": ink,
        "--mxac-typing-keyboard-cap": keyColor,
        "--mxac-typing-keyboard-legend": readableOn(keyColor),
        "--mxac-typing-keyboard-length": Math.max(12, chars.length),
        "--mxac-typing-keyboard-extra": numberRow ? 1 : 0,
      }}
    >
      <div className="mxac-typing-keyboard">
        {/* biome-ignore lint/a11y/useSemanticElements: an input would open the phone's own keyboard */}
        <div
          className="mxac-typing-keyboard-screen"
          ref={screenRef}
          role="textbox"
          tabIndex={0}
          aria-label={sentence}
          onFocus={takeOver}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
        >
          <div className="mxac-typing-keyboard-line" ref={lineRef} aria-hidden="true">
            {runsOf(typed, chars).map((run) => (
              <span
                className={run.wrong ? "mxac-typing-keyboard-wrong" : undefined}
                key={`${run.from}${run.wrong}`}
              >
                {run.text}
              </span>
            ))}
            {finished ? null : (
              <span className="mxac-typing-keyboard-caret" ref={caretRef}>
                {chars[typed.length]}
              </span>
            )}
            <span className="mxac-typing-keyboard-rest">
              {chars.slice(typed.length + 1).join("")}
            </span>
          </div>
          <div className="mxac-typing-keyboard-stats" aria-hidden="true">
            <span>
              <b>{shownStats ? wpm : "–"}</b> {names.wpm}
            </span>
            <span>
              <b>{shownStats ? `${accuracy}%` : "–"}</b> {names.accuracy}
            </span>
            {practising && !finished ? null : (
              <span className="mxac-typing-keyboard-hint">
                {practising ? names.next : names.hint}
              </span>
            )}
          </div>
        </div>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: one listener for the 60 buttons inside */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: real keys are read by the line above */}
        <div
          className="mxac-typing-keyboard-board"
          ref={boardRef}
          // Clicks must not take the focus away from the line.
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={releaseAll}
          onPointerLeave={releaseHeld}
          onClick={(event) => {
            // Presses by assistive technology arrive as a click without a pointer.
            const keycap = event.detail === 0 ? findKey(event.target) : undefined;
            if (!keycap) return;
            press(keycap.code);
            tap(keycap);
          }}
        >
          {model.rows.map((row, index) => (
            <div
              className="mxac-typing-keyboard-row"
              data-wide={(index === 0 && !numberRow) || undefined}
              data-inset={index === 2 || undefined}
              key={row[0]!.code}
            >
              {row.map((keycap) => (
                <Key
                  key={`${keycap.code}${keycap.smallOnly ? "-small" : ""}`}
                  keycap={keycap}
                  needed={neededCodes.has(keycap.code)}
                  held={isHeld(keycap.code)}
                  next={
                    keycap.code === upcoming?.code ||
                    Boolean(upcoming?.shift && !shifted && keycap.code.startsWith("Shift"))
                  }
                />
              ))}
            </div>
          ))}
        </div>
        <span className="mxac-typing-keyboard-status" role="status">
          {practising && finished
            ? `${wpm} ${names.wpm}, ${accuracy}% ${names.accuracy}. ${names.next}`
            : ""}
        </span>
      </div>
    </EffectRoot>
  );
}
