"use client";

import { type FormEvent, useId, useMemo, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useMotionPaused, useVisibleLoop } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { CheckoutFormCard } from "./CheckoutFormCard";
import {
  type CheckoutFormDraft,
  type CheckoutFormField,
  type CheckoutFormNetwork,
  type CheckoutFormProblem,
  findNetwork,
  findProblem,
  formatCvc,
  formatExpiry,
  formatHolder,
  formatNumber,
} from "./CheckoutFormLogic";
import { checkoutFormStyles } from "./CheckoutFormStyles";

export type { CheckoutFormNetwork } from "./CheckoutFormLogic";

export interface CheckoutFormValues {
  /** Digits only. */
  number: string;
  holder: string;
  /** Two digits, `"01"` to `"12"`. */
  expiryMonth: string;
  /** Four digits. */
  expiryYear: string;
  cvc: string;
  /** The made-up name of the group the first digits belong to. */
  network: CheckoutFormNetwork;
}

export interface CheckoutFormLabels {
  number: string;
  holder: string;
  expiry: string;
  cvc: string;
  numberPlaceholder: string;
  holderPlaceholder: string;
  expiryPlaceholder: string;
  cvcPlaceholder: string;
  submit: string;
  /** On the button while the promise from `onSubmit` is pending. */
  pending: string;
  done: string;
  /** On the button after that promise was rejected. */
  failed: string;
  required: string;
  incomplete: string;
  invalid: string;
  expired: string;
}

export interface CheckoutFormProps extends Omit<BaseProps, "onSubmit"> {
  /**
   * Called with the values once they pass the checks. Return a promise to show a pending
   * state, then done or failed. Nothing is stored or sent by the component.
   */
  onSubmit?: (values: CheckoutFormValues) => unknown;
  /** Any of the texts, to translate or reword them. */
  labels?: Partial<CheckoutFormLabels>;
  /** First colour of the card and the button before a network is known. @default "#4050c8" */
  from?: string;
  /** Second colour of the card and the button before a network is known. @default "#8a45d6" */
  to?: string;
  /** Change the card's colours with the network the first digits belong to. @default true */
  networkColors?: boolean;
  /** Any CSS background behind the card and the form. @default "#e6eafc" */
  background?: string;
  /** Act out an example on the drawn card until the visitor uses the form. The inputs stay empty. @default false */
  autoPlay?: boolean;
}

const DEFAULT_LABELS: CheckoutFormLabels = {
  number: "Card number",
  holder: "Name on card",
  expiry: "Expiry",
  cvc: "CVC",
  numberPlaceholder: "1234 5678 9012 3456",
  holderPlaceholder: "Alex Morgan",
  expiryPlaceholder: "MM / YY",
  cvcPlaceholder: "123",
  submit: "Pay now",
  pending: "Checking",
  done: "Done",
  failed: "Try again",
  required: "Required",
  incomplete: "Too short",
  invalid: "Check this",
  expired: "Expired",
};

const EMPTY: CheckoutFormDraft = { number: "", holder: "", expiry: "", cvc: "" };
const FIELDS = ["number", "holder", "expiry", "cvc"] as const;
/** One key every few steps of 1/60 s. */
const DEMO_KEY = 8;
/** The well-known test number: it passes the checksum and belongs to no card. */
const DEMO: CheckoutFormDraft = {
  number: "4242 4242 4242 4242",
  holder: "Alex Morgan",
  expiry: "09 / 31",
  cvc: "123",
};
const DEMO_HOLD = 28;

interface Frame {
  draft: CheckoutFormDraft;
  active?: CheckoutFormField;
}

/** The example, one frame per key: the finished card first, so a still component shows it. */
const DEMO_FRAMES: readonly Frame[] = (() => {
  const finished: Frame = { draft: { ...DEMO, cvc: "" } };
  const frames: Frame[] = Array.from({ length: DEMO_HOLD }, () => finished);
  let draft = EMPTY;
  const hold = (count: number, active?: CheckoutFormField) => {
    const frame = { draft, active };
    for (let i = 0; i < count; i++) frames.push(frame);
  };
  hold(8);
  for (const field of FIELDS) {
    // The card needs time to turn before the code is written.
    hold(field === "cvc" ? 9 : 4, field);
    for (let i = 1; i <= DEMO[field].length; i++) {
      draft = { ...draft, [field]: DEMO[field].slice(0, i) };
      hold(field === "cvc" ? 3 : 1, field);
    }
    hold(field === "cvc" ? 12 : 3, field);
  }
  return frames;
})();

const digitsBefore = (text: string, end: number) => text.slice(0, end).replace(/\D/g, "").length;

