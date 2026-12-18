import { catalog } from '../lib/quotes'

// Original mini-series for playing without a transcript file.
const scripts = [
  [
    'The Spare Key',
    'Why is there a key in the sugar bowl?',
    'The door sticks after six.',
    'And the sugar helps?',
    'It keeps the key somewhere safe.',
    'You know we serve tea here.',
    'That explains the locksmith at table four.',
  ],
  [
    'The Forecast',
    'I rented a cloud for the opening.',
    'You mean a fog machine?',
    'That would explain the extension cord.',
    'Is there a setting below November?',
    'Try the blue switch.',
    'Now it smells like a swimming pool.',
  ],
  [
    'The Exhibition',
    'Someone bought the fire exit sign.',
    'It was part of the gallery wall.',
    'We need that to pass inspection.',
    'How much did they offer?',
    'Enough to build a second exit.',
    'I will get the ladder.',
  ],
  [
    'The Night Shift',
    'Why is the clock running backwards?',
    'It makes the closing shift feel shorter.',
    'How long have we been here?',
    'According to that clock we open in May.',
    'My bus leaves at midnight.',
    'Then you have all spring.',
  ],
]
export const sample = catalog(
  scripts.map(([title, ...script], i) => ({
    title,
    season: 1 + Math.floor(i / 2),
    episode: 1 + (i % 2),
    lines: script.map((text, j) => ({ text, speaker: ['Pip', 'Sol', 'Kit'][(i + (j % 2)) % 3] })),
  })),
)
