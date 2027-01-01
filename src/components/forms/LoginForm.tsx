"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useDemoTimer, useMotionPaused } from "../core/hooks";
import type { BaseProps } from "../core/types";
import { toInt } from "../core/utils";
import { parseColor, textOn } from "./ColorPickerColor";
import { LoginFormFace } from "./LoginFormFace";
import { LoginFormScene } from "./LoginFormScene";
import { loginFormStyles } from "./LoginFormStyles";

export type LoginFormMode = "login" | "register";
export type LoginFormField = "name" | "email" | "password";
export type LoginFormProblem = "required" | "invalid" | "short";
export type LoginFormStatus = "idle" | "pending" | "done" | "failed";

export interface LoginFormValues {
  mode: LoginFormMode;
  email: string;
  password: string;
  /** Only when registering. */
  name?: string;
  /** Only when logging in. */
  remember?: boolean;
}

export interface LoginFormLabels {
  loginTitle: string;
  loginText: string;
  registerTitle: string;
  registerText: string;
  name: string;
  email: string;
  password: string;
  remember: string;
  /** Rule for a new password; `{n}` becomes the least number of characters. */
  rule: string;
  showPassword: string;
  hidePassword: string;
  login: string;
  register: string;
  /** Question before the link that turns the panel to the register side. */
  toRegister: string;
  toRegisterLink: string;
  /** Question before the link that turns the panel back. */
  toLogin: string;
  toLoginLink: string;
  pending: string;
  done: string;
  /** Shown when `onSubmit` rejects. */
  failed: string;
  required: string;
  invalid: string;
  short: string;
}

export interface LoginFormProps extends Omit<BaseProps, "onSubmit"> {
  /**
   * Called with the values once they pass the checks. Return a promise to show a pending
   * state, then done or failed. Nothing is stored, logged or sent by the component.
   */
  onSubmit?: (values: LoginFormValues) => unknown;
  /** The side that shows, when you keep it yourself. Update it in `onModeChange`. */
  mode?: LoginFormMode;
  /** Side to start with when the component keeps it. @default "login" */
  defaultMode?: LoginFormMode;
  /** Called when the visitor turns the panel over. */
  onModeChange?: (mode: LoginFormMode) => void;
  /** Offer the register side. @default true */
  registration?: boolean;
  /** Fewest characters of a new password. @default 8 */
  minPassword?: number;
  /** Colour of the button, the links and the focused field, as `#rrggbb`. @default "#ffc069" */
  color?: string;
  /** Your mark in the corner of the panel instead of the drawn lantern. */
  logo?: ReactNode;
  /**
   * Act out an example until someone uses the form; the fields themselves stay empty. Needs
   * both sides and no `mode`. @default false
   */
  autoPlay?: boolean;
  /** Any of the texts, to translate or reword them. */
  labels?: Partial<LoginFormLabels>;
}

const DEFAULT_LABELS: LoginFormLabels = {
  loginTitle: "Welcome back",
  loginText: "The lake is lovely tonight.",
  registerTitle: "Join the evening",
  registerText: "It takes half a minute.",
  name: "Name",
  email: "Email",
  password: "Password",
  remember: "Keep me signed in",
  rule: "At least {n} characters",
  showPassword: "Show password",
  hidePassword: "Hide password",
  login: "Sign in",
  register: "Create account",
  toRegister: "New here?",
  toRegisterLink: "Create an account",
  toLogin: "Been here before?",
  toLoginLink: "Sign in",
  pending: "One moment",
  done: "Done",
  failed: "That didn't work",
  required: "Required",
  invalid: "Check this",
  short: "Too short",
};

const FIELDS = {
  login: ["email", "password"],
  register: ["name", "email", "password"],
} as const satisfies Record<LoginFormMode, readonly LoginFormField[]>;

/** What the automatic example shows in place of real input. */
export interface LoginFormFrame {
  mode: LoginFormMode;
  status: LoginFormStatus;
  text: Partial<Record<LoginFormField, string>>;
  active?: LoginFormField;
}

const DEMO_TEXT = { name: "Mira Holm", email: "mira@example.com", password: "••••••••••" } as const;
const DEMO_BEAT = 90;

/** One frame per beat, the filled-in login side first, so a still form shows it. */
const DEMO_FRAMES: readonly LoginFormFrame[] = (() => {
  const frames: LoginFormFrame[] = [];
  const show = (frame: LoginFormFrame, beats: number) => {
    for (let i = 0; i < beats; i++) frames.push(frame);
  };
  const type = (mode: LoginFormMode) => {
    let text: LoginFormFrame["text"] = {};
    for (const field of FIELDS[mode]) {
      show({ mode, status: "idle", text, active: field }, 4);
      for (let i = 1; i <= DEMO_TEXT[field].length; i++) {
        text = { ...text, [field]: DEMO_TEXT[field].slice(0, i) };
        show({ mode, status: "idle", text, active: field }, 1);
      }
    }
    return text;
  };
  const filled = { email: DEMO_TEXT.email, password: DEMO_TEXT.password };
  show({ mode: "login", status: "idle", text: filled }, 26);
  show({ mode: "login", status: "pending", text: filled }, 13);
  show({ mode: "login", status: "done", text: filled }, 14);
  show({ mode: "register", status: "idle", text: {} }, 12);
  const registered = type("register");
  show({ mode: "register", status: "idle", text: registered }, 12);
  show({ mode: "login", status: "idle", text: {} }, 12);
  type("login");
  return frames;
})();

/**
 * A frosted login panel over a lake at dusk, with paper lanterns rising behind the glass. It
 * turns over to register.
 *
 * This is the interface only: who may come in is decided by your server. It renders its own
 * `<form>`, so do not place it inside another one.
 */