/**
 * Writes the formatted text back with the caret after the same digit as before. Without
 * this a correction in the middle of the number would throw the caret to the end.
 */
function writeFormatted(input: HTMLInputElement, field: CheckoutFormField, formatted: string) {
  const caret = input.selectionStart ?? input.value.length;
  if (formatted === input.value) return;
  const atEnd = caret >= input.value.length;
  const wanted = digitsBefore(input.value, caret);
  const before = input.value.slice(0, caret);
  input.value = formatted;
  if (field === "holder") {
    const kept = formatHolder(before).length;
    input.setSelectionRange(kept, kept);
    return;
  }
  let next = formatted.length;
  if (!atEnd) {
    next = 0;
    for (let seen = 0; next < formatted.length && seen < wanted; next++) {
      if (/\d/.test(formatted[next] ?? "")) seen++;
    }
  }
  input.setSelectionRange(next, next);
}

/** Deleting one of our own spaces would change nothing, so the digit behind it goes instead. */
function deleteThrough(input: HTMLInputElement, inputType: string): void {
  const caret = input.selectionStart ?? 0;
  let before = input.value.slice(0, caret);
  let after = input.value.slice(caret);
  if (inputType === "deleteContentForward") after = after.replace(/\d/, "");
  else if (inputType === "deleteContentBackward") before = before.replace(/\d\D*$/, "");
  else return;
  input.value = before + after;
  input.setSelectionRange(before.length, before.length);
}

/**
 * A payment form with a drawn card that fills in as you type and turns over for the CVC.
 *
 * This is the interface only. Nothing is stored or sent, and the checks here only catch typing
 * errors. Card data may not simply be sent to your own server: real payments need a
 * PCI-compliant payment provider, usually with its hosted fields or its tokens.
 *
 * It renders its own `<form>`, so do not place it inside another one.
 */
