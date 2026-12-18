import { act, cleanup, fireEvent, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FIRST_DATE, shiftDate, useArchive, validDate } from '../lib/archive'

const TODAY = '2026-03-10'
const day = (delta: number) => shiftDate(TODAY, delta)

afterEach(() => {
  cleanup()
  vi.useRealTimers()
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
