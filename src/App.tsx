import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Coffee, RotateCcw } from 'lucide-react'
import { useArchive } from './lib/archive'
import { loadPuzzle, read, type Catalog, type Puzzle, type Round } from './lib/quotes'
import {
  isComplete,
  puzzleNumber,
  roundStatus,
  shareResult,
  shareText,
  summarize,
  type Stats,
} from './lib/game'
import { ArchiveDialog } from './components/ArchiveDialog'
import { ArchiveNavBar } from './components/ArchiveNavBar'
import { AttemptLog } from './components/AttemptLog'
import { BonusRound } from './components/BonusRound'
import { EpisodeCard } from './components/EpisodeCard'
import { GuessForm } from './components/GuessForm'
import { Header } from './components/Header'
import { HowToPlayDialog } from './components/HowToPlayDialog'
import { ModalDialog } from './components/ModalDialog'
import { ScriptPage } from './components/ScriptPage'
import { StatsPanel } from './components/StatsPanel'

const EMPTY_STATS: Stats = {
  played: 0,
  won: 0,
  bonusPlayed: 0,
  bonusWon: 0,
  distribution: { 1: 0, 2: 0, 3: 0, missed: 0 },
  linesOnWins: 0,
  episodeStreak: 0,
  speakerStreak: 0,
  maxEpisodeStreak: 0,
  maxSpeakerStreak: 0,
  days: {},
}

type Dialog = 'archive' | 'help' | 'stats' | null

