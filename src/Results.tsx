import { useId, useMemo, useState } from 'react';
import { MAX_GUESSES, isBonusCorrect, type GameState, type Puzzle } from './lib/game';
import { FIRST_DATE, getStreaks, shiftDate, validDate } from './lib/archive';
import './results.css';

const APP_NAME = 'The One Where You Guessed';

type ShareStatus =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'shared' }
  | { kind: 'copied' }
  | { kind: 'error'; message: string };

type DatedStatus = { dateKey: string; status: ShareStatus };

function appUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin + window.location.pathname;
}

function parseKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(key: string): string {
  const date = parseKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`;
}

function isAbort(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

function scoreLabel(state: GameState): string {
  return state.solved ? `${state.guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
}

function guessMarks(state: GameState, puzzle: Puzzle): string {
  return state.guesses.map((guess) => (guess === puzzle.correctIndex ? '🟩' : '🟥')).join('');
}

function bonusOutcome(state: GameState, puzzle: Puzzle): 'correct' | 'missed' | 'none' {
  if (state.bonusChoice === null) return 'none';
  return isBonusCorrect(state, puzzle) ? 'correct' : 'missed';
}

function buildShareText(state: GameState, puzzle: Puzzle, url: string): string {
  const bonus = bonusOutcome(state, puzzle);
  const bonusLine =
    bonus === 'correct' ? 'Bonus: ☕ correct' : bonus === 'missed' ? 'Bonus: ✖ missed' : 'Bonus: not played';
  const lines = [
    `${APP_NAME} · ${state.dateKey}`,
    `Episode: ${scoreLabel(state)} ${guessMarks(state, puzzle)}`.trimEnd(),
    bonusLine,
  ];
  if (url) lines.push(url);
  return lines.join('\n');
}

export function ShareResult({ state, puzzle }: { state: GameState; puzzle: Puzzle }) {
  const [current, setCurrent] = useState<DatedStatus>({ dateKey: state.dateKey, status: { kind: 'idle' } });
  const manualId = useId();
  const text = useMemo(() => buildShareText(state, puzzle, appUrl()), [state, puzzle]);

  if (state.phase !== 'complete') return null;

  const dateKey = state.dateKey;
  const status: ShareStatus = current.dateKey === dateKey ? current.status : { kind: 'idle' };
  const update = (next: ShareStatus) => setCurrent({ dateKey, status: next });

  const copyText = async () => {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);
  };

  const handleShare = async () => {
    update({ kind: 'busy' });
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: APP_NAME, text });
        update({ kind: 'shared' });
        return;
      } catch (error) {
        if (isAbort(error)) {
          update({ kind: 'idle' });
          return;
        }
      }
    }
    try {
      await copyText();
      update({ kind: 'copied' });
    } catch {
      update({
        kind: 'error',
        message: 'Sharing and copying both failed. Select the text below to copy it manually.',
      });
    }
  };

  const bonus = bonusOutcome(state, puzzle);
  const summary = state.solved
    ? `Solved in ${state.guesses.length} of ${MAX_GUESSES} guesses`
    : `Not solved in ${MAX_GUESSES} guesses`;
  const bonusSummary =
    bonus === 'correct' ? 'Bonus answered correctly' : bonus === 'missed' ? 'Bonus missed' : 'Bonus not played';

  return (
    <section className="results-share" aria-label="Share your result">
      <div className="results-share__ticket">
        <p className="results-share__date">{formatDate(dateKey)}</p>
        <p className="results-share__score">
          <span className="results-share__score-value" aria-hidden="true">
            {scoreLabel(state)}
          </span>
          <span className="results-share__marks" aria-hidden="true">
            {guessMarks(state, puzzle)}
          </span>
          <span className="results-share__sr">{summary}</span>
        </p>
        <p className={`results-share__bonus results-share__bonus--${bonus}`}>{bonusSummary}</p>
      </div>

      <button
        type="button"
        className="results-share__button"
        onClick={() => void handleShare()}
        disabled={status.kind === 'busy'}
        aria-describedby={status.kind === 'error' ? manualId : undefined}
      >
        {status.kind === 'busy' ? 'Sharing…' : 'Share result'}
      </button>

      <p className="results-share__status" role="status" aria-live="polite">
        {status.kind === 'shared' && 'Result shared.'}
        {status.kind === 'copied' && 'Result copied to clipboard.'}
      </p>

      {status.kind === 'error' && (
        <div className="results-share__error" role="alert">
          <p>{status.message}</p>
          <label className="results-share__manual-label" htmlFor={manualId}>
            Result text
          </label>
          <textarea
            id={manualId}
            className="results-share__manual"
            readOnly
            rows={text.split('\n').length}
            value={text}
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      )}
    </section>
  );
}

