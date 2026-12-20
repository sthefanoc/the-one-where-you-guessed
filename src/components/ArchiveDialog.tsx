import { useId, useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { FIRST_DATE, shiftDate } from '../lib/archive'
import { formatDate, puzzleNumber, type DayResult } from '../lib/game'
import { ModalDialog } from './ModalDialog'

type Props = {
  isOpen: boolean
  onClose: () => void
  today: string
  dateKey: string
  days: Record<string, DayResult>
  select: (key: string) => void
}

const CHIPS: Record<DayResult, [string, string]> = {
  won: ['Solved', 'bg-ok-bg text-ok border-ok/30'],
  lost: ['Missed', 'bg-bad-bg text-bad border-bad/30'],
  bonus: ['Bonus left', 'bg-gold-soft text-gold-ink border-gold'],
  playing: ['In progress', 'bg-plum/10 text-plum border-plum/25'],
  unplayed: ['Not played', 'bg-white text-muted border-crema'],
}

export function ArchiveDialog({ isOpen, onClose, today, dateKey, days, select }: Props) {
  const jumpId = useId()
  const [draft, setDraft] = useState(dateKey)
  const dates = useMemo(() => {
    const list: string[] = []
    for (let key = today; key >= FIRST_DATE; key = shiftDate(key, -1)) list.push(key)
    return list
  }, [today])
  const solved = dates.filter((d) => days[d] === 'won').length
  const go = (key: string) => {
    select(key)
    onClose()
  }

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} subtitle="Every episode is a rerun eventually" title="Past Scripts">
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-xs font-semibold text-muted">
            {dates.length} scripts since {formatDate(FIRST_DATE, 'short')} · {solved} solved
          </p>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (draft >= FIRST_DATE && draft <= today) go(draft)
            }}
          >
            <label htmlFor={jumpId} className="flex flex-col gap-1 text-xs font-bold tracking-wide text-plum uppercase">
              Jump to date
              <input
                id={jumpId}
                type="date"
                min={FIRST_DATE}
                max={today}
                value={draft}
                onChange={(e) => setDraft(e.currentTarget.value)}
                className="rounded-md border-2 border-crema bg-white px-3 py-1.5 font-semibold text-espresso normal-case"
              />
            </label>
            <button
              type="submit"
              disabled={!(draft >= FIRST_DATE && draft <= today)}
              className="min-h-12 cursor-pointer rounded-md bg-plum px-4 text-xs font-bold text-white transition hover:bg-plum-light disabled:cursor-not-allowed disabled:opacity-40"
            >
              Go
            </button>
          </form>
        </div>
        <ul className="space-y-2">
          {dates.map((key, i) => {
            const [label, chip] = CHIPS[days[key] ?? 'unplayed']
            const current = key === dateKey
            return (
              <li key={key} className={i > 10 ? 'archive-item-deferred' : undefined}>
                <button
                  type="button"
                  onClick={() => go(key)}
                  aria-current={current ? 'date' : undefined}
                  className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-md border px-3.5 py-2 text-left transition ${
                    current ? 'border-plum bg-gold-soft/40' : 'border-rule bg-white hover:border-plum hover:bg-latte'
                  }`}
                >
                  <span>
                    <span className="block text-xs font-extrabold tracking-wider text-plum uppercase">
                      Script #{String(puzzleNumber(key)).padStart(3, '0')}
                      {key === today ? ' · Today' : ''}
                    </span>
                    <span className="text-sm font-semibold">{formatDate(key, 'short')}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${chip}`}>{label}</span>
                    <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </ModalDialog>
  )
}
