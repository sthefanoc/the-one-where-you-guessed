import { Quotes } from './Quotes'
import { useEffect, useMemo, useRef, useState } from 'react'
import episodesData from './data/episodes.json'
import {
  MAX_GUESSES,
  answerBonus,
  createGame,
  guessEpisode,
  isBonusCorrect,
  isEliminated,
  remainingGuesses,
  visibleClueCount,
  type Episode,
  type GameState,
  type Puzzle,
} from './lib/game'
import { loadGame, saveGame } from './lib/storage'
import { useArchive } from './lib/archive'
import { ArchiveNav, ShareResult, Streaks } from './Results'
import { selectPuzzle } from './lib/schedule'

const episodes = episodesData as Episode[]

type OptionStatus = 'idle' | 'eliminated' | 'correct'

const guessCount = (count: number): string => `${count} ${count === 1 ? 'guess' : 'guesses'}`

function formatDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function feedbackFor(state: GameState, puzzle: Puzzle): string {
  const used = state.guesses.length
  switch (state.phase) {
    case 'guessing':
      if (used === 0) return `Start with the first clue. You have ${guessCount(MAX_GUESSES)}.`
      return `Not that one${
        used < puzzle.episode.clues.length ? ' — a new clue is on the table' : ''
      }. ${guessCount(remainingGuesses(state))} left.`
    case 'bonus':
      return state.solved
        ? `Nailed it in ${guessCount(used)}! One bonus detail before the reveal.`
        : 'Out of guesses. Answer the bonus detail to see the episode.'
    case 'complete':
      return isBonusCorrect(state, puzzle)
        ? 'Bonus correct! Here is the full reveal.'
        : 'Bonus missed — here is the full reveal.'
  }
}

function CoffeeCup() {
  return (
    <svg
      className="masthead__art"
      viewBox="0 0 200 180"
      width="160"
      height="144"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="cup-glaze" x1="0" x2="1">
          <stop offset="0" stopColor="#f6e7d2" />
          <stop offset="0.6" stopColor="#fffaf2" />
          <stop offset="1" stopColor="#e9d3b5" />
        </linearGradient>
        <radialGradient id="cup-coffee" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#a0663a" />
          <stop offset="1" stopColor="#5a3418" />
        </radialGradient>
      </defs>
      <g className="masthead__steam" fill="none" stroke="#c9a27e" strokeWidth="4" strokeLinecap="round" opacity="0.7">
        <path d="M78 52c-8-10 8-16 0-26s6-16 0-22" />
        <path d="M100 48c-8-10 8-16 0-26s6-16 0-20" />
        <path d="M122 52c-8-10 8-16 0-26s6-16 0-22" />
      </g>
      <ellipse cx="100" cy="160" rx="84" ry="14" fill="#d8b892" />
      <ellipse cx="100" cy="156" rx="64" ry="9" fill="#ead3b4" />
      <path d="M150 84c26 0 30 36 4 44" fill="none" stroke="#8a5a36" strokeWidth="15" strokeLinecap="round" />
      <path d="M150 84c26 0 30 36 4 44" fill="none" stroke="#e9d3b5" strokeWidth="9" strokeLinecap="round" />
      <path
        d="M44 72h112l-10 66c-2 12-12 20-24 20H78c-12 0-22-8-24-20z"
        fill="url(#cup-glaze)"
        stroke="#8a5a36"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M56 104h88" stroke="#d96c4f" strokeWidth="6" opacity="0.8" />
      <path d="M58 116h84" stroke="#e8b04b" strokeWidth="4" opacity="0.8" />
      <ellipse cx="100" cy="72" rx="56" ry="12" fill="url(#cup-coffee)" stroke="#8a5a36" strokeWidth="3" />
      <path d="M100 80c-10-6-14-12-8-15 4-2 7 0 8 3 1-3 4-5 8-3 6 3 2 9-8 15z" fill="#f3dcc0" />
    </svg>
  )
}

function Rules() {
  return (
    <section className="panel rules" aria-labelledby="rules-heading">
      <h2 id="rules-heading" className="panel__title">
        How to play
      </h2>
      <ol className="rules__list">
        <li>Pick the episode from the clues. You get {MAX_GUESSES} guesses. Each miss unlocks another clue until the bonus.</li>
        <li>Finish the bonus to record your results and share without spoilers.</li>
        <li>Consecutive daily wins count separately for episodes and bonuses. Fill gaps in the archive to extend a streak.</li>
        <li>The full answer appears at the end. Use the date picker to revisit puzzles saved on this device.</li>
      </ol>
    </section>
  )
}

function OptionBadge({ status }: { status: OptionStatus }) {
  if (status === 'idle') return null
  return (
    <span role="img" aria-label={status === "correct" ? "Correct" : "Incorrect"} className={`option__badge option__badge--${status}`}>
      {status === 'correct' ? '✓' : '✕'}
    </span>
  )
}

