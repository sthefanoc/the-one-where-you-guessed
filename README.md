# The One Where You Guessed

A daily Friends trivia game. Each day you get one episode: read the clues, pick the episode title from four options, then answer a bonus question about it.

## How it plays

- Four episode-title buttons; one clue is shown to start.
- Each miss disables that button. The first two misses reveal another clue. Repeating a guess does nothing.
- Solving it, or making three wrong guesses, unlocks the bonus question.
- Progress is saved in `localStorage`, so reloading keeps today's game.

## Commands

```sh
pnpm install
pnpm dev        # start the Vite dev server
pnpm test       # run Vitest (jsdom + Testing Library)
pnpm typecheck  # tsc --noEmit
pnpm build      # production build
```

## Project layout

- `src/App.tsx` – UI and persistence.
- `src/lib/schedule.ts` – `localDateKey(date?)` and `selectPuzzle(episodes, dateKey)`.
- `src/lib/game.ts` – pure state transitions: `createGame`, `guessEpisode`, `answerBonus`, `visibleClueCount`.
- `src/data/episodes.json` – puzzle data.
- `src/__tests__/game.test.tsx` – schedule, data, logic and UI tests.

## Scheduling

Days are keyed by the player's local date (`YYYY-MM-DD`). Episodes follow a fixed shuffled order that repeats every 21 days, so no episode appears twice within any 21-day window. Decoy titles and option order are seeded by the date, so a repeated episode gets fresh decoys.

## Data conventions

Each entry in `src/data/episodes.json`:

```json
{
  "title": "The One Where ...",
  "season": 1,
  "episode": 1,
  "clues": ["vague clue", "sharper clue", "giveaway clue"],
  "question": "Bonus question?",
  "options": ["A", "B", "C", "D"],
  "answer": 0
}
```

- `title` must be unique and match the official episode title exactly.
- `season`/`episode` pairs must be unique.
- At least 3 non-empty `clues`, ordered from hardest to easiest; never include the title.
- `options` must be unique; `answer` is a zero-based index into `options`.
- Keep at least 21 episodes so the cycle stays non-repeating.

Run `pnpm test` to check structure and uniqueness. Verify episode details and clue difficulty manually.

## Sources

Clues and bonus questions are original writing. Don't copy dialogue, synopses or other text from scripts or websites. Check titles, season/episode numbers and bonus answers against published episode guides before adding an entry.

Friends is a trademark of its respective owners. This is an unofficial fan project.
