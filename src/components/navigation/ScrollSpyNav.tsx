"use client";

import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EffectRoot } from "../core/EffectRoot";
import { useLatest, useMotionPaused } from "../core/hooks";
import { observeResize, observeVisibility } from "../core/observe";
import type { BaseProps } from "../core/types";
import { clamp } from "../core/utils";
import { ScrollSpyNavArt } from "./ScrollSpyNavArt";
import { styles } from "./ScrollSpyNavStyles";

export interface ScrollSpyNavSection {
  /** Text of the link in the bar. */
  label: string;
  title?: string;
  text?: string;
  /** Background of the section, and so of its tab. */
  color: string;
  /** Text colour on `color`. Picked from the brightness of a hex `color` when left out. */
  ink?: string;
  /** Replaces the built-in title, text and drawing. */
  content?: ReactNode;
}

export interface ScrollSpyNavProps extends BaseProps {
  /** The sections of the page, one link each. @default five demo sections */
  sections?: ScrollSpyNavSection[];
  /** Left side of the bar: text or any node. @default "Nordlys" */
  logo?: ReactNode;
  /** Background of the bar. @default "#15171c" */
  navColor?: string;
  /** Visit the sections one by one until someone scrolls, clicks or uses a key. @default true */
  autoPlay?: boolean;
  /** Called with the index of the section that just became active. */
  onActiveChange?: (index: number) => void;
}

const DEFAULT_SECTIONS: ScrollSpyNavSection[] = [
  {
    label: "Home",
    title: "Hello, north.",
    text: "Scroll this page. The tab opens into the section you are reading.",
    color: "#2f6bff",
  },
  {
    label: "About",
    title: "Small by choice.",
    text: "Four people, one studio, and no meetings before ten.",
    color: "#ff5a4f",
  },
  {
    label: "Services",
    title: "Made to last.",
    text: "Identity, interfaces and the quiet details in between.",
    color: "#12b886",
  },
  {
    label: "Work",
    title: "Selected pieces.",
    text: "Thirty-one projects we would happily start again.",
    color: "#7a4dff",
  },
  {
    label: "Contact",
    title: "Say hello.",
    text: "Tell us what you are building. We answer within a day.",
    color: "#ffb31f",
  },
];

const TOUR_DELAY = 3200;
const PREFIX = "mxac-scroll-spy-nav";
const MOVES_PAGE = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

function inkFor(color: string): string {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color)?.[1];
  if (!hex) return "#ffffff";
  const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
  const channel = (at: number) => (Number.parseInt(full.slice(at, at + 2), 16) / 255) ** 2.2;
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  // Above this brightness the dark ink has more contrast than white.
  return luminance > 0.2 ? "#16181d" : "#ffffff";
}

const inkOf = (section: ScrollSpyNavSection) => section.ink ?? inkFor(section.color);

