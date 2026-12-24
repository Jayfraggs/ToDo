'use client'

import { useCallback, useEffect, useState } from 'react'

type TourStep = {
  selector: string
  title: string
  description: string
}

const TOUR_STEPS: TourStep[] = [
  {
    selector: '[data-tour="sidebar-btn"]',
    title: 'Your lists & menu',
    description: 'Open the sidebar to create, rename, or delete lists and check live open-task counts.',
  },
  {
    selector: '[data-tour="add-todo"]',
    title: 'Add a task',
    description: 'Type any task here and press Add (or Enter) to save it to the current list instantly.',
  },
  {
    selector: '[data-tour="progress-bar"]',
    title: 'Track your progress',
    description: 'Watch this bar fill as you complete tasks—it turns spruce-to-gold when you hit 100%.',
  },
  {
    selector: '[data-tour="filters"]',
    title: 'Filter & search',
    description: 'Switch between All, Open, or Done tasks, or search by title and description in real time.',
  },
  {
    selector: '[data-tour="snow-toggle"]',
    title: 'Snowfall toggle',
    description: 'Pause or turn on the winter snowfall anytime. Your choice is saved automatically.',
  },
  {
    selector: '[data-tour="theme-toggle"]',
    title: 'Light & dark theme',
    description: 'Flip between Frosted Snow (light) and Midnight Pine (dark) mode with one tap.',
  },
  {
    selector: '[data-tour="countdown"]',
    title: 'Christmas countdown',
    description: 'A compact festive pill keeping track of the days left until Christmas.',
  },
]

const STORAGE_KEY = 'todoTourDone'
const START_EVENT = 'todo-start-tour'

export function startGuidedTour() {
  window.dispatchEvent(new CustomEvent(START_EVENT))
}

export function TourButton() {
  return (
    <button
      type="button"
      onClick={startGuidedTour}
      aria-label="Start guided tour"
      title="Take a quick tour"
      className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-subtle hover:text-ink-strong transition-colors shrink-0"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9.25a2.5 2.5 0 0 1 4.9.7c0 1.65-2.4 2.15-2.4 3.55" />
        <circle cx="12" cy="16.8" r="0.6" fill="currentColor" stroke="none" />
      </svg>
    </button>
  )
}

function isElementVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  const style = window.getComputedStyle(el)
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0'
}

