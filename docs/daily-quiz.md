# Building a daily Friends quiz around the things we remember

A sofa in a stairwell is enough to bring an entire scene back to mind. But can you remember which episode it belongs to? That gap between recognizing a scene and placing it in the series is the starting point for *The One Where You Guessed*.

## What carries over from the Office project

The daily ritual was the part I wanted to keep. You can compare notes with a friend over lunch because the calendar picks the challenge for both of you. You have three attempts, and the bonus gives you a second chance to show what you remember even if the episode stumps you.

The Office game lets players explore lines around a quotation. Here, a writer controls the order in which details appear. An everyday object makes a useful opening clue. A location narrows the field. A specific mishap can make the scene unmistakable. Four titles give even a casual viewer somewhere to start.

## Designing a fair round

A wrong answer stays visible. This gives the player a record of what they've tried, and prevents a double tap from eating two attempts. The bonus asks for a detail from the same episode. A good bonus needs its own fact, since a question answered by the last clue would reward reading over recall.

Here's a useful checklist for editing a puzzle.

1. Try each clue against every title in the round. Check for more than one plausible answer.
2. Read the clues together. Each should add information.
3. Check the bonus against the clues and the title for accidental giveaways.
4. Confirm the season and episode against the [episode guide](https://en.wikipedia.org/wiki/List_of_Friends_episodes). Pay particular attention to two-part broadcasts.

## Testing the experience

The most useful test starts with a mistake. Pick a wrong answer, refresh, and try the same button again. Then finish the round and refresh once more. A player should see the same progress after either interruption.

```sh
pnpm install
pnpm test
pnpm typecheck
pnpm build
pnpm preview
```

The production preview is a useful place to test a narrow phone screen and keyboard navigation. Long episode titles are a particularly good stress test for the answer buttons.
