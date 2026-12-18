import { useEffect, useState } from 'react'
import { episodeInfo, loadPuzzle, matches, read, streaks, type Puzzle } from './lib/quotes'
import './quotes.css'

export function Quotes({ date, today }: { date: string; today: string }) {
  return (
    <main className="quotes">
      <Daily key={date} date={date} today={today} />
    </main>
  )
}

function Daily({ date, today }: { date: string; today: string }) {
  const [puzzle, setPuzzle] = useState<Puzzle>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    loadPuzzle(date)
      .then((result) => {
        if (active) setPuzzle(result)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [date, retry])
  if (failed)
    return (
      <p role="alert">
        Couldn’t load this episode.{' '}
        <button
          onClick={() => {
            setFailed(false)
            setRetry(retry + 1)
          }}
        >
          Try again
        </button>
      </p>
    )
  if (!puzzle) return <p role="status">Loading the scene…</p>
  return <RoundView {...puzzle} date={date} today={today} />
}

function RoundView({ book, scene, start, date, today }: Puzzle & { date: string; today: string }) {
  const [round, update] = useState(() => read(book, date))
  const [season, setSeason] = useState(0)
  const [episode, setEpisode] = useState(0)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [saveError, setSaveError] = useState(false)
  const { left, right, guesses, speaker } = round
  const lines = 1 + left + right
  const solved = guesses.some((g) => matches(g, scene))
  const bonus = solved || guesses.length === 3
  const original = scene.lines[start]
  const names = [...new Set([original, ...scene.lines].map((l) => l.speaker))]
  const streak = streaks(book, today, date, round)
  const duplicate = guesses.some((g) => g.season === season && g.episode === episode)
  const choice = book.speakers.find((s) => s.toLowerCase() === name.trim().toLowerCase())
  function change(patch: Partial<typeof round>) {
    const next = { ...round, ...patch }
    update(next)
    try {
      localStorage.setItem(book.id + date, JSON.stringify(next))
    } catch {
      setSaveError(true)
    }
  }
  async function share() {
    const text = [
      'The One Where You Guessed · ' + date,
      '“' + original.text + '”',
      'Episode ' +
        (solved ? guesses.length : 'X') +
        '/3 · ' +
        lines +
        (lines === 1 ? ' line' : ' lines'),
      ...guesses.map(
        (g) =>
          (g.season === scene.season ? '🟩' : '🟥') +
          (g.episode === scene.episode ? '🟩' : '🟥') +
          ' · ' +
          g.lines +
          (g.lines === 1 ? ' line' : ' lines'),
      ),
      'Speaker ' + (speaker === original.speaker ? '✓' : '✗'),
      location.origin + location.pathname,
    ].join('\n')
    if (
      navigator.share &&
      (navigator.maxTouchPoints > 0 || /Android|iPhone|Mobile/i.test(navigator.userAgent))
    ) {
      try {
        await navigator.share({ text })
        return
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setMessage('Result copied.')
    } catch {
      setMessage(text)
    }
  }
  return (
    <>
      <div className="quote-grid">
        <section className="panel">
          <h2 className="panel__title">Scene · {lines}/6 lines</h2>
          <div aria-live="polite">
            {scene.lines.slice(start - left, start + right + 1).map((line, i) => (
              <blockquote key={start - left + i} className={i === left ? 'anchor' : ''}>
                <strong>
                  {speaker
                    ? line.speaker
                    : 'Speaker ' +
                      (names.indexOf(line.speaker) < 26
                        ? String.fromCharCode(65 + names.indexOf(line.speaker))
                        : names.indexOf(line.speaker) + 1)}
                  {i === left ? ' · Starting quote' : ''}
                </strong>
                {line.text}
              </blockquote>
            ))}
          </div>
          {!bonus && (
            <div className="actions">
              <button
                disabled={lines >= 6 || start === left}
                onClick={() => change({ left: left + 1 })}
              >
                ↑ Previous line
              </button>
              <button
                disabled={lines >= 6 || start + right + 1 >= scene.lines.length}
                onClick={() => change({ right: right + 1 })}
              >
                ↓ Next line
              </button>
            </div>
          )}
        </section>
        <section className="panel">
          <h2 className="panel__title">
            {speaker ? 'The reveal' : bonus ? 'Who said the starting quote?' : 'Which episode?'}
          </h2>
          {!bonus ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (season && episode && !duplicate)
                  change({ guesses: [...guesses, { season, episode, lines }] })
              }}
            >
              <p>
                Three tries. Reveal up to five nearby lines, then guess the original speaker for a
                bonus.
              </p>
              <div className="actions">
                <label>
                  Season
                  <select
                    value={season}
                    onChange={(e) => {
                      setSeason(+e.target.value)
                      setEpisode(0)
                    }}
                  >
                    <option value={0}>Pick</option>
                    {[...book.seasons.keys()].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Episode
                  <select
                    disabled={!season}
                    value={episode}
                    onChange={(e) => setEpisode(+e.target.value)}
                  >
                    <option value={0}>Pick</option>
                    {[...(book.seasons.get(season) || [])].map((n) => (
                      <option key={n} value={n}>
                        {n} · {episodeInfo(season, n).title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {episode > 0 && <p className="selected-title">{episodeInfo(season, episode).title}</p>}
              <button disabled={!episode || duplicate}>
                {duplicate ? 'Already tried' : 'Guess episode'}
              </button>
            </form>
          ) : !speaker ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (choice) change({ speaker: choice })
              }}
            >
              <p>{solved ? 'Episode solved!' : 'No attempts left.'} One speaker guess.</p>
              <label>
                Speaker
                <input
                  list="cast"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                />
              </label>
              <datalist id="cast">
                {book.speakers.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <button disabled={!choice}>Guess speaker</button>
            </form>
          ) : (
            <>
              <h3>
                Season {scene.season} · Episode {scene.episode} {scene.title}
              </h3>
              <p>
                First aired {scene.airdate} ·{' '}
                <a href={scene.url} target="_blank" rel="noreferrer">
                  TVmaze episode guide
                </a>
              </p>
              <p>
                {solved ? 'Episode solved' : 'Episode missed'} ·{' '}
                {speaker === original.speaker ? 'Speaker correct' : 'Speaker missed'}
              </p>
              <p>
                Starting speaker <b>{original.speaker}</b>
              </p>
              <button onClick={share}>Share result with quote</button>
              <p role="status">{message}</p>
            </>
          )}
          <ol aria-live="polite">
            {guesses.map((g) => (
              <li key={g.season + '-' + g.episode}>
                <strong>{episodeInfo(g.season, g.episode).title}</strong>
                <br />
                S{g.season} {g.season === scene.season ? '✓' : '✗'} · E{g.episode}{' '}
                {g.episode === scene.episode ? '✓' : '✗'} · {g.lines}{' '}
                {g.lines === 1 ? 'line' : 'lines'}
              </li>
            ))}
          </ol>
        </section>
      </div>
      <p className="quote-streak">
        Episode streak {streak.episode} · Speaker streak {streak.speaker}
      </p>
      {saveError && <p role="alert">Progress could not be saved on this device.</p>}
    </>
  )
}
