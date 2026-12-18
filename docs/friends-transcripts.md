# From ten season files to a daily Friends quote

A player opens the page and sees one line. The next decision is whether to guess the episode, read what came before, or see how someone answered. The most important detail is easy to miss. Even after five extra lines, the bonus must still ask about the sentence the player saw first.

## Preparing the episode library

The research files include linguistic annotations that the game never displays. We read one season at a time and keep speaker and text pairs grouped by scene. The original files stay in `data/raw/`. A clean checkout can play using the generated files alone.

```sh
pnpm data:prepare
pnpm test
pnpm typecheck
pnpm build
```

The preparation script checks each episode against the guide and stops if any episode has no eligible starting line. The input covers 236 episodes across ten seasons. The output includes 696 speaker names and 24,920 distinct starting lines.

## The difference between an opener and a hint

A two-word response can be funny after the setup and almost impossible to place by itself. We keep short replies in context but choose openers with at least six words and 40 to 200 characters. We skip visible ellipses at the edges and trailing dashes, and deduplicate starting lines after normalizing punctuation and case. The filter cannot guarantee that every sentence is equally recognizable.

A scene needs at least six retained lines. Single-speaker dialogue is eligible. Group lines and stage directions without spoken text are omitted. When the anchor sits at the start of a scene, the player can spend all five hints moving forward. The controls never pull a line from the next scene.

## One calendar, one schedule

The preparation script shuffles a fixed list of references. A reference stores the season, episode, scene position, original line position, scene length and speaker index. That last pair lets the archive validate a saved round and count streaks without downloading every earlier season.

```ts
const day = (Date.parse(date) - Date.parse(FIRST_DATE)) / 86400000
const slot = candidates[day % candidates.length]
```

The local calendar chooses the date. Arithmetic on date-only strings avoids measuring a daylight saving transition as a partial day. Every player on the same date and release gets the same opening line.

## What the browser remembers

The browser loads the schedule and the selected season, then keeps that season in memory. Changing dates replaces the round. A late response from a previous date cannot replace the current screen. If a request fails, the player can retry.

A save contains the hint counts, attempts and bonus answer. The key includes a digest of the processed data. This keeps records from an earlier schedule from being scored against different dialogue. It also means a future data correction needs a migration plan if existing streaks must carry forward.

## Checking the release

The automated checks match every scheduled reference to its line and speaker, verify coverage, and simulate a failed request followed by a retry. The browser walkthrough covers a hint, reload, correct episode, speaker bonus, clipboard sharing and a trip back to the first archive date.

The reveal uses [TVmaze episode metadata](https://www.tvmaze.com/shows/431/friends/episodes). The [source notice](../public/data/NOTICE.txt) records the transcript credits.

## One game across the archive

Opening the site takes you straight to the daily quote. Visiting an earlier date changes the scene while keeping the same rules, controls and scoring. The archive owns the selected date and passes it directly to the quote screen.

```tsx
<ArchiveNav dateKey={dateKey} today={today} select={select} />
<Quotes date={dateKey} today={today} />
```

The quote schedule and storage keys remain unchanged. A player halfway through a scene can return to the same highlighted line and attempt history. The app leaves older unrelated browser records untouched. Only quote results count toward the two streaks.
