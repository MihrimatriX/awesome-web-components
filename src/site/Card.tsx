import { type CSSProperties, Suspense, useEffect, useRef, useState } from "react";
import type { ShowcaseItem } from "../showcase/types";
import { POSTER_HEIGHT, POSTER_WIDTH, posterUrl } from "./catalogue";

/** A pointer only passing over the card should not start anything. */
const REST_MS = 120;

const matches = (query: string) => window.matchMedia(query).matches;

/** The component itself on top of its still picture, at the picture's size and scaled to fit. */
function LivePicture({ item, width }: { item: ShowcaseItem; width: number }) {
  const { Component } = item;
  return (
    // The sample texts are English: on a Turkish page CSS would uppercase i to İ.
    <div
      className="card-live"
      lang="en"
      inert
      style={
        {
          width: POSTER_WIDTH,
          height: POSTER_HEIGHT,
          "--fit": width / POSTER_WIDTH,
        } as CSSProperties
      }
    >
      <Suspense>
        <Component {...item.preview} height={POSTER_HEIGHT} decorative />
      </Suspense>
    </div>
  );
}

export function Card({ item }: { item: ShowcaseItem }) {
  const pictureRef = useRef<HTMLDivElement>(null);
  const [liveWidth, setLiveWidth] = useState(0);
  const [missing, setMissing] = useState(false);
  const timer = useRef(0);

  const start = () => {
    window.clearTimeout(timer.current);
    if (matches("(prefers-reduced-motion: reduce)")) return;
    timer.current = window.setTimeout(
      () => setLiveWidth(pictureRef.current?.clientWidth ?? 0),
      REST_MS,
    );
  };
  const stop = () => {
    window.clearTimeout(timer.current);
    setLiveWidth(0);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Without a hovering pointer, the card in the middle of the screen plays.
  useEffect(() => {
    const picture = pictureRef.current;
    if (!picture || matches("(hover: hover)")) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer.current);
        if (!entry?.isIntersecting) {
          setLiveWidth(0);
        } else if (!matches("(prefers-reduced-motion: reduce)")) {
          timer.current = window.setTimeout(() => setLiveWidth(picture.clientWidth), REST_MS * 3);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    observer.observe(picture);
    return () => observer.disconnect();
  }, []);

  return (
    // The link lies over the card instead of around it: some live components hold links too.
    <article
      className="card"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") start();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") stop();
      }}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) start();
      }}
      onBlur={stop}
    >
      <div className="card-picture" ref={pictureRef}>
        {missing ? null : (
          <img
            src={posterUrl(item.slug)}
            width={POSTER_WIDTH}
            height={POSTER_HEIGHT}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setMissing(true)}
          />
        )}
        {liveWidth > 0 ? <LivePicture item={item} width={liveWidth} /> : null}
      </div>
      <h3 className="card-name">
        <a href={`#${item.slug}`} data-slug={item.slug}>
          {item.title}
        </a>
        <small>{item.type}</small>
      </h3>
      <p className="card-original">{item.original}</p>
    </article>
  );
}
