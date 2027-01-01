import type { CSSProperties } from "react";
import type { SidebarTabsItem } from "./SidebarTabs";

/** Styles for the small drawings in the default tabs; they are added to the component's own sheet. */
export const sidebarTabsDemoCss = `
.mxac-root .mxac-sidebar-tabs-art {
  position: relative;
  display: flex;
  gap: 0.7em;
  height: 7.8em;
  color: var(--mxac-sidebar-tabs-color);
}
.mxac-root .mxac-sidebar-tabs-bars {
  align-items: flex-end;
  border-bottom: 1px solid rgba(110, 140, 165, 0.35);
}
.mxac-root .mxac-sidebar-tabs-bars span {
  flex: 1;
  height: calc(var(--mxac-sidebar-tabs-size) * 1%);
  border-radius: 0.35em 0.35em 0 0;
  background: currentColor;
  opacity: 0.28;
}
.mxac-root .mxac-sidebar-tabs-bars span:nth-child(6) {
  opacity: 1;
}
.mxac-root .mxac-sidebar-tabs-chat {
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.5em;
  height: auto;
}
.mxac-root .mxac-sidebar-tabs-chat span {
  position: relative;
  align-self: flex-start;
  padding: 0.55em 0.95em;
  border-radius: 1.1em 1.1em 1.1em 0.25em;
  background: rgba(110, 140, 165, 0.17);
  color: var(--mxac-sidebar-tabs-text);
  line-height: 1.25;
}
.mxac-root .mxac-sidebar-tabs-chat span:last-child {
  align-self: flex-end;
  border-radius: 1.1em 1.1em 0.25em;
  background: var(--mxac-sidebar-tabs-color);
  color: var(--mxac-sidebar-tabs-surface);
}
.mxac-root .mxac-sidebar-tabs-swatches span {
  flex: 1;
  border-radius: 0.8em;
  background: linear-gradient(var(--mxac-sidebar-tabs-angle), var(--mxac-sidebar-tabs-a), var(--mxac-sidebar-tabs-b));
}
.mxac-root .mxac-sidebar-tabs-swatches span:first-child {
  flex: 1.9;
}
.mxac-root .mxac-sidebar-tabs-rows {
  flex-direction: column;
  justify-content: flex-end;
  gap: 0;
  height: auto;
  color: var(--mxac-sidebar-tabs-text);
}
.mxac-root .mxac-sidebar-tabs-rows > span {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1em;
  padding: 0.55em 0;
  border-top: 1px solid rgba(110, 140, 165, 0.28);
  line-height: 1.25;
}
.mxac-root .mxac-sidebar-tabs-rows > span > span:last-child {
  flex: none;
}
.mxac-root .mxac-sidebar-tabs-note {
  opacity: 0.66;
}
.mxac-root .mxac-sidebar-tabs-switch {
  position: relative;
  width: 2.3em;
  height: 1.3em;
  border-radius: 1em;
  background: rgba(110, 140, 165, 0.4);
}
.mxac-root .mxac-sidebar-tabs-switch::after {
  content: "";
  position: absolute;
  top: 0.15em;
  left: 0.15em;
  width: 1em;
  height: 1em;
  border-radius: 50%;
  background: var(--mxac-sidebar-tabs-surface);
}
.mxac-root .mxac-sidebar-tabs-switch[data-on] {
  background: var(--mxac-sidebar-tabs-color);
}
.mxac-root .mxac-sidebar-tabs-switch[data-on]::after {
  transform: translateX(1em);
}
`;

const vars = (values: Record<string, string | number>) => values as CSSProperties;

const BARS = [34, 52, 41, 66, 58, 92, 74, 48];
const SWATCHES = [
  ["135deg", "#ff8a5c", "#ffd36e"],
  ["160deg", "#3ec6b5", "#12708a"],
  ["200deg", "#8c7bff", "#ff9ecb"],
  ["145deg", "#1c4f9c", "#63c7ff"],
] as const;

export const SIDEBAR_TABS_ITEMS: readonly SidebarTabsItem[] = [
  {
    label: "Overview",
    icon: "home",
    title: "A good week so far",
    text: "Visits are up by a third and every project is on schedule.",
    content: (
      <div className="mxac-sidebar-tabs-art mxac-sidebar-tabs-bars" aria-hidden="true">
        {BARS.map((size, index) => (
          <span key={index} style={vars({ "--mxac-sidebar-tabs-size": size })} />
        ))}
      </div>
    ),
  },
  {
    label: "Messages",
    icon: "chat",
    title: "Two new replies",
    text: "Mara and Jon answered while you were away.",
    content: (
      <div className="mxac-sidebar-tabs-art mxac-sidebar-tabs-chat">
        <span>The cover looks great. Ship it?</span>
        <span>On its way this afternoon.</span>
      </div>
    ),
  },
  {
    label: "Gallery",
    icon: "image",
    title: "Colour studies",
    text: "Four new pieces, ready to share with the team.",
    content: (
      <div className="mxac-sidebar-tabs-art mxac-sidebar-tabs-swatches" aria-hidden="true">
        {SWATCHES.map(([angle, a, b]) => (
          <span
            key={a}
            style={vars({
              "--mxac-sidebar-tabs-angle": angle,
              "--mxac-sidebar-tabs-a": a,
              "--mxac-sidebar-tabs-b": b,
            })}
          />
        ))}
      </div>
    ),
  },
  {
    label: "Saved",
    icon: "heart",
    title: "Kept for later",
    text: "The things you keep coming back to, in one place.",
    content: (
      <div className="mxac-sidebar-tabs-art mxac-sidebar-tabs-rows">
        <span>
          <span>Notes on lighting</span>
          <span className="mxac-sidebar-tabs-note">4 min</span>
        </span>
        <span>
          <span>Paper and grain</span>
          <span className="mxac-sidebar-tabs-note">7 min</span>
        </span>
      </div>
    ),
  },
  {
    label: "Settings",
    icon: "settings",
    title: "Make it yours",
    text: "Choose what you hear about, and when.",
    content: (
      <div className="mxac-sidebar-tabs-art mxac-sidebar-tabs-rows" aria-hidden="true">
        <span>
          <span>Weekly summary</span>
          <span className="mxac-sidebar-tabs-switch" data-on="" />
        </span>
        <span>
          <span>Sounds</span>
          <span className="mxac-sidebar-tabs-switch" />
        </span>
      </div>
    ),
  },
];
