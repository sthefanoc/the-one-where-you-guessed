# Building a daily quiz around one line of dialogue

A player starts with a sentence and a choice. Would it help more to hear the question that came before it or the reaction that followed? That choice gives a player control over how much of a scene to uncover before committing to an episode.

## The highlighted line stays put

The first line is the anchor for the entire round. Revealing earlier dialogue moves the anchor down the screen, but the bonus still refers to that same line. Two counters track the number of additional lines on each side.

```ts
const visible = scene.lines.slice(start - left, start + right + 1)
const original = scene.lines[start]
```

A player can spend all five hints in one direction if the scene has room. The controls stop at the scene boundaries. Each guess records the number of visible lines at that moment. The attempt log checks season and episode separately, so someone who got the season right can narrow the next guess. Both fields must match on the same attempt to win.

## A small library you can try

Save this example as a JSON file and import it in the quote challenge. It illustrates the nested season format using an original conversation. A single episode makes the episode round trivial, but it's useful for testing speaker identity and hints.

```json
{
  "episodes": [{
    "episode_id": "s01_e01",
    "title": "Closing Time",
    "scenes": [{
      "utterances": [
        {"speakers":["Pip"],"transcript":"The bakery across the street sent a bill."},
        {"speakers":["Sol"],"transcript":"For the birthday cake?"},
        {"speakers":["Pip"],"transcript":"For borrowing their ladder."},
        {"speakers":["Sol"],"transcript":"I returned that last Tuesday."},
        {"speakers":["Pip"],"transcript":"You returned a different ladder."},
        {"speakers":["Sol"],"transcript":"That explains the extra step."}
      ]
    }]
  }]
}
```

The parser keeps spoken lines with one identifiable speaker. It skips group dialogue and unlabelled stage directions. A starting quote must be between 18 and 220 characters in a scene with at least six retained lines. Shorter replies can still appear as context. Speaker names in the labels stay hidden until the reveal. The dialogue itself is preserved, so names mentioned in conversation may offer clues.

## Keeping two calendars in sync

The archive uses local calendar dates. Each collection gets a deterministic shuffle of starting positions. The day offset from January 1, 2026 selects a position in that list, wrapping only after the full rotation. Multiple starting positions can belong to the same episode. Editing the text or changing which seasons are included creates a different collection and can change the daily puzzle.

The browser keeps the parsed library in IndexedDB and small progress records in local storage. Separating them avoids copying the entire library on every guess. Each progress record includes the date and collection in its key. The loader checks boundaries, duplicate guesses and premature bonus submissions before accepting a saved game.

## A result worth sharing

The bonus remains available after three misses. Someone can lose the episode round and still extend a speaker streak. Both streaks count completed dates in calendar order. Sharing leaves out dialogue, names and the correct episode. A friend opening the link needs the same local library to see the same challenge.

## Testing the boundaries

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm preview
```

Try revealing all five lines, then reload after the first wrong answer. Check that the highlighted line and guess history survive. Complete the bonus and switch back to Friends trivia. The original trivia archive should still have its own results.
