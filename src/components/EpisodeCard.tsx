import type { ReactNode } from 'react'
import {
  Archive,
  Award,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  Layers,
  Tv,
  UserRound,
  XCircle,
} from 'lucide-react'
import type { Puzzle, Round } from '../lib/quotes'
import { MAX_LINES, formatDate, type Stats } from '../lib/game'
import { StatsPanel } from './StatsPanel'

type Props = {
  scene: Puzzle['scene']
  round: Round
  answer: string
  stats: Stats
  onOpenArchive: () => void
  onShare: () => void
  shareMessage: string
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-plum" aria-hidden="true">
        {icon}
      </span>
      <div>
        <dt className="text-xs font-bold text-muted uppercase">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold">{children}</dd>
      </div>
    </div>
  )
}

export function EpisodeCard({ scene, round, answer, stats, onOpenArchive, onShare, shareMessage }: Props) {
  const tries = round.guesses.findIndex((g) => g.season === scene.season && g.episode === scene.episode) + 1
  const won = tries > 0
  const bonusWon = round.speaker === answer
  const lines = 1 + round.left + round.right
  const icon = 'h-4 w-4'

  return (
    <section aria-labelledby="reveal-heading" className="overflow-hidden rounded-xl border-2 border-plum bg-cream shadow-lg">
      <div
        className={`px-5 py-4 sm:px-6 ${
          won ? 'border-b-4 border-gold bg-plum text-white' : 'border-b-2 border-bad bg-bad-bg text-bad'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 ${
              won ? 'border-gold bg-gold/15 text-gold-soft' : 'border-bad/40 bg-white'
            }`}
            aria-hidden="true"
          >
            {won ? <Award className="h-6 w-6" /> : <FileWarning className="h-6 w-6" />}
          </div>
          <div>
            <p className={`text-[11px] font-extrabold tracking-[0.16em] uppercase ${won ? 'text-gold-soft' : ''}`}>
              {won ? 'How you doin’? · Episode solved' : 'We were on a break · Out of guesses'}
            </p>
            <h2 id="reveal-heading" className="mt-0.5 font-display text-lg font-bold sm:text-xl">
              {won
                ? `Solved on guess ${tries} with ${lines} ${lines === 1 ? 'line' : 'lines'}!`
                : 'All 3 guesses used. Here’s the episode.'}
            </h2>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div
          className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-xs font-bold ${
            bonusWon ? 'border-ok/35 bg-ok-bg text-ok' : 'border-bad/30 bg-bad-bg text-bad'
          }`}
        >
          <div className="flex items-center gap-2">
            {bonusWon ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {bonusWon
                ? `Speaker correct! ${answer} said today’s line.`
                : `Speaker missed. You guessed “${round.speaker}”, but it was ${answer}.`}
            </span>
          </div>
          <span className="tracking-wider uppercase">{bonusWon ? '+1 speaker streak' : 'Speaker streak reset'}</span>
        </div>

        <div className="rounded-lg border border-crema bg-latte p-4 sm:p-5">
          <div className="border-b border-rule pb-3">
            <span className="text-xs font-extrabold tracking-wider text-plum uppercase">The episode</span>
            <h3 className="mt-0.5 font-display text-xl font-bold text-plum">
              Season {scene.season}, Episode {scene.episode}: {scene.title}
            </h3>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <Fact icon={<UserRound className={icon} />} label="Today’s line was said by">
              {answer}
            </Fact>
            <Fact icon={<Layers className={icon} />} label="Lines revealed">
              {lines} / {MAX_LINES}
            </Fact>
            <Fact icon={<Calendar className={icon} />} label="First aired">
              {formatDate(scene.airdate)}
            </Fact>
            <Fact icon={<Tv className={icon} />} label="Episode guide">
              <a
                href={scene.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-plum underline decoration-couch/60 underline-offset-2 hover:decoration-couch"
              >
                TVmaze <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </Fact>
          </dl>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-plum">Your stats</h3>
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-plum/30 bg-latte px-3 py-1.5 text-xs font-bold text-plum transition hover:bg-foam"
            >
              <Archive className="h-3.5 w-3.5 text-couch" aria-hidden="true" />
              Play past scripts
            </button>
          </div>
          <StatsPanel
            stats={stats}
            highlight={won ? (String(tries) as '1' | '2' | '3') : 'missed'}
            onShare={onShare}
            shareMessage={shareMessage}
          />
        </div>
      </div>
    </section>
  )
}
