import { useEffect, useMemo, useState } from "react";
import { showcaseItems } from "../showcaseItems";
import { Card } from "./Card";
import { CopyButton } from "./Code";
import { searchItems, sections } from "./catalogue";

const INSTALL = "npm install awesome-web-components";

/** The section under the top third of the window. */
function useCurrentSection(enabled: boolean): string {
  const [current, setCurrent] = useState(sections[0]?.id ?? "");
  useEffect(() => {
    if (!enabled) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting);
        if (entered) setCurrent(entered.target.id);
      },
      { rootMargin: "-25% 0px -74% 0px" },
    );
    for (const section of document.querySelectorAll(".shelf[id]")) observer.observe(section);
    return () => observer.disconnect();
  }, [enabled]);
  return current;
}

function CategoryNav({ current }: { current: string }) {
  // On narrow screens the list is a sideways strip: keep the current name in sight.
  useEffect(() => {
    const link = document.querySelector<HTMLElement>(`.rail a[href="#${current}"]`);
    const strip = link?.closest<HTMLElement>(".rail");
    if (!link || !strip || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({
      left: link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [current]);

  return (
    <nav className="rail" aria-label="Kategoriler">
      {sections.map(({ id, name, items }) => (
        <a href={`#${id}`} aria-current={current === id ? "true" : undefined} key={id}>
          {name} <span>{items.length}</span>
        </a>
      ))}
    </nav>
  );
}

export function Gallery({ query, onClear }: { query: string; onClear: () => void }) {
  const searching = query.trim().length > 0;
  const found = useMemo(() => (searching ? searchItems(query) : []), [query, searching]);
  const current = useCurrentSection(!searching);

  if (searching) {
    return (
      <main className="gallery gallery-search">
        <section className="shelf">
          <h1 className="shelf-title" aria-live="polite">
            “{query.trim()}” <span>{found.length} sonuç</span>
          </h1>
          {found.length > 0 ? (
            <div className="cards">
              {found.map((item) => (
                <Card item={item} key={item.slug} />
              ))}
            </div>
          ) : (
            <div className="nothing">
              <p>
                Bu aramaya uyan bileşen yok. “kart”, “canvas” ya da “kaydırma” gibi daha genel bir
                kelime dene.
              </p>
              <button type="button" className="button" onClick={onClear}>
                Aramayı temizle
              </button>
            </div>
          )}
        </section>
      </main>
    );
  }

  return (
    <div className="gallery">
      <CategoryNav current={current} />
      <main>
        <header className="intro">
          <h1>{showcaseItems.length} hareketli React bileşeni</h1>
          <p>
            Beğendiğini aç, ayarlarıyla oyna, kodunu kopyala. CSS import etmen gerekmez; her bileşen
            konduğu kutuya uyar.
          </p>
          <div className="install">
            <code>{INSTALL}</code>
            <CopyButton value={INSTALL} label="Kurulum komutunu kopyala" />
          </div>
        </header>
        {sections.map(({ id, name, items }) => (
          <section className="shelf" id={id} aria-labelledby={`${id}-title`} key={id}>
            <h2 className="shelf-title" id={`${id}-title`}>
              {name} <span>{items.length}</span>
            </h2>
            <div className="cards">
              {items.map((item) => (
                <Card item={item} key={item.slug} />
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
