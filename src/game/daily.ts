import { generatePuzzle, type Level } from './engine.ts';
import { parseDayKey } from './dates.ts';

// Sunday first. The week ramps up towards an expert Saturday.
const WEEK: Level[] = ['medium', 'easy', 'easy', 'medium', 'medium', 'hard', 'expert'];

export const dailyLevel = (key: string): Level => WEEK[parseDayKey(key).getDay()];

function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The same date always yields the same puzzle on every device, with no server.
 * `sudoku-gen` only draws from Math.random, so it is swapped for the duration of
 * this synchronous call. Keep the `sudoku-gen` version pinned: changing it
 * changes past and future daily puzzles.
 */
export function generateDaily(key: string) {
  const original = Math.random;
  Math.random = seededRandom(`kitocha-daily:${key}`);
  try {
    return generatePuzzle(dailyLevel(key));
  } finally {
    Math.random = original;
  }
}
