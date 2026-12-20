import { useEffect, useState } from 'react'
import { Check, Clapperboard, Clock, Flame, Share2, UserCheck } from 'lucide-react'
import { countdownToMidnight, type Stats } from '../lib/game'

type Props = {
  stats: Stats
  /** The selected day's bucket, highlighted in the distribution once it is decided. */
  highlight?: '1' | '2' | '3' | 'missed' | null
  onShare?: () => void
  shareMessage?: string
}

export function StatsPanel({ stats, highlight = null, onShare, shareMessage = '' }: Props) {
  const [countdown, setCountdown] = useState(() => countdownToMidnight())
  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(countdownToMidnight()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const percent = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0)
  const rows = [
    { key: '1', label: '1st guess', count: stats.distribution[1] },
    { key: '2', label: '2nd guess', count: stats.distribution[2] },
    { key: '3', label: '3rd guess', count: stats.distribution[3] },
    { key: 'missed', label: 'Missed', count: stats.distribution.missed },
  ] as const
  const max = Math.max(1, ...rows.map((r) => r.count))
  const tiles = [
    ['Played', String(stats.played)],
    ['Episode win %', percent(stats.won, stats.played) + '%'],
    ['Speaker win %', percent(stats.bonusWon, stats.bonusPlayed) + '%'],
    ['Avg lines', stats.won ? (stats.linesOnWins / stats.won).toFixed(1) : '—'],
  ]
  const streaks = [
    { icon: Clapperboard, label: 'Episode streak', current: stats.episodeStreak, best: stats.maxEpisodeStreak },
    { icon: UserCheck, label: 'Speaker streak', current: stats.speakerStreak, best: stats.maxSpeakerStreak },
  ]

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-md border border-rule bg-latte p-3 text-center">
            <dt className="text-[11px] font-bold tracking-wider text-muted uppercase">{label}</dt>
            <dd className="mt-0.5 text-2xl font-extrabold text-plum">{value}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-plum uppercase">
          <Flame className="h-3.5 w-3.5 text-couch" aria-hidden="true" />
          Streaks
        </h3>
        <dl className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {streaks.map(({ icon: Icon, label, current, best }) => (
            <div key={label} className="flex items-center justify-between rounded-md border border-crema bg-latte px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-plum text-gold-soft" aria-hidden="true">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <dt className="text-xs font-extrabold tracking-wide text-plum uppercase">{label}</dt>
                  <span className="text-[11px] text-muted">Best: {best}</span>
                </div>
              </div>
              <dd className="text-2xl font-extrabold text-plum">{current}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div>
        <h3 className="text-xs font-extrabold tracking-wider text-plum uppercase">Guess distribution</h3>
        <ul className="mt-2.5 space-y-1.5">
          {rows.map(({ key, label, count }) => (
            <li key={key} className="flex items-center gap-2 text-xs font-semibold">
              <span className="w-20 shrink-0 text-muted">{label}</span>
              <span className="flex-1">
                <span
                  className={`flex h-6 min-w-7 items-center justify-end rounded px-2 font-bold text-white ${
                    highlight === key ? 'bg-couch' : key === 'missed' ? 'bg-muted' : 'bg-plum'
                  }`}
                  style={{ width: `${Math.max(8, (count / max) * 100)}%` }}
                >
                  {count}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-crema bg-latte px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted">
          <Clock className="h-4 w-4 text-plum" aria-hidden="true" />
          <span>
            Next script in <strong className="font-script text-sm text-plum tabular-nums">{countdown}</strong>
          </span>
        </div>
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-gold bg-gold px-3.5 py-2 text-xs font-extrabold text-plum-deep transition hover:bg-gold-soft"
          >
            {shareMessage === 'Result copied.' ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Share result</span>
          </button>
        )}
      </div>
      <p role="status" className="text-xs font-semibold whitespace-pre-line text-muted empty:hidden">
        {shareMessage}
      </p>
    </div>
  )
}
