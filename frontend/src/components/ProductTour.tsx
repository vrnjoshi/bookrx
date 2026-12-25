import { useEffect, useLayoutEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'

export interface TourStep {
  target: string // matches data-tour="..."
  title: string
  body: string
  badge: string
}

interface ProductTourProps {
  open: boolean
  steps: TourStep[]
  onClose: () => void
}

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

const PAD = 8
const CARD_WIDTH = 320

export function ProductTour({ open, steps, onClose }: ProductTourProps) {
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)

  const step = steps[index]

  // Reset to step 0 whenever reopened
  useEffect(() => {
    if (open) setIndex(0)
  }, [open])

  // Keyboard navigation
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') {
        if (index < steps.length - 1) setIndex((i) => i + 1)
        else onClose()
      }
      if (e.key === 'ArrowLeft' && index > 0) setIndex((i) => i - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, index, steps.length, onClose])

  // Track target element position on step change, scroll, or resize
  useLayoutEffect(() => {
    if (!open || !step) return

    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)
    if (!el) {
      setRect(null)
      return
    }

    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })

    const update = () => {
      const r = el.getBoundingClientRect()
      setRect({
        top: r.top - PAD,
        left: r.left - PAD,
        width: r.width + PAD * 2,
        height: r.height + PAD * 2,
      })
    }

    update()
    const t1 = window.setTimeout(update, 180)
    const t2 = window.setTimeout(update, 420)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)

    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, step])

  if (!open || !step) return null

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768

  // Place popover below target if there is room, otherwise above
  let cardTop = Math.round(vh / 2 - 90)
  let cardLeft = Math.round((vw - CARD_WIDTH) / 2)

  if (rect) {
    const spaceBelow = vh - (rect.top + rect.height)
    if (spaceBelow >= 210) {
      cardTop = rect.top + rect.height + 14
    } else if (rect.top >= 210) {
      cardTop = Math.max(16, rect.top - 196)
    } else {
      cardTop = Math.min(vh - 210, Math.max(16, rect.top + rect.height + 14))
    }
    cardLeft = Math.min(Math.max(16, rect.left), Math.max(16, vw - CARD_WIDTH - 16))
  }

  const isLast = index === steps.length - 1

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={step.title}>
      {/* Spotlight cutout using huge box-shadow so the target stays crisp */}
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-2xl ring-2 ring-[#C85A32] transition-all duration-200"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(31, 29, 26, 0.55)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-[#1F1D1A]/55" onClick={onClose} />
      )}

      {/* Click outside popover to close */}
      <button
        type="button"
        aria-label="Close tour overlay"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-transparent"
      />

      {/* Floating walkthrough card */}
      <div
        className="fixed z-10 w-[320px] max-w-[calc(100vw-32px)] rounded-2xl border border-[#E6DFD1] bg-white p-4 shadow-2xl transition-all duration-200"
        style={{ top: cardTop, left: cardLeft }}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-full bg-[#C85A32]/10 px-2 py-0.5 text-[11px] font-semibold text-[#C85A32]">
            {step.badge}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skip walkthrough"
            className="rounded-md p-0.5 text-[#665F55] hover:bg-[#FBF9F4] hover:text-[#1F1D1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="font-editorial mt-2 text-base font-semibold text-[#1F1D1A]">{step.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#665F55]">{step.body}</p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {steps.map((s, i) => (
              <span
                key={s.target}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-4 bg-[#C85A32]' : 'w-1.5 bg-[#E6DFD1]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {index > 0 ? (
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD1] px-2.5 py-1.5 text-xs font-medium text-[#1F1D1A] hover:bg-[#FBF9F4]"
              >
                <ArrowLeft className="h-3 w-3" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-2 py-1.5 text-xs text-[#665F55] hover:text-[#1F1D1A]"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onClose() : setIndex((i) => i + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C85A32] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#A64422]"
            >
              {isLast ? 'Done' : 'Next'}
              {!isLast && <ArrowRight className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
