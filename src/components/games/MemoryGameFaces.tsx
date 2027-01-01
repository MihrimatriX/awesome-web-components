import type { ReactNode } from "react";

export interface MemoryGameFace {
  /** Read by screen readers when the card opens. */
  name: string;
  /** Address of a picture that fills the card. */
  image?: string;
  /** Anything else: an emoji, a letter, your own SVG. */
  content?: ReactNode;
  /** Tint of the card behind the picture. */
  color?: string;
}

const picture = (children: ReactNode) => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

const line = (d: string, stroke: string, width = 3) => (
  <path
    d={d}
    fill="none"
    stroke={stroke}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

/** Twelve flat little pictures that stay easy to tell apart at 30 pixels. */
export const MEMORY_FACES: readonly MemoryGameFace[] = [
  {
    name: "cherries",
    color: "#ffd9d4",
    content: picture(
      <>
        {line("M21 41C23 28 30 17 42 10M44 43C45 30 44 20 42 10", "#3f7d45", 3.2)}
        <path d="M42 10c5-7 14-7 18-3-4 7-12 9-18 3Z" fill="#62ad57" />
        <circle cx="20" cy="45" r="12.5" fill="#e63946" />
        <circle cx="45" cy="47" r="12" fill="#c81d37" />
        {line("M12.5 42.5c1-3 3-4.7 5.5-5.2M38 44.5c1-2.8 2.7-4.3 5-4.9", "#ffb3b3", 3)}
      </>,
    ),
  },
  {
    name: "cactus",
    color: "#d6f0d2",
    content: picture(
      <>
        {line("M32 44V16", "#3c9a5f", 13)}
        {line("M32 35H17V25M32 30h15V19", "#3c9a5f", 7.5)}
        {line("M29 17v24M35 20v20", "#8ed39b", 2)}
        <path d="M18 43h28l-3.5 16h-21Z" fill="#e0764a" />
        <path d="M16 40h32v7H16Z" fill="#f2966a" />
        <circle cx="32" cy="8.5" r="4.6" fill="#ff6fa3" />
        <circle cx="32" cy="8.5" r="1.8" fill="#ffe08a" />
      </>,
    ),
  },
  {
    name: "sailboat",
    color: "#cdeafb",
    content: picture(
      <>
        <path d="M30 6v34H10C13 24 20 13 30 6Z" fill="#ff8a5b" />
        <path d="M34 12c9 7 15 16 17 28H34Z" fill="#fffaf0" />
        {line("M32 5v39", "#7a4a2b", 3)}
        <path d="M7 43h50c-2 8-7 12-13 12H19C13 55 9 51 7 43Z" fill="#26547c" />
        {line("M4 58c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0", "#3fa7d6", 3.4)}
      </>,
    ),
  },
  {
    name: "planet",
    color: "#ddd6fb",
    content: picture(
      <>
        <circle cx="32" cy="32" r="17" fill="#7b5bd6" />
        <path
          d="M17 25c9 4 21 3 30-1M15.5 35c8 4 18 5 29 1"
          fill="none"
          stroke="#a78bf0"
          strokeWidth="4"
        />
        <path
          d="M17.5 36C8 42 3.5 47.5 5.5 50.5 9 55 27 48 41 38S62 17 58.5 13.5C56.5 11 50 13 43 16.5"
          fill="none"
          stroke="#ffb84d"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="12" cy="14" r="2.6" fill="#ffb84d" />
        <circle cx="52" cy="50" r="3.4" fill="#ff7eb0" />
      </>,
    ),
  },
  {
    name: "mushroom",
    color: "#ffe4c4",
    content: picture(
      <>
        <path
          d="M24 34h16c0 9 1 14 4 19 1 3-1 5-4 5H24c-3 0-5-2-4-5 3-5 4-10 4-19Z"
          fill="#fff6e6"
        />
        <path d="M36 36h4c0 8 1 13 4 18 1 2-1 4-4 4h-5c3-7 2-14 1-22Z" fill="#eed7b4" />
        <path d="M5 34C6 17 17 7 32 7s26 10 27 27c0 4-3 5-6 5H11c-3 0-6-1-6-5Z" fill="#d7263d" />
        <circle cx="22" cy="20" r="5" fill="#fff" />
        <circle cx="41" cy="17" r="4" fill="#fff" />
        <circle cx="35" cy="30" r="4.5" fill="#fff" />
        <circle cx="50" cy="30" r="3.4" fill="#fff" />
        <circle cx="13" cy="32" r="2.8" fill="#fff" />
      </>,
    ),
  },
  {
    name: "ice cream",
    color: "#ffd8e8",
    content: picture(
      <>
        <path d="M17 32h30L33 60c-.5 1-1.5 1-2 0Z" fill="#e8a14c" />
        {line("M24 34l12 15M40 34 28 49M32 34l8 9M32 34l-8 9", "#bf7526", 2)}
        <path
          d="M13 30c0-4 2-6 4-7C17 12 23 5 32 5s15 7 15 18c2 1 4 3 4 7 0 5-6 6-9 3-3 4-8 4-10 1-2 3-7 3-10-1-3 3-9 2-9-3Z"
          fill="#ff7eae"
        />
        {line("M23 20c0-5 2-8 6-9", "#ffd0e1", 3)}
        {line("M38 13l2 3M34 21l-3 2M42 23l-1 3", "#fff3a8", 2.8)}
      </>,
    ),
  },
  {
    name: "balloon",
    color: "#c9f0ec",
    content: picture(
      <>
        <path
          d="M32 4c13 0 21 9 21 20 0 9-7 16-13 21H24C18 40 11 33 11 24 11 13 19 4 32 4Z"
          fill="#ffc845"
        />
        <path
          d="M32 4c6 0 10 9 10 20 0 9-3 16-5 21H27c-2-5-5-12-5-21C22 13 26 4 32 4Z"
          fill="#ef5b4c"
        />
        <path
          d="M32 4c2.5 0 4 9 4 20 0 9-1 16-2 21h-4c-1-5-2-12-2-21 0-11 1.5-20 4-20Z"
          fill="#fff3dc"
        />
        {line("M26 46v6M38 46v6", "#7a4a2b", 2)}
        <path d="M24 51h16l-2 9H26Z" fill="#a8643a" />
        <path d="M23.5 50.5h17v3h-17Z" fill="#cf8a57" />
      </>,
    ),
  },
  {
    name: "ladybird",
    color: "#e6f3c8",
    content: picture(
      <>
        {line("M26 13c-1-5-4-7-8-7M38 13c1-5 4-7 8-7", "#26232f", 2.6)}
        {line("M12 27 6 23M10 38H4M14 49l-6 4M52 27l6-4M54 38h6M50 49l6 4", "#26232f", 3)}
        <path d="M18 24c0-9 6-14 14-14s14 5 14 14Z" fill="#26232f" />
        <path d="M32 18c13 0 21 9 21 21S44 59 32 59 11 51 11 39s8-21 21-21Z" fill="#ee4035" />
        {line("M32 19v39", "#26232f", 2.6)}
        <circle cx="21.5" cy="33" r="4.6" fill="#26232f" />
        <circle cx="42.5" cy="33" r="4.6" fill="#26232f" />
        <circle cx="23" cy="47" r="4.2" fill="#26232f" />
        <circle cx="41" cy="47" r="4.2" fill="#26232f" />
      </>,
    ),
  },
  {
    name: "fish",
    color: "#c8ecff",
    content: picture(
      <>
        <path d="M43 32 59 18c2-1 3 0 3 2-3 8-3 16 0 24 0 2-1 3-3 2Z" fill="#ff9f1c" />
        <path
          d="M22 17c5-8 14-9 20-7-3 4-3 7-2 10ZM24 47c4 7 11 9 17 7-3-3-3-6-2-9Z"
          fill="#ff9f1c"
        />
        <path
          d="M3 32c8-12 17-17 27-17 9 0 16 7 20 17-4 10-11 17-20 17-10 0-19-5-27-17Z"
          fill="#1f8fc4"
        />
        <path d="M27 15.5c6 9 6 24 0 33h6c7-9 7-24 0-33Z" fill="#fff3dc" />
        <circle cx="16" cy="28" r="4.2" fill="#fff" />
        <circle cx="15" cy="28" r="2.1" fill="#12263a" />
      </>,
    ),
  },
  {
    name: "umbrella",
    color: "#dfe4f7",
    content: picture(
      <>
        {line("M32 8v41c0 10-12 10-12 1", "#5b3a29", 3.6)}
        <path
          d="M4 34C5 18 17 8 32 8s27 10 28 26c-5-4-10-4-14 0-4-4-10-4-14 0-4-4-10-4-14 0-4-4-9-4-14 0Z"
          fill="#3a63d8"
        />
        <path
          d="M32 8c-9 5-14 14-14 26 4-4 10-4 14 0 4-4 10-4 14 0C46 22 41 13 32 8Z"
          fill="#8fb0ff"
        />
        {line("M32 4v4", "#5b3a29", 3.6)}
        {line("M50 44l-2 5M57 47l-2 5M44 53l-2 5", "#3fa7d6", 3)}
      </>,
    ),
  },
  {
    name: "watermelon",
    color: "#ffe0dc",
    content: picture(
      <>
        <path d="M4 22h56c0 19-12 33-28 33S4 41 4 22Z" fill="#2f8f4e" />
        <path d="M8.5 22h47c0 16-10 28-23.5 28S8.5 38 8.5 22Z" fill="#e4f6c9" />
        <path d="M12 22h40c0 14-8.5 24-20 24S12 36 12 22Z" fill="#f4485c" />
        {line("M22 28l.8 2M32 27v2M42 28l-.8 2M27 35l.5 2M37 35l-.5 2M32 41v1", "#2a1420", 3)}
      </>,
    ),
  },
  {
    name: "tulip",
    color: "#f9e2fb",
    content: picture(
      <>
        {line("M32 34v26", "#3f9152", 4)}
        <path
          d="M31 58C20 57 13 49 12 38c10 1 18 8 19 20ZM33 58c10-1 17-8 18-18-10 1-17 7-18 18Z"
          fill="#64b96a"
        />
        <path
          d="M14 11c6 1 9 3 12 7 1-5 3-9 6-13 3 4 5 8 6 13 3-4 6-6 12-7 2 15-4 27-18 27S12 26 14 11Z"
          fill="#c13fc9"
        />
        <path d="M32 5c5 6 7 13 7 19s-3 11-7 14c-4-3-7-8-7-14s2-13 7-19Z" fill="#ec86ee" />
      </>,
    ),
  },
];
