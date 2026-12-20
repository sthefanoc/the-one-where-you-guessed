import { Archive, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { FIRST_DATE, shiftDate } from '../lib/archive'
import { formatDate, puzzleNumber } from '../lib/game'

type Props = {
  dateKey: string
  today: string
  select: (key: string) => void
  onOpenArchive: () => void
}

const step =
  'inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-plum/25 bg-white px-2.5 py-1.5 text-xs font-bold text-plum transition hover:bg-latte disabled:cursor-not-allowed disabled:opacity-40'

export function ArchiveNavBar({ dateKey, today, select, onOpenArchive }: Props) {
  const isToday = dateKey === today
  const prev = shiftDate(dateKey, -1)
  const next = shiftDate(dateKey, 1)
  return (
    <nav
      aria-label="Puzzle archive"
      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 shadow-xs ${
        isToday ? 'border-crema bg-cream' : 'border-gold bg-gold-soft/50'
      }`}
    >
      <button
        type="button"
        disabled={dateKey <= FIRST_DATE}
        onClick={() => select(prev)}
        aria-label={`Previous puzzle, ${formatDate(prev, 'short')}`}
        className={step}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Previous</span>
      </button>

      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onOpenArchive}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-plum/20 bg-white/90 px-3 py-1.5 text-xs font-bold text-plum transition hover:border-plum hover:bg-white"
        >
          <Archive className="h-3.5 w-3.5 text-couch" aria-hidden="true" />
          <span>
            Script #{String(puzzleNumber(dateKey)).padStart(3, '0')} ·{' '}
            <time dateTime={dateKey}>{formatDate(dateKey, 'short')}</time>
          </span>
          {isToday ? (
            <span className="rounded bg-ok-bg px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-ok uppercase">
              Today
            </span>
          ) : (
            <span className="rounded bg-plum px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-gold-soft uppercase">
              Rerun
            </span>
          )}
        </button>
        {!isToday && (
          <button
            type="button"
            onClick={() => select(today)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md bg-plum px-3 py-1.5 text-xs font-bold text-white transition hover:bg-plum-light"
          >
            <RotateCcw className="h-3.5 w-3.5 text-gold-soft" aria-hidden="true" />
            <span>Back to Today</span>
          </button>
        )}
      </div>

      <button
        type="button"
        disabled={dateKey >= today}
        onClick={() => select(next)}
        aria-label={`Next puzzle, ${formatDate(next, 'short')}`}
        className={step}
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  )
}
