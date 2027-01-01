import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { showcaseItems } from "./showcaseItems";
import { itemBySlug, sections } from "./site/catalogue";
import { Detail } from "./site/Detail";
import { Gallery } from "./site/Gallery";
import { currentTheme, toggleTheme } from "./site/theme";

const SITE_TITLE = "Awesome Components · Mihrimatrix";

/** Any address that is no component shows the gallery; this one is used for links to it. */
const HOME = "katalog";

const itemInAddress = () => itemBySlug(window.location.hash.slice(1));

const isSection = (id: string) => sections.some((section) => section.id === id);

function openRandom() {
  const others = showcaseItems.filter((item) => item !== itemInAddress());
  const item = others[Math.floor(Math.random() * others.length)];
  if (item) window.location.hash = item.slug;
}

/** `/` jumps to the search field, as on most documentation sites. */
function useSearchShortcut() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      // Previews have keyboard controls and fields of their own.
      if (target.closest("input, textarea, select, [contenteditable], .mxac-root")) return;
      event.preventDefault();
      ref.current?.focus();
      ref.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return ref;
}

export default function App() {
  const [item, setItem] = useState(itemInAddress);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState(currentTheme);
  const searchRef = useSearchShortcut();
  /** Where the gallery was left: scroll position and the card that was opened. */
  const left = useRef<{ top: number; slug: string } | null>(null);
  const shown = useRef(item);

  useEffect(() => {
    // The browser would restore positions of a page that is no longer (or not yet) there.
    window.history.scrollRestoration = "manual";
    const onHash = () => {
      const next = itemInAddress();
      if (next && !shown.current) left.current = { top: window.scrollY, slug: next.slug };
      shown.current = next;
      setItem(next);
      // A link to a category leads to its shelf, which the search results would hide.
      if (isSection(window.location.hash.slice(1))) setQuery("");
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useLayoutEffect(() => {
    document.title = item ? `${item.title} · Awesome Components` : SITE_TITLE;
    if (item) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const section = document.getElementById(window.location.hash.slice(1));
    if (section) {
      section.scrollIntoView({ behavior: "instant" });
    } else if (left.current) {
      window.scrollTo({ top: left.current.top, behavior: "instant" });
      document
        .querySelector<HTMLElement>(`[data-slug="${left.current.slug}"]`)
        ?.focus({ preventScroll: true });
    }
  }, [item]);

  const search = (value: string) => {
    setQuery(value);
    if (item) {
      left.current = null;
      window.location.hash = HOME;
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const goHome = () => {
    setQuery("");
    left.current = null;
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="site">
      <header className="top">
        <a className="brand" href={`#${HOME}`} onClick={goHome}>
          Awesome Components
        </a>
        <search className="search">
          <input
            type="search"
            ref={searchRef}
            value={query}
            onChange={(event) => search(event.target.value)}
            placeholder={`${showcaseItems.length} bileşende ara`}
            aria-label="Bileşen ara"
            aria-keyshortcuts="/"
          />
          <span className="search-key" aria-hidden="true">
            /
          </span>
        </search>
        <div className="top-links">
          <button type="button" onClick={openRandom}>
            Rastgele
          </button>
          <button type="button" onClick={() => setTheme(toggleTheme())}>
            {theme === "dark" ? "Açık tema" : "Koyu tema"}
          </button>
          <a href="https://github.com/MihrimatriX/awesome-web-components">GitHub</a>
        </div>
      </header>
      {item ? (
        <Detail item={item} key={item.slug} />
      ) : (
        <Gallery query={query} onClear={() => search("")} />
      )}
    </div>
  );
}
