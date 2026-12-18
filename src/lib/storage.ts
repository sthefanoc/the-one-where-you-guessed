import episodes from '../data/episodes.json'
import { selectPuzzle } from './schedule'
import { replay } from './replay'
import { MAX_GUESSES, OPTION_COUNT, type GameState, type Phase } from './game'

const KEY_PREFIX = 'the-one-where-you-guessed:v1:'
const PHASES: readonly Phase[] = ['guessing', 'bonus', 'complete']

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

function defaultStore(): KeyValueStore | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const isIndex = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < max

export function storageKey(dateKey: string): string {
  return `${KEY_PREFIX}${dateKey}`
}

export function isGameState(value: unknown, dateKey: string): value is GameState {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Record<string, unknown>
  return (
    s.dateKey === dateKey &&
    PHASES.includes(s.phase as Phase) &&
    Array.isArray(s.guesses) &&
    s.guesses.length <= MAX_GUESSES &&
    s.guesses.every((g) => isIndex(g, OPTION_COUNT)) &&
    new Set(s.guesses).size === s.guesses.length &&
    typeof s.solved === 'boolean' &&
    (s.bonusChoice === null || isIndex(s.bonusChoice))
  )
}

export function loadGame(
  dateKey: string,
  store: KeyValueStore | null = defaultStore(),
): GameState | null {
  if (!store) return null
  try {
    const raw = store.getItem(storageKey(dateKey))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isGameState(parsed, dateKey) ? replay(parsed, selectPuzzle(episodes, dateKey)) : null
  } catch {
    return null
  }
}

export function saveGame(state: GameState, store: KeyValueStore | null = defaultStore()): void {
  try {
    store?.setItem(storageKey(state.dateKey), JSON.stringify(state))
  } catch {
    // Storage may be full or unavailable; the game still works for this session.
  }
}
