import { useState } from 'react'
import { ChevronDown, ChevronUp, Eye, Film } from 'lucide-react'
import type { Puzzle, Round } from '../lib/quotes'
import {
  MAX_ATTEMPTS,
  MAX_EXTRA_LINES,
  MAX_LINES,
  bonusPending,
  formatDate,
  isComplete,
  roundStatus,
} from '../lib/game'

type Props = {
  date: string
  scene: Puzzle['scene']
  start: number
  round: Round
  onPrev: () => void
  onNext: () => void
}

const BADGES = [
  'bg-plum border-plum',
  'bg-couch border-couch',
  'bg-sage border-sage',
  'bg-[#1e4e8c] border-[#1e4e8c]',
  'bg-[#6b3f1d] border-[#6b3f1d]',
  'bg-[#9d2c5a] border-[#9d2c5a]',
]

export function speakerLabel(index: number): string {
  return 'Speaker ' + (index < 26 ? String.fromCharCode(65 + index) : index + 1)
}

const expand =
  'flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-plum/45 bg-latte px-4 py-2 text-xs font-bold tracking-wide text-plum uppercase transition hover:border-plum hover:bg-foam disabled:cursor-not-allowed disabled:opacity-45'

export function ScriptPage({ date, scene, start, round, onPrev, onNext }: Props) {
  const [wholeScene, setWholeScene] = useState(false)
  const { left, right } = round
  const status = roundStatus(round, scene)
  const playing = status === 'playing'
  const pending = bonusPending(round, scene)
  const done = isComplete(round)
  const extra = left + right
  const remaining = MAX_EXTRA_LINES - extra
  const shown = 1 + extra
  // Starting speaker is always A; everyone else keeps a stable letter for the scene.
  const order = [...new Set([scene.lines[start].speaker, ...scene.lines.map((l) => l.speaker)])]
  const from = done && wholeScene ? 0 : start - left
  const to = done && wholeScene ? scene.lines.length : start + right + 1
  const canPrev = playing && remaining > 0 && start - left > 0
  const canNext = playing && remaining > 0 && start + right + 1 < scene.lines.length

  return (
    <section
      aria-labelledby="script-heading"
      className="script-sheet relative rounded-xl border border-crema p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-dashed border-crema pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-muted uppercase">
            <Film className="h-3.5 w-3.5 text-plum" aria-hidden="true" />
            <span>Shooting script · {formatDate(date)}</span>
          </div>
          <h2 id="script-heading" className="mt-1 font-display text-lg font-bold text-plum sm:text-xl">
            The One Where You Name the Episode
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-md border border-crema bg-latte px-2.5 py-1.5 text-xs font-semibold">
            Lines shown:{' '}
            <strong className="text-plum">
              {shown} / {MAX_LINES}
            </strong>
          </div>
          {playing && (
            <div className="rounded-md border border-plum/20 bg-plum/5 px-2.5 py-1.5 text-xs font-semibold text-plum">
              Guesses left:{' '}
              <strong>
                {MAX_ATTEMPTS - round.guesses.length} / {MAX_ATTEMPTS}
              </strong>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          {done
            ? 'Names unlocked. Here’s who said what:'
            : pending
              ? 'Bonus round! Guess who said today’s line to unlock the names.'
              : `Names stay hidden until you finish. Extra lines left: ${remaining} of ${MAX_EXTRA_LINES}.`}
        </span>
        <div className="flex items-center gap-1.5" role="img" aria-label={`${extra} of ${MAX_EXTRA_LINES} extra lines added`}>
          {Array.from({ length: MAX_EXTRA_LINES }, (_, i) => (
            <span
              key={i}
              className={`h-2.5 w-2.5 rounded-full border ${
                i < extra ? 'border-couch bg-couch' : 'border-crema bg-transparent'
              }`}
            />
          ))}
        </div>
      </div>

      {playing && (
        <div className="mt-4">
          <button type="button" onClick={onPrev} disabled={!canPrev} className={expand}>
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
            <span>
              {remaining > 0
                ? start - left > 0
                  ? `Previous line (${remaining} left)`
                  : 'Previous line (scene starts here)'
                : 'Previous line (no extra lines left)'}
            </span>
          </button>
        </div>
      )}

      <ol aria-label="Scene dialogue" aria-live="polite" className="mt-4 space-y-3">
        {scene.lines.slice(from, to).map((line, i) => {
          const index = from + i
          const anchor = index === start
          const who = order.indexOf(line.speaker)
          return (
            <li key={index} className="animate-line-reveal" data-testid="scene-line">
              <div
                className={`rounded-md border p-3.5 ${
                  anchor ? 'border-gold bg-gold-soft/40 shadow-xs' : 'border-rule bg-white/80'
                }`}
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase ${
                      BADGES[who % BADGES.length]
                    }`}
                  >
                    {done ? line.speaker : speakerLabel(who)}
                  </span>
                  {anchor && (
                    <span className="rounded bg-gold px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-gold-ink uppercase">
                      Today’s line
                    </span>
                  )}
                </div>
                <p className="font-script text-[15px] leading-relaxed sm:text-base">
                  &ldquo;{line.text}&rdquo;
                </p>
              </div>
            </li>
          )
        })}
      </ol>

      {playing ? (
        <div className="mt-4">
          <button type="button" onClick={onNext} disabled={!canNext} className={expand}>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
            <span>
              {remaining > 0
                ? start + right + 1 < scene.lines.length
                  ? `Next line (${remaining} left)`
                  : 'Next line (scene ends here)'
                : 'Next line (no extra lines left)'}
            </span>
          </button>
        </div>
      ) : done && scene.lines.length > shown ? (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setWholeScene(!wholeScene)}
            aria-pressed={wholeScene}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-plum/30 bg-latte px-3 py-1.5 text-xs font-bold text-plum transition hover:bg-foam"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {wholeScene
                ? `Show only my ${shown} ${shown === 1 ? 'line' : 'lines'}`
                : `Read the whole scene (${scene.lines.length} lines)`}
            </span>
          </button>
        </div>
      ) : null}
    </section>
  )
}
