import { FIRST_DATE, shiftDate } from './archive'
import guide from '../data/guide.json'

type Slot = [
  season: number,
  episode: number,
  scene: number,
  start: number,
  length: number,
  speaker: number,
]
export type Schedule = { id: string; speakers: string[]; counts: number[]; candidates: Slot[] }
export type Catalog = ReturnType<typeof catalog>
export function episodeInfo(season: number, episode: number) {
  const [title, airdate, url] = guide[(season + '-' + episode) as keyof typeof guide]
  return { title, airdate, url }
}

export function catalog(data: Schedule) {
  const seasons = new Map(
    data.counts.map((count, i) => [i + 1, new Set(Array.from({ length: count }, (_, j) => j + 1))]),
  )
  return {
    id: data.id,
    speakers: data.speakers,
    seasons,
    puzzle(date: string) {
      const day = (Date.parse(date) - Date.parse(FIRST_DATE)) / 86400000
      const n = data.candidates.length
      const [season, episode, index, start, length, person] = data.candidates[((day % n) + n) % n]
      return {
        scene: { season, episode, ...episodeInfo(season, episode) },
        index,
        start,
        length,
        answer: data.speakers[person],
      }
    },
  }
}

async function fetchData<T>(file: string): Promise<T> {
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + file + '.json')
  if (!response.ok) throw Error('Unable to load ' + file)
  return response.json()
}
let current: Catalog | undefined
let cached: { season: number; scenes: [string, string][][] } | undefined
export async function loadPuzzle(date: string) {
  const book = (current ??= catalog(await fetchData<Schedule>('schedule')))
  const { scene, start, index, length, answer } = book.puzzle(date)
  if (cached?.season !== scene.season) {
    cached = {
      season: scene.season,
      scenes: await fetchData<[string, string][][]>('season-' + scene.season),
    }
  }
  const lines = cached.scenes[index].map(([speaker, text]) => ({ speaker, text }))
  if (lines.length !== length || lines[start]?.speaker !== answer)
    throw Error('Season data does not match schedule')
  return { book, scene: { ...scene, lines }, start }
}
export type Puzzle = Awaited<ReturnType<typeof loadPuzzle>>
export type Attempt = { season: number; episode: number; lines: number }
export type Round = { left: number; right: number; guesses: Attempt[]; speaker: string }
export const fresh = (): Round => ({ left: 0, right: 0, guesses: [], speaker: '' })
export const matches = (g: Attempt, s: { season: number; episode: number }) =>
  g.season === s.season && g.episode === s.episode
export function read(book: Catalog, date: string): Round {
  try {
    const r: Round = JSON.parse(localStorage.getItem(book.id + date) || 'null')
    const { scene, start, length } = book.puzzle(date)
    if (
      !r ||
      ![r.left, r.right].every((n) => Number.isInteger(n) && n >= 0) ||
      r.left > start ||
      r.right + start >= length ||
      r.left + r.right > 5 ||
      !Array.isArray(r.guesses) ||
      r.guesses.length > 3
    )
      return fresh()
    const seen = new Set<string>()
    let solved = false,
      lines = 1
    for (const g of r.guesses) {
      const key = g.season + '-' + g.episode
      if (
        solved ||
        seen.has(key) ||
        !book.seasons.get(g.season)?.has(g.episode) ||
        !Number.isInteger(g.lines) ||
        g.lines < lines ||
        g.lines > 1 + r.left + r.right
      )
        return fresh()
      seen.add(key)
      lines = g.lines
      solved = matches(g, scene)
    }
    if (
      r.speaker !== '' &&
      (!book.speakers.includes(r.speaker) || (!solved && r.guesses.length < 3))
    )
      return fresh()
    return r
  } catch {
    return fresh()
  }
}

export function streaks(book: Catalog, today: string, date: string, current: Round) {
  let episode = 0,
    speaker = 0,
    day = 0
  for (let key = today; key >= FIRST_DATE; key = shiftDate(key, -1)) {
    const r = key === date ? current : read(book, key)
    if (!r.speaker && key === today) continue
    if (!r.speaker) break
    const { scene, answer } = book.puzzle(key)
    if (episode === day && r.guesses.some((g) => matches(g, scene))) episode++
    if (speaker === day && r.speaker === answer) speaker++
    day++
    if (episode < day && speaker < day) break
  }
  return { episode, speaker }
}
