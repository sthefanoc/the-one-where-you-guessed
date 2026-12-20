# The one where the game moved into Central Perk

*The One Where You Guessed* has a companion game. [That's When She Said](https://github.com/sthefanoc/thats-when-she-said) asks the same question about *The Office*: here's a line, which episode is it from? That game looks like a Dunder Mifflin interoffice memo, with a navy header, ruled bond paper, typewriter dialogue and a stats drawer. Our Friends game had good rules but plainer screens: two side-by-side panels, a coffee-cup masthead and a date picker.

This change gives the Friends game the companion's structure and dresses it for Central Perk. The rules, the daily schedule and your saved progress are unchanged.

## What you see now

From top to bottom, a round looks like this:

1. **Header.** A purple bar with a yellow ring around a coffee cup, like the peephole frame on Monica's door. It shows the script number (`SCRIPT #353` is day 353 since January 1, 2026), streak chips once you have a streak, and buttons for **Archive**, **How to Play** and **Stats**.
2. **Archive bar.** Previous and next arrows with a pill showing the script number and date. Older days show a *Rerun* tag and a *Back to Today* button.
3. **Shooting script.** Today's line sits on ruled cream paper in a highlighted card marked *Today's line*. Dashed buttons above and below reveal the previous or next line in the scene. Five dots count the extra lines you've used.
4. **Name That Episode.** Season and episode dropdowns that list every title. Once a guess gets the season right, that season stays selected.
5. **Who said it?** After the episode round, a searchable list of all 696 speakers.
6. **The reveal.** A banner (*How you doin'?* for a solve, *We were on a break* for a miss), the speaker verdict, episode details, your stats and a share button.
7. **Your Guesses.** One slot per guess, with separate season and episode verdicts and the number of lines used.

## The palette lives in one place

The companion game uses Tailwind CSS v4 with arbitrary hex classes. This one defines its palette once as Tailwind theme tokens, so every component uses names instead of hex codes:

```css
@import "tailwindcss";

@theme {
  --color-plum: #3d1f4a;   /* the apartment door */
  --color-gold: #e2b53b;   /* the peephole frame */
  --color-couch: #c4552b;  /* the orange couch */
  --color-sage: #2f6b46;   /* café green */
  --color-cream: #fbf5ea;  /* script paper */
  --font-display: "Fraunces", Georgia, serif;
  --font-script: "Courier Prime", ui-monospace, monospace;
}
```

A component writes `bg-plum border-gold text-couch`, and a palette change is one edit. The plugin is a single line in `vite.config.ts`:

```ts
plugins: [react(), tailwindcss()],
```

Icons come from `lucide-react`, the same set the companion uses.

## Components instead of two big files

The old UI lived in `Quotes.tsx` and `Results.tsx`. It now has one component per part of the screen:

```text
src/components/
├── Header.tsx           brand, streak chips, dialog buttons
├── ArchiveNavBar.tsx    previous / next / back to today
├── ScriptPage.tsx       the scene and line reveal
├── GuessForm.tsx        season and episode guess
├── BonusRound.tsx       speaker autocomplete
├── EpisodeCard.tsx      the reveal
├── AttemptLog.tsx       guess history
├── StatsPanel.tsx       KPIs, streaks, distribution, countdown, share
├── ArchiveDialog.tsx    every past script with its result
├── HowToPlayDialog.tsx  rules
└── ModalDialog.tsx      native <dialog> wrapper
```

`App.tsx` loads the selected day, holds the round, saves it and decides which panel follows the script: the guess form while you're playing, the bonus round when the episode round ends, and the reveal when everything is done.

## Stats come from your saves

The companion game keeps a separate stats object in storage and updates it after each game. This game already saves one validated round per date, so the new stats are *derived* from those saves instead of stored separately:

```ts
export function summarize(book, today, current?) {
  const load = (key) => (current?.date === key ? current.round : read(book, key))
  for (let key = FIRST_DATE; key <= today; key = shiftDate(key, 1)) {
    const round = load(key)
    // played, wins, guess distribution, speaker accuracy,
    // per-day status for the archive, best streaks…
  }
}
```

A stats object can never disagree with the rounds you played, and there's nothing new to migrate. Every existing save keeps working because the storage format is unchanged. The `current` argument covers browsers where saving fails, such as private modes with storage blocked: the round you just played still counts on screen.

The same pass produces the archive's status for each day, *Solved*, *Missed*, *Bonus left*, *In progress* or *Not played*, and the best streaks shown in the Stats dialog next to the current ones.

## A speaker search that knows the cast

The bonus round used a native `<datalist>`, which looks different in every browser and doesn't rank results. It's now an accessible combobox (`role="combobox"`, arrow keys, Enter, Escape). Results are ranked so the main six come first:

```ts
suggestSpeakers(speakers, '')      // Rachel, Ross, Monica, Chandler, Joey, Phoebe, …
suggestSpeakers(speakers, 'joe')   // Joey Tribbiani, Joey Tribbiani Sr., Joey's Co-Star, …
suggestSpeakers(speakers, 'geller')// Monica Geller, Ross Geller, Ben Geller, …
```

A name that isn't in the list gets a clear message instead of a disabled button.

## Small things that add up

- **Stable speaker letters.** The speaker of today's line is always *Speaker A*. Everyone else keeps one letter and one badge color for the whole scene, and real names appear only after the bonus round.
- **Reading the whole scene.** After the reveal, you can read the entire scene, not just the lines you revealed.
- **Focus.** When the episode round ends, focus moves to the *Who said it?* heading, so keyboard and screen reader users land in the right place.
- **Refused duplicates.** Guessing the same episode twice shows a message (*Pivot!*) and doesn't use up a guess.
- **Native dialogs.** Archive, rules and stats use `<dialog>` with `showModal()`, Escape to close and backdrop light-dismiss.
- **Confirmed date jumps.** The archive's date field moves only when you press **Go**, so typing a date one part at a time doesn't navigate to half-typed dates.
- **Share text with a number.** The share text now includes the script number. It still gives away neither the episode nor the speaker:

```text
The One Where You Guessed #353 · 2026-12-19
“Wow! Wow, thanks a lot! I just wanna say, I think you're really talented.”
Episode X/3 · 3 lines
🟥🟥 · 3 lines
🟥🟥 · 3 lines
🟥🟥 · 3 lines
Speaker ✗
https://…
```

## What's left out on purpose

The companion game also has a PWA install flow, 9:00 AM web push reminders from a Cloudflare Worker with KV storage and VAPID keys, and a tip jar. They aren't part of this change. Push needs its own Worker, secrets and a privacy note. The tip jar needs a real link. Both deserve their own change.

## Testing

- `pnpm typecheck` and `pnpm build` are clean.
- `pnpm test` runs 33 tests. They check the schedule against every season file, play a full round through the new UI (failed load and retry, all five extra lines, a duplicate guess, an unknown speaker, a solve and a reload), test stats and streaks derived from saves, the share text, speaker ranking and the countdown, and check that the archive moves only after you press **Go**.
- In the browser, I played a round at desktop size and at 375 px: revealing lines, three misses, the speaker search, the reveal, stats and the archive dialog. The archive bar was rearranged to stay on one row on phones.
