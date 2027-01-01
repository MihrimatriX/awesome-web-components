import type { ReactNode } from "react";

/** Figures drawn on the cards; each one is built from as many parts as its place in the list. */
export const PLAYING_CARD_SHAPES = [
  "eclipse",
  "moons",
  "trefoil",
  "petals",
  "flower",
  "cube",
  "sun",
  "compass",
] as const;

export type PlayingCardShape = (typeof PLAYING_CARD_SHAPES)[number];

const around = (count: number, draw: (angle: number, index: number) => ReactNode, start = 0) =>
  Array.from({ length: count }, (_, index) => draw(start + (index * 360) / count, index));

/** Every figure sits around 0,0 and reaches about 30 units out. "ink" and "shade" are CSS classes. */
const FIGURES: Record<PlayingCardShape, ReactNode> = {
  eclipse: (
    <>
      <circle className="mxac-playing-card-fan-ink" r="29" />
      <circle className="mxac-playing-card-fan-shade" cx="6" cy="6" r="20" />
      <circle className="mxac-playing-card-fan-ink" cx="12" cy="12" r="9" />
    </>
  ),
  moons: (
    <>
      <path className="mxac-playing-card-fan-ink" d="M-28-2a20 20 0 0 1 40 0Z" />
      <path className="mxac-playing-card-fan-ink" d="M28 2a20 20 0 0 1-40 0Z" />
      <path className="mxac-playing-card-fan-shade" d="M-16-2a8 8 0 0 1 16 0Z" />
      <path className="mxac-playing-card-fan-shade" d="M16 2a8 8 0 0 1-16 0Z" />
      <circle className="mxac-playing-card-fan-ink" cx="21" cy="-13" r="5" />
      <circle className="mxac-playing-card-fan-ink" cx="-21" cy="13" r="5" />
    </>
  ),
  trefoil: (
    <>
      {around(3, (angle) => (
        <g key={angle} transform={`rotate(${angle}) translate(0 -14.5)`}>
          <circle className="mxac-playing-card-fan-ink" r="14.5" />
          <circle className="mxac-playing-card-fan-shade" r="7" />
        </g>
      ))}
      <path
        className="mxac-playing-card-fan-ink"
        d="M0 11 9.5-5.5h-19Z"
        transform="translate(0 -1)"
      />
    </>
  ),
  petals: (
    <>
      {around(
        4,
        (angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path
              className="mxac-playing-card-fan-ink"
              d="M0-2C-15-12-14-26 0-36 14-26 15-12 0-2Z"
            />
            <path className="mxac-playing-card-fan-shade" d="M0-8c-6-6-6-13 0-19 6 6 6 13 0 19Z" />
          </g>
        ),
        45,
      )}
      <path className="mxac-playing-card-fan-ink" d="M0-7 7 0 0 7-7 0Z" />
    </>
  ),
  flower: (
    <>
      {around(5, (angle) => (
        <ellipse
          key={angle}
          className="mxac-playing-card-fan-ink"
          cy="-18"
          rx="10.5"
          ry="14"
          transform={`rotate(${angle})`}
        />
      ))}
      {around(
        5,
        (angle) => (
          <circle
            key={angle}
            className="mxac-playing-card-fan-shade"
            cy="-19"
            r="3.4"
            transform={`rotate(${angle})`}
          />
        ),
        36,
      )}
      <circle className="mxac-playing-card-fan-shade" r="9.5" />
      <circle className="mxac-playing-card-fan-ink" r="4" />
    </>
  ),
  cube: (
    <>
      <path className="mxac-playing-card-fan-ink" d="M0-32 27.7-16 0 0-27.7-16Z" />
      <path
        className="mxac-playing-card-fan-ink"
        d="M-27.7-16 0 0v32l-27.7-16Z"
        fillOpacity="0.72"
      />
      <path className="mxac-playing-card-fan-shade" d="M27.7-16 0 0v32l27.7-16Z" />
      <path className="mxac-playing-card-fan-shade" d="M0-23.5 13-16 0-8.5-13-16Z" />
      <path className="mxac-playing-card-fan-shade" d="M-20.5-3.5-7 4.3v15.5L-20.5 12Z" />
      <path className="mxac-playing-card-fan-ink" d="M20.5-3.5 7 4.3v15.5L20.5 12Z" />
    </>
  ),
  sun: (
    <>
      {around(7, (angle) => (
        <path
          key={angle}
          className="mxac-playing-card-fan-ink"
          d="M0-34 7.6-15h-15.2Z"
          transform={`rotate(${angle})`}
        />
      ))}
      <circle className="mxac-playing-card-fan-ink" r="14.5" />
      <circle className="mxac-playing-card-fan-shade" r="10.5" />
      <circle className="mxac-playing-card-fan-ink" cx="3.2" cy="-3.2" r="6.8" />
    </>
  ),
  compass: (
    <>
      {around(
        4,
        (angle) => (
          <path
            key={angle}
            className="mxac-playing-card-fan-shade"
            d="M0-26 6.5-6.5h-13Z"
            transform={`rotate(${angle})`}
          />
        ),
        45,
      )}
      {around(4, (angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path className="mxac-playing-card-fan-ink" d="M0-35 8-8 0 0-8-8Z" />
          <path className="mxac-playing-card-fan-shade" d="M0-29 5.4-8.5 0-3Z" />
        </g>
      ))}
    </>
  ),
};

/** The printed side of a card. */
export function PlayingCardFigure({ shape }: { shape: PlayingCardShape }) {
  return (
    <svg
      className="mxac-playing-card-fan-figure"
      viewBox="-37 -52 74 104"
      aria-hidden="true"
      focusable="false"
    >
      {FIGURES[shape] ?? FIGURES.eclipse}
    </svg>
  );
}
