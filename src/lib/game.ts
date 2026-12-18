export interface Episode {
  title: string
  season: number
  episode: number
  clues: string[]
  question: string
  options: string[]
  answer: number
}

export interface Puzzle {
  dateKey: string
  episode: Episode
  options: string[]
  correctIndex: number
}

export type Phase = 'guessing' | 'bonus' | 'complete'

export interface GameState {
  dateKey: string
  phase: Phase
  guesses: number[]
  solved: boolean
  bonusChoice: number | null
}

export const MAX_GUESSES = 3
export const OPTION_COUNT = 4

const isValidChoice = (choice: number, length: number): boolean =>
  Number.isInteger(choice) && choice >= 0 && choice < length

export function createGame(dateKey: string): GameState {
  return { dateKey, phase: 'guessing', guesses: [], solved: false, bonusChoice: null }
}

export function guessEpisode(state: GameState, puzzle: Puzzle, choice: number): GameState {
  if (
    state.phase !== 'guessing' ||
    !isValidChoice(choice, puzzle.options.length) ||
    state.guesses.includes(choice)
  ) {
    return state
  }
  const guesses = [...state.guesses, choice]
  const solved = choice === puzzle.correctIndex
  const finished = solved || guesses.length >= MAX_GUESSES
  return { ...state, guesses, solved, phase: finished ? 'bonus' : 'guessing' }
}

export function answerBonus(state: GameState, puzzle: Puzzle, choice: number): GameState {
  if (state.phase !== 'bonus' || !isValidChoice(choice, puzzle.episode.options.length)) {
    return state
  }
  return { ...state, bonusChoice: choice, phase: 'complete' }
}

export function remainingGuesses(state: GameState): number {
  return Math.max(0, MAX_GUESSES - state.guesses.length)
}

export function visibleClueCount(state: GameState, puzzle: Puzzle): number {
  const total = puzzle.episode.clues.length
  if (state.phase !== 'guessing') return total
  return Math.min(total, 1 + state.guesses.length)
}

export function isEliminated(state: GameState, puzzle: Puzzle, choice: number): boolean {
  return choice !== puzzle.correctIndex && state.guesses.includes(choice)
}

export function isBonusCorrect(state: GameState, puzzle: Puzzle): boolean {
  return state.bonusChoice === puzzle.episode.answer
}
