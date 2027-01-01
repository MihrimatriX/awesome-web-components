import type { ReactNode } from "react";
import { Icon, type IconName } from "../core/icons";

/** Quick-settings icons the shared set does not have, on the same 24 × 24 grid. */
const KEYPAD_ICONS = {
  wifi: "M4 10.2a11.5 11.5 0 0 1 16 0M7 13.4a7.2 7.2 0 0 1 10 0M10 16.6a3 3 0 0 1 4 0M12 19.5h.01",
  bluetooth: "m7 7.5 10 9-5 4.5V3l5 4.5-10 9",
  airplane:
    "M12 3c-.9 0-1.5 1-1.5 2.4v4L3.5 14v2l7-2v3.8l-2 1.7V21l3.5-1 3.5 1v-1.5l-2-1.7V14l7 2v-2l-7-4.6v-4C13.5 4 12.9 3 12 3Z",
  mute: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4ZM16 9.8l4.5 4.5M20.5 9.8 16 14.3",
  volume: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11",
  torch: "M8 3.5h8v3l-2 3v10a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-10l-2-3v-3ZM8 6.5h8M12 12v2.2",
  mic: "M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3ZM6 11.5a6 6 0 0 0 12 0M12 17.5v3M9 20.5h6",
  battery: "M3.5 8h14v8h-14zM20.5 10.8v2.4M6.5 10.8v2.4M9.5 10.8v2.4",
} as const;

export type GlowKeypadIconName = keyof typeof KEYPAD_ICONS | IconName;

/** A named icon from either set; anything else is rendered as it is. */
export function keypadIcon(icon: ReactNode): ReactNode {
  if (typeof icon !== "string") return icon;
  if (!Object.hasOwn(KEYPAD_ICONS, icon)) return <Icon name={icon as IconName} />;
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={KEYPAD_ICONS[icon as keyof typeof KEYPAD_ICONS]} />
    </svg>
  );
}
