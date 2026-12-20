import { Archive, BarChart3, Coffee, Flame, HelpCircle, UserCheck } from 'lucide-react'

type Props = {
  number: number
  episodeStreak: number
  speakerStreak: number
  onOpenArchive: () => void
  onOpenHelp: () => void
  onOpenStats: () => void
}

const ghost =
  'inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20'

export function Header({
  number,
  episodeStreak,
  speakerStreak,
  onOpenArchive,
  onOpenHelp,
  onOpenStats,
}: Props) {
  return (
    <header className="border-b-4 border-gold bg-plum text-white shadow-md">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          {/* The yellow peephole frame from the purple apartment door. */}
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[3px] border-gold bg-plum-deep text-gold-soft shadow-inner"
            aria-hidden="true"
          >
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.2em] text-gold-soft uppercase">
                Central Perk · Daily Quote
              </span>
              <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white/90">
                SCRIPT #{String(number).padStart(3, '0')}
              </span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
              The One Where You Guessed
            </h1>
          </div>
        </div>

        <nav aria-label="Game controls" className="flex flex-wrap items-center gap-2">
          {episodeStreak > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2.5 py-1 text-xs font-bold text-gold-soft">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                <span className="visually-hidden">Current episode streak: </span>Ep {episodeStreak}
              </span>
            </div>
          )}
          {speakerStreak > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2.5 py-1 text-xs font-bold text-white">
              <UserCheck className="h-3.5 w-3.5 text-gold-soft" aria-hidden="true" />
              <span>
                <span className="visually-hidden">Current speaker streak: </span>Who {speakerStreak}
              </span>
            </div>
          )}
          <button type="button" onClick={onOpenArchive} className={ghost}>
            <Archive className="h-4 w-4 text-gold-soft" aria-hidden="true" />
            <span>Archive</span>
          </button>
          <button type="button" onClick={onOpenHelp} className={ghost}>
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>How to Play</span>
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-gold bg-gold px-3 py-1.5 text-xs font-bold text-plum-deep transition hover:bg-gold-soft"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>Stats</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
