import { useEffect, useState } from 'react'
import { sample } from './data/sample'
import { catalog, matches, parseSeason, read, streaks, type Catalog } from './lib/quotes'
import './quotes.css'

type Scenes = ReturnType<typeof parseSeason>
function library(value?: Scenes | null): Promise<Scenes | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('quote-library', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('books')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('books', value === undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore('books')
      const op =
        value === undefined
          ? store.get('active')
          : value
            ? store.put(value, 'active')
            : store.delete('active')
      tx.oncomplete = () => resolve(value === undefined ? op.result : undefined)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

export function Quotes({ date, today }: { date: string; today: string }) {
  const [book, setBook] = useState(sample)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    let active = true
    library()
      .then((data) => {
        if (active && data) setBook(catalog(data))
      })
      .catch(() => {
        if (active) setNotice('Local library unavailable. You can still play the sample.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])
  async function importFiles(files: File[]) {
    setLoading(true)
    setNotice('')
    try {
      const scenes: Scenes = []
      for (const file of files) scenes.push(...parseSeason(JSON.parse(await file.text())))
      const next = files.length ? catalog(scenes) : sample
      try {
        await library(files.length ? scenes : null)
      } catch {
        setNotice('Library change could not be saved. It applies to this session only.')
      }
      setBook(next)
    } catch {
      setNotice(
        'Check the JSON format. Include two speakers and a scene with six spoken lines and a quote of 18–220 characters.',
      )
    } finally {
      setLoading(false)
    }
  }
  return (
    <main className="quotes">
      <div className="library">
        <strong>
          {book === sample ? 'Original sample · Night Café' : 'Your transcripts'} · {book.count}{' '}
          quotes
        </strong>
        <label>
          Import season JSON{' '}
          <input
            type="file"
            accept=".json"
            multiple
            disabled={loading}
            onChange={(e) => {
              const files = Array.from(e.target.files || [])
              if (files.length) void importFiles(files)
              e.target.value = ''
            }}
          />
        </label>
        {book !== sample && (
          <button disabled={loading} onClick={() => void importFiles([])}>
            Remove library
          </button>
        )}
      </div>
      {notice && <p role="alert">{notice}</p>}
      {loading ? (
        <p role="status">Opening library…</p>
      ) : (
        <RoundView key={book.id + date} {...{ book, date, today }} />
      )}
    </main>
  )
}

function RoundView({ book, date, today }: { book: Catalog; date: string; today: string }) {
  const [round, update] = useState(() => read(book, date))
  const [season, setSeason] = useState(0)
  const [episode, setEpisode] = useState(0)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [saveError, setSaveError] = useState(false)
  const { scene, start } = book.puzzle(date)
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
      'Episode ' + (solved ? guesses.length : 'X') + '/3 · ' + lines + ' lines',
      'Speaker ' + (speaker === original.speaker ? '✓' : '✗'),
      location.origin + location.pathname,
    ].join('\n')
    if (navigator.share) {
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
                    : 'Speaker ' + String.fromCharCode(65 + names.indexOf(line.speaker))}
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
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </div>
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
                {solved ? 'Episode solved' : 'Episode missed'} ·{' '}
                {speaker === original.speaker ? 'Speaker correct' : 'Speaker missed'}
              </p>
              <p>
                Starting speaker <b>{original.speaker}</b>
              </p>
              <button onClick={share}>Share result</button>
              <p role="status">{message}</p>
            </>
          )}
          <ol aria-live="polite">
            {guesses.map((g) => (
              <li key={g.season + '-' + g.episode}>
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
