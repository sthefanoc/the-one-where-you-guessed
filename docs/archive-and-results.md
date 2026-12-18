# What happens when you play yesterday’s quiz tomorrow?

A daily game gets more interesting when you can go back. You can finish a puzzle you started on the train or compare a weekend result with a friend on Monday. But the moment you add an archive, the order of play can differ from the order of the puzzles.

## Two dates on one screen

The game needs to know both the current local date and the date you're playing. The former sets the upper limit of the calendar. The latter chooses the episode, the save slot and the date printed on the share card.

Suppose you open Friday’s quiz on Sunday evening. When midnight arrives, Monday becomes available. Your Friday clues should stay where they are. Someone following the live daily puzzle should instead get the new day.

A date key such as `2026-12-18` is useful because the player's calendar determines the day. For arithmetic we can use a UTC representation of those calendar fields. This avoids counting the hours in a local day when the clocks change.

```ts
const dayNumber = (key: string) => Date.parse(key) / 86_400_000
const consecutive = (a: string, b: string) => dayNumber(b) - dayNumber(a) === 1
```

## A streak has a calendar order

Consider these completed games, with Thursday still in progress.

| Day | Episode | Bonus |
| --- | --- | --- |
| Monday | Solved | Correct |
| Tuesday | Solved | Missed |
| Wednesday | Solved | Correct |

The player has three consecutive episode wins and one bonus win. If Tuesday was the last puzzle they played, a counter incremented on each win would have missed the significance of filling that gap. Recomputing from the dated results keeps both streaks meaningful.

## Replaying the evidence

A stored result includes the positions of the buttons the player pressed. Replaying these positions with the same rules used on screen lets the game spot impossible histories, like guessing a title twice or submitting a bonus before finishing the episode.

That also makes the puzzle schedule part of the save format. A future content expansion should preserve older dates with a versioned catalog or a schedule cutover. Simply appending episodes to the shuffled list can change which answer an old button represents.

## Sharing without spoiling the round

A good result gives a friend enough information to compare their performance while keeping the clues, title and bonus answer private. On a phone, the system share sheet lets the player choose a destination. On a desktop, copying the result is often more convenient. Dismissing the share sheet should leave the clipboard alone.

## Try the tricky cases

1. Make a wrong guess today and open yesterday’s game.
2. Finish yesterday’s bonus. Share the result and check its date.
3. Return to today and reload. The eliminated answer should still be disabled.
4. Visit January 1, 2026 and check that the previous-day control stops there.
5. Return to today and check that tomorrow remains unavailable.

Progress lives in this browser. Clearing site data removes the saved games, and playing on another device starts a separate history.
