import { Check, Layers, X } from 'lucide-react'
import { episodeInfo, type Attempt } from '../lib/quotes'
import { MAX_ATTEMPTS } from '../lib/game'

type Props = {
  guesses: Attempt[]
  scene: { season: number; episode: number }
  playing: boolean
}

function Verdict({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded border px-3 py-2 text-xs font-bold ${
        ok ? 'border-ok/35 bg-ok-bg text-ok' : 'border-bad/30 bg-bad-bg text-bad'
      }`}
    >
      <span className="truncate" title={detail}>
        {detail}
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 uppercase">
        {ok ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}
        <span>
          {ok ? 'Right' : 'Wrong'} {label}
        </span>
      </span>
    </div>
  )
}

export function AttemptLog({ guesses, scene, playing }: Props) {
  return (
    <section aria-labelledby="attempts-heading" className="rounded-xl border border-crema bg-cream p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-rule pb-3">
        <h2 id="attempts-heading" className="font-display text-base font-bold text-plum sm:text-lg">
          Your Guesses
        </h2>
        <span className="text-xs font-semibold text-muted">
          {guesses.length} of {MAX_ATTEMPTS} used
        </span>
      </div>
      <ol className="mt-4 space-y-3">
        {Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
          const g = guesses[i]
          if (!g)
            return (
              <li
                key={i}
                className="flex items-center justify-between rounded-md border border-dashed border-crema bg-latte/60 px-4 py-3 text-xs text-muted"
              >
                <span className="font-bold tracking-wider uppercase">Guess {i + 1}</span>
                <span>{playing ? 'Could it BE any emptier?' : 'Unused'}</span>
              </li>
            )
          const title = episodeInfo(g.season, g.episode).title
          return (
            <li key={i} className="rounded-md border border-crema bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foam pb-2">
                <span className="text-xs font-extrabold tracking-wider text-plum uppercase">
                  Guess {i + 1}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-crema bg-latte px-2.5 py-0.5 text-xs font-bold">
                  <Layers className="h-3.5 w-3.5 text-plum" aria-hidden="true" />
                  {g.lines} {g.lines === 1 ? 'line' : 'lines'} used
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold">{title}</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Verdict ok={g.season === scene.season} label="season" detail={`Season ${g.season}`} />
                <Verdict ok={g.episode === scene.episode} label="ep." detail={`Episode ${g.episode}`} />
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