/** A small page whose dark bar has one coloured tab, grown out of the section being read. */
export function ScrollSpyNav({
  sections = DEFAULT_SECTIONS,
  logo = "Nordlys",
  navColor = "#15171c",
  autoPlay = true,
  onActiveChange,
  paused,
  respectReducedMotion,
  ...rest
}: ScrollSpyNavProps) {
  const stopped = useMotionPaused(paused, respectReducedMotion);
  const id = useId();
  const [active, setActive] = useState(0);
  const [touring, setTouring] = useState(true);
  const navRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  /** Section a click is scrolling to. Until it arrives, sections passed on the way don't count. */
  const target = useRef<number | null>(null);
  /** Section right below the bar, and the one before it: the tab changes from one to the other. */
  const [below, setBelow] = useState({ index: 0, from: 0 });
  /** Where the page is, free of pixels, so a resize can put it back. */
  const place = useRef({ index: 0, part: 0 });
  const travel = useRef({ top: 0, down: true });
  const linksRef = useRef<HTMLDivElement>(null);

  const reported = useRef(0);

  const count = sections.length;
  const current = clamp(active, 0, Math.max(0, count - 1));
  const tabSection = sections[below.index] ?? sections[0];
  const tabColor = tabSection?.color;

  const activate = (index: number) => {
    if (index === reported.current) return;
    reported.current = index;
    setActive(index);
    onActiveChange?.(index);
  };

  const update = () => {
    const page = pageRef.current;
    if (!page) return;
    const nodes = page.children as HTMLCollectionOf<HTMLElement>;
    if (page.scrollTop !== travel.current.top) {
      travel.current = { top: page.scrollTop, down: page.scrollTop > travel.current.top };
    }
    const top = page.scrollTop + 1;
    let index = 0;
    while (index < count - 1 && nodes[index + 1]!.offsetTop <= top) index += 1;
    const node = nodes[index];
    if (!node) return;
    place.current = { index, part: (page.scrollTop - node.offsetTop) / node.offsetHeight };

    for (const each of nodes) {
      const offset = clamp((each.offsetTop - top) / Math.max(1, page.clientHeight), -1, 1);
      each.style.setProperty(`--${PREFIX}-offset`, stopped ? "0" : offset.toFixed(3));
    }
    if (index !== below.index) setBelow({ index, from: below.index });
    if (target.current === null) activate(index);
  };
  const latest = useLatest(update);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new sections can be taller or fewer
  useLayoutEffect(() => latest.current(), [sections, stopped, latest]);

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;
    return observeResize(page, () => {
      // Setting scrollTop ends a jump that is under way, so go straight to where it was heading.
      const { index, part } =
        target.current === null ? place.current : { index: target.current, part: 0 };
      const node = page.children[index] as HTMLElement | undefined;
      if (node) page.scrollTop = node.offsetTop + part * node.offsetHeight;
      latest.current();
    });
  }, [latest]);

  const arrive = () => {
    const jumped = target.current !== null;
    target.current = null;
    latest.current();
    const page = pageRef.current;
    if (jumped || !page) return;
    // Scrolled almost to the next section: go the rest of the way, or a thin strip of the old
    // one would stay under the bar and hold on to the tab.
    const { index } = place.current;
    const goal = travel.current.down ? index + 1 : index;
    const node = page.children[goal] as HTMLElement | undefined;
    const rest = node ? Math.abs(node.offsetTop - page.scrollTop) : 0;
    if (rest >= 2 && rest < page.clientHeight * 0.14) goTo(goal);
  };
  // Older Safari versions have no scrollend event.
  const idle = useRef(0);
  useEffect(() => () => window.clearTimeout(idle.current), []);
  const onScroll = () => {
    update();
    if ("onscrollend" in window) return;
    clearTimeout(idle.current);
    idle.current = setTimeout(arrive, 160) as unknown as number;
  };

  const goTo = (index: number) => {
    const page = pageRef.current;
    const node = page?.children[index] as HTMLElement | undefined;
    if (!page || !node) return;
    const top = Math.min(node.offsetTop, page.scrollHeight - page.clientHeight);
    activate(index);
    if (Math.abs(page.scrollTop - top) < 2) return;
    target.current = index;
    page.scrollTo({ top, behavior: stopped ? "instant" : "smooth" });
  };

  // Keeps the active link in view when the bar scrolls sideways.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new active link moves the bar
  useEffect(() => {
    const links = linksRef.current;
    if (!links || links.scrollWidth <= links.clientWidth) return;
    const middle = ((current + 0.5) / count) * links.scrollWidth;
    links.scrollTo({
      left: middle - links.clientWidth / 2,
      behavior: stopped ? "instant" : "smooth",
    });
  }, [current, count]);

  const follow = () => {
    target.current = null;
    setTouring(false);
  };

  const next = useLatest(() => goTo((current + 1) % count));
  const tour = autoPlay && touring && !stopped && count > 1;
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !tour) return undefined;
    let timer = 0;
    const stop = observeVisibility(nav, (visible) => {
      window.clearInterval(timer);
      if (!visible) return;
      timer = window.setInterval(() => {
        // Nobody likes a page that moves under the cursor.
        if (!nav.parentElement?.matches(":hover")) next.current();
      }, TOUR_DELAY);
    });
    return () => {
      stop();
      window.clearInterval(timer);
    };
  }, [tour, next]);

  const onLinkClick = (index: number) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setTouring(false);
    goTo(index);
  };

  return (
    <EffectRoot
      {...rest}
      defaultHeight={420}
      label="Page with a navigation bar that follows the scroll position"
      defaultRole="group"
      styles={styles}
      stopped={stopped}
      motionAlways={respectReducedMotion === false}
      cssVars={{
        [`--${PREFIX}-bar`]: navColor,
        [`--${PREFIX}-bar-ink`]: inkFor(navColor),
        [`--${PREFIX}-count`]: Math.max(1, count),
        [`--${PREFIX}-active`]: current,
        [`--${PREFIX}-to`]: tabColor,
        // A jump passes other sections, so the text follows the colour in the tab, not its own.
        [`--${PREFIX}-to-ink`]: tabSection && inkOf(tabSection),
        [`--${PREFIX}-from`]: sections[below.from]?.color ?? tabColor,
      }}
    >
      <div className={PREFIX}>
        <nav className={`${PREFIX}-bar`} ref={navRef} aria-label="Sections">
          {logo ? <div className={`${PREFIX}-logo`}>{logo}</div> : null}
          <div className={`${PREFIX}-links`} ref={linksRef}>
            <div className={`${PREFIX}-track`}>
              <span className={`${PREFIX}-tab`} aria-hidden="true">
                <span className={`${PREFIX}-shape`}>
                  {/* A new key starts the pour again. */}
                  <span className={`${PREFIX}-pour`} key={below.index} />
                </span>
              </span>
              {sections.map((section, index) => (
                <a
                  key={`${section.label}-${index}`}
                  className={`${PREFIX}-link`}
                  href={`#${id}-${index}`}
                  aria-current={index === current ? "location" : undefined}
                  onClick={onLinkClick(index)}
                >
                  <span>{section.label}</span>
                </a>
              ))}
            </div>
          </div>
        </nav>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: listens only to tell people from the tour */}
        <div
          className={`${PREFIX}-page`}
          ref={pageRef}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area has to be reachable by keyboard
          tabIndex={0}
          onScroll={onScroll}
          onScrollEnd={arrive}
          onWheel={follow}
          onPointerDown={follow}
          onKeyDown={(event) => {
            if (MOVES_PAGE.has(event.key)) follow();
          }}
        >
          {sections.map((section, index) => (
            <section
              key={`${section.label}-${index}`}
              id={`${id}-${index}`}
              className={`${PREFIX}-section`}
              aria-label={section.label}
              style={
                {
                  [`--${PREFIX}-color`]: section.color,
                  [`--${PREFIX}-ink`]: inkOf(section),
                } as CSSProperties
              }
            >
              {section.content ?? (
                <div className={`${PREFIX}-content`}>
                  <div className={`${PREFIX}-copy`}>
                    <h3 className={`${PREFIX}-title`}>{section.title ?? section.label}</h3>
                    {section.text ? <p className={`${PREFIX}-text`}>{section.text}</p> : null}
                  </div>
                  <ScrollSpyNavArt index={index} />
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </EffectRoot>
  );
}
