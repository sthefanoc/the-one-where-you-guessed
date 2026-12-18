import { OPTION_COUNT, type Episode, type Puzzle } from './game'

const pad = (value: number): string => String(value).padStart(2, '0')

export function localDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function hashString(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function selectPuzzle(episodes: readonly Episode[], dateKey: string): Puzzle {
  const titles = [...new Set(episodes.map((entry) => entry.title))]
  if (titles.length < OPTION_COUNT) {
    throw new Error(`At least ${OPTION_COUNT} distinct episode titles are required.`)
  }
  const rng = createRng(hashString(dateKey))
  // Parse the local calendar key as UTC to count days independently of DST.
  const day = Date.parse(dateKey) / 86_400_000
  const cycle = shuffle(episodes, createRng(hashString('episode-cycle-v1')))
  const episode = cycle[((day % cycle.length) + cycle.length) % cycle.length]
  const decoys = shuffle(
    titles.filter((title) => title !== episode.title),
    rng,
  ).slice(0, OPTION_COUNT - 1)
  const options = shuffle([episode.title, ...decoys], rng)
  return { dateKey, episode, options, correctIndex: options.indexOf(episode.title) }
}
