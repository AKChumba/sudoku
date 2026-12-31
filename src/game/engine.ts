// Sudoku engine. Grid helpers are carried over from FinbertMDS/sudoku-apps
// (MIT, packages/shared-utils/boardUtil.ts); puzzles come from `sudoku-gen`.
import { getSudoku } from 'sudoku-gen';

export type Level = 'easy' | 'medium' | 'hard' | 'expert';
export const LEVELS: Level[] = ['easy', 'medium', 'hard', 'expert'];

export type CellValue = number | null;
export type Grid = CellValue[][];
export type Notes = number[][][];
export type Pos = { row: number; col: number };

export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function stringToGrid(input: string): Grid {
  return Array.from({ length: 9 }, (_, r) =>
    input
      .slice(r * 9, r * 9 + 9)
      .split('')
      .map((ch) => (ch === '-' ? null : Number(ch))),
  );
}

export const emptyNotes = (): Notes =>
  Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));

export const cloneGrid = (g: Grid): Grid => g.map((row) => [...row]);
export const cloneNotes = (n: Notes): Notes => n.map((row) => row.map((c) => [...c]));

export const isSolved = (board: Grid, solution: Grid): boolean =>
  board.every((row, r) => row.every((v, c) => v === solution[r][c]));

export const isFull = (board: Grid): boolean => board.every((row) => row.every((v) => v !== null));

export const arePeers = (a: Pos, b: Pos): boolean =>
  a.row === b.row ||
  a.col === b.col ||
  (Math.floor(a.row / 3) === Math.floor(b.row / 3) &&
    Math.floor(a.col / 3) === Math.floor(b.col / 3));

export function removeNoteFromPeers(notes: Notes, pos: Pos, value: number): Notes {
  return notes.map((row, r) =>
    row.map((cell, c) => {
      if (r === pos.row && c === pos.col) return [];
      return arePeers(pos, { row: r, col: c }) ? cell.filter((n) => n !== value) : [...cell];
    }),
  );
}

/** Digits not already used in the cell's row, column or box. */
export function candidates(board: Grid, pos: Pos): number[] {
  const used = new Set<CellValue>();
  board.forEach((row, r) =>
    row.forEach((v, c) => {
      if ((r !== pos.row || c !== pos.col) && arePeers(pos, { row: r, col: c })) used.add(v);
    }),
  );
  return DIGITS.filter((d) => !used.has(d));
}

/** Indexes (row * 9 + col) of every cell that repeats a digit within a row, column or box. */
export function findConflicts(board: Grid): Set<number> {
  const conflicts = new Set<number>();
  for (let i = 0; i < 81; i++) {
    const a = { row: Math.floor(i / 9), col: i % 9 };
    const value = board[a.row][a.col];
    if (value === null) continue;
    for (let j = i + 1; j < 81; j++) {
      const b = { row: Math.floor(j / 9), col: j % 9 };
      if (board[b.row][b.col] === value && arePeers(a, b)) {
        conflicts.add(i);
        conflicts.add(j);
      }
    }
  }
  return conflicts;
}

export function generatePuzzle(level: Level): { puzzle: Grid; solution: Grid } {
  const raw = getSudoku(level);
  return { puzzle: stringToGrid(raw.puzzle), solution: stringToGrid(raw.solution) };
}
