export type TicTacToeMark = "x" | "o";
export type Cells = readonly (TicTacToeMark | null)[];
export type TicTacToeLevel = "easy" | "normal" | "hard";

export const EMPTY: Cells = Array.from({ length: 9 }, () => null);

export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export interface RoundEnd {
  /** `null` is a draw. */
  winner: TicTacToeMark | null;
  /** Index into `LINES`, -1 for a draw. */
  line: number;
}

export const otherMark = (mark: TicTacToeMark): TicTacToeMark => (mark === "x" ? "o" : "x");

/** `null` while the round is still open. */
export function findEnd(cells: Cells): RoundEnd | null {
  const line = LINES.findIndex(
    ([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c],
  );
  if (line >= 0) return { winner: cells[LINES[line]![0]]!, line };
  return cells.every(Boolean) ? { winner: null, line: -1 } : null;
}

export const putMark = (cells: Cells, cell: number, mark: TicTacToeMark): Cells =>
  cells.map((old, at) => (at === cell ? mark : old));

export const emptyCells = (cells: Cells): number[] =>
  cells.flatMap((mark, at) => (mark ? [] : [at]));

/** Full search; nine cells are few enough to look at every game. */
function outlook(cells: Cells, turn: TicTacToeMark, me: TicTacToeMark, depth: number): number {
  const end = findEnd(cells);
  if (end) {
    if (!end.winner) return 0;
    return end.winner === me ? 10 - depth : depth - 10;
  }
  const scores = emptyCells(cells).map((cell) =>
    outlook(putMark(cells, cell, turn), otherMark(turn), me, depth + 1),
  );
  return turn === me ? Math.max(...scores) : Math.min(...scores);
}

/** The computer's move. "easy" often plays anywhere, "normal" sees wins and threats, "hard" never loses. */
export function chooseCell(
  cells: Cells,
  me: TicTacToeMark,
  level: TicTacToeLevel,
  random: () => number = Math.random,
): number {
  const free = emptyCells(cells);
  const anyOf = (list: readonly number[]) => list[Math.floor(random() * list.length)]!;
  // The first two moves need no search: the middle, or else a corner, is always right.
  if (level === "hard" && free.length < 8) {
    const scores = free.map((cell) => outlook(putMark(cells, cell, me), otherMark(me), me, 1));
    const best = Math.max(...scores);
    return anyOf(free.filter((_, at) => scores[at] === best));
  }
  if (level === "easy" && random() < 0.6) return anyOf(free);
  for (const mark of [me, otherMark(me)]) {
    const wins = free.filter((cell) => findEnd(putMark(cells, cell, mark))?.winner === mark);
    if (wins.length > 0) return wins[0]!;
  }
  if (free.includes(4)) return 4;
  const corners = free.filter((cell) => cell % 2 === 0);
  return anyOf(corners.length > 0 ? corners : free);
}

/** Rounds the demo plays, as cells in the order they are filled. X always starts. */
const DEMO_ROUNDS: readonly (readonly number[])[] = [
  [4, 1, 0, 8, 6, 3, 2],
  [0, 4, 2, 1, 6, 7],
  [6, 0, 8, 7, 2, 4, 5],
  [6, 4, 8, 7, 1, 3, 5, 2, 0],
];
const DEMO_REST = 4;

export interface DemoPlace {
  round: number;
  /** Marks on the board; counts on past the last one while the result stands. */
  step: number;
}

export const DEMO_START: DemoPlace = { round: 0, step: 6 };

export function demoCells({ round, step }: DemoPlace): Cells {
  const order = DEMO_ROUNDS[round % DEMO_ROUNDS.length]!;
  const cells = [...EMPTY];
  order.slice(0, step).forEach((cell, at) => {
    cells[cell] = at % 2 === 0 ? "x" : "o";
  });
  return cells;
}

export function nextDemoPlace({ round, step }: DemoPlace): DemoPlace {
  const length = DEMO_ROUNDS[round % DEMO_ROUNDS.length]!.length;
  return step >= length + DEMO_REST ? { round: round + 1, step: 0 } : { round, step: step + 1 };
}

/** Rounds won so far in the demo. */
export function demoScore({ round, step }: DemoPlace): Record<TicTacToeMark, number> {
  const score = { x: 0, o: 0 };
  for (let at = 0; at <= round; at += 1) {
    const winner = findEnd(demoCells({ round: at, step: at < round ? 9 : step }))?.winner;
    if (winner) score[winner] += 1;
  }
  return score;
}
