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
  fireEvent.click(await screen.findByRole('button', { name: /Try again/ }))
  await screen.findByText('Name That Episode')
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
    '/data/schedule.json',
    '/data/schedule.json',
    '/data/season-' + scene.season + '.json',
  ])
  expect(screen.getAllByTestId('scene-line')).toHaveLength(1)
  expect(screen.getByText('Speaker A')).toBeTruthy()
  for (let i = 0; i < 5; i++) {
    const prev = screen.getByRole('button', { name: /Previous line/ }) as HTMLButtonElement
    fireEvent.click(prev.disabled ? screen.getByRole('button', { name: /Next line/ }) : prev)
  }
  expect(screen.getAllByTestId('scene-line')).toHaveLength(6)
  expect((screen.getByRole('button', { name: /Next line/ }) as HTMLButtonElement).disabled).toBe(true)
  const seasonPicker = screen.getByLabelText(/Season/) as HTMLSelectElement
  const episodePicker = screen.getByLabelText('Episode') as HTMLSelectElement
  expect(episodePicker.options[0].text).toBe('Ep. 1 · The One Where Monica Gets a Roommate')
  fireEvent.change(seasonPicker, { target: { value: 10 } })
  expect(episodePicker.options.length).toBe(18)
  // A wrong guess, then a duplicate of it is refused with a message.
  const wrong = scene.season === 1 ? 2 : 1
  fireEvent.change(seasonPicker, { target: { value: wrong } })
  fireEvent.change(episodePicker, { target: { value: 1 } })
  fireEvent.click(screen.getByRole('button', { name: /Lock in guess \(1/ }))
  expect(screen.getByText('Guess 2 of 3 · 6 lines')).toBeTruthy()
  fireEvent.change(seasonPicker, { target: { value: wrong } })
  fireEvent.change(episodePicker, { target: { value: 1 } })
  fireEvent.click(screen.getByRole('button', { name: /Lock in guess \(2/ }))
  expect(screen.getByText(/already guessed that one/)).toBeTruthy()
  fireEvent.change(seasonPicker, { target: { value: scene.season } })
  fireEvent.change(episodePicker, { target: { value: scene.episode } })
  fireEvent.click(screen.getByRole('button', { name: /Lock in guess \(2/ }))
  expect(screen.getByText('Episode solved in 2/3!')).toBeTruthy()
  const speakerInput = screen.getByRole('combobox', { name: 'Speaker' })
  fireEvent.change(speakerInput, { target: { value: 'Nobody Real At All' } })
  fireEvent.click(screen.getByRole('button', { name: 'Guess the speaker' }))
  expect(screen.getByText(/isn’t in the cast list/)).toBeTruthy()
  fireEvent.change(speakerInput, { target: { value: answer.toLowerCase() } })
  fireEvent.click(screen.getByRole('button', { name: 'Guess the speaker' }))
  expect(read(book, date).guesses.map((g) => g.lines)).toEqual([6, 6])
  cleanup()
  render(<App />)
  await screen.findByText(/Speaker correct!/)
  expect(screen.getByText(new RegExp('Season ' + scene.season + ', Episode ' + scene.episode))).toBeTruthy()
  expect(screen.getByRole('link', { name: /^TVmaze/ }).getAttribute('href')).toBe(scene.url)
  expect(screen.getAllByText(answer).length).toBeGreaterThan(0)
  expect(screen.getByText(/Current episode streak/).parentElement?.textContent).toContain('Ep 1')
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

it('jumps to an archive date only when the player confirms it', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({ ok: true, json: async () => JSON.parse(readFileSync('public' + url, 'utf8')) })),
  )
  render(<App />)
  await screen.findByText('Name That Episode')
  fireEvent.click(screen.getByRole('button', { name: 'Archive' }))
  const input = screen.getByLabelText('Jump to date')
  fireEvent.change(input, { target: { value: '2026-01-02' } })
  // Editing the field alone must not navigate or close the dialog.
  expect(screen.getByRole('button', { name: 'Go' })).toBeTruthy()
  expect(screen.getAllByText(/Script #\d{3}/)[0].textContent).not.toContain('#002')
  fireEvent.click(screen.getByRole('button', { name: 'Go' }))
  expect(await screen.findByText(/Script #002/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Go' })).toBeNull()
})
