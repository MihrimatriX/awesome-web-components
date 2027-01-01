import { useId } from "react";
import { type CheckoutFormDraft, type CheckoutFormField, findNetwork } from "./CheckoutFormLogic";

export interface CheckoutFormCardProps {
  draft: CheckoutFormDraft;
  active?: CheckoutFormField;
  flipped: boolean;
  holderLabel: string;
  holderPlaceholder: string;
  expiryLabel: string;
  cvcLabel: string;
}

const LINES = Array.from({ length: 11 }, (_, i) => {
  const y = 20 + i * 11;
  return `M-4 ${y + 34}C48 ${y - 34} 92 ${y + 74} 214 ${y - 46}`;
}).join("");

/** Two plain overlapping circles. Nobody's logo. */
function Mark() {
  return (
    <svg className="mxac-checkout-form-mark" viewBox="0 0 39 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11.5" />
      <circle cx="27" cy="12" r="11.5" />
      <path d="M19.5 3.3a11.5 11.5 0 0 1 0 17.4 11.5 11.5 0 0 1 0-17.4Z" />
    </svg>
  );
}

/** The drawn card. It repeats what the inputs already say, so assistive tech skips it. */
export function CheckoutFormCard({
  draft,
  active,
  flipped,
  holderLabel,
  holderPlaceholder,
  expiryLabel,
  cvcLabel,
}: CheckoutFormCardProps) {
  const metal = `mxac-checkout-form-metal-${useId().replace(/[^\w-]/g, "")}`;
  const digits = draft.number.replace(/\D/g, "");
  const { groups, cvcLength } = findNetwork(digits);
  const size = groups.reduce((sum, length) => sum + length, 0);
  const extra = digits.length - size;
  const layout = extra > 0 ? [...groups, extra] : groups;

  let position = 0;
  const number = layout.map((length) => {
    const start = position;
    position += length;
    return (
      <span key={start}>
        {Array.from({ length }, (_, i) => {
          const digit = digits[start + i];
          // A new key per digit mounts a new node, which is what starts its little jump.
          return (
            <span
              key={`${start + i}${digit ?? ""}`}
              className="mxac-checkout-form-digit"
              data-on={digit !== undefined || undefined}
            >
              {digit ?? "•"}
            </span>
          );
        })}
      </span>
    );
  });

  return (
    <div className="mxac-checkout-form-scene" aria-hidden="true">
      <div className="mxac-checkout-form-float">
        <div className="mxac-checkout-form-card" data-flipped={flipped || undefined}>
          <div className="mxac-checkout-form-side">
            <svg
              className="mxac-checkout-form-lines"
              viewBox="0 0 210 132"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <path d={LINES} />
            </svg>
            <div className="mxac-checkout-form-sheen" />
            <svg className="mxac-checkout-form-chip" viewBox="0 0 40 30" aria-hidden="true">
              <defs>
                <linearGradient id={metal} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff3cf" />
                  <stop offset="0.5" stopColor="#e3bd6c" />
                  <stop offset="1" stopColor="#f8e2a6" />
                </linearGradient>
              </defs>
              <rect width="40" height="30" rx="6" fill={`url(#${metal})`} />
              <path
                d="M0 10h12v10H0M40 10H28v10h12M12 10c0-4 3-4 3-10M28 10c0-4-3-4-3-10M12 20c0 4 3 4 3 10M28 20c0 4-3 4-3 10"
                fill="none"
                stroke="#8a6524"
                strokeOpacity="0.65"
                strokeWidth="1.2"
              />
            </svg>
            <svg className="mxac-checkout-form-waves" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 8.5a7 7 0 0 1 0 7M10.5 6a12 12 0 0 1 0 12M15 3.5a17 17 0 0 1 0 17" />
            </svg>
            <Mark />
            <div
              className="mxac-checkout-form-slot mxac-checkout-form-digits"
              data-active={active === "number" || undefined}
              data-long={extra > 0 || undefined}
            >
              {number}
            </div>
            <div
              className="mxac-checkout-form-slot mxac-checkout-form-holder"
              data-active={active === "holder" || undefined}
            >
              <span className="mxac-checkout-form-caption">{holderLabel}</span>
              <span
                className="mxac-checkout-form-value"
                data-on={Boolean(draft.holder.trim()) || undefined}
              >
                {draft.holder.trim() || holderPlaceholder}
              </span>
            </div>
            <div
              className="mxac-checkout-form-slot mxac-checkout-form-expiry"
              data-active={active === "expiry" || undefined}
            >
              <span className="mxac-checkout-form-caption">{expiryLabel}</span>
              <span
                className="mxac-checkout-form-value"
                data-on={Boolean(draft.expiry) || undefined}
              >
                {draft.expiry.replace(/\s/g, "") || "••/••"}
              </span>
            </div>
          </div>
          <div className="mxac-checkout-form-side mxac-checkout-form-back">
            <div className="mxac-checkout-form-stripe" />
            <div className="mxac-checkout-form-strip">
              <span className="mxac-checkout-form-code">{draft.cvc.padEnd(cvcLength, "•")}</span>
            </div>
            <span className="mxac-checkout-form-code-name">{cvcLabel}</span>
            <Mark />
          </div>
        </div>
      </div>
    </div>
  );
}
