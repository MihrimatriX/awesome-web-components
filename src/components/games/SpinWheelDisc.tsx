import { Icon, type IconName } from "../core/icons";

export interface SpinWheelItem {
  label: string;
  /** Chance of this segment compared with the others; 0 never wins. The segments stay equally wide. @default 1 */
  weight?: number;
  /** Fill of the segment. Picked from a palette when left out. */
  color?: string;
  /** Built-in icon above the label. */
  icon?: IconName;
}

export interface DiscItem extends SpinWheelItem {
  color: string;
  ink: string;
}

const CLASS = "mxac-spin-wheel";
/** The disc is drawn in a box from -100 to 100; segments end at this radius. */
const EDGE = 88;
const HUB = 22;

const round = (value: number) => Math.round(value * 100) / 100;

function polar(radius: number, degrees: number): string {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return `${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`;
}

function segmentPath(size: number): string {
  const large = size > 180 ? 1 : 0;
  return `M0 0L${polar(EDGE, -size / 2)}A${EDGE} ${EDGE} 0 ${large} 1 ${polar(EDGE, size / 2)}Z`;
}

/** Splits a label over two lines where that lets the letters be larger. */
function splitLabel(label: string): string[] {
  const words = label.split(/\s+/).filter(Boolean);
  if (words.length < 2) return [label];
  let best = [label];
  let longest = label.length;
  for (let at = 1; at < words.length; at += 1) {
    const lines = [words.slice(0, at).join(" "), words.slice(at).join(" ")];
    const length = Math.max(lines[0]!.length, lines[1]!.length);
    if (length < longest) {
      best = lines;
      longest = length;
    }
  }
  return best;
}

const fontFor = (width: number, letters: number, largest: number) =>
  round(Math.min(largest, width / (Math.max(3, letters) * 0.53)));

function SegmentText({ item, size }: { item: DiscItem; size: number }) {
  const half = (size * Math.PI) / 360;
  // Wide segments carry upright text; narrow ones read from the hub to the rim.
  if (size >= 36) {
    const lines = splitLabel(item.label);
    const lowest = (item.icon ? 42 : 48) + (lines.length > 1 ? 0 : 9);
    const room = 2 * (lowest - 3) * Math.tan(Math.min(half, 0.72)) * 0.9;
    const font = fontFor(
      room,
      Math.max(...lines.map((line) => line.length)),
      size > 70 ? 17 : 11.5,
    );
    const top = item.icon ? 53 : 62;
    return (
      <>
        {item.icon ? (
          <g className={`${CLASS}-icon`} transform="translate(0 -70)" fontSize={19}>
            <g transform="translate(-9.5 -9.5)">
              <Icon name={item.icon} strokeWidth={2.1} />
            </g>
          </g>
        ) : null}
        <text className={`${CLASS}-word`} textAnchor="middle" fontSize={font}>
          {lines.map((line, index) => (
            <tspan x={0} y={round(-top + font * 0.36 + index * font * 1.04)} key={line}>
              {line}
            </tspan>
          ))}
        </text>
      </>
    );
  }
  const start = item.icon ? 65 : 74;
  const font = fontFor(start - HUB - 7, item.label.length, Math.min(9.5, 2 * half * 42));
  return (
    <>
      {item.icon ? (
        <g
          className={`${CLASS}-icon`}
          transform="translate(0 -75)"
          fontSize={round(Math.min(15, 2 * half * 62))}
        >
          <g
            transform={`translate(${-round(Math.min(15, 2 * half * 62) / 2)} ${-round(Math.min(15, 2 * half * 62) / 2)})`}
          >
            <Icon name={item.icon} strokeWidth={2.1} />
          </g>
        </g>
      ) : null}
      <text
        className={`${CLASS}-word`}
        textAnchor="end"
        fontSize={font}
        transform={`translate(0 ${-start}) rotate(-90)`}
        dy="0.35em"
      >
        {item.label}
      </text>
    </>
  );
}

interface DiscProps {
  items: readonly DiscItem[];
  winner: number | null;
  /** Unique on the page, for the gradients. */
  id: string;
}

/** The turning part: segments, labels, pegs, and the winner on top of the dimmed rest. */
export function SpinWheelDisc({ items, winner, id }: DiscProps) {
  const size = 360 / items.length;
  const path = segmentPath(size);
  const segment = (item: DiscItem, index: number) => (
    <g key={index} transform={`rotate(${round(index * size)})`} style={{ color: item.ink }}>
      <path d={path} fill={item.color} />
      <path d={path} fill={`url(#${id}-shade)`} />
      <SegmentText item={item} size={size} />
    </g>
  );
  const won = winner === null ? undefined : items[winner];
  return (
    <svg className={`${CLASS}-svg`} viewBox="-100 -100 200 200" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-shade`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={EDGE}>
          <stop offset="0.2" stopColor="#1a0b2e" stopOpacity="0.2" />
          <stop offset="0.45" stopColor="#1a0b2e" stopOpacity="0" />
          <stop offset="0.9" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#1a0b2e" stopOpacity="0.16" />
        </radialGradient>
      </defs>
      {items.map(segment)}
      {won ? (
        <g key={winner} className={`${CLASS}-won`}>
          <circle r={EDGE} fill="#4a1a6b" opacity={0.44} />
          <g className={`${CLASS}-lit`}>
            {segment(won, winner!)}
            <path
              d={path}
              transform={`rotate(${round(winner! * size)})`}
              fill="none"
              stroke="#fff"
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
          </g>
        </g>
      ) : null}
      {items.map((_, index) => {
        const at = polar(EDGE - 3.2, (index + 0.5) * size).split(" ");
        return (
          <g key={index} transform={`translate(${at[0]} ${at[1]})`}>
            <circle r={2.9} cy={0.9} fill="#1a0b2e" opacity={0.4} />
            <circle r={2.6} fill="#fff7e2" />
            <circle r={1.1} cx={-0.6} cy={-0.6} fill="#fff" />
          </g>
        );
      })}
    </svg>
  );
}