export function ArchiveNav({
  dateKey,
  today,
  select,
}: {
  dateKey: string;
  today: string;
  select: (dateKey: string) => void;
}) {
  const inputId = useId();
  const prev = shiftDate(dateKey, -1);
  const next = shiftDate(dateKey, 1);
  const canPrev = dateKey > FIRST_DATE && validDate(prev, today);
  const canNext = dateKey < today && validDate(next, today);
  const isToday = dateKey === today;

  const go = (key: string) => {
    if (key && key !== dateKey && validDate(key, today)) select(key);
  };

  return (
    <nav className="archive-nav" aria-label="Puzzle archive">
      <button
        type="button"
        className="archive-nav__step"
        onClick={() => go(prev)}
        disabled={!canPrev}
        aria-label={canPrev ? `Previous puzzle, ${formatDate(prev)}` : 'Previous puzzle'}
      >
        <span aria-hidden="true">‹</span>
        <span className="archive-nav__step-text">Prev</span>
      </button>

      <div className="archive-nav__picker">
        <label htmlFor={inputId} className="archive-nav__label">
          Date
        </label>
        <input
          id={inputId}
          className="archive-nav__input"
          type="date"
          min={FIRST_DATE}
          max={today}
          value={dateKey}
          required
          onChange={(event) => go(event.currentTarget.value)}
        />
      </div>

      <button
        type="button"
        className="archive-nav__step"
        onClick={() => go(next)}
        disabled={!canNext}
        aria-label={canNext ? `Next puzzle, ${formatDate(next)}` : 'Next puzzle'}
      >
        <span className="archive-nav__step-text">Next</span>
        <span aria-hidden="true">›</span>
      </button>

      <button
        type="button"
        className="archive-nav__today"
        onClick={() => go(today)}
        disabled={isToday}
        aria-label={isToday ? "Showing today's puzzle" : "Go to today's puzzle"}
      >
        Today
      </button>

      <p className="archive-nav__sr" aria-live="polite">
        Showing puzzle for {formatDate(dateKey)}
        {isToday ? ' (today)' : ''}
      </p>
    </nav>
  );
}

export function Streaks({ today, state }: { today: string; state: GameState }) {
  const { episode, bonus } = useMemo(() => getStreaks(today, state), [today, state]);
  const headingId = useId();

  return (
    <section className="streaks" aria-labelledby={headingId}>
      <h2 id={headingId} className="streaks__title">
        Streaks
      </h2>
      <dl className="streaks__list">
        <div className="streaks__item">
          <dt className="streaks__label">Episode streak</dt>
          <dd className="streaks__data">
            <span className="streaks__value">{episode}</span>{' '}
            <span className="streaks__unit">{plural(episode, 'day')}</span>
          </dd>
        </div>
        <div className="streaks__item">
          <dt className="streaks__label">Bonus streak</dt>
          <dd className="streaks__data">
            <span className="streaks__value">{bonus}</span>{' '}
            <span className="streaks__unit">{plural(bonus, 'day')}</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
