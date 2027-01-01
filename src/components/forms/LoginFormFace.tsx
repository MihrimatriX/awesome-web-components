import { type FormEvent, type ReactNode, useId, useState } from "react";
import { Icon } from "../core/icons";
import type {
  LoginFormField,
  LoginFormFrame,
  LoginFormLabels,
  LoginFormMode,
  LoginFormProblem,
  LoginFormStatus,
} from "./LoginForm";

export interface LoginFormFaceProps {
  side: LoginFormMode;
  fields: readonly LoginFormField[];
  /** Faces the visitor. The other side is out of reach. */
  shown: boolean;
  canTurn: boolean;
  logo: ReactNode;
  labels: LoginFormLabels;
  shortest: number;
  status: LoginFormStatus;
  problems: Partial<Record<LoginFormField, LoginFormProblem>>;
  /** Drawn over the empty fields by the automatic example. */
  example?: LoginFormFrame;
  onTurn: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onType: (field: LoginFormField, value: string) => void;
  onLeave: (field: LoginFormField, value: string) => void;
}

/** What password managers and phone keyboards need to know. */
const AUTOCOMPLETE: Record<LoginFormMode, Record<LoginFormField, string>> = {
  login: { name: "off", email: "username", password: "current-password" },
  register: { name: "name", email: "email", password: "new-password" },
};

const LANTERN = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6.6 8.2C6.6 4.9 9 3.2 12 3.2s5.4 1.7 5.4 5L15.9 18H8.1L6.6 8.2Z" />
    <path d="M12 15.2c-1.4 0-2.1-.9-2.1-2 0-1.3 1.3-1.9 2.1-3.6.8 1.7 2.1 2.3 2.1 3.6 0 1.1-.7 2-2.1 2ZM8.6 20.8h6.8" />
  </svg>
);

/** One side of the panel: its own form, so that password managers see two plain forms. */
export function LoginFormFace({
  side,
  fields,
  shown,
  canTurn,
  logo,
  labels,
  shortest,
  status,
  problems,
  example,
  onTurn,
  onSubmit,
  onType,
  onLeave,
}: LoginFormFaceProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const register = side === "register";
  const busy = status === "pending" || status === "done";
  const ruleId = `${id}-rule`;

  const field = (name: LoginFormField) => {
    const inputId = `${id}-${name}`;
    const problem = problems[name];
    const sample = example?.text[name];
    const password = name === "password";
    const describedBy = [problem && `${inputId}-error`, password && register && ruleId]
      .filter(Boolean)
      .join(" ");
    return (
      <div
        key={name}
        className="mxac-login-form-field"
        data-secret={password || undefined}
        data-wrong={problem ? "" : undefined}
        data-float={sample || example?.active === name ? "" : undefined}
        data-active={example?.active === name ? "" : undefined}
      >
        {/* No name attribute: should the form ever be sent before React is ready, the browser
            leaves these out instead of writing a password into the address. */}
        <input
          id={inputId}
          className="mxac-login-form-input"
          data-field={name}
          type={password ? (open ? "text" : "password") : name === "email" ? "email" : "text"}
          autoComplete={AUTOCOMPLETE[side][name]}
          autoCapitalize={name === "name" ? "words" : "none"}
          autoCorrect="off"
          spellCheck={false}
          placeholder=" "
          readOnly={status === "pending"}
          aria-required="true"
          aria-invalid={problem ? true : undefined}
          aria-describedby={describedBy || undefined}
          onInput={(event) => onType(name, event.currentTarget.value)}
          onBlur={(event) => onLeave(name, event.currentTarget.value)}
        />
        <label className="mxac-login-form-label" htmlFor={inputId}>
          {labels[name]}
        </label>
        <span id={`${inputId}-error`} className="mxac-login-form-error">
          {problem ? labels[problem] : ""}
        </span>
        {example ? (
          <span className="mxac-login-form-example" aria-hidden="true">
            {sample}
          </span>
        ) : null}
        {password ? (
          <button
            type="button"
            className="mxac-login-form-eye"
            aria-label={open ? labels.hidePassword : labels.showPassword}
            aria-controls={inputId}
            // Keeps the caret in the field and a phone's keyboard open.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? "eyeOff" : "eye"} />
          </button>
        ) : null}
      </div>
    );
  };

  const buttonText =
    status === "pending"
      ? labels.pending
      : status === "done"
        ? labels.done
        : register
          ? labels.register
          : labels.login;

  return (
    <form
      className="mxac-login-form-face"
      data-side={side}
      data-shown={shown || undefined}
      aria-labelledby={`${id}-title`}
      method="post"
      noValidate
      inert={!shown}
      onSubmit={onSubmit}
    >
      <div className="mxac-login-form-head">
        <span className="mxac-login-form-logo">{logo ?? LANTERN}</span>
        <div>
          <div id={`${id}-title`} className="mxac-login-form-title" data-title="" tabIndex={-1}>
            {register ? labels.registerTitle : labels.loginTitle}
          </div>
          <div className="mxac-login-form-subtitle">
            {register ? labels.registerText : labels.loginText}
          </div>
        </div>
      </div>

      <div className="mxac-login-form-fields">{fields.map(field)}</div>

      <div className="mxac-login-form-row">
        {register ? (
          <span id={ruleId}>{labels.rule.replace("{n}", String(shortest))}</span>
        ) : (
          <label className="mxac-login-form-remember">
            <input type="checkbox" className="mxac-login-form-box" data-field="remember" />
            <span>{labels.remember}</span>
          </label>
        )}
        <span className="mxac-login-form-failed" role="alert">
          {status === "failed" ? labels.failed : ""}
        </span>
      </div>

      <button
        type="submit"
        className="mxac-login-form-submit"
        data-status={status}
        aria-disabled={busy || undefined}
      >
        <svg
          key={status}
          className={status === "pending" ? "mxac-login-form-spin" : undefined}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          {status === "pending" ? (
            <path d="M12 4a8 8 0 1 1-8 8" />
          ) : status === "done" ? (
            <path className="mxac-login-form-tick" d="m5 12.5 4.5 4.5L19 7.5" />
          ) : (
            <path d="M5 12h14M13 6l6 6-6 6" />
          )}
        </svg>
        <span>{buttonText}</span>
      </button>
      <span className="mxac-login-form-sr" role="status">
        {busy && !example ? buttonText : ""}
      </span>

      {canTurn ? (
        <div className="mxac-login-form-foot">
          <span>{register ? labels.toLogin : labels.toRegister}</span>{" "}
          <button type="button" className="mxac-login-form-turn" onClick={onTurn}>
            {register ? labels.toLoginLink : labels.toRegisterLink}
          </button>
        </div>
      ) : null}
    </form>
  );
}
