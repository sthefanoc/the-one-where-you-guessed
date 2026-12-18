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

## Commands

```sh
pnpm install
pnpm dev        # start the Vite dev server
pnpm test       # run Vitest (jsdom + Testing Library)
pnpm typecheck  # tsc --noEmit
pnpm build      # production build
```

## Project layout

- `src/App.tsx` and `src/Results.tsx` display the daily puzzle and archive navigation.
- `src/Quotes.tsx` handles hints, guesses, the speaker bonus and sharing.
- `src/lib/quotes.ts` loads the selected season, validates saves and calculates streaks.
- `src/lib/archive.ts` handles local dates, midnight rollover and archive bounds.
- `public/data/` contains the generated schedule, seasons and attribution.
