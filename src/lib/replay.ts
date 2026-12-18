import { answerBonus, createGame, guessEpisode, type GameState, type Puzzle } from './game'

export function replay(state: GameState, puzzle: Puzzle): GameState | null {
  if (state.dateKey !== puzzle.dateKey) return null

  let game = createGame(state.dateKey)

  for (const guess of state.guesses) {
    const next = guessEpisode(game, puzzle, guess)
    if (next.guesses.length !== game.guesses.length + 1) return null
    game = next
  }

  if (state.bonusChoice !== null) {
    const next = answerBonus(game, puzzle, state.bonusChoice)
    if (game.bonusChoice !== null || next.bonusChoice !== state.bonusChoice) return null
    game = next
  }

  const matches =
    game.phase === state.phase &&
    game.solved === state.solved &&
    game.bonusChoice === state.bonusChoice &&
    game.guesses.length === state.guesses.length &&
    game.guesses.every((guess, index) => guess === state.guesses[index])

  return matches ? game : null
}
