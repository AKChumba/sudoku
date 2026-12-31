import assert from 'node:assert/strict';
import { ownedPremium, savingVsWeekly } from '../src/premium/entitlement.ts';
import { test } from 'node:test';
import { emptyAdHistory, shouldShowInterstitial } from '../src/ads/policy.ts';
import { generateDaily, dailyLevel } from '../src/game/daily.ts';
import { addDays, dayKey } from '../src/game/dates.ts';
import { candidates, findConflicts, generatePuzzle, LEVELS, type Grid, type Pos } from '../src/game/engine.ts';
import * as S from '../src/game/session.ts';
import { levelStats, streaks, formatTime, inPeriod, type GameRecord } from '../src/game/stats.ts';

const rules: S.Rules = { mistakeLimit: true, autoCheck: true, autoRemoveNotes: true };

function countSolutions(grid: Grid, limit = 2): number {
  const g = grid.map((r) => [...r]);
  let found = 0;
  (function search() {
    let best: Pos | null = null;
    let options: number[] = [];
    for (let row = 0; row < 9; row++)
      for (let col = 0; col < 9; col++) {
        if (g[row][col] !== null) continue;
        const c = candidates(g, { row, col });
        if (!best || c.length < options.length) [best, options] = [{ row, col }, c];
      }
    if (!best) return void found++;
    for (const v of options) {
      g[best.row][best.col] = v;
      search();
      g[best.row][best.col] = null;
      if (found >= limit) return;
    }
  })();
  return found;
}

const newGame = () => S.createGame('t', 'easy', null, generatePuzzle('easy'));
const emptyCells = (g: S.Game): Pos[] =>
  g.board.flatMap((r, row) => r.flatMap((v, col) => (v === null ? [{ row, col }] : [])));
const answer = (g: S.Game, p: Pos) => g.solution[p.row][p.col]!;
const wrong = (g: S.Game, p: Pos) => (answer(g, p) % 9) + 1;

test('generated puzzles are valid, unique and match their solution', () => {
  for (const level of LEVELS) {
    for (let i = 0; i < 25; i++) {
      const { puzzle, solution } = generatePuzzle(level);
      assert.equal(findConflicts(solution).size, 0);
      assert.ok(solution.every((r) => r.every((v) => v !== null)));
      assert.ok(puzzle.every((r, y) => r.every((v, x) => v === null || v === solution[y][x])));
      assert.equal(countSolutions(puzzle), 1, `${level} puzzle must have one solution`);
    }
  }
});

test('daily puzzle is deterministic per date and leaves Math.random alone', () => {
  const random = Math.random;
  assert.deepEqual(generateDaily('2027-01-05'), generateDaily('2027-01-05'));
  assert.notDeepEqual(generateDaily('2027-01-05'), generateDaily('2027-01-12'));
  assert.equal(Math.random, random);
  assert.equal(dailyLevel('2027-01-02'), 'expert'); // Saturday
});

test('correct digits lock; wrong ones count and can be erased', () => {
  let game = newGame();
  const [a, b] = emptyCells(game);
  game = S.enterDigit(game, a, answer(game, a), rules);
  assert.equal(S.erase(game, a, rules), game);
  game = S.enterDigit(game, b, wrong(game, b), rules);
  assert.equal(game.mistakes, 1);
  assert.equal(S.erase(game, b, rules).board[b.row][b.col], null);
});

test('mistake limit ends the game and an extra life restores exactly one', () => {
  let game = newGame();
  const cells = emptyCells(game);
  for (let i = 0; i < S.MAX_MISTAKES; i++) game = S.enterDigit(game, cells[i], wrong(game, cells[i]), rules);
  assert.equal(game.status, 'outOfLives');
  assert.equal(S.enterDigit(game, cells[9], answer(game, cells[9]), rules), game);
  game = S.grantExtraLife(game);
  assert.equal(game.status, 'playing');
  game = S.enterDigit(game, cells[9], wrong(game, cells[9]), rules);
  assert.equal(game.status, 'outOfLives');
});

test('mistake limit can be switched off', () => {
  let game = newGame();
  for (const p of emptyCells(game).slice(0, 8))
    game = S.enterDigit(game, p, wrong(game, p), { ...rules, mistakeLimit: false });
  assert.equal(game.status, 'playing');
  assert.equal(game.mistakes, 8);
});

