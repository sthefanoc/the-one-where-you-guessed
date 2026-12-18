import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import App from '../App'
import { sample } from '../data/sample'
import { catalog, parseSeason, read, streaks } from '../lib/quotes'
import { localDateKey } from '../lib/schedule'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
const date = localDateKey()
const { scene, start } = sample.puzzle(date)
const correct = scene.lines[start].speaker
const change = (label: string, value: string | number) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } })
it('imports season-shaped JSON, skipping stage directions and short scenes', () => {
  const data = {
    episodes: [
      {
        episode_id: 's03_e11',
        scenes: [
          {
            utterances: [
              { speakers: [], transcript: 'Stage direction' },
              ...scene.lines.map((l) => ({ speakers: [l.speaker], transcript: l.text })),
            ],
          },
        ],
      },
    ],
  }
  const parsed = parseSeason(data)
  expect(parsed[0].lines).toEqual(scene.lines)
  expect(catalog(parsed).puzzle(date).scene.episode).toBe(11)
  expect(() => catalog([{ ...parsed[0], lines: scene.lines.slice(1) }])).toThrow()
})
it('limits context and remembers the starting speaker after expanding and reloading', async () => {
  render(<App />)
  await screen.findByText('Which episode?')
  for (let i = 0; i < 5; i++) {
    const prev = screen.getByText(/Previous line/) as HTMLButtonElement
    fireEvent.click(prev.disabled ? screen.getByText(/Next line/) : prev)
  }
  expect(document.querySelectorAll('blockquote').length).toBe(6)
  expect((screen.getByText(/Next line/) as HTMLButtonElement).disabled).toBe(true)
  change('Season', scene.season)
  change('Episode', scene.episode)
  fireEvent.click(screen.getByText('Guess episode'))
  change('Speaker', correct)
  fireEvent.click(screen.getByText('Guess speaker'))
  expect(read(sample, date).guesses[0].lines).toBe(6)
  cleanup()
  render(<App />)
  await screen.findByText('The reveal')
  expect(screen.getByText(/Speaker correct/)).toBeTruthy()
})
it('rejects repeat attempts and unlocks the bonus after three misses', async () => {
  render(<App />)
  await screen.findByText('Which episode?')
  for (const season of [1, 2])
    for (const episode of [1, 2]) {
      if (season === scene.season && episode === scene.episode) continue
      change('Season', season)
      change('Episode', episode)
      fireEvent.click(screen.getByText('Guess episode'))
      if (read(sample, date).guesses.length < 3)
        expect((screen.getByText('Already tried') as HTMLButtonElement).disabled).toBe(true)
    }
  await waitFor(() => expect(screen.getByText('Guess speaker')).toBeTruthy())
  change('Speaker', correct)
  fireEvent.click(screen.getByText('Guess speaker'))
  expect(streaks(sample, date, date, read(sample, date))).toEqual({ episode: 0, speaker: 1 })
})
it('drops a saved bonus submitted before the episode round', () => {
  localStorage.setItem(
    sample.id + date,
    JSON.stringify({ left: 0, right: 0, speaker: correct, guesses: [] }),
  )
  expect(read(sample, date).speaker).toBe('')
})
