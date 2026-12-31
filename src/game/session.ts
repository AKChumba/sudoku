// The rules of one game, as a pure state machine so it can be tested and saved as-is.
import {
  cloneGrid,
  cloneNotes,
  emptyNotes,
  isSolved,
  removeNoteFromPeers,
  type Grid,
  type Level,
  type Notes,
  type Pos,
} from './engine.ts';

export const MAX_MISTAKES = 5;
export const FREE_HINTS = 3;
const MAX_UNDO = 200;

export type Rules = {
  mistakeLimit: boolean;
  autoCheck: boolean;
  autoRemoveNotes: boolean;
};

export type Status = 'playing' | 'outOfLives' | 'won';

export type Game = {
  id: string;
  level: Level;
  daily: string | null;
  puzzle: Grid;
  solution: Grid;
  board: Grid;
  notes: Notes;
  history: { board: Grid; notes: Notes }[];
  mistakes: number;
  mistakeAllowance: number;
  hintsLeft: number;
  hintsUsed: number;
  seconds: number;
  status: Status;
  /** True once the player has done anything worth recording. */
  touched: boolean;
};

export function createGame(
  id: string,
  level: Level,
  daily: string | null,
  { puzzle, solution }: { puzzle: Grid; solution: Grid },
): Game {
  return {
    id,
    level,
    daily,
    puzzle,
    solution,
    board: cloneGrid(puzzle),
    notes: emptyNotes(),
    history: [],
    mistakes: 0,
    mistakeAllowance: MAX_MISTAKES,
    hintsLeft: FREE_HINTS,
    hintsUsed: 0,
    seconds: 0,
    status: 'playing',
    touched: false,
  };
}

export const isGiven = (game: Game, { row, col }: Pos) => game.puzzle[row][col] !== null;

/** Givens never change; with auto-check on, confirmed correct digits lock too. */
export function isLocked(game: Game, pos: Pos, rules: Rules): boolean {
  if (isGiven(game, pos)) return true;
  return rules.autoCheck && game.board[pos.row][pos.col] === game.solution[pos.row][pos.col];
}

const remember = (game: Game) =>
  [...game.history, { board: game.board, notes: game.notes }].slice(-MAX_UNDO);

function place(game: Game, pos: Pos, value: number, rules: Rules): Game {
  const board = cloneGrid(game.board);
  board[pos.row][pos.col] = value;
  let notes = cloneNotes(game.notes);
  notes[pos.row][pos.col] = [];
  if (rules.autoRemoveNotes && value === game.solution[pos.row][pos.col]) {
    notes = removeNoteFromPeers(notes, pos, value);
  }
  return {
    ...game,
    board,
    notes,
    history: remember(game),
    touched: true,
    status: isSolved(board, game.solution) ? 'won' : game.status,
  };
}

export function enterDigit(game: Game, pos: Pos, digit: number, rules: Rules): Game {
  if (game.status !== 'playing' || isLocked(game, pos, rules)) return game;
  if (game.board[pos.row][pos.col] === digit) return game;

  const next = place(game, pos, digit, rules);
  if (digit === game.solution[pos.row][pos.col]) return next;

  const mistakes = game.mistakes + 1;
  const out = rules.mistakeLimit && mistakes >= game.mistakeAllowance;
  return { ...next, mistakes, status: out ? 'outOfLives' : next.status };
}

export function toggleNote(game: Game, pos: Pos, digit: number): Game {
  if (game.status !== 'playing' || game.board[pos.row][pos.col] !== null) return game;
  const notes = cloneNotes(game.notes);
  const cell = notes[pos.row][pos.col];
  notes[pos.row][pos.col] = cell.includes(digit)
    ? cell.filter((n) => n !== digit)
    : [...cell, digit].sort();
  return { ...game, notes, history: remember(game), touched: true };
}

export function erase(game: Game, pos: Pos, rules: Rules): Game {
  const { row, col } = pos;
  if (game.status !== 'playing' || isLocked(game, pos, rules)) return game;
  if (game.board[row][col] === null && game.notes[row][col].length === 0) return game;
  const board = cloneGrid(game.board);
  const notes = cloneNotes(game.notes);
  board[row][col] = null;
  notes[row][col] = [];
  return { ...game, board, notes, history: remember(game) };
}

/** Restores the previous board and notes. Mistakes and hints are never refunded. */
export function undo(game: Game): Game {
  const previous = game.history.at(-1);
  if (game.status !== 'playing' || !previous) return game;
  return { ...game, ...previous, history: game.history.slice(0, -1) };
}

export function canHint(game: Game, pos: Pos): boolean {
  return game.status === 'playing' && game.board[pos.row][pos.col] !== game.solution[pos.row][pos.col];
}

export function applyHint(game: Game, pos: Pos, rules: Rules): Game {
  if (!canHint(game, pos) || game.hintsLeft <= 0) return game;
  const next = place(game, pos, game.solution[pos.row][pos.col]!, rules);
  // A hint always clears the digit from neighbouring notes, whatever the setting.
  return {
    ...next,
    notes: removeNoteFromPeers(next.notes, pos, game.solution[pos.row][pos.col]!),
    hintsLeft: game.hintsLeft - 1,
    hintsUsed: game.hintsUsed + 1,
  };
}

export const grantHint = (game: Game): Game => ({ ...game, hintsLeft: game.hintsLeft + 1 });

export function grantExtraLife(game: Game): Game {
  if (game.status !== 'outOfLives') return game;
  return { ...game, status: 'playing', mistakeAllowance: game.mistakes + 1 };
}

export const tick = (game: Game): Game =>
  game.status === 'playing' ? { ...game, seconds: game.seconds + 1 } : game;
