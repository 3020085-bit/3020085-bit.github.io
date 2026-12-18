export type Difficulty = 'easiest' | 'easier' | 'normal' | 'harder' | 'hardest';

export interface DifficultyOption {
  id: Difficulty;
  label: string;
}

export const DIFFICULTIES: readonly DifficultyOption[] = [
  { id: 'easiest', label: 'Beginner' },
  { id: 'easier', label: 'Easy' },
  { id: 'normal', label: 'Medium' },
  { id: 'harder', label: 'Hard' },
  { id: 'hardest', label: 'Expert' },
];

export const DEFAULT_DIFFICULTY: Difficulty = 'easier';
export const LICHESS_TRAINING_URL = 'https://lichess.org/training';

export interface ChessPuzzle {
  id: string;
  rating: number;
  solution: string[];
  themes: string[];
  fen: string;
  playerColor: 'w' | 'b';
}

interface LichessPuzzleResponse {
  puzzle?: {
    id?: unknown;
    rating?: unknown;
    solution?: unknown;
    themes?: unknown;
    fen?: unknown;
  };
}

function parsePuzzle(payload: unknown): ChessPuzzle {
  const puzzle = (payload as LichessPuzzleResponse)?.puzzle;
  if (!puzzle) throw new Error('Lichess returned no puzzle');

  const { id, rating, solution, themes, fen } = puzzle;
  if (typeof id !== 'string' || !id) throw new Error('Puzzle is missing an id');
  if (typeof fen !== 'string' || !fen) throw new Error('Puzzle is missing a position');
  if (!Array.isArray(solution) || solution.length === 0 || !solution.every((move) => typeof move === 'string')) {
    throw new Error('Puzzle is missing a solution');
  }

  const side = fen.split(' ')[1];
  if (side !== 'w' && side !== 'b') throw new Error('Puzzle position has no side to move');

  return {
    id,
    rating: typeof rating === 'number' ? rating : 0,
    solution: solution as string[],
    themes: Array.isArray(themes) ? themes.filter((theme): theme is string => typeof theme === 'string') : [],
    fen,
    playerColor: side,
  };
}

async function requestPuzzle(difficulty: Difficulty, signal?: AbortSignal) {
  const url = `https://lichess.org/api/puzzle/next?difficulty=${encodeURIComponent(difficulty)}`;
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) throw new Error(`Lichess returned ${response.status}`);
  return parsePuzzle(await response.json());
}

/**
 * Lichess serves a random, previously unseen puzzle when authenticated and a
 * random puzzle for anonymous visitors. Retry once if the same puzzle comes
 * back twice in a row so "New puzzle" always feels fresh.
 */
export async function fetchNextPuzzle(
  difficulty: Difficulty,
  options: { signal?: AbortSignal; avoidId?: string | null } = {},
): Promise<ChessPuzzle> {
  const first = await requestPuzzle(difficulty, options.signal);
  if (!options.avoidId || first.id !== options.avoidId) return first;

  try {
    return await requestPuzzle(difficulty, options.signal);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    return first;
  }
}

export function formatTheme(theme: string) {
  return theme
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
