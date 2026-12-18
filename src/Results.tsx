import { useId } from 'react'
import { FIRST_DATE, shiftDate, validDate } from './lib/archive'
import './results.css'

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
