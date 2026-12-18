import { Quotes } from './Quotes'
import { ArchiveNav } from './Results'
import { useArchive } from './lib/archive'

function formatDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function CoffeeCup() {
  return (
    <svg
      className="masthead__art"
      viewBox="0 0 200 180"
      width="160"
      height="144"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="cup-glaze" x1="0" x2="1">
          <stop offset="0" stopColor="#f6e7d2" />
          <stop offset="0.6" stopColor="#fffaf2" />
          <stop offset="1" stopColor="#e9d3b5" />
        </linearGradient>
        <radialGradient id="cup-coffee" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#a0663a" />
          <stop offset="1" stopColor="#5a3418" />
        </radialGradient>
      </defs>
      <g className="masthead__steam" fill="none" stroke="#c9a27e" strokeWidth="4" strokeLinecap="round" opacity="0.7">
        <path d="M78 52c-8-10 8-16 0-26s6-16 0-22" />
        <path d="M100 48c-8-10 8-16 0-26s6-16 0-20" />
        <path d="M122 52c-8-10 8-16 0-26s6-16 0-22" />
      </g>
      <ellipse cx="100" cy="160" rx="84" ry="14" fill="#d8b892" />
      <ellipse cx="100" cy="156" rx="64" ry="9" fill="#ead3b4" />
      <path d="M150 84c26 0 30 36 4 44" fill="none" stroke="#8a5a36" strokeWidth="15" strokeLinecap="round" />
      <path d="M150 84c26 0 30 36 4 44" fill="none" stroke="#e9d3b5" strokeWidth="9" strokeLinecap="round" />
      <path
        d="M44 72h112l-10 66c-2 12-12 20-24 20H78c-12 0-22-8-24-20z"
        fill="url(#cup-glaze)"
        stroke="#8a5a36"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M56 104h88" stroke="#d96c4f" strokeWidth="6" opacity="0.8" />
      <path d="M58 116h84" stroke="#e8b04b" strokeWidth="4" opacity="0.8" />
      <ellipse cx="100" cy="72" rx="56" ry="12" fill="url(#cup-coffee)" stroke="#8a5a36" strokeWidth="3" />
      <path d="M100 80c-10-6-14-12-8-15 4-2 7 0 8 3 1-3 4-5 8-3 6 3 2 9-8 15z" fill="#f3dcc0" />
    </svg>
  )
}

export default function App() {
  const { today, dateKey, select } = useArchive()

  return (
    <div className="app">
      <header className="masthead">
        <CoffeeCup />
        <div className="masthead__text">
          <p className="masthead__eyebrow">Friends · Daily quote challenge</p>
          <h1 className="masthead__title">The One Where You Guessed</h1>
          <p className="masthead__date">
            <time dateTime={dateKey}>{formatDate(dateKey)}</time>
          </p>
        </div>
      </header>
      <ArchiveNav dateKey={dateKey} today={today} select={select} />
      <Quotes date={dateKey} today={today} />
      <footer className="footer">
        <p>
          Unofficial fan quiz · New puzzle at local midnight ·{' '}
          <a href={import.meta.env.BASE_URL + 'data/NOTICE.txt'}>Transcript credits</a>
        </p>
      </footer>
    </div>
  )
}
