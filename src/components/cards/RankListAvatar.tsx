import { type ReactNode, useId } from "react";
import { seededRandom } from "../core/utils";

function hash(text: string): number {
  let value = 11;
  for (const char of text) value = (value * 33 + (char.codePointAt(0) ?? 0)) >>> 0;
  return value;
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = Array.from(words[0] ?? "?")[0] ?? "?";
  const last = words.length > 1 ? Array.from(words[words.length - 1]!)[0]! : "";
  return (first + last).toLocaleUpperCase("en-US");
}

/** Cut-paper shapes behind the letters. */
const PATTERNS: ReadonlyArray<ReactNode> = [
  <g key="hills">
    <circle cx="31" cy="11" r="6" fill="#fff" opacity=".55" />
    <path d="M-2 30C8 18 18 34 42 20V42H-2Z" fill="#000" opacity=".16" />
    <path d="M-2 37C12 26 24 40 42 29V42H-2Z" fill="#fff" opacity=".2" />
  </g>,
  <g key="rays" fill="#fff" opacity=".2">
    <path d="M20 46-6 30V18Z" />
    <path d="M20 46-4 4 8-6Z" />
    <path d="M20 46 16-6H28Z" />
    <path d="M20 46 38-4 48 6Z" />
    <path d="M20 46 48 18V32Z" />
  </g>,
  <g key="rings" fill="none" stroke="#fff" strokeWidth="3" opacity=".28">
    <circle cx="36" cy="6" r="8" />
    <circle cx="36" cy="6" r="15" />
    <circle cx="36" cy="6" r="22" />
    <circle cx="36" cy="6" r="29" />
  </g>,
  <g key="blocks">
    <path d="M0 40V14A14 14 0 0 1 14 28V40Z" fill="#fff" opacity=".26" />
    <path d="M40 0V20A20 20 0 0 1 20 0Z" fill="#000" opacity=".15" />
    <circle cx="32" cy="33" r="7" fill="#fff" opacity=".22" />
  </g>,
  <g key="waves" fill="none" stroke="#fff" strokeWidth="2.6" opacity=".28">
    <path d="M-4 9q6-6 12 0t12 0 12 0 12 0" />
    <path d="M-4 18q6-6 12 0t12 0 12 0 12 0" />
    <path d="M-4 27q6-6 12 0t12 0 12 0 12 0" />
    <path d="M-4 36q6-6 12 0t12 0 12 0 12 0" />
  </g>,
];

/** A little cut-paper badge with initials; the same `seed` always gives the same picture. */
export function RankListAvatar({
  name,
  seed,
  color,
}: {
  name: string;
  seed: string;
  color: string;
}) {
  const clip = `mxac-rank-list-${useId().replace(/[^\w-]/g, "")}`;
  const random = seededRandom(hash(seed));
  const pattern = PATTERNS[Math.floor(random() * PATTERNS.length)];
  const flip = random() > 0.5 ? "matrix(-1 0 0 1 40 0)" : undefined;
  return (
    <svg className="mxac-rank-list-avatar" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <clipPath id={clip}>
        <rect width="40" height="40" rx="13" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width="40" height="40" fill={color} />
        <g transform={flip}>{pattern}</g>
      </g>
      <text x="20" y="25.6" textAnchor="middle">
        {initials(name)}
      </text>
    </svg>
  );
}