export function CheckoutForm({
  onSubmit,
  labels,
  from = "#4050c8",
  to = "#8a45d6",
  networkColors = true,
  background = "#e6eafc",
  autoPlay = false,
  paused,
  respectReducedMotion,
  ...rest
}: CheckoutFormProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId();
  const text = { ...DEFAULT_LABELS, ...labels };
  const formRef = useRef<HTMLFormElement>(null);

  const [draft, setDraft] = useState(EMPTY);
  const [active, setActive] = useState<CheckoutFormField>();
  const [problems, setProblems] = useState<Partial<Record<CheckoutFormField, CheckoutFormProblem>>>(
    {},
  );
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "failed">("idle");
  const [used, setUsed] = useState(false);

  const demo = autoPlay && !used;
  const [frameIndex, setFrameIndex] = useState(0);
  const clock = useRef(0);
  useVisibleLoop(
    formRef,
    () => {
      clock.current = (clock.current + 1) % (DEMO_FRAMES.length * DEMO_KEY);
      setFrameIndex(Math.floor(clock.current / DEMO_KEY));
    },
    { moving: demo && !stopped },
  );
  const frame: Frame = demo ? (DEMO_FRAMES[frameIndex] ?? { draft }) : { draft, active };

  const card = useMemo(
    () => (
      <CheckoutFormCard
        draft={frame.draft}
        active={frame.active}
        flipped={frame.active === "cvc"}
        holderLabel={text.holder}
        holderPlaceholder={text.holderPlaceholder}
        expiryLabel={text.expiry}
        cvcLabel={text.cvc}
      />
    ),
    [frame.draft, frame.active, text.holder, text.holderPlaceholder, text.expiry, text.cvc],
  );

  const rule = findNetwork(draft.number.replace(/\D/g, ""));
  const shownNetwork = networkColors
    ? findNetwork(frame.draft.number.replace(/\D/g, "")).id
    : frame.draft.number
      ? "own"
      : "standard";

  const check = (field: CheckoutFormField, values: CheckoutFormDraft) => {
    setProblems((current) => ({ ...current, [field]: findProblem(field, values) }));
  };

  const change = (field: CheckoutFormField, input: HTMLInputElement, inputType = "") => {
    const format = {
      number: formatNumber,
      holder: formatHolder,
      expiry: formatExpiry,
      cvc: (value: string) => formatCvc(value, rule.cvcLength),
    }[field];
    if (format(input.value) === draft[field]) deleteThrough(input, inputType);
    const formatted = format(input.value);
    writeFormatted(input, field, formatted);

    const next = { ...draft, [field]: formatted };
    if (field === "number") {
      const cvcLength = findNetwork(formatted.replace(/\D/g, "")).cvcLength;
      next.cvc = draft.cvc.slice(0, cvcLength);
    }
    setDraft(next);
    setUsed(true);
    if (status === "done" || status === "failed") setStatus("idle");
    // An error goes away as soon as it is fixed, but a new one waits until the field is left.
    if (problems[field]) check(field, next);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Also keeps a form around this one out of it, as React events bubble through.
    event.stopPropagation();
    // A second press must not pay twice. Changing any field arms the button again.
    if (status === "pending" || status === "done") return;
    setUsed(true);

    const found = Object.fromEntries(FIELDS.map((field) => [field, findProblem(field, draft)]));
    setProblems(found);
    const wrong = FIELDS.find((field) => found[field]);
    if (wrong) {
      formRef.current?.querySelector<HTMLInputElement>(`[data-field="${wrong}"]`)?.focus();
      return;
    }

    const expiry = draft.expiry.replace(/\D/g, "");
    setStatus("pending");
    try {
      await onSubmit?.({
        number: draft.number.replace(/\D/g, ""),
        holder: draft.holder.trim(),
        expiryMonth: expiry.slice(0, 2),
        expiryYear: `20${expiry.slice(2)}`,
        cvc: draft.cvc,
        network: rule.id,
      });
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  };

  const field = (
    name: CheckoutFormField,
    { wide = false, autoComplete = "", numeric = true, placeholder = "" },
  ) => {
    const problem = problems[name];
    const inputId = `${id}-${name}`;
    return (
      <div className={`mxac-checkout-form-row${wide ? " mxac-checkout-form-wide" : ""}`}>
        <div className="mxac-checkout-form-head">
          <label className="mxac-checkout-form-label" htmlFor={inputId}>
            {text[name]}
          </label>
          <span id={`${inputId}-error`} className="mxac-checkout-form-error">
            {problem ? text[problem] : ""}
          </span>
        </div>
        {/* No name attribute: should the form ever be sent before React is ready, the browser leaves these out. */}
        <input
          id={inputId}
          className="mxac-checkout-form-input"
          data-field={name}
          type="text"
          inputMode={numeric ? "numeric" : "text"}
          autoComplete={autoComplete}
          autoCorrect="off"
          spellCheck={false}
          placeholder={placeholder}
          value={draft[name]}
          readOnly={status === "pending"}
          aria-required="true"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${inputId}-error` : undefined}
          onChange={(event) =>
            change(name, event.currentTarget, (event.nativeEvent as InputEvent).inputType)
          }
          onFocus={() => {
            setUsed(true);
            setActive(name);
          }}
          onBlur={() => {
            setActive(undefined);
            if (draft[name]) check(name, draft);
          }}
        />
      </div>
    );
  };

  const buttonText = status === "idle" ? text.submit : text[status];

  return (
    <EffectRoot
      {...rest}
      defaultHeight={440}
      label="Card payment form"
      defaultRole="group"
      styles={checkoutFormStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-checkout-form-from": from,
        "--mxac-checkout-form-to": to,
        "--mxac-checkout-form-bg": background,
      }}
    >
      <div className="mxac-checkout-form" data-network={shownNetwork}>
        <div className="mxac-checkout-form-layout">
          {card}
          <form ref={formRef} className="mxac-checkout-form-panel" noValidate onSubmit={submit}>
            {field("number", {
              wide: true,
              autoComplete: "cc-number",
              placeholder: text.numberPlaceholder,
            })}
            {field("holder", {
              wide: true,
              autoComplete: "cc-name",
              numeric: false,
              placeholder: text.holderPlaceholder,
            })}
            {field("expiry", { autoComplete: "cc-exp", placeholder: text.expiryPlaceholder })}
            {field("cvc", { autoComplete: "cc-csc", placeholder: text.cvcPlaceholder })}
            <button
              type="submit"
              className="mxac-checkout-form-submit"
              aria-disabled={status === "pending" || status === "done" || undefined}
            >
              <svg
                key={status}
                className={status === "pending" ? "mxac-checkout-form-spin" : undefined}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {status === "pending" ? (
                  <path d="M12 4a8 8 0 1 1-8 8" />
                ) : status === "done" ? (
                  <path className="mxac-checkout-form-tick" d="m5 12.5 4.5 4.5L19 7.5" />
                ) : (
                  <path d="M7 11h10a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 7 11ZM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" />
                )}
              </svg>
              {buttonText}
            </button>
            <span className="mxac-checkout-form-sr" role="status">
              {status === "idle" ? "" : buttonText}
            </span>
          </form>
        </div>
      </div>
    </EffectRoot>
  );
}