function Game({ puzzle, today }: { puzzle: Puzzle; today: string }) {
  const [state, setState] = useState<GameState>(
    () => loadGame(puzzle.dateKey) ?? createGame(puzzle.dateKey),
  )
  const optionsRef = useRef<HTMLUListElement>(null)
  const bonusRef = useRef<HTMLHeadingElement>(null)
  const revealRef = useRef<HTMLHeadingElement>(null)
  const pendingFocus = useRef(false)

  useEffect(() => {
    saveGame(state)
    if (!pendingFocus.current) return
    pendingFocus.current = false
    if (state.phase === 'guessing') {
      optionsRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
    } else if (state.phase === 'bonus') {
      bonusRef.current?.focus()
    } else {
      revealRef.current?.focus()
    }
  }, [state])

  const { episode, options, correctIndex } = puzzle
  const guessing = state.phase === 'guessing'
  const complete = state.phase === 'complete'
  const clueCount = visibleClueCount(state, puzzle)

  const guess = (choice: number) => {
    pendingFocus.current = true
    setState((current) => guessEpisode(current, puzzle, choice))
  }

  const answer = (choice: number) => {
    pendingFocus.current = true
    setState((current) => answerBonus(current, puzzle, choice))
  }

  const episodeStatus = (index: number): OptionStatus => {
    if (isEliminated(state, puzzle, index)) return 'eliminated'
    if (index === correctIndex && (state.solved || complete)) return 'correct'
    return 'idle'
  }

  const bonusStatus = (index: number): OptionStatus => {
    if (!complete) return 'idle'
    if (index === episode.answer) return 'correct'
    return index === state.bonusChoice ? 'eliminated' : 'idle'
  }

  return (
    <>
      <section className="panel clues" aria-labelledby="clues-heading">
        <h2 id="clues-heading" className="panel__title">
          Clues
        </h2>
        <ol className="clues__list" aria-live="polite">
          {episode.clues.slice(0, clueCount).map((clue, index) => (
            <li key={index} className="clues__item">
              {clue}
            </li>
          ))}
        </ol>
      </section>

      <section className="panel guesses" aria-labelledby="guesses-heading">
        <h2 id="guesses-heading" className="panel__title">
          Which episode is it?
        </h2>
        {guessing && (
          <p className="guesses__count">
            {remainingGuesses(state)} of {MAX_GUESSES} guesses left
          </p>
        )}
        <ul className="options" ref={optionsRef}>
          {options.map((title, index) => {
            const status = episodeStatus(index)
            return (
              <li key={title} className="options__item">
                <button
                  type="button"
                  className={`option option--${status}`}
                  disabled={!guessing || state.guesses.includes(index)}
                  onClick={() => guess(index)}
                >
                  <span className="option__label">{title}</span>
                  <OptionBadge status={status} />
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <p className="feedback" role="status" aria-live="polite">
        {feedbackFor(state, puzzle)}
      </p>

      {!guessing && (
        <section className="panel bonus" aria-labelledby="bonus-heading">
          <h2 id="bonus-heading" className="panel__title" ref={bonusRef} tabIndex={-1}>
            Bonus detail
          </h2>
          <p className="bonus__question">{episode.question}</p>
          <ul className="options options--bonus">
            {episode.options.map((option, index) => {
              const status = bonusStatus(index)
              return (
                <li key={index} className="options__item">
                  <button
                    type="button"
                    className={`option option--${status}`}
                    disabled={state.phase !== 'bonus'}
                    onClick={() => answer(index)}
                  >
                    <span className="option__label">{option}</span>
                    <OptionBadge status={status} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {complete && (
        <section className="panel reveal" aria-labelledby="reveal-heading">
          <h2 id="reveal-heading" className="panel__title" ref={revealRef} tabIndex={-1}>
            Episode reveal
          </h2>
          <p className="reveal__title">{episode.title}</p>
          <p className="reveal__meta">
            Season {episode.season} · Episode {episode.episode}
          </p>
          <dl className="reveal__summary">
            <dt>Episode</dt>
            <dd>{state.solved ? `Solved in ${guessCount(state.guesses.length)}` : 'Not solved'}</dd>
            <dt>Bonus</dt>
            <dd>
              {isBonusCorrect(state, puzzle) ? 'Correct' : 'Missed'} — {episode.options[episode.answer]}
            </dd>
          </dl>
          <ShareResult state={state} puzzle={puzzle} />
        </section>
      )}
      <Streaks state={state} today={today} />
    </>
  )
}

export default function App({ initialMode = 'quotes' }: { initialMode?: 'quotes' | 'trivia' }) {
  const [mode, setMode] = useState(initialMode)
  const { today, dateKey, select } = useArchive()
  const puzzle = useMemo(() => selectPuzzle(episodes, dateKey), [dateKey])

  return (
    <div className="app">
      <header className="masthead">
        <CoffeeCup />
        <div className="masthead__text">
          <p className="masthead__eyebrow">
            {mode === 'quotes' ? 'Friends · Daily quote challenge' : 'Friends · Daily episode quiz'}
          </p>
          <h1 className="masthead__title">The One Where You Guessed</h1>
          <p className="masthead__date">
            <time dateTime={dateKey}>{formatDate(dateKey)}</time>
          </p>
        </div>
      </header>
      <nav className="modes" aria-label="Game mode">
        <button aria-pressed={mode === 'quotes'} onClick={() => setMode('quotes')}>
          Quote challenge
        </button>
        <button aria-pressed={mode === 'trivia'} onClick={() => setMode('trivia')}>
          Friends trivia
        </button>
      </nav>
      <ArchiveNav dateKey={dateKey} today={today} select={select} />
      {mode === 'quotes' ? (
        <Quotes date={dateKey} today={today} />
      ) : (
        <main className="board">
          <Rules />
          <Game today={today} key={dateKey} puzzle={puzzle} />
        </main>
      )}
      <footer className="footer">
        <p>
          Unofficial fan quiz · New puzzle at local midnight ·{' '}
          <a href={import.meta.env.BASE_URL + 'data/NOTICE.txt'}>Transcript credits</a>
        </p>
      </footer>
    </div>
  )
}
