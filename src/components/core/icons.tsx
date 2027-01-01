/** Stroke icons on a 24 × 24 grid. They take the text colour and 1em of its size. */
const ICON_PATHS = {
  home: "M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-6h4v6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6",
  heart:
    "M12 20S4 15 4 9.3C4 6.5 6 4.5 8.4 4.5c1.6 0 2.9.9 3.6 2.3.7-1.4 2-2.3 3.6-2.3C18 4.5 20 6.5 20 9.3 20 15 12 20 12 20Z",
  star: "m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  bell: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.5ZM10 20.5h4",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.3 15.3 20 20",
  settings:
    "M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4ZM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1",
  camera: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z",
  image: "M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 17.5M15.5 9.5h.01",
  cart: "M3 4h2.5l2 11h10l2-8H6.3M9 19.5h.01M16 19.5h.01",
  chat: "M4 5h16v11h-8.5L7 20v-4H4z",
  code: "m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15",
  layers: "m12 4 9 4.5-9 4.5-9-4.5L12 4ZM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5",
  palette:
    "M12 20.5a8.5 8.5 0 1 1 8.5-8.5c0 2.5-1.8 3.5-3.5 3.5h-2c-1.5 0-2 1.2-1.3 2.2.8 1.2.2 2.8-1.7 2.8ZM7.5 12h.01M9.5 8h.01M14.5 8h.01M16.8 11.5h.01",
  rocket:
    "M9 15c0-6 3-10 10-11-1 7-5 10-11 10l1 1ZM9 14l-3-.5L8.5 10M10 15l.5 3 3.5-2.5M6 16.5c-1.5.5-2 2-2 3.5 1.5 0 3-.5 3.5-2M14.5 9.5h.01",
  chart: "M4 4v16h16M8 16v-4M12 16V8M16 16v-6",
  globe:
    "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  unlock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.8-1.2",
  eye: "M3 12c4-7.5 14-7.5 18 0-4 7.5-14 7.5-18 0ZM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z",
  eyeOff: "M3 12c4-7.5 14-7.5 18 0-4 7.5-14 7.5-18 0ZM5 19 19 5",
  check: "m5 12.5 4.5 4.5L19 7.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  close: "m6 6 12 12M18 6 6 18",
  trash: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5",
  edit: "M5 19h3.5L19 8.5 15.5 5 5 15.5V19ZM13 7.5l3.5 3.5",
  arrowUp: "M12 19V5M6 11l6-6 6 6",
  arrowDown: "M12 5v14M6 13l6 6 6-6",
  arrowLeft: "M19 12H5M11 6l-6 6 6 6",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  chevronLeft: "m14.5 6-6 6 6 6",
  chevronRight: "m9.5 6 6 6-6 6",
  play: "M8 5.5v13l11-6.5-11-6.5Z",
  pause: "M8.5 5.5v13M15.5 5.5v13",
  refresh: "M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 4v4.5H15",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4",
  moon: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6l1-7Z",
  drop: "M12 3.5c4 4.7 6 7.7 6 10.5a6 6 0 0 1-12 0c0-2.8 2-5.8 6-10.5Z",
  leaf: "M5 19C4 10 9 4.5 20 4c.5 11-5 16-13 14M5 20c2-5 5-8 9.5-10",
  music:
    "M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
} as const;

export type IconName = keyof typeof ICON_PATHS;

export const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[];

export interface IconProps {
  name: IconName;
  className?: string;
  /** Line width on the 24-unit grid. @default 1.8 */
  strokeWidth?: number;
}

/** Decorative: give the button or link around it the accessible name. */
export function Icon({ name, className, strokeWidth = 1.8 }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name] ?? ICON_PATHS.star} />
    </svg>
  );
}
