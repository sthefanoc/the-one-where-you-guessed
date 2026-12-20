import { useId, useState, type FormEvent } from 'react'
import { CheckCircle2, Send } from 'lucide-react'
import { episodeInfo, type Attempt, type Catalog } from '../lib/quotes'
import { MAX_ATTEMPTS } from '../lib/game'

type Props = {
  book: Catalog
  guesses: Attempt[]
  scene: { season: number; episode: number }
  lines: number
  onGuess: (season: number, episode: number) => void
}

const select =
  'w-full cursor-pointer rounded-md border-2 border-crema bg-white px-3 py-2.5 font-semibold text-espresso transition hover:border-plum'

export function GuessForm({ book, guesses, scene, lines, onGuess }: Props) {
  const seasonId = useId()
  const episodeId = useId()
  const errorId = useId()
  const confirmed = guesses.find((g) => g.season === scene.season)?.season ?? null
  const tried = (s: number, e: number) => guesses.some((g) => g.season === s && g.episode === e)
  const firstOpen = (s: number) => {
    const episodes = [...(book.seasons.get(s) ?? [])]
    return episodes.find((e) => !tried(s, e)) ?? episodes[0] ?? 1
  }
  const [season, setSeason] = useState(() => confirmed ?? 1)
  const [episode, setEpisode] = useState(() => firstOpen(confirmed ?? 1))
  const [error, setError] = useState('')
  // After each guess, move to an unguessed episode, and once a guess confirms
  // the season keep that season selected for the remaining tries.
  const [seenCount, setSeenCount] = useState(guesses.length)
  if (seenCount !== guesses.length) {
    setSeenCount(guesses.length)
    const next = confirmed ?? season
    setSeason(next)
    setEpisode(firstOpen(next))
  }
  const attempt = guesses.length + 1

  function submit(event: FormEvent) {
    event.preventDefault()
    if (tried(season, episode)) {
      setError('You already guessed that one. Pivot! Pick a different episode.')
      return
    }
    setError('')
    onGuess(season, episode)
  }

  return (
    <section className="rounded-xl border-2 border-plum bg-cream p-5 shadow-md sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-3">
        <h2 id="guess-heading" className="font-display text-base font-bold text-plum sm:text-lg">
          Name That Episode
        </h2>
        <span className="rounded bg-gold px-2.5 py-0.5 text-xs font-bold text-gold-ink">
          Guess {attempt} of {MAX_ATTEMPTS} · {lines} {lines === 1 ? 'line' : 'lines'}
        </span>
      </div>
      <form onSubmit={submit} aria-labelledby="guess-heading" className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="flex flex-col gap-1.5 sm:col-span-4">
            <label
              htmlFor={seasonId}
              className="flex items-center justify-between text-xs font-bold tracking-wide text-plum uppercase"
            >
              <span>Season</span>
              {confirmed === season && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ok normal-case">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirmed
                </span>
              )}
            </label>
            <select
              id={seasonId}
              value={season}
              onChange={(e) => {
                const next = Number(e.target.value)
                setError('')
                setSeason(next)
                setEpisode(firstOpen(next))
              }}
              className={select}
            >
              {[...book.seasons.keys()].map((s) => (
                <option key={s} value={s}>
                  Season {s} ({book.seasons.get(s)?.size} eps)
                  {s === confirmed ? ' ✓' : guesses.some((g) => g.season === s) ? ' ✗' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-8">
            <label htmlFor={episodeId} className="text-xs font-bold tracking-wide text-plum uppercase">
              Episode
            </label>
            <select
              id={episodeId}
              value={episode}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(e) => {
                setError('')
                setEpisode(Number(e.target.value))
              }}
              className={select}
            >
              {[...(book.seasons.get(season) ?? [])].map((e) => (
                <option key={e} value={e}>
                  Ep. {e} · {episodeInfo(season, e).title}
                  {tried(season, e) ? ' (already guessed)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
        {error && (
          <p
            id={errorId}
            role="status"
            className="rounded-md border border-bad/30 bg-bad-bg px-3.5 py-2.5 text-xs font-semibold text-bad"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-plum px-5 py-3 text-sm font-bold tracking-wide text-white uppercase shadow-sm transition hover:bg-plum-light"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>
            Lock in guess ({attempt} / {MAX_ATTEMPTS})
          </span>
        </button>
      </form>
    </section>
  )
}
