/** Line drawings in the section's own text colour, one per section, repeating after five. */
const ART = [
  // Sun over a fjord.
  <>
    <circle cx="100" cy="92" r="34" fill="currentColor" />
    {[50, 66, 82].map((r) => (
      <circle key={r} cx="100" cy="92" r={r} opacity={0.75 - (r - 50) / 75} />
    ))}
    <path
      d="M8 150 52 98l24 28 30-42 40 48 16-17 30 35Z"
      fill="currentColor"
      stroke="none"
      opacity=".28"
    />
    <path d="M8 150h184M30 163h72M118 163h46M58 176h84" />
  </>,
  // Four people around one table.
  <>
    <rect x="62" y="62" width="76" height="76" rx="22" fill="currentColor" opacity=".24" />
    {[
      [100, 38],
      [162, 100],
      [100, 162],
      [38, 100],
    ].map(([x, y], index) => (
      <circle
        key={index}
        cx={x}
        cy={y}
        r="23"
        fill="currentColor"
        fillOpacity={index === 0 ? 1 : 0.16}
      />
    ))}
    <path d="M100 82v36M82 100h36" />
  </>,
  // Stacked sheets.
  <>
    <path d="m100 96 78 38-78 38-78-38Z" fill="currentColor" fillOpacity=".14" />
    <path d="m100 64 78 38-78 38-78-38Z" fill="currentColor" fillOpacity=".3" />
    <path d="m100 30 78 38-78 38-78-38Z" fill="currentColor" />
  </>,
  // A wall of frames.
  <>
    <rect x="20" y="28" width="74" height="92" rx="12" fill="currentColor" />
    <rect x="106" y="28" width="74" height="42" rx="12" fill="currentColor" fillOpacity=".18" />
    <rect x="106" y="82" width="74" height="92" rx="12" fill="currentColor" fillOpacity=".36" />
    <rect x="20" y="132" width="74" height="42" rx="12" />
    <path d="m106 156 24-28 18 20 12-13 20 22" />
    <circle cx="124" cy="104" r="7" fill="currentColor" />
  </>,
  // A letter on its way.
  <>
    <rect x="34" y="58" width="132" height="92" rx="16" fill="currentColor" />
    <path className="mxac-scroll-spy-nav-fold" d="m46 76 46 36q8 6 16 0l46-36" strokeWidth="5" />
    <path d="M6 84h16M0 104h22M10 124h12M100 40V18M128 42l10-18M72 42 62 24" />
  </>,
];

export function ScrollSpyNavArt({ index }: { index: number }) {
  return (
    <svg
      className="mxac-scroll-spy-nav-art"
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ART[index % ART.length]}
    </svg>
  );
}