export default function GuidedTour() {
  const [active, setActive] = useState(false)
  const [showPrompt, setShowPrompt] = useState(false)
  const [steps, setSteps] = useState<TourStep[]>([])
  const [stepIndex, setStepIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [viewport, setViewport] = useState({ width: 1280, height: 720 })

  const markSeen = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true')
    } catch {
      // Ignore storage errors
    }
  }, [])

  const closeTour = useCallback(() => {
    setActive(false)
    setShowPrompt(false)
    setRect(null)
    markSeen()
  }, [markSeen])

  const beginTour = useCallback(() => {
    const available = TOUR_STEPS.filter(step => {
      const el = document.querySelector(step.selector)
      return el ? isElementVisible(el) : false
    })
    if (available.length === 0) return
    markSeen()
    setSteps(available)
    setStepIndex(0)
    setShowPrompt(false)
    setActive(true)
  }, [markSeen])

  useEffect(() => {
    try {
      const done = window.localStorage.getItem(STORAGE_KEY)
      if (!done) setShowPrompt(true)
    } catch {
      // Ignore storage errors
    }

    const onStart = () => beginTour()
    window.addEventListener(START_EVENT, onStart)
    return () => window.removeEventListener(START_EVENT, onStart)
  }, [beginTour])

  const updateTargetRect = useCallback(() => {
    if (!active) return
    const current = steps[stepIndex]
    if (!current) return
    setViewport({ width: window.innerWidth, height: window.innerHeight })
    const el = document.querySelector(current.selector)
    if (!el || !isElementVisible(el)) {
      setRect(null)
      return
    }
    setRect(el.getBoundingClientRect())
  }, [active, steps, stepIndex])

  useEffect(() => {
    if (!active) return
    const current = steps[stepIndex]
    if (!current) return
    const el = document.querySelector(current.selector)
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
    updateTargetRect()
    const t1 = window.setTimeout(updateTargetRect, 200)
    const t2 = window.setTimeout(updateTargetRect, 450)

    window.addEventListener('resize', updateTargetRect)
    window.addEventListener('scroll', updateTargetRect, true)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('resize', updateTargetRect)
      window.removeEventListener('scroll', updateTargetRect, true)
    }
  }, [active, steps, stepIndex, updateTargetRect])

  useEffect(() => {
    if (!active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeTour()
      } else if (e.key === 'ArrowRight') {
        if (stepIndex < steps.length - 1) setStepIndex(i => i + 1)
        else closeTour()
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setStepIndex(i => i - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, stepIndex, steps.length, closeTour])

  // Non-blocking first-time prompt pill (never blocks existing Playwright flows)
  if (!active && showPrompt) {
    return (
      <div
        role="region"
        aria-label="Guided tour prompt"
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 shadow-xl max-w-[calc(100vw-2rem)]"
      >
        <div className="flex flex-col pr-1 min-w-0">
          <span className="text-sm font-bold text-ink-strong">New here?</span>
          <span className="text-xs text-muted">Take a quick tour of the features.</span>
        </div>
        <button
          type="button"
          onClick={beginTour}
          className="min-h-[36px] rounded-full bg-coral px-3.5 py-1.5 text-xs font-semibold text-coral-ink hover:bg-coral/85 transition-colors whitespace-nowrap shrink-0"
        >
          Start tour
        </button>
        <button
          type="button"
          onClick={closeTour}
          aria-label="Dismiss tour prompt"
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-subtle hover:text-ink-strong transition-colors text-sm shrink-0"
        >
          ✕
        </button>
      </div>
    )
  }

  if (!active || steps.length === 0) return null

  const current = steps[stepIndex]
  const isLast = stepIndex === steps.length - 1
  const pad = 8
  const cardWidth = Math.min(340, viewport.width - 32)

  // Position tooltip cleanly below or above spotlight, clamped inside viewport
  let cardTop = Math.round(viewport.height / 2 - 90)
  let cardLeft = Math.round((viewport.width - cardWidth) / 2)

  if (rect) {
    const spaceBelow = viewport.height - (rect.bottom + pad)
    const spaceAbove = rect.top - pad
    const estHeight = 195

    if (spaceBelow >= estHeight || spaceBelow >= spaceAbove) {
      cardTop = Math.min(rect.bottom + pad + 12, viewport.height - estHeight - 16)
    } else {
      cardTop = Math.max(16, rect.top - pad - estHeight - 12)
    }

    const centeredLeft = rect.left + rect.width / 2 - cardWidth / 2
    cardLeft = Math.max(16, Math.min(centeredLeft, viewport.width - cardWidth - 16))
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guided tour"
      className="fixed inset-0 z-50"
    >
      {/* Dimmed gray backdrop with spotlight cutout */}
      {rect ? (
        <div
          aria-hidden="true"
          onClick={closeTour}
          className="fixed rounded-2xl transition-all duration-300 ease-out"
          style={{
            top: Math.max(0, rect.top - pad),
            left: Math.max(0, rect.left - pad),
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: '0 0 0 9999px rgba(10, 18, 22, 0.72)',
            border: '2px solid var(--turquoise)',
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          onClick={closeTour}
          className="fixed inset-0 bg-black/70"
        />
      )}

      {/* Interactive tooltip card */}
      <div
        className="fixed z-50 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-2xl transition-all duration-300 ease-out"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-xs font-semibold text-turquoise-text uppercase tracking-wide">
              Step {stepIndex + 1} of {steps.length}
            </span>
            <h2 className="text-base font-bold text-ink-strong leading-snug">
              {current.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeTour}
            aria-label="Cancel tour"
            className="flex h-8 w-8 -mr-1.5 -mt-1.5 items-center justify-center rounded-full text-muted hover:bg-surface-subtle hover:text-ink-strong transition-colors text-sm shrink-0"
          >
            ✕
          </button>
        </div>

        <p className="text-sm text-muted leading-relaxed">
          {current.description}
        </p>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {steps.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === stepIndex
                  ? 'w-5 bg-turquoise'
                  : idx < stepIndex
                    ? 'w-1.5 bg-turquoise/50'
                    : 'w-1.5 bg-line-strong'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={closeTour}
            className="min-h-[36px] px-2 text-xs font-semibold text-muted hover:text-ink-strong transition-colors"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex(i => i - 1)}
                className="min-h-[36px] rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-ink-body hover:bg-surface-subtle transition-colors"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) closeTour()
                else setStepIndex(i => i + 1)
              }}
              className="min-h-[36px] rounded-full bg-coral px-4 py-1.5 text-xs font-semibold text-coral-ink hover:bg-coral/85 transition-colors"
            >
              {isLast ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