test('undo restores both board and notes without refunding mistakes', () => {
  let game = newGame();
  const [a] = emptyCells(game);
  game = S.toggleNote(game, a, 4);
  game = S.enterDigit(game, a, wrong(game, a), rules);
  game = S.undo(game);
  assert.equal(game.board[a.row][a.col], null);
  assert.deepEqual(game.notes[a.row][a.col], [4]);
  assert.equal(game.mistakes, 1);
});

test('hints fill the right digit, run out, and can be granted', () => {
  let game = newGame();
  const cells = emptyCells(game);
  for (let i = 0; i < S.FREE_HINTS; i++) game = S.applyHint(game, cells[i], rules);
  assert.equal(game.board[cells[0].row][cells[0].col], answer(game, cells[0]));
  assert.equal(game.hintsLeft, 0);
  assert.equal(S.applyHint(game, cells[5], rules), game);
  assert.equal(S.applyHint(S.grantHint(game), cells[5], rules).hintsUsed, S.FREE_HINTS + 1);
});

test('filling every cell correctly wins and stops the clock', () => {
  let game = newGame();
  for (const p of emptyCells(game)) game = S.enterDigit(game, p, answer(game, p), rules);
  assert.equal(game.status, 'won');
  assert.equal(S.tick(game).seconds, game.seconds);
});

test('a saved game survives a JSON round trip', () => {
  let game = newGame();
  const [a, b] = emptyCells(game);
  game = S.toggleNote(S.enterDigit(game, a, answer(game, a), rules), b, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(game)), game);
});

test('streaks survive until a whole day is missed', () => {
  const days = ['2026-12-29', '2026-12-30', '2026-12-31', '2026-11-01'];
  assert.deepEqual(streaks(days, '2027-01-01'), { current: 3, best: 3 });
  assert.deepEqual(streaks(days, '2027-01-02'), { current: 0, best: 3 });
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('statistics aggregate per level and period', () => {
  const now = new Date(2026, 11, 31, 12);
  const record = (outcome: GameRecord['outcome'], seconds: number, at = now): GameRecord => ({
    id: String(seconds), level: 'easy', daily: null, outcome, seconds, mistakes: 0, hints: 0,
    endedAt: at.toISOString(),
  });
  const records = [record('won', 100), record('won', 200), record('lost', 50), record('won', 10, new Date(2025, 0, 1))];
  const week = levelStats(records, 'week', now).easy;
  assert.deepEqual([week.started, week.won, week.best, week.average], [3, 2, 100, 150]);
  assert.equal(levelStats(records, 'all', now).easy.best, 10);
  assert.ok(!inPeriod(new Date(2026, 11, 27, 12).toISOString(), 'week', now)); // previous Sunday
  assert.equal(formatTime(3725), '1:02:05');
  assert.equal(dayKey(now), '2026-12-31');
});

test('interstitials respect the frequency cap', () => {
  const now = 10_000_000;
  const ready = { ...emptyAdHistory, finishedSinceInterstitial: 2 };
  assert.ok(shouldShowInterstitial(ready, now));
  assert.ok(!shouldShowInterstitial({ ...ready, finishedSinceInterstitial: 1 }, now));
  assert.ok(!shouldShowInterstitial({ ...ready, lastInterstitialAt: now - 60_000 }, now));
  assert.ok(!shouldShowInterstitial({ ...ready, lastRewardedAt: now - 30_000 }, now));
});

test('only a completed premium purchase unlocks premium', () => {
  const buy = (productId: string, purchaseState: string) => ({ productId, purchaseState });
  assert.equal(ownedPremium([buy('premium', 'pending'), buy('other', 'purchased')]), undefined);
  assert.ok(ownedPremium([buy('premium', 'purchased')]));
});

test('plan savings come from the real prices and never go negative', () => {
  assert.equal(savingVsWeekly('yearly', 59.99, 2.99), 61);
  assert.equal(savingVsWeekly('monthly', 20, 2.99), 0);
  assert.equal(savingVsWeekly('yearly', 59.99, 0), 0);
});