export default function App() {
  const { today, dateKey, select } = useArchive()
  const [book, setBook] = useState<Catalog>()
  const [puzzle, setPuzzle] = useState<{ date: string; data: Puzzle }>()
  const [saved, setSaved] = useState<{ date: string; round: Round }>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [revision, setRevision] = useState(0)
  const [saveError, setSaveError] = useState(false)
  const [share, setShare] = useState({ date: '', message: '' })
  const [bonusFocus, setBonusFocus] = useState(false)
  const [dialog, setDialog] = useState<Dialog>(null)
  const closeDialog = useCallback(() => setDialog(null), [])

  useEffect(() => {
    let active = true
    setFailed(false)
    loadPuzzle(dateKey)
      .then((data) => {
        if (!active) return
        setBook(data.book)
        setPuzzle({ date: dateKey, data })
        setSaved({ date: dateKey, round: read(data.book, dateKey) })
        setBonusFocus(false)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [dateKey, retry])

  // Stats are derived from every saved day, so recompute after each change.
  const stats = useMemo(
    () => (book ? summarize(book, today) : EMPTY_STATS),
    [book, today, revision],
  )

  const ready = puzzle?.date === dateKey && saved?.date === dateKey
  const data = ready ? puzzle.data : undefined
  const round = ready ? saved.round : undefined

  function change(patch: Partial<Round>) {
    if (!data || !round) return
    const next = { ...round, ...patch }
    if (roundStatus(round, data.scene) === 'playing' && roundStatus(next, data.scene) !== 'playing')
      setBonusFocus(true)
    setSaved({ date: dateKey, round: next })
    try {
      localStorage.setItem(data.book.id + dateKey, JSON.stringify(next))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
    setRevision((r) => r + 1)
  }

  async function shareRound() {
    if (!data || !round) return
    const original = data.scene.lines[data.start]
    const text = shareText({
      date: dateKey,
      quote: original.text,
      round,
      scene: data.scene,
      speakerCorrect: round.speaker === original.speaker,
      url: location.origin + location.pathname,
    })
    const outcome = await shareResult(text)
    const message =
      outcome === 'copied'
        ? 'Result copied.'
        : outcome === 'failed'
          ? 'Couldn’t copy automatically. Here’s your result:\n' + text
          : ''
    setShare({ date: dateKey, message })
  }
  const shareMessage = share.date === dateKey ? share.message : ''

  let content
  if (failed)
    content = (
      <div role="alert" className="rounded-xl border-2 border-bad bg-bad-bg p-6 text-bad">
        <div className="flex flex-wrap items-center gap-3">
          <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <h2 className="font-display text-lg font-bold">Couldn’t load this script</h2>
            <p className="mt-1 text-sm">Check your connection and try again.</p>
          </div>
          <button
            type="button"
            onClick={() => setRetry((n) => n + 1)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md bg-bad px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-90"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </button>
        </div>
      </div>
    )
  else if (!data || !round)
    content = (
      <div role="status" className="script-sheet flex flex-col items-center justify-center gap-3 rounded-xl border border-crema py-16 text-muted">
        <Coffee className="h-7 w-7 animate-pulse text-plum" aria-hidden="true" />
        <p className="font-script text-sm font-bold">
          {dateKey === today ? 'Brewing today’s script…' : 'Pulling a rerun from the archive…'}
        </p>
      </div>
    )
  else {
    const { scene, start } = data
    const status = roundStatus(round, scene)
    const lines = 1 + round.left + round.right
    content = (
      <>
        <ScriptPage
          key={'script-' + dateKey}
          date={dateKey}
          scene={scene}
          start={start}
          round={round}
          onPrev={() => change({ left: round.left + 1 })}
          onNext={() => change({ right: round.right + 1 })}
        />
        {status === 'playing' ? (
          <GuessForm
            key={'guess-' + dateKey}
            book={data.book}
            guesses={round.guesses}
            scene={scene}
            lines={lines}
            onGuess={(season, episode) => change({ guesses: [...round.guesses, { season, episode, lines }] })}
          />
        ) : !isComplete(round) ? (
          <BonusRound
            key={'bonus-' + dateKey}
            speakers={data.book.speakers}
            scene={scene}
            quote={scene.lines[start].text}
            solvedIn={status === 'won' ? round.guesses.length : null}
            focusOnMount={bonusFocus}
            onGuess={(speaker) => change({ speaker })}
          />
        ) : (
          <EpisodeCard
            scene={scene}
            round={round}
            answer={scene.lines[start].speaker}
            stats={stats}
            onOpenArchive={() => setDialog('archive')}
            onShare={shareRound}
            shareMessage={shareMessage}
          />
        )}
        <AttemptLog guesses={round.guesses} scene={scene} playing={status === 'playing'} />
      </>
    )
  }

  const statsHighlight =
    data && round && roundStatus(round, data.scene) !== 'playing'
      ? roundStatus(round, data.scene) === 'won'
        ? (String(round.guesses.length) as '1' | '2' | '3')
        : 'missed'
      : null

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#daily-script" className="skip-link visually-hidden">
        Skip to today’s line
      </a>
      <Header
        number={puzzleNumber(dateKey)}
        episodeStreak={stats.episodeStreak}
        speakerStreak={stats.speakerStreak}
        onOpenArchive={() => setDialog('archive')}
        onOpenHelp={() => setDialog('help')}
        onOpenStats={() => setDialog('stats')}
      />
      <main id="daily-script" tabIndex={-1} className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6 outline-none sm:px-6 sm:py-8">
        <ArchiveNavBar dateKey={dateKey} today={today} select={select} onOpenArchive={() => setDialog('archive')} />
        {content}
        {saveError && (
          <p role="alert" className="rounded-md border border-bad/30 bg-bad-bg px-3.5 py-2.5 text-xs font-semibold text-bad">
            Progress could not be saved on this device.
          </p>
        )}
      </main>
      <footer className="border-t border-crema bg-latte/80 py-4 text-center text-xs text-muted">
        <div className="mx-auto max-w-3xl space-y-0.5 px-4">
          <p className="font-semibold text-plum">
            The One Where You Guessed · Daily <em>Friends</em> quote game
          </p>
          <p>Unofficial fan quiz · New script at local midnight · Progress is saved in this browser</p>
          <p>
            <a className="underline decoration-couch/50 underline-offset-2 hover:decoration-couch" href={import.meta.env.BASE_URL + 'data/NOTICE.txt'}>
              Transcript credits
            </a>{' '}
            ·{' '}
            <a className="underline decoration-couch/50 underline-offset-2 hover:decoration-couch" href="https://www.tvmaze.com/shows/431/friends/episodes" target="_blank" rel="noreferrer">
              Episode guide by TVmaze
            </a>
          </p>
        </div>
      </footer>

      <ArchiveDialog
        isOpen={dialog === 'archive'}
        onClose={closeDialog}
        today={today}
        dateKey={dateKey}
        days={stats.days}
        select={select}
      />
      <HowToPlayDialog isOpen={dialog === 'help'} onClose={closeDialog} />
      <ModalDialog isOpen={dialog === 'stats'} onClose={closeDialog} subtitle="Your tab at Central Perk" title="Stats">
        <StatsPanel
          stats={stats}
          highlight={statsHighlight}
          onShare={round && isComplete(round) ? shareRound : undefined}
          shareMessage={shareMessage}
        />
      </ModalDialog>
    </div>
  )
}
