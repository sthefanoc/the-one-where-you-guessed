import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import episodes from '../data/episodes.json'
import { FIRST_DATE, getStreaks, shiftDate, useArchive, validDate } from '../lib/archive'
import { answerBonus, createGame, guessEpisode, type GameState, type Puzzle } from '../lib/game'
import { selectPuzzle } from '../lib/schedule'
import { loadGame, saveGame, storageKey } from '../lib/storage'
import { ShareResult } from '../Results'

const TODAY = '2026-03-10'

const puzzleFor = (key: string): Puzzle => selectPuzzle(episodes, key)

function play(key: string, opts: { solved?: boolean; bonus?: boolean; finish?: boolean } = {}): GameState {
  const { solved = true, bonus = true, finish = true } = opts
  const puzzle = puzzleFor(key)
  let state = createGame(key)
  if (!finish) return state
  if (solved) {
    state = guessEpisode(state, puzzle, puzzle.correctIndex)
  } else {
    for (let i = 0; i < puzzle.options.length && state.phase === 'guessing'; i++) {
      if (i !== puzzle.correctIndex) state = guessEpisode(state, puzzle, i)
    }
  }
  if (state.phase === 'bonus') {
    const { answer, options } = puzzle.episode
    state = answerBonus(state, puzzle, bonus ? answer : (answer + 1) % options.length)
  }
  return state
}

const day = (delta: number) => shiftDate(TODAY, delta)

function setNavigator(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true, writable: true })
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  for (const key of ['share', 'canShare', 'clipboard']) {
    delete (navigator as unknown as Record<string, unknown>)[key]
  }
})

describe('dates', () => {
  it('starts the archive on 2026-01-01', () => {
    expect(FIRST_DATE).toBe('2026-01-01')
  })

  it.each([
    ['2026-03-07', 1, '2026-03-08'],
    ['2026-03-08', 1, '2026-03-09'],
    ['2026-03-09', -1, '2026-03-08'],
    ['2026-11-01', -1, '2026-10-31'],
    ['2026-10-31', 1, '2026-11-01'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-01-01', 0, '2026-01-01'],
    ['2026-01-01', 365, '2027-01-01'],
  ])('shiftDate(%s, %i) = %s', (key, delta, expected) => {
    expect(shiftDate(key, delta)).toBe(expected)
  })

  it('accepts dates between the first date and today', () => {
    expect(validDate(FIRST_DATE, TODAY)).toBe(true)
    expect(validDate(TODAY, TODAY)).toBe(true)
    expect(validDate('2026-02-15', TODAY)).toBe(true)
  })

  it.each(['2025-12-31', day(1), '2026-02-30', '2026-13-01', '2026-3-01', '', 'nope'])(
    'rejects %j',
    (key) => {
      expect(validDate(key, TODAY)).toBe(false)
    },
  )
})

describe('useArchive', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(new Date(2026, 2, 10, 23, 59, 0))
  })

  it('follows local midnight while viewing today', () => {
    const { result } = renderHook(() => useArchive())
    expect(result.current.today).toBe(TODAY)
    expect(result.current.dateKey).toBe(TODAY)

    act(() => {
      vi.advanceTimersByTime(2 * 60_000)
    })

    expect(result.current.today).toBe(day(1))
    expect(result.current.dateKey).toBe(day(1))
  })

  it('keeps a selected archive date stable across midnight', () => {
    const { result } = renderHook(() => useArchive())
    act(() => result.current.select('2026-03-05'))
    expect(result.current.dateKey).toBe('2026-03-05')

    act(() => {
      vi.advanceTimersByTime(2 * 60_000)
    })

    expect(result.current.today).toBe(day(1))
    expect(result.current.dateKey).toBe('2026-03-05')
  })

  it.each([
    ['visibilitychange', () => document],
    ['focus', () => window],
  ] as const)('refreshes the date on %s', (type, target) => {
    const { result } = renderHook(() => useArchive())
    vi.setSystemTime(new Date(2026, 2, 12, 12, 0, 0))

    act(() => {
      fireEvent(target(), new Event(type))
    })

    expect(result.current.today).toBe('2026-03-12')
    expect(result.current.dateKey).toBe('2026-03-12')
  })
})

