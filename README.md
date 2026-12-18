# The One Where You Guessed

A daily Friends quote game spanning all 236 episodes. Start the app with `pnpm install` and `pnpm dev`. The processed data ships with the project. No file picker or external data service is needed.

## Quote challenge

- Read the highlighted quote. Add up to five lines before or after it in the same scene.
- Guess the season and episode together. Each of three distinct attempts records the number of lines used and checks each field separately.
- After a win or three misses, search for the speaker of the original quote. Finish to reveal the names, episode title, air date and episode guide.
- Share the starting quote and your results without revealing the answer. The archive starts January 1, 2026. Daily progress and independent episode and speaker streaks stay in this browser.

## Rebuild the quote data

Place the ten Emory season files named `friends_season_01.json` through `friends_season_10.json` in `data/raw/`. Run `pnpm data:prepare` and `pnpm test`. Commit the generated schedule and seasons together. Changing the schedule creates a new save namespace. See [the development article](docs/friends-transcripts.md).

Dialogue comes from the supplied [Emory Character Mining corpus](https://github.com/emorynlp/character-mining). See its [notice](public/data/NOTICE.txt) and [license](public/data/LICENSE.txt). The game filters, normalizes and reorganizes the transcripts. [TVmaze](https://www.tvmaze.com/shows/431/friends/episodes) provides episode titles, air dates and links in `src/data/guide.json` under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/).

## Optional Friends trivia

- Start with one clue and four episode titles.
- Each miss disables that button. The first two misses reveal another clue. Repeating a guess does nothing.
- Solving it, or making three wrong guesses, unlocks the bonus question.
- Use the arrows or date picker to play any day from January 1, 2026 through today. Today follows the local calendar at midnight. An earlier selection stays open.
- Each day has a separate `localStorage` save. The app replays the choices when loading a save and ignores inconsistent results.
- Finish the bonus to count both rounds. Episode and bonus streaks count consecutive wins by puzzle date. Until you finish today, streaks run through yesterday. Playing missing days can restore a run.
- Share a completed result without giving away the episode or bonus answer. Devices without native sharing use the clipboard.

## Commands

```sh
pnpm install
pnpm dev        # start the Vite dev server
pnpm test       # run Vitest (jsdom + Testing Library)
pnpm typecheck  # tsc --noEmit
pnpm build      # production build
```

## Project layout

- `src/App.tsx` and `src/Results.tsx` – quiz, archive controls, streaks and sharing.
- `src/lib/archive.ts` – calendar navigation and streaks.
- `src/lib/storage.ts` and `src/lib/replay.ts` – persistence and validation.
- `src/lib/schedule.ts` – `localDateKey(date?)` and `selectPuzzle(episodes, dateKey)`.
- `src/lib/game.ts` – pure state transitions: `createGame`, `guessEpisode`, `answerBonus`, `visibleClueCount`.
- `src/data/episodes.json` – puzzle data.
- `src/__tests__/game.test.tsx` – schedule, data, logic and UI tests.

## Trivia scheduling

Days are keyed by the player's local date (`YYYY-MM-DD`). Episodes follow a fixed shuffled order that repeats every 21 days, so no episode appears twice within any 21-day window. Decoy titles and option order are seeded by the date, so a repeated episode gets fresh decoys.

## Trivia data conventions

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

## Trivia sources

Clues and bonus questions are original writing. Don't copy dialogue, synopses or other text from scripts or websites. Check titles, season/episode numbers and bonus answers against published episode guides before adding an entry.

Friends is a trademark of its respective owners. This is an unofficial fan project.
