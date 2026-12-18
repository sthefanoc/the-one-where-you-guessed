import { readFileSync } from 'node:fs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App'
import { catalog, read, streaks, type Schedule } from '../lib/quotes'
import { localDateKey } from '../lib/archive'

const file = (name: string) => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'))
const data: Schedule = file('schedule')
const book = catalog(data)
const date = localDateKey()
const { scene, answer } = book.puzzle(date)
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('matches every scheduled line and speaker to the compressed seasons', () => {
  const episodes = new Set<string>()
  const texts = new Set<string>()
  const seasons = data.counts.map((_, i) => file('season-' + (i + 1)))
  for (const [s, e, index, start, length, person] of data.candidates) {
    const lines = seasons[s - 1][index]
    if (
      lines.length !== length ||
      length < 6 ||
      lines[start][0] !== data.speakers[person] ||
      !book.seasons.get(s)?.has(e)
    )
      throw Error('Invalid schedule entry')
    episodes.add(s + '-' + e)
    texts.add(lines[start][1])
  }
  expect(episodes.size).toBe(236)
  expect(texts.size).toBe(data.candidates.length)
  expect(book.seasons.size).toBe(10)
})
it('loads only the selected season, recovers from failure and restores the bonus', async () => {
  const fetcher = vi.fn(async (url: string) => ({
    ok: true,
    json: async () => JSON.parse(readFileSync('public' + url, 'utf8')),
  }))
  fetcher.mockRejectedValueOnce(Error('offline'))
  vi.stubGlobal('fetch', fetcher)
  render(<App />)
  expect(screen.queryByRole('navigation', { name: 'Game mode' })).toBeNull()
  expect(screen.queryByRole('button', { name: /trivia/i })).toBeNull()
  fireEvent.click(await screen.findByText('Try again'))
  await screen.findByText('Which episode?')
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
    '/data/schedule.json',
    '/data/schedule.json',
    '/data/season-' + scene.season + '.json',
  ])
  expect(document.querySelector('input[type=file]')).toBeNull()
  for (let i = 0; i < 5; i++) {
    const prev = screen.getByText(/Previous line/) as HTMLButtonElement
    fireEvent.click(prev.disabled ? screen.getByText(/Next line/) : prev)
  }
  expect(document.querySelectorAll('blockquote').length).toBe(6)
  expect((screen.getByText(/Next line/) as HTMLButtonElement).disabled).toBe(true)
  const seasonPicker = screen.getByLabelText('Season')
  const episodePicker = screen.getByLabelText('Episode') as HTMLSelectElement
  fireEvent.change(seasonPicker, { target: { value: 1 } })
  expect(episodePicker.options[1].text).toBe('1 · The One Where Monica Gets a Roommate')
  fireEvent.change(episodePicker, { target: { value: 1 } })
  fireEvent.change(seasonPicker, { target: { value: 10 } })
  expect(episodePicker.value).toBe('0')
  expect(episodePicker.options.length).toBe(19)
  fireEvent.change(seasonPicker, { target: { value: scene.season } })
  fireEvent.change(screen.getByLabelText('Episode'), { target: { value: scene.episode } })
  fireEvent.click(screen.getByText('Guess episode'))
  expect(screen.getByText(scene.title)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Speaker'), { target: { value: answer } })
  fireEvent.click(screen.getByText('Guess speaker'))
  expect(read(book, date).guesses[0].lines).toBe(6)
  cleanup()
  render(<App />)
  await screen.findByText('The reveal')
  expect(screen.getByText(/Speaker correct/)).toBeTruthy()
  expect(screen.getByText(/First aired/).textContent).toContain(scene.airdate)
})
it('allows a speaker streak after three misses and rejects duplicate guesses', () => {
  const guesses = [1, 2, 3].map((episode) => ({
    season: scene.season === 1 ? 2 : 1,
    episode,
    lines: 1,
  }))
  const save = () =>
    localStorage.setItem(
      book.id + date,
      JSON.stringify({ left: 0, right: 0, speaker: answer, guesses }),
    )
  save()
  expect(streaks(book, date, date, read(book, date))).toEqual({ episode: 0, speaker: 1 })
  guesses[1] = guesses[0]
  save()
  expect(read(book, date).guesses).toEqual([])
})
