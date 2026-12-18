# Guessing an episode by name

You might remember the blackout without remembering where it falls in the first season. The episode picker now gives you both pieces of information. Choose a season, scan its titles and check the full selection before using an attempt.

## Keeping the guess stable

The label and the value of an option serve different purposes. The label gives the player context. The numeric value lets the game compare a guess with the scheduled answer and restore existing attempts.

```tsx
<option key={n} value={n}>
  {n} · {episodeInfo(season, n).title}
</option>
```

The picker, attempt history and final reveal all use the same episode guide. A title correction therefore needs a single edit. Changing seasons resets the episode selection, so an episode number from the previous season cannot silently become a guess for the new one.

## Reading longer titles

The season and episode controls each have a full row. Some phone browsers still truncate the selected option, so the complete title wraps below the picker. Submitted guesses show their titles next to the existing feedback. Only the player's own selections are identified before the reveal.

## Checking the change

The browser checks compared all 236 options with the guide, selected the longest title and checked the page width at 375 and 1280 pixels. A full round also exercised the speaker bonus, sharing, archive navigation and reload.
