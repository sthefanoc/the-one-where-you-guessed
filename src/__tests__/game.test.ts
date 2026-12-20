import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { FIRST_DATE, shiftDate } from '../lib/archive'
import { catalog, type Round, type Schedule } from '../lib/quotes'
import { countdownToMidnight, puzzleNumber, shareText, suggestSpeakers, summarize } from '../lib/game'

const book = catalog(JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as Schedule)
const save = (date: string, round: Round) => localStorage.setItem(book.id + date, JSON.stringify(round))
const win = (date: string, speakerRight = true): Round => {
  const { scene, answer } = book.puzzle(date)
  return {
    left: 1,
    right: 0,
    guesses: [{ season: scene.season, episode: scene.episode, lines: 2 }],
    speaker: speakerRight ? answer : answer === 'Ross Geller' ? 'Rachel Green' : 'Ross Geller',
  }
}

afterEach(() => localStorage.clear())

describe('puzzleNumber', () => {
  it('numbers days from the first archive date', () => {
    expect(puzzleNumber(FIRST_DATE)).toBe(1)
    expect(puzzleNumber('2026-02-01')).toBe(32)
    expect(puzzleNumber('2027-01-01')).toBe(366)
  })
})

describe('summarize', () => {
  const today = '2026-01-10'
  it('counts results, distribution and current and best streaks', () => {
    save('2026-01-02', win('2026-01-02'))
    save('2026-01-03', win('2026-01-03'))
    save('2026-01-04', win('2026-01-04', false))
    // 01-05 left unplayed breaks both streaks; then three straight solves.
    for (const d of ['2026-01-07', '2026-01-08', '2026-01-09']) save(d, win(d))
    const stats = summarize(book, today)
    expect(stats.played).toBe(6)
    expect(stats.won).toBe(6)
    expect(stats.distribution).toEqual({ 1: 6, 2: 0, 3: 0, missed: 0 })
    expect(stats.bonusWon).toBe(5)
    expect(stats.linesOnWins).toBe(12)
    // Today is unfinished, so it does not break the run ending yesterday.
    expect(stats.episodeStreak).toBe(3)
    expect(stats.speakerStreak).toBe(3)
    expect(stats.maxEpisodeStreak).toBe(3)
    expect(stats.maxSpeakerStreak).toBe(3)
    expect(stats.days['2026-01-05']).toBe('unplayed')
    expect(stats.days['2026-01-04']).toBe('won')
  })

  it('counts the in-memory round when it could not be saved', () => {
    const round = win(today)
    const stats = summarize(book, today, { date: today, round })
    expect(stats.played).toBe(1)
    expect(stats.episodeStreak).toBe(1)
    expect(stats.speakerStreak).toBe(1)
    expect(stats.days[today]).toBe('won')
    expect(summarize(book, today).played).toBe(0)
  })

  it('marks in-progress, bonus-pending and missed days', () => {
    const { scene } = book.puzzle('2026-01-02')
    const miss = scene.season === 1 ? 2 : 1
    save('2026-01-02', { left: 0, right: 0, speaker: '', guesses: [1, 2, 3].map((episode) => ({ season: miss, episode, lines: 1 })) })
    save('2026-01-03', { left: 1, right: 0, speaker: '', guesses: [] })
    const stats = summarize(book, today)
    expect(stats.days['2026-01-02']).toBe('bonus')
    expect(stats.days['2026-01-03']).toBe('playing')
    expect(stats.distribution.missed).toBe(1)
    expect(stats.bonusPlayed).toBe(0)
  })
})

describe('shareText', () => {
  it('summarizes the round without giving away the episode or speaker', () => {
    const date = shiftDate(FIRST_DATE, 4)
    const { scene, answer } = book.puzzle(date)
    const round = win(date)
    const text = shareText({ date, quote: 'Pivot!', round, scene, speakerCorrect: true, url: 'https://example.test/' })
    expect(text).toBe(
      ['The One Where You Guessed #005 · ' + date, '“Pivot!”', 'Episode 1/3 · 2 lines', '🟩🟩 · 2 lines', 'Speaker ✓', 'https://example.test/'].join('\n'),
    )
    expect(text).not.toContain(answer)
    expect(text).not.toContain(scene.title)
  })
})

describe('suggestSpeakers', () => {
  it('puts the main cast first and ranks prefix matches above substrings', () => {
    expect(suggestSpeakers(book.speakers, '').slice(0, 6)).toEqual([
      'Rachel Green',
      'Ross Geller',
      'Monica Geller',
      'Chandler Bing',
      'Joey Tribbiani',
      'Phoebe Buffay',
    ])
    expect(suggestSpeakers(book.speakers, 'joe')[0]).toBe('Joey Tribbiani')
    expect(suggestSpeakers(book.speakers, 'geller').slice(0, 2)).toEqual(['Monica Geller', 'Ross Geller'])
    expect(suggestSpeakers(book.speakers, 'zzzz')).toEqual([])
  })
})

it('counts down to local midnight', () => {
  expect(countdownToMidnight(new Date(2026, 0, 1, 23, 58, 30))).toBe('00:01:30')
})
