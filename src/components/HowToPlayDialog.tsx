import { FIRST_DATE } from '../lib/archive'
import { formatDate } from '../lib/game'
import { ModalDialog } from './ModalDialog'

export function HowToPlayDialog({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} subtitle="The one with the rules" title="How to Play">
      <div className="space-y-4 text-sm">
        <p className="font-medium text-muted">
          Every day brings one line from all 236 episodes of <em>Friends</em>. Name the{' '}
          <strong>season</strong> and <strong>episode</strong> in <strong>3 guesses</strong>, then
          guess <strong>who said it</strong> for a bonus.
        </p>
        <ol className="list-decimal space-y-2.5 pl-5">
          <li>
            <strong>Read today’s line.</strong> Names are hidden as{' '}
            <span className="rounded bg-plum px-1.5 py-0.5 text-[11px] font-bold text-white">SPEAKER A</span>,{' '}
            <span className="rounded bg-couch px-1.5 py-0.5 text-[11px] font-bold text-white">SPEAKER B</span>{' '}
            and so on, so the cast doesn’t give the scene away.
          </li>
          <li>
            <strong>Add context if you need it.</strong> Reveal the <strong>previous</strong> or{' '}
            <strong>next line</strong> in the same scene, up to <strong>5 extra lines</strong>.
          </li>
          <li>
            <strong>Guess the season and episode.</strong> Each guess records how many lines you used
            and tells you separately whether the season and the episode number were right.
          </li>
          <li>
            <strong>Bonus: who said it?</strong> Solved or not, pick the speaker of today’s line from
            everyone who talks in the series.
          </li>
          <li>
            <strong>Keep two streaks and share.</strong> Your episode streak and speaker streak are
            tracked separately. Sharing shows today’s line and your score without the answer.
          </li>
          <li>
            <strong>Catch up on reruns.</strong> Open the <strong>Archive</strong> to play any day
            back to {formatDate(FIRST_DATE, 'short')}. Progress for each day is saved in this browser.
          </li>
        </ol>
        <div className="rounded-md border border-gold bg-gold-soft/45 p-3 text-xs font-medium text-gold-ink">
          <strong>Tip:</strong> once a guess gets the <span className="font-bold text-ok">season ✓</span>{' '}
          right, the form keeps that season selected for your remaining guesses.
        </div>
      </div>
    </ModalDialog>
  )
}
