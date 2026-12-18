import { createRng, hashString } from './schedule'
import { FIRST_DATE, shiftDate } from './archive'

type Line = { speaker: string; text: string }
type Scene = { season: number; episode: number; title: string; lines: Line[] }
type Source = {
  episodes: {
    episode_id: string
    title?: string
    scenes: {
      utterances: { speakers: string[]; transcript: string }[]
    }[]
  }[]
}

export function parseSeason(data: Source): Scene[] {
  return data.episodes.flatMap((ep) => {
    const match = /^s(\d+)_e(\d+)$/i.exec(ep.episode_id)
    if (!match || !+match[1] || !+match[2]) throw Error('Invalid episode')
    return ep.scenes.map((scene) => ({
      season: +match[1],
      episode: +match[2],
      title: ep.title?.trim() || '',
      lines: scene.utterances.flatMap((u) => {
        if (!Array.isArray(u.speakers) || u.speakers.length !== 1) return []
        const speaker = u.speakers[0].trim()
        const text = u.transcript?.trim()
        return speaker && text && !/^(unknown|all|transcript_note)$/i.test(speaker)
          ? [{ speaker, text }]
          : []
      }),
    }))
  })
}

export function catalog(input: Scene[]) {
  const scenes = [...input].sort((a, b) => a.season - b.season || a.episode - b.episode)
  const id = 'quotes-v1-' + hashString(JSON.stringify(scenes))
  const speakers = [...new Set(scenes.flatMap((s) => s.lines.map((l) => l.speaker)))].sort()
  const seasons = new Map<number, Set<number>>()
  const candidates: { scene: Scene; start: number }[] = []
  for (const scene of scenes) {
    if (!seasons.has(scene.season)) seasons.set(scene.season, new Set())
    seasons.get(scene.season)!.add(scene.episode)
    if (scene.lines.length < 6) continue
    scene.lines.forEach((line, start) => {
      if (line.text.length >= 18 && line.text.length <= 220) candidates.push({ scene, start })
    })
  }
  if (!candidates.length || speakers.length < 2) throw Error('Insufficient dialogue')
  const random = createRng(hashString(id))
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }
  return {
    id,
    speakers,
    seasons,
    count: candidates.length,
    puzzle(date: string) {
      const day = (Date.parse(date) - Date.parse(FIRST_DATE)) / 86400000
      return candidates[((day % candidates.length) + candidates.length) % candidates.length]
    },
  }
}
export type Catalog = ReturnType<typeof catalog>
export type Attempt = { season: number; episode: number; lines: number }
export type Round = { left: number; right: number; guesses: Attempt[]; speaker: string }
export const fresh = (): Round => ({ left: 0, right: 0, guesses: [], speaker: '' })
export const matches = (g: Attempt, s: Scene) => g.season === s.season && g.episode === s.episode
export function read(book: Catalog, date: string): Round {
  try {
    const r: Round = JSON.parse(localStorage.getItem(book.id + date) || 'null')
    const { scene, start } = book.puzzle(date)
    if (
      !r ||
      ![r.left, r.right].every((n) => Number.isInteger(n) && n >= 0) ||
      r.left > start ||
      r.right + start >= scene.lines.length ||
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
    const { scene, start } = book.puzzle(key)
    if (episode === day && r.guesses.some((g) => matches(g, scene))) episode++
    if (speaker === day && r.speaker === scene.lines[start].speaker) speaker++
    day++
    if (episode < day && speaker < day) break
  }
  return { episode, speaker }
}
