import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

type Props = {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
}

export function ModalDialog({ isOpen, onClose, title, subtitle, children }: Props) {
  const ref = useRef<HTMLDialogElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (isOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    } else if (!isOpen && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close()
      else dialog.removeAttribute('open')
    }
  }, [isOpen])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.addEventListener('close', onClose)
    // Light dismiss on the backdrop for browsers without `closedby`. Both the
    // press and the release must land outside so text selection drags are safe.
    let pressedOutside = false
    const outside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }
    const down = (event: PointerEvent) => {
      pressedOutside = outside(event)
    }
    const up = (event: PointerEvent) => {
      if (pressedOutside && outside(event)) dialog.close()
      pressedOutside = false
    }
    const fallback = !('closedBy' in HTMLDialogElement.prototype)
    if (fallback) {
      dialog.addEventListener('pointerdown', down)
      dialog.addEventListener('pointerup', up)
    }
    return () => {
      dialog.removeEventListener('close', onClose)
      if (fallback) {
        dialog.removeEventListener('pointerdown', down)
        dialog.removeEventListener('pointerup', up)
      }
    }
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-xl border-2 border-plum bg-cream p-0 text-espresso shadow-2xl"
    >
      <div className="border-b-4 border-gold bg-plum px-5 py-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            {subtitle && (
              <p className="text-[11px] font-bold tracking-[0.16em] text-gold-soft uppercase">
                {subtitle}
              </p>
            )}
            <h2 id={titleId} className="mt-0.5 font-display text-xl font-bold">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => (ref.current?.close ? ref.current.close() : onClose())}
            aria-label="Close dialog"
            className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="max-h-[78vh] overflow-y-auto p-5">{isOpen ? children : null}</div>
    </dialog>
  )
}
