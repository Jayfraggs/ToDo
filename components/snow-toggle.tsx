'use client'

import { useEffect, useState } from 'react'
import { readSnowPreference, setSnowPreference } from '@/components/snowfall'

export default function SnowToggle() {
  const [enabled, setEnabled] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setEnabled(readSnowPreference())
    setMounted(true)

    const onSnowChange = (e: Event) => {
      const custom = e as CustomEvent<boolean>
      setEnabled(Boolean(custom.detail))
    }

    window.addEventListener('todo-snow-change', onSnowChange)
    return () => window.removeEventListener('todo-snow-change', onSnowChange)
  }, [])

  function handleToggle() {
    const next = !enabled
    setEnabled(next)
    setSnowPreference(next)
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      data-tour="snow-toggle"
      aria-pressed={mounted ? enabled : undefined}
      aria-label={mounted && enabled ? 'Turn snow off' : 'Turn snow on'}
      title={mounted && enabled ? 'Snow on (click to pause)' : 'Snow off (click to enable)'}
      className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors shrink-0 ${
        mounted && enabled
          ? 'text-turquoise-text bg-turquoise/15 hover:bg-turquoise/25'
          : 'text-muted hover:bg-surface-subtle hover:text-ink-strong'
      }`}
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
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
        <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
      </svg>
    </button>
  )
}
