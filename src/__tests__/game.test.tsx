// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import episodes from '../data/episodes.json';
import { localDateKey, selectPuzzle } from '../lib/schedule';
import { answerBonus, createGame, guessEpisode, visibleClueCount } from '../lib/game';

const NOW = new Date(2026, 11, 18, 12, 0, 0);
const dayKey = (offset: number, base = NOW) =>
  localDateKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, 12));
const wrongIndices = (p: { options: string[]; correctIndex: number }) =>
  p.options.map((_, i) => i).filter((i) => i !== p.correctIndex);

describe('localDateKey', () => {
  it('formats the local calendar date as YYYY-MM-DD', () => {
    expect(localDateKey(new Date(2026, 0, 5, 0, 0, 1))).toBe('2026-01-05');
    expect(localDateKey(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05');
    expect(localDateKey(new Date(2026, 9, 31, 12))).toBe('2026-10-31');
  });

  it('defaults to the current date', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    expect(localDateKey()).toBe('2026-12-18');
    vi.useRealTimers();
  });
});

describe('episode data integrity', () => {
  it('has enough episodes for a 21-day cycle', () => {
    expect(episodes.length).toBeGreaterThanOrEqual(21);
  });

  it('has unique titles and season/episode pairs', () => {
    expect(new Set(episodes.map((e) => e.title)).size).toBe(episodes.length);
    expect(new Set(episodes.map((e) => `${e.season}x${e.episode}`)).size).toBe(episodes.length);
  });

  it.each(episodes.map((e) => [e.title, e] as const))('%s is well formed', (_, e) => {
    expect(e.title.trim()).toBe(e.title);
    expect(e.title.length).toBeGreaterThan(0);
    expect(Number.isInteger(e.season) && e.season >= 1 && e.season <= 10).toBe(true);
    expect(Number.isInteger(e.episode) && e.episode >= 1).toBe(true);
    expect(e.clues.length).toBeGreaterThanOrEqual(3);
    for (const clue of e.clues) {
      expect(clue.trim().length).toBeGreaterThan(0);
      expect(clue.toLowerCase()).not.toContain(e.title.toLowerCase());
    }
    expect(e.question.trim().length).toBeGreaterThan(0);
    expect(e.options.length).toBeGreaterThanOrEqual(2);
    expect(new Set(e.options).size).toBe(e.options.length);
    expect(Number.isInteger(e.answer)).toBe(true);
    expect(e.answer).toBeGreaterThanOrEqual(0);
    expect(e.answer).toBeLessThan(e.options.length);
  });
});

describe('selectPuzzle', () => {
  it('is deterministic for a date key', () => {
    const key = dayKey(0);
    expect(selectPuzzle(episodes, key)).toEqual(selectPuzzle(episodes, key));
    expect(selectPuzzle(episodes, key).dateKey).toBe(key);
  });

  it('builds four unique options with the answer at correctIndex', () => {
    for (let d = 0; d < 60; d++) {
      const p = selectPuzzle(episodes, dayKey(d));
      expect(p.options).toHaveLength(4);
      expect(new Set(p.options).size).toBe(4);
      expect(p.options[p.correctIndex]).toBe(p.episode.title);
      expect(p.options.filter((o) => o === p.episode.title)).toHaveLength(1);
      for (const o of p.options) expect(episodes.some((e) => e.title === o)).toBe(true);
    }
  });

  it('never repeats an episode within any 21-day window', () => {
    for (let start = 0; start < 21; start++) {
      const titles = Array.from({ length: 21 }, (_, d) =>
        selectPuzzle(episodes, dayKey(start + d)).episode.title,
      );
      expect(new Set(titles).size).toBe(21);
    }
  });

  it('repeats the cycle every 21 days with fresh decoys', () => {
    let decoysChanged = false;
    for (let d = 0; d < 42; d++) {
      const a = selectPuzzle(episodes, dayKey(d));
      const b = selectPuzzle(episodes, dayKey(d + 21));
      expect(b.episode.title).toBe(a.episode.title);
      if (a.options.join('|') !== b.options.join('|')) decoysChanged = true;
    }
    expect(decoysChanged).toBe(true);
  });

  it('crosses month and year boundaries without breaking the cycle', () => {
    const base = new Date(2026, 11, 25, 12);
    const titles = Array.from({ length: 21 }, (_, d) =>
      selectPuzzle(episodes, dayKey(d, base)).episode.title,
    );
    expect(new Set(titles).size).toBe(21);
  });
});

describe('game logic', () => {
  const puzzle = selectPuzzle(episodes, dayKey(0));
  const wrong = wrongIndices(puzzle);

  it('starts in the guessing phase with one clue', () => {
    const s = createGame(puzzle.dateKey);
    expect(s).toMatchObject({ phase: 'guessing', solved: false, guesses: [], bonusChoice: null });
    expect(visibleClueCount(s, puzzle)).toBe(1);
  });

  it('reveals one more clue per wrong guess without mutating state', () => {
    const s0 = createGame(puzzle.dateKey);
    const s1 = guessEpisode(s0, puzzle, wrong[0]);
    expect(s0.guesses).toEqual([]);
    expect(s1.guesses).toEqual([wrong[0]]);
    expect(s1.phase).toBe('guessing');
    expect(visibleClueCount(s1, puzzle)).toBe(2);
    const s2 = guessEpisode(s1, puzzle, wrong[1]);
    expect(visibleClueCount(s2, puzzle)).toBe(Math.min(3, puzzle.episode.clues.length));
  });

  it('ignores repeated guesses', () => {
    const s1 = guessEpisode(createGame(puzzle.dateKey), puzzle, wrong[0]);
    const s2 = guessEpisode(s1, puzzle, wrong[0]);
    expect(s2.guesses).toEqual([wrong[0]]);
    expect(visibleClueCount(s2, puzzle)).toBe(visibleClueCount(s1, puzzle));
  });

  it('moves to bonus when solved', () => {
    const s = guessEpisode(guessEpisode(createGame(puzzle.dateKey), puzzle, wrong[0]), puzzle, puzzle.correctIndex);
    expect(s).toMatchObject({ phase: 'bonus', solved: true, bonusChoice: null });
    expect(visibleClueCount(s, puzzle)).toBeLessThanOrEqual(puzzle.episode.clues.length);
  });

  it('moves to bonus unsolved after three wrong guesses and locks guessing', () => {
    let s = createGame(puzzle.dateKey);
    for (const i of wrong) s = guessEpisode(s, puzzle, i);
    expect(s).toMatchObject({ phase: 'bonus', solved: false });
    expect(s.guesses).toHaveLength(3);
    const after = guessEpisode(s, puzzle, puzzle.correctIndex);
    expect(after).toMatchObject({ phase: 'bonus', solved: false });
    expect(after.guesses).toHaveLength(3);
  });

  it('only accepts a bonus answer during the bonus phase', () => {
    const s0 = createGame(puzzle.dateKey);
    expect(answerBonus(s0, puzzle, 0)).toMatchObject({ phase: 'guessing', bonusChoice: null });
    const s1 = guessEpisode(s0, puzzle, puzzle.correctIndex);
    const s2 = answerBonus(s1, puzzle, puzzle.episode.answer);
    expect(s2).toMatchObject({ phase: 'complete', solved: true, bonusChoice: puzzle.episode.answer });
    const s3 = answerBonus(s2, puzzle, (puzzle.episode.answer + 1) % puzzle.episode.options.length);
    expect(s3.bonusChoice).toBe(puzzle.episode.answer);
  });
});

describe('<App />', () => {
  const puzzle = selectPuzzle(episodes, localDateKey(NOW));
  const wrong = wrongIndices(puzzle);
  const guessButton = (i: number) =>
    screen.getByRole('button', { name: (label) => label.includes(puzzle.options[i]) }) as HTMLButtonElement;
  const bonusButton = (i: number) =>
    screen.queryByRole('button', { name: puzzle.episode.options[i] }) as HTMLButtonElement | null;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    localStorage.clear();
  });

  it("renders today's four options with exact labels", () => {
    render(<App initialMode="trivia" />);
    puzzle.options.forEach((_, i) => expect(guessButton(i).disabled).toBe(false));
    puzzle.episode.options.forEach((_, i) => expect(bonusButton(i)).toBeNull());
  });

  it('reveals clues progressively and disables guessed buttons', () => {
    render(<App initialMode="trivia" />);
    expect(screen.getByText(puzzle.episode.clues[0])).toBeTruthy();
    expect(screen.queryByText(puzzle.episode.clues[1])).toBeNull();
    fireEvent.click(guessButton(wrong[0]));
    expect(screen.getByText(puzzle.episode.clues[1])).toBeTruthy();
    expect(guessButton(wrong[0]).disabled).toBe(true);
    fireEvent.click(guessButton(wrong[0]));
    expect(screen.queryByText(puzzle.episode.clues[2])).toBeNull();
  });

  it('shows the bonus after a correct guess and completes it', () => {
    render(<App initialMode="trivia" />);
    fireEvent.click(guessButton(puzzle.correctIndex));
    puzzle.episode.options.forEach((_, i) => expect(bonusButton(i)).not.toBeNull());
    fireEvent.click(bonusButton(puzzle.episode.answer)!);
    const saved = JSON.stringify(localStorage);
    expect(saved).toContain('complete');
  });

  it('shows the bonus after three wrong guesses', () => {
    render(<App initialMode="trivia" />);
    wrong.forEach((i) => fireEvent.click(guessButton(i)));
    puzzle.episode.options.forEach((_, i) => expect(bonusButton(i)).not.toBeNull());
  });

  it('restores progress after a reload', () => {
    const first = render(<App initialMode="trivia" />);
    fireEvent.click(guessButton(wrong[0]));
    first.unmount();
    render(<App initialMode="trivia" />);
    expect(guessButton(wrong[0]).disabled).toBe(true);
    expect(screen.getByText(puzzle.episode.clues[1])).toBeTruthy();
    fireEvent.click(guessButton(puzzle.correctIndex));
    cleanup();
    render(<App initialMode="trivia" />);
    puzzle.episode.options.forEach((_, i) => expect(bonusButton(i)).not.toBeNull());
  });
});
