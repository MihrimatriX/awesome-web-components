import { useId } from "react";

const CLASS = "mxac-catch-me";
const INK = "#1c0f38";

/** All expressions are drawn at once; the stylesheet shows the one that fits the mood. */
export function CatchMeFace() {
  const id = useId().replace(/[^\w-]/g, "");
  return (
    <svg className={`${CLASS}-face`} viewBox="0 0 120 62" aria-hidden="true">
      <defs>
        {/* The lids are larger than the eyes and only show inside them. */}
        <clipPath id={`${id}-eyes`}>
          <ellipse cx="38" cy="20" rx="15.5" ry="17" />
          <ellipse cx="82" cy="20" rx="15.5" ry="17" />
        </clipPath>
      </defs>
      <g className={`${CLASS}-cheeks`} fill="#ff6fa8">
        <ellipse cx="17" cy="36" rx="9" ry="5.5" />
        <ellipse cx="103" cy="36" rx="9" ry="5.5" />
      </g>
      <g className={`${CLASS}-eyes`} clipPath={`url(#${id}-eyes)`}>
        {[38, 82].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="20" rx="15.5" ry="17" fill="#fff" />
            <g className={`${CLASS}-pupil`}>
              <circle cx={x} cy="20" r="8.6" fill={INK} />
              <circle cx={x - 2.8} cy="16.5" r="3" fill="#fff" />
            </g>
            <path className={`${CLASS}-lid`} d={`M${x - 18} 19V-2h36v21c-8 4-28 4-36 0Z`} />
          </g>
        ))}
      </g>
      <g
        className={`${CLASS}-happy`}
        fill="none"
        stroke={INK}
        strokeWidth="6.5"
        strokeLinecap="round"
      >
        <path d="M24 25c4-14 24-14 28 0" />
        <path d="M68 25c4-14 24-14 28 0" />
      </g>
      <g className={`${CLASS}-mouth`} data-mouth="cheeky">
        <path d="M44 42c10 4 22 4 32 0 0 9-6 16-16 16S44 51 44 42Z" fill={INK} />
        <path d="M54 50c0-3 13-3 13 0v6c0 7-13 7-13 0Z" fill="#ff6f91" />
        <path d="M60.5 50v6" stroke="#d9446b" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g className={`${CLASS}-mouth`} data-mouth="fast">
        <ellipse cx="60" cy="49" rx="8" ry="9" fill={INK} />
        <ellipse cx="60" cy="54" rx="4.6" ry="3" fill="#ff6f91" />
      </g>
      <g className={`${CLASS}-mouth`} data-mouth="tired">
        <path d="M46 52c3-10 25-10 28 0-5 4-23 4-28 0Z" fill={INK} />
        <path d="M54 50h12v7c0 6-12 6-12 0Z" fill="#ff6f91" />
      </g>
      <g className={`${CLASS}-mouth`} data-mouth="caught">
        <path d="M40 38c13 4 27 4 40 0 1 13-7 22-20 22S39 51 40 38Z" fill={INK} />
        <path d="M48 54c5-6 19-6 24 0-3 4-7 6-12 6s-9-2-12-6Z" fill="#ff6f91" />
      </g>
      <g className={`${CLASS}-sweat`} fill="#8fe3ff" stroke="#fff" strokeWidth="1">
        <path d="M10 2c5 7 6 9 6 12a6 6 0 0 1-12 0c0-3 1-5 6-12Z" />
        <path d="M112-4c4 6 5 8 5 10a5 5 0 0 1-10 0c0-2 1-4 5-10Z" />
      </g>
    </svg>
  );
}
