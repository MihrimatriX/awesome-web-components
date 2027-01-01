/** Made-up network names: the card only needs to know how a number is grouped, and which colours to wear. */
export type CheckoutFormNetwork = "standard" | "aurora" | "ember" | "slate" | "lagoon";

export interface CheckoutFormNetworkRule {
  id: CheckoutFormNetwork;
  prefix: RegExp;
  /** How the digits are grouped. Their sum is the usual length. */
  groups: readonly number[];
  lengths: readonly number[];
  cvcLength: number;
}

const STANDARD: CheckoutFormNetworkRule = {
  id: "standard",
  prefix: /^/,
  groups: [4, 4, 4, 4],
  lengths: [16],
  cvcLength: 3,
};

const RULES: readonly CheckoutFormNetworkRule[] = [
  { id: "aurora", prefix: /^4/, groups: [4, 4, 4, 4], lengths: [16], cvcLength: 3 },
  { id: "ember", prefix: /^(5|2[2-7])/, groups: [4, 4, 4, 4], lengths: [16], cvcLength: 3 },
  { id: "slate", prefix: /^3[47]/, groups: [4, 6, 5], lengths: [15], cvcLength: 4 },
  { id: "slate", prefix: /^3[0689]/, groups: [4, 6, 4], lengths: [14], cvcLength: 3 },
  {
    id: "lagoon",
    prefix: /^6/,
    groups: [4, 4, 4, 4],
    lengths: [16, 17, 18, 19],
    cvcLength: 3,
  },
];

export function findNetwork(digits: string): CheckoutFormNetworkRule {
  return RULES.find((rule) => rule.prefix.test(digits)) ?? STANDARD;
}

const onlyDigits = (text: string) => text.replace(/\D/g, "");

/** `"4242424242"` → `["4242", "4242", "42"]`; digits past the last group join a new one. */
export function groupDigits(digits: string, groups: readonly number[]): string[] {
  const parts: string[] = [];
  let at = 0;
  for (const size of groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  if (at < digits.length) parts.push(digits.slice(at));
  return parts;
}

export function formatNumber(text: string): string {
  const all = onlyDigits(text);
  const rule = findNetwork(all);
  return groupDigits(all.slice(0, Math.max(...rule.lengths)), rule.groups).join(" ");
}

export function formatExpiry(text: string): string {
  // Autofill may write "4/2030" or "04/2030".
  const pair = /^\s*(\d{1,2})\s*[/.-]\s*(?:20)?(\d{2})\s*$/.exec(text);
  let digits = pair ? `${pair[1]?.padStart(2, "0")}${pair[2]}` : onlyDigits(text).slice(0, 4);
  // No month starts with 2-9, so "4" can only mean April. "1/" is January, written the short way.
  if (/^[2-9]/.test(digits) || /^\s*1\s*[/.-]/.test(text)) digits = `0${digits}`.slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}

export function formatHolder(text: string): string {
  return text.replace(/[\d\r\n]/g, "").slice(0, 60);
}

export function formatCvc(text: string, length: number): string {
  return onlyDigits(text).slice(0, length);
}

/** The checksum every payment card number carries. It catches typing errors, nothing more. */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return digits.length > 0 && sum % 10 === 0;
}

export type CheckoutFormField = "number" | "holder" | "expiry" | "cvc";
export type CheckoutFormProblem = "required" | "incomplete" | "invalid" | "expired";
/** What the inputs show. */
export type CheckoutFormDraft = Record<CheckoutFormField, string>;

/** Needs the current date, so call it from event handlers only. */
export function findProblem(
  field: CheckoutFormField,
  draft: CheckoutFormDraft,
): CheckoutFormProblem | undefined {
  const text = draft[field].trim();
  if (!text) return "required";
  const digits = onlyDigits(text);
  const rule = findNetwork(onlyDigits(draft.number));

  if (field === "number") {
    if (digits.length < Math.min(...rule.lengths)) return "incomplete";
    return passesLuhn(digits) ? undefined : "invalid";
  }
  if (field === "cvc") return digits.length < rule.cvcLength ? "incomplete" : undefined;
  if (field === "expiry") {
    const month = Number(digits.slice(0, 2));
    if (digits.length >= 2 && (month < 1 || month > 12)) return "invalid";
    if (digits.length < 4) return "incomplete";
    const now = new Date();
    const ends = new Date(2000 + Number(digits.slice(2)), month, 1);
    if (ends <= now) return "expired";
    // No card is issued for more than 20 years.
    return ends.getFullYear() > now.getFullYear() + 20 ? "invalid" : undefined;
  }
  return undefined;
}
