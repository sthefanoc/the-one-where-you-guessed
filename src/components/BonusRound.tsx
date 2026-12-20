import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Award, FileWarning, MessageSquareQuote, Send, Sparkles, X } from 'lucide-react'
import type { Puzzle } from '../lib/quotes'
import { MAX_ATTEMPTS, suggestSpeakers } from '../lib/game'

type Props = {
  speakers: string[]
  scene: Puzzle['scene']
  quote: string
  solvedIn: number | null
  focusOnMount?: boolean
  onGuess: (speaker: string) => void
}

export function BonusRound({ speakers, scene, quote, solvedIn, focusOnMount = false, onGuess }: Props) {
  const headingId = useId()
  const inputId = useId()
  const hintId = useId()
  const listId = useId()
  const errorId = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [error, setError] = useState('')
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const suggestions = useMemo(() => suggestSpeakers(speakers, query), [speakers, query])
  const showList = open && suggestions.length > 0
  const activeId = showList && active >= 0 ? `${listId}-${active}` : undefined

  // Move focus to the bonus heading when the episode round has just ended.
  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus()
  }, [focusOnMount])

  useEffect(() => {
    if (!showList || active < 0) return
    const option = listRef.current?.children[active] as HTMLElement | undefined
    option?.scrollIntoView?.({ block: 'nearest' })
  }, [active, showList])

  function pick(name: string) {
    setError('')
    setQuery(name)
    setOpen(false)
    setActive(-1)
    inputRef.current?.focus()
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    const n = suggestions.length
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const down = event.key === 'ArrowDown'
      if (!open) {
        setOpen(true)
        setActive(n ? (down ? 0 : n - 1) : -1)
      } else if (n) setActive((i) => (down ? (i + 1) % n : i <= 0 ? n - 1 : i - 1))
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      setActive(-1)
    } else if (event.key === 'Enter' && showList && active >= 0) {
      const name = suggestions[active]
      if (name && name.toLowerCase() !== query.trim().toLowerCase()) {
        event.preventDefault()
        pick(name)
      }
    }
  }

  function blur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setOpen(false)
      setActive(-1)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setOpen(false)
    const choice = speakers.find((s) => s.toLowerCase() === query.trim().toLowerCase())
    if (!choice) {
      setError(
        query.trim()
          ? `“${query.trim()}” isn’t in the cast list. Pick a name from the suggestions.`
          : 'Type a name and pick it from the suggestions.',
      )
      inputRef.current?.focus()
      return
    }
    onGuess(choice)
  }

  return (
    <section className="rounded-xl border-2 border-gold bg-cream shadow-md">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-t-[10px] px-5 py-3 text-xs font-bold sm:px-6 ${
          solvedIn ? 'bg-plum text-white' : 'border-b border-bad/25 bg-bad-bg text-bad'
        }`}
      >
        <div className="flex items-center gap-2">
          {solvedIn ? (
            <Award className="h-4 w-4 shrink-0 text-gold-soft" aria-hidden="true" />
          ) : (
            <FileWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {solvedIn
              ? `Episode solved in ${solvedIn}/${MAX_ATTEMPTS}!`
              : `Out of guesses (0/${MAX_ATTEMPTS})`}
          </span>
        </div>
        <span className={solvedIn ? 'text-gold-soft' : ''}>
          S{scene.season}E{scene.episode}: {scene.title}
        </span>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-gold px-2 py-0.5 text-[11px] font-extrabold tracking-wider text-gold-ink uppercase">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Bonus
            </span>
            <h2
              ref={headingRef}
              id={headingId}
              tabIndex={-1}
              className="font-display text-base font-bold text-plum outline-none sm:text-lg"
            >
              Who said it?
            </h2>
          </div>
          <span className="text-xs font-semibold text-muted">
            1 guess · {speakers.length} speakers
          </span>
        </div>

        <div className="mt-4 rounded-md border border-gold bg-gold-soft/35 p-3.5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded bg-plum px-2 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase">
              <MessageSquareQuote className="h-3 w-3" aria-hidden="true" />
              Speaker A
            </span>
            <span className="text-[11px] font-bold tracking-wider text-gold-ink uppercase">
              Today’s line
            </span>
          </div>
          <p className="font-script text-sm leading-relaxed sm:text-[15px]">&ldquo;{quote}&rdquo;</p>
        </div>

        <form onSubmit={submit} aria-labelledby={headingId} className="mt-4 space-y-4">
          <div onBlur={blur} className="relative flex flex-col gap-1.5">
            <label htmlFor={inputId} className="text-xs font-bold tracking-wide text-plum uppercase">
              Speaker
            </label>
            <span id={hintId} className="text-xs text-muted">
              Search everyone who speaks in the series, from Rachel to the guy at the coffee house.
            </span>
            <div className="relative">
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showList}
                aria-controls={listId}
                aria-activedescendant={activeId}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? `${hintId} ${errorId}` : hintId}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
                placeholder="Start typing a name (Joey, Phoebe, Gunther…)"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setError('')
                  setQuery(e.target.value)
                  setOpen(true)
                  setActive(0)
                }}
                onKeyDown={keyDown}
                className="w-full rounded-md border-2 border-crema bg-white px-3.5 py-2.5 pr-10 font-semibold transition hover:border-plum"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    setQuery('')
                    setOpen(true)
                    setActive(-1)
                    inputRef.current?.focus()
                  }}
                  aria-label="Clear speaker"
                  className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted transition hover:bg-foam hover:text-plum"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            {showList && (
              <ul
                ref={listRef}
                id={listId}
                role="listbox"
                aria-label="Speaker suggestions"
                className="absolute top-full right-0 left-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-md border-2 border-plum bg-white py-1 shadow-xl"
              >
                {suggestions.map((name, i) => (
                  <li
                    key={name}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(name)}
                    className={`flex min-h-11 cursor-pointer items-center px-3.5 py-2 text-sm ${
                      i === active ? 'bg-plum font-bold text-white' : 'font-semibold hover:bg-latte'
                    }`}
                  >
                    {name}
                  </li>
                ))}
              </ul>
            )}
            {open && query.trim() && suggestions.length === 0 && (
              <div className="rounded-md border border-crema bg-latte px-3.5 py-2.5 text-xs font-medium text-muted">
                Nobody by that name ever came through Central Perk.
              </div>
            )}
          </div>
          {error && (
            <p
              id={errorId}
              role="status"
              className="rounded-md border border-bad/30 bg-bad-bg px-3.5 py-2.5 text-xs font-semibold text-bad"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-plum px-5 py-3 text-sm font-bold tracking-wide text-white uppercase shadow-sm transition hover:bg-plum-light"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Guess the speaker</span>
          </button>
        </form>
      </div>
    </section>
  )
}
