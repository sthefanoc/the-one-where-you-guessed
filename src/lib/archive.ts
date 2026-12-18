import { useCallback, useEffect, useState } from 'react'
import episodes from '../data/episodes.json'
import { isBonusCorrect, type GameState } from './game'
import { localDateKey, selectPuzzle } from './schedule'
import { loadGame } from './storage'

export const FIRST_DATE = '2026-01-01'

const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function shiftDate(key: string, delta: number): string {
  const year = Number(key.slice(0, 4))
  const month = Number(key.slice(5, 7))
  const day = Number(key.slice(8, 10))
  return localDateKey(new Date(year, month - 1, day + delta, 12))
}

export function validDate(key: string, today: string): boolean {
  return KEY_PATTERN.test(key) && shiftDate(key, 0) === key && key >= FIRST_DATE && key <= today
}

function msUntilNextMidnight(): number {
  const now = new Date()
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return Math.min(next.getTime() - now.getTime() + 250, 2 ** 31 - 1)
}

export function useArchive(): { today: string; dateKey: string; select: (key: string) => void } {
  const [today, setToday] = useState(() => localDateKey())
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const refresh = () => {
      setToday(localDateKey())
      clearTimeout(timer)
      timer = setTimeout(refresh, msUntilNextMidnight())
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const select = useCallback(
    (key: string) => {
      if (!validDate(key, today)) return
      setSelected(key === today ? null : key)
    },
    [today],
  )

  const dateKey = selected !== null && validDate(selected, today) ? selected : today

  return { today, dateKey, select }
}

export function getStreaks(today: string, current: GameState): { episode: number; bonus: number } {
  const load = (key: string): GameState | null => (key === current.dateKey ? current : loadGame(key))
  const todayState = load(today)
  let key = todayState?.phase === 'complete' ? today : shiftDate(today, -1)
  let episode = 0
  let bonus = 0
  let episodeOn = true
  let bonusOn = true

  while (key >= FIRST_DATE && (episodeOn || bonusOn)) {
    const state = load(key)
    const done = state !== null && state.phase === 'complete' && state.dateKey === key ? state : null
    episodeOn &&= done?.solved === true
    if (episodeOn) episode++
    bonusOn &&= done !== null && isBonusCorrect(done, selectPuzzle(episodes, key))
    if (bonusOn) bonus++
    key = shiftDate(key, -1)
  }

  return { episode, bonus }
}