export function LoginForm({
  onSubmit,
  mode: controlledMode,
  defaultMode = "login",
  onModeChange,
  registration = true,
  minPassword = 8,
  color = "#ffc069",
  logo,
  autoPlay = false,
  labels,
  paused,
  respectReducedMotion,
  ...rest
}: LoginFormProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const text = { ...DEFAULT_LABELS, ...labels };
  const shortest = toInt(minPassword, 8, 1, 128);

  const [ownMode, setOwnMode] = useState<LoginFormMode>(defaultMode);
  const [status, setStatus] = useState<LoginFormStatus>("idle");
  const [problems, setProblems] = useState<Partial<Record<LoginFormField, LoginFormProblem>>>({});
  const [used, setUsed] = useState(false);
  const [beat, setBeat] = useState(0);

  const panelRef = useRef<HTMLDivElement>(null);
  const turned = useRef(false);
  const run = useRef(0);

  const demo = autoPlay && !used && controlledMode === undefined && registration;
  const frame = demo ? DEMO_FRAMES[beat % DEMO_FRAMES.length] : undefined;
  const wanted = frame?.mode ?? controlledMode ?? ownMode;
  const mode: LoginFormMode = wanted === "register" && registration ? "register" : "login";

  useDemoTimer(panelRef, () => setBeat((current) => current + 1), {
    playing: demo && !stopped,
    everyMs: DEMO_BEAT,
  });

  const use = () => {
    if (!demo) return;
    // Stay on the side the visitor is reaching for.
    setOwnMode(mode);
    setUsed(true);
  };

  useEffect(() => {
    if (!turned.current) return;
    turned.current = false;
    // The title is read out and Tab goes on to the first field, without opening a phone's keyboard.
    panelRef.current
      ?.querySelector<HTMLElement>(`[data-side="${mode}"] [data-title]`)
      ?.focus({ preventScroll: true });
  }, [mode]);

  const turn = (next: LoginFormMode) => {
    turned.current = true;
    // An answer that is still on its way belongs to the other side.
    run.current++;
    setUsed(true);
    setStatus("idle");
    setProblems({});
    setOwnMode(next);
    onModeChange?.(next);
  };

  const findProblem = (field: LoginFormField, value: string): LoginFormProblem | undefined => {
    if (!(field === "password" ? value : value.trim())) return "required";
    if (field === "email" && !/^\S+@\S+\.\S+$/.test(value.trim())) return "invalid";
    // An existing password may be older than the rule.
    if (field === "password" && mode === "register" && value.length < shortest) return "short";
    return undefined;
  };

  const check = (field: LoginFormField, value: string) => {
    const problem = findProblem(field, value);
    setProblems((current) =>
      current[field] === problem ? current : { ...current, [field]: problem },
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Also keeps a form around this one out of it, as React events bubble through.
    event.stopPropagation();
    if (status === "pending" || status === "done") return;
    use();

    const form = event.currentTarget;
    const input = (field: string) =>
      form.querySelector<HTMLInputElement>(`[data-field="${field}"]`);
    const found: Partial<Record<LoginFormField, LoginFormProblem>> = {};
    for (const field of FIELDS[mode]) found[field] = findProblem(field, input(field)?.value ?? "");
    setProblems(found);
    const wrong = FIELDS[mode].find((field) => found[field]);
    if (wrong) {
      input(wrong)?.focus();
      if (!stopped) {
        panelRef.current?.animate(
          { translate: ["0", "-7px", "6px", "-4px", "2px", "0"] },
          { duration: 380, easing: "ease-out" },
        );
      }
      return;
    }

    const values: LoginFormValues = {
      mode,
      email: input("email")?.value.trim() ?? "",
      password: input("password")?.value ?? "",
      ...(mode === "register"
        ? { name: input("name")?.value.trim() ?? "" }
        : { remember: input("remember")?.checked ?? false }),
    };
    const mine = ++run.current;
    setStatus("pending");
    let outcome: LoginFormStatus = "done";
    try {
      await onSubmit?.(values);
    } catch {
      outcome = "failed";
    }
    if (mine === run.current) setStatus(outcome);
  };

  const face = (side: LoginFormMode) => (
    <LoginFormFace
      side={side}
      fields={FIELDS[side]}
      shown={mode === side}
      canTurn={registration}
      logo={logo}
      labels={text}
      shortest={shortest}
      status={mode === side ? (frame?.status ?? status) : "idle"}
      problems={mode === side ? problems : {}}
      example={frame?.mode === side ? frame : undefined}
      onTurn={() => turn(side === "login" ? "register" : "login")}
      onSubmit={submit}
      onType={(field, value) => {
        if (status === "done" || status === "failed") setStatus("idle");
        // An error goes away as soon as it is fixed, but a new one waits until the field is left.
        if (problems[field]) check(field, value);
      }}
      onLeave={(field, value) => {
        if (value) check(field, value);
      }}
    />
  );

  return (
    <EffectRoot
      {...rest}
      defaultHeight={480}
      label="Login"
      defaultRole="group"
      styles={loginFormStyles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        "--mxac-login-form-color": color,
        "--mxac-login-form-on": textOn(parseColor(color) ?? [255, 192, 105]).color,
      }}
    >
      <div className="mxac-login-form">
        <LoginFormScene />
        <div className="mxac-login-form-scroll">
          <div
            ref={panelRef}
            className="mxac-login-form-panel"
            data-mode={mode}
            onPointerDownCapture={use}
            onFocusCapture={use}
          >
            {face("login")}
            {registration ? face("register") : null}
          </div>
        </div>
      </div>
    </EffectRoot>
  );
}