describe('getStreaks', () => {
  it('counts consecutive completed days including today', () => {
    saveGame(play(day(-2)))
    saveGame(play(day(-1)))
    expect(getStreaks(TODAY, play(TODAY))).toEqual({ episode: 3, bonus: 3 })
  })

  it('tracks episode and bonus streaks separately', () => {
    saveGame(play(day(-2), { bonus: false }))
    saveGame(play(day(-1)))
    expect(getStreaks(TODAY, play(TODAY))).toEqual({ episode: 3, bonus: 2 })
  })

  it('does not break the streak while today is unfinished', () => {
    saveGame(play(day(-2)))
    saveGame(play(day(-1)))
    expect(getStreaks(TODAY, play(TODAY, { finish: false }))).toEqual({ episode: 2, bonus: 2 })
  })

  it('breaks on gaps', () => {
    saveGame(play(day(-3)))
    saveGame(play(day(-1)))
    expect(getStreaks(TODAY, play(TODAY))).toEqual({ episode: 2, bonus: 2 })
  })

  it('breaks on losses', () => {
    saveGame(play(day(-2)))
    const lost = play(day(-1), { solved: false, bonus: false })
    expect(lost.solved).toBe(false)
    saveGame(lost)
    expect(getStreaks(TODAY, play(TODAY)).episode).toBe(1)
    expect(getStreaks(TODAY, play(TODAY, { finish: false })).episode).toBe(0)
  })

  it('breaks on unfinished past days', () => {
    saveGame(play(day(-2)))
    saveGame(play(day(-1), { finish: false }))
    expect(getStreaks(TODAY, play(TODAY))).toEqual({ episode: 1, bonus: 1 })
  })

  it('is independent of save order', () => {
    saveGame(play(day(-1)))
    saveGame(play(day(-3)))
    saveGame(play(day(-2)))
    expect(getStreaks(TODAY, play(TODAY))).toEqual({ episode: 4, bonus: 4 })
  })

  it('returns zero with no history', () => {
    expect(getStreaks(TODAY, createGame(TODAY))).toEqual({ episode: 0, bonus: 0 })
  })
})

describe('loadGame', () => {
  it('round-trips a valid save', () => {
    const state = play(TODAY)
    saveGame(state)
    expect(loadGame(TODAY)).toEqual(state)
  })

  it('returns null when nothing is saved', () => {
    expect(loadGame(TODAY)).toBeNull()
  })

  const base = (): GameState => createGame(TODAY)
  const solved = () => play(TODAY)

  it.each<[string, () => unknown]>([
    ['malformed json', () => '{not json'],
    ['non-object', () => 42],
    ['mismatched dateKey', () => ({ ...base(), dateKey: day(-1) })],
    ['unknown phase', () => ({ ...base(), phase: 'won' })],
    ['non-array guesses', () => ({ ...base(), guesses: 'x' })],
    ['non-integer guess', () => ({ ...base(), guesses: [0.5] })],
    ['negative guess', () => ({ ...base(), guesses: [-1] })],
    ['out of range guess', () => ({ ...base(), guesses: [9999] })],
    ['solved without guesses', () => ({ ...solved(), guesses: [] })],
    ['bonus choice while guessing', () => ({ ...base(), bonusChoice: 0 })],
    ['solved while guessing', () => ({ ...base(), solved: true })],
    ['non-boolean solved', () => ({ ...solved(), solved: 'yes' })],
  ])('rejects %s', (_, make) => {
    const value = make()
    localStorage.setItem(storageKey(TODAY), typeof value === 'string' ? value : JSON.stringify(value))
    expect(loadGame(TODAY)).toBeNull()
  })
})

describe('ShareResult', () => {
  const setup = () => {
    const puzzle = puzzleFor(TODAY)
    const state = play(TODAY)
    render(<ShareResult state={state} puzzle={puzzle} />)
    return { puzzle, button: screen.getByRole('button', { name: /share/i }) }
  }

  const expectSpoilerFree = (text: string, puzzle: Puzzle) => {
    expect(text).not.toContain(puzzle.episode.title)
    expect(text).not.toContain(puzzle.options[puzzle.correctIndex])
  }

  it('does not offer sharing for unfinished games', () => {
    render(<ShareResult state={createGame(TODAY)} puzzle={puzzleFor(TODAY)} />)
    expect(screen.queryByRole('button', { name: /share/i })).toBeNull()
  })

  it('uses native share without spoilers', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const writeText = vi.fn().mockResolvedValue(undefined)
    setNavigator('share', share)
    setNavigator('canShare', () => true)
    setNavigator('clipboard', { writeText })
    const { puzzle, button } = setup()

    await act(async () => {
      fireEvent.click(button)
    })

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1))
    expectSpoilerFree(JSON.stringify(share.mock.calls[0][0]), puzzle)
    expect(writeText).not.toHaveBeenCalled()
  })

  it('falls back to the clipboard without native share', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    setNavigator('clipboard', { writeText })
    const { puzzle, button } = setup()

    await act(async () => {
      fireEvent.click(button)
    })

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1))
    const text = writeText.mock.calls[0][0]
    expect(typeof text).toBe('string')
    expect(text.length).toBeGreaterThan(0)
    expectSpoilerFree(text, puzzle)
  })

  it('shows a manual fallback after sharing and copying both fail', async () => {
    setNavigator('share', vi.fn().mockRejectedValue(new Error('Unavailable')))
    setNavigator('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('Denied')) })
    const { button, puzzle } = setup()
    fireEvent.click(button)
    await screen.findByRole('alert')
    const text = (screen.getByRole('textbox') as HTMLTextAreaElement).value
    expect(text).toContain(TODAY)
    expect(text).toContain(window.location.origin)
    expectSpoilerFree(text, puzzle)
  })

  it('treats AbortError as a silent cancellation', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError'))
    const writeText = vi.fn().mockResolvedValue(undefined)
    setNavigator('share', share)
    setNavigator('canShare', () => true)
    setNavigator('clipboard', { writeText })
    const { button } = setup()

    await act(async () => {
      fireEvent.click(button)
    })

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1))
    expect(writeText).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: /share/i })).toBeTruthy()
  })
})
