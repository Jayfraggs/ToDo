'use client'

import { useEffect, useState } from 'react'

function getCountdownLabel(now: Date): string {
  const year = now.getFullYear()
  const today = new Date(year, now.getMonth(), now.getDate())
  const christmasThisYear = new Date(year, 11, 25)

  if (today.getTime() === christmasThisYear.getTime()) {
    return 'Merry Christmas!'
  }

  const target =
    today > christmasThisYear ? new Date(year + 1, 11, 25) : christmasThisYear
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000)

  if (diffDays === 1) return '1 day to Christmas'
  return `${diffDays} days to Christmas`
}

export default function ChristmasCountdown() {
  const [label, setLabel] = useState<string | null>(null)

  useEffect(() => {
    setLabel(getCountdownLabel(new Date()))
  }, [])

  if (!label) return null

  return (
    <span
      data-tour="countdown"
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-subtle/80 px-3 py-1 text-xs font-semibold text-turquoise-text whitespace-nowrap"
      title="Christmas countdown"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-3.5 w-3.5 shrink-0 text-gold"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 14.3 7 17.2l1.2-5.6L4 7.8l5.6-.6L12 2z" />
      </svg>
      <span>{label}</span>
    </span>
  )
}
