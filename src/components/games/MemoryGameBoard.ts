import { seededRandom } from "../core/utils";

export interface MemoryState {
  /** Structural inputs of this deal; another value means the board must be dealt again. */
  key: string;
  /** Counts the deals, so the cards fly in again. */
  deal: number;
  /** Which picture lies on each card. */
  faces: readonly number[];
  /** Picture drawn on each card. It follows `faces` only when a card opens, so nothing swaps in sight. */
  shown: readonly number[];
  /** Cards lying open without a partner, two at most. */
  open: readonly number[];
  /** Cards already paired, in the order they were found. */
  matched: readonly number[];
  moves: number;
  seconds: number;
  /** The automatic demo is playing; the real game starts covered. */
  demo: boolean;
  message: string;
}

/** Fisher-Yates: every arrangement is equally likely. */
export function dealFaces(pairs: number, seed: number): number[] {
  const faces = Array.from({ length: pairs * 2 }, (_, index) => index >> 1);
  const random = seededRandom(seed);
  for (let at = faces.length - 1; at > 0; at -= 1) {
    const other = Math.floor(random() * (at + 1));
    [faces[at], faces[other]] = [faces[other]!, faces[at]!];
  }
  return faces;
}

export const partnerOf = (faces: readonly number[], card: number): number =>
  faces.findIndex((face, other) => face === faces[card] && other !== card);

/** Turns a card over. Returns the same state when that card cannot be opened. */
export function flipCard(state: MemoryState, card: number): MemoryState {
  if (state.matched.includes(card) || state.open.includes(card)) {
    return state;
  }
  // A third card covers a wrong pair at once; nobody has to wait for it.
  const open = state.open.length === 2 ? [] : state.open;
  const shown = state.shown.map((face, at) => (at === card ? state.faces[card]! : face));
  const first = open[0];
  if (first === undefined) return { ...state, shown, open: [card] };
  const moves = state.moves + 1;
  if (state.faces[first] === state.faces[card]) {
    return { ...state, shown, open: [], matched: [...state.matched, first, card], moves };
  }
  return { ...state, shown, open: [first, card], moves };
}

/** The board the demo starts from: a game in progress, one click before the next pair. */
export function demoStart(state: MemoryState): MemoryState {
  const first = Math.floor(state.faces.length * 0.3);
  const found: number[] = [];
  for (let card = first; found.length < 4 && card < state.faces.length; card += 1) {
    if (!found.includes(card)) found.push(card, partnerOf(state.faces, card));
  }
  const next = state.faces.findIndex((_, card) => !found.includes(card));
  return {
    ...state,
    shown: state.faces,
    matched: found,
    open: next < 0 ? [] : [next],
    moves: 3,
    demo: true,
  };
}

/** One beat of the demo: mostly lucky, sometimes wrong, and it starts over once all are found. */
export function demoStep(state: MemoryState): MemoryState {
  if (state.matched.length === state.faces.length) {
    return { ...demoStart({ ...state, open: [], matched: [] }), deal: state.deal + 1 };
  }
  if (state.open.length === 2) return { ...state, open: [] };
  const covered = state.faces
    .map((_, card) => card)
    .filter((card) => !state.matched.includes(card) && !state.open.includes(card));
  const first = state.open[0];
  if (first === undefined) {
    return flipCard(state, covered[(state.moves * 5 + 2) % covered.length]!);
  }
  const wrong = covered.filter((card) => state.faces[card] !== state.faces[first]);
  const miss = state.moves % 3 === 1 && wrong.length > 0;
  return flipCard(
    state,
    miss ? wrong[(state.moves * 7) % wrong.length]! : partnerOf(state.faces, first),
  );
}

/** Columns that give `count` cards the most room in a board that is `ratio` times as wide as tall. */
export function bestColumns(count: number, ratio: number): number {
  let best = 1;
  let bestArea = 0;
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const width = Math.min(ratio / columns, (1 / rows) * 0.94);
    const height = Math.min(1 / rows, width * 1.42);
    // Gaps in the last row look like missing cards, so a full grid is worth a bit of size.
    const area = width * height * (count % columns === 0 ? 1 : 0.72);
    if (area > bestArea) {
      best = columns;
      bestArea = area;
    }
  }
  return best;
}
