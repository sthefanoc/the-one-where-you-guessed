import { FIRST_DATE, shiftDate } from './archive'
import { matches, read, streaks, type Catalog, type Round } from './quotes'

export const MAX_ATTEMPTS = 3
export const MAX_EXTRA_LINES = 5
export const MAX_LINES = 1 + MAX_EXTRA_LINES

export type Status = 'playing' | 'won' | 'lost'
type Scene = { season: number; episode: number }

export function puzzleNumber(date: string): number {
  return Math.round((Date.parse(date) - Date.parse(FIRST_DATE)) / 86400000) + 1
}

export function roundStatus(round: Round, scene: Scene): Status {
  if (round.guesses.some((g) => matches(g, scene))) return 'won'
  return round.guesses.length >= MAX_ATTEMPTS ? 'lost' : 'playing'
}

/** The episode round is over but the speaker has not been guessed yet. */
export const bonusPending = (round: Round, scene: Scene) =>
  roundStatus(round, scene) !== 'playing' && !round.speaker

/** Both the episode round and the speaker bonus are done. */
export const isComplete = (round: Round) => round.speaker !== ''

export type DayResult = 'unplayed' | 'playing' | 'bonus' | 'won' | 'lost'

export type Stats = {
  played: number
  won: number
  bonusPlayed: number
  bonusWon: number
  distribution: { 1: number; 2: number; 3: number; missed: number }
  linesOnWins: number
  episodeStreak: number
  speakerStreak: number
  maxEpisodeStreak: number
  maxSpeakerStreak: number
  days: Record<string, DayResult>
}

/**
 * Derives every statistic from the per-date saves, so the stats can never
 * drift from the puzzles the player actually finished.
 */
export function summarize(
  book: Catalog,
  today: string,
  current?: { date: string; round: Round },
): Stats {
  // The in-memory round wins over storage, so stats stay right if saving failed.
  const load = (key: string) => (current?.date === key ? current.round : read(book, key))
  const stats: Stats = {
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
  let episodeRun = 0
  let speakerRun = 0
  for (let key = FIRST_DATE; key <= today; key = shiftDate(key, 1)) {
    const round = load(key)
    const { scene, answer } = book.puzzle(key)
    const status = roundStatus(round, scene)
    const done = isComplete(round)
    if (status !== 'playing') {
      stats.played++
      if (status === 'won') {
        const winning = round.guesses[round.guesses.length - 1]
        stats.won++
        stats.linesOnWins += winning.lines
        stats.distribution[round.guesses.length as 1 | 2 | 3]++
      } else stats.distribution.missed++
    }
    if (done) {
      stats.bonusPlayed++
      if (round.speaker === answer) stats.bonusWon++
    }
    stats.days[key] =
      status === 'playing'
        ? round.guesses.length || round.left || round.right
          ? 'playing'
          : 'unplayed'
        : done
          ? status
          : 'bonus'
    // An unfinished today does not break a running streak.
    if (key === today && !done) continue
    episodeRun = done && status === 'won' ? episodeRun + 1 : 0
    speakerRun = done && round.speaker === answer ? speakerRun + 1 : 0
    stats.maxEpisodeStreak = Math.max(stats.maxEpisodeStreak, episodeRun)
    stats.maxSpeakerStreak = Math.max(stats.maxSpeakerStreak, speakerRun)
  }
  const run = streaks(book, today, current?.date ?? today, load(current?.date ?? today))
  stats.episodeStreak = run.episode
  stats.speakerStreak = run.speaker
  return stats
}

export function shareText({
  date,
  quote,
  round,
  scene,
  speakerCorrect,
  url,
}: {
  date: string
  quote: string
  round: Round
  scene: Scene
  speakerCorrect: boolean
  url: string
}): string {
  const solved = roundStatus(round, scene) === 'won'
  const plural = (n: number) => n + (n === 1 ? ' line' : ' lines')
  const lines = 1 + round.left + round.right
  return [
    'The One Where You Guessed #' + String(puzzleNumber(date)).padStart(3, '0') + ' · ' + date,
    '“' + quote + '”',
    'Episode ' + (solved ? round.guesses.length : 'X') + '/' + MAX_ATTEMPTS + ' · ' + plural(lines),
    ...round.guesses.map(
      (g) =>
        (g.season === scene.season ? '🟩' : '🟥') +
        (g.episode === scene.episode ? '🟩' : '🟥') +
        ' · ' +
        plural(g.lines),
    ),
    'Speaker ' + (speakerCorrect ? '✓' : '✗'),
    url,
  ].join('\n')
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'

function isMobile(nav: Navigator): boolean {
  const ua = nav.userAgent || ''
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true
  // iPadOS reports a desktop Mac user agent but has a touch screen.
  return /Macintosh/i.test(ua) && nav.maxTouchPoints > 1
}

/** Uses the native share sheet on phones and the clipboard elsewhere. */
export async function shareResult(text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function' && isMobile(navigator)) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}

const MAIN_CAST = [
  'Rachel Green',
  'Ross Geller',
  'Monica Geller',
  'Chandler Bing',
  'Joey Tribbiani',
  'Phoebe Buffay',
]

/**
 * Ranks speaker names for the bonus autocomplete: the main cast first, then
 * names whose words start with the query, then names that merely contain it.
 */
export function suggestSpeakers(speakers: string[], query: string, limit = 60): string[] {
  const q = query.trim().toLowerCase()
  const cast = MAIN_CAST.filter((name) => speakers.includes(name))
  if (!q) return [...cast, ...speakers.filter((s) => !cast.includes(s))].slice(0, limit)
  const score = (name: string) => {
    const lower = name.toLowerCase()
    if (!lower.includes(q)) return -1
    const castBonus = cast.includes(name) ? 0 : 10
    if (lower.startsWith(q)) return castBonus
    if (lower.split(/[\s.'()-]+/).some((word) => word.startsWith(q))) return castBonus + 1
    return castBonus + 2
  }
  return speakers
    .map((name) => [name, score(name)] as const)
    .filter(([, s]) => s >= 0)
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => name)
}

export function countdownToMidnight(now = new Date()): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const total = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000))
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(Math.floor(total / 3600)) + ':' + pad(Math.floor((total % 3600) / 60)) + ':' + pad(total % 60)
}

export function formatDate(key: string, style: 'long' | 'short' = 'long'): string {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  if (Number.isNaN(date.getTime())) return key
  return date.toLocaleDateString(
    undefined,
    style === 'long'
      ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }
      : { month: 'short', day: 'numeric', year: 'numeric' },
  )
}
