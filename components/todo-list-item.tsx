'use client'

import { useEffect, useState } from 'react'
import type { Todo } from '@/lib/types'

type Props = {
  todo: Todo
  onToggle: (todo: Todo) => void
  onSelect: (todo: Todo) => void
  onDelete: (id: string) => void
}

function formatDeadline(deadline: string | null | undefined): string | null {
  if (!deadline) return null
  const d = new Date(deadline)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

function isDeadlineOverdue(deadline: string | null | undefined, now: Date): boolean {
  if (!deadline) return false
  const d = new Date(deadline)
  if (Number.isNaN(d.getTime())) return false
  return d.getTime() < now.getTime()
}

export default function TodoListItem({ todo, onToggle, onSelect, onDelete }: Props) {
  const [now, setNow] = useState(() => new Date())
  const deadlineLabel = formatDeadline(todo.deadline)
  const overdue = !todo.completed && isDeadlineOverdue(todo.deadline, now)

  useEffect(() => {
    // Re-evaluate overdue state every minute so the badge color updates
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  return (
    <li
      className="group flex items-center gap-3 sm:gap-4 bg-surface rounded-2xl px-4 sm:px-5 py-3 sm:py-4 border border-line hover:border-line-strong transition-colors shadow-sm cursor-pointer"
      onClick={() => onSelect(todo)}
    >
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onToggle(todo) }}
        aria-label={todo.completed ? `Mark "${todo.title}" incomplete` : `Mark "${todo.title}" complete`}
        className="flex min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 -ml-2 sm:ml-0 items-center justify-center shrink-0"
      >
        <span
          className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-150
            ${todo.completed ? 'bg-turquoise border-turquoise text-turquoise-ink' : 'border-line-strong hover:border-turquoise bg-surface'}`}
        >
          {todo.completed && (
            <svg viewBox="0 0 10 8" className="w-3 h-3" fill="none" aria-hidden="true">
              <path d="M1 4l2.5 2.5L9 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
      </button>

      {/* Title + description — stays flex-1 so it has room */}
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span
          className={`text-base font-medium break-words ${todo.completed ? 'line-through text-subtle' : 'text-ink-body'}`}
        >
          {todo.title}
        </span>
        {todo.description?.trim() && (
          <p
            className={`text-sm line-clamp-2 break-words ${todo.completed ? 'text-subtle' : 'text-muted'}`}
            title={todo.description.trim()}
          >
            {todo.description.trim()}
          </p>
        )}
      </div>

      {/* Tags container: vertical on mobile, horizontal from sm+ */}
      <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2 shrink-0">
        {todo.completed && (
          <span className="text-xs sm:text-sm font-medium text-turquoise-text bg-turquoise/15 px-2.5 sm:px-3 py-1 rounded-full">
            Done
          </span>
        )}
        {deadlineLabel && (
          <span
            className={`text-xs sm:text-sm font-medium px-2.5 sm:px-3 py-1 rounded-full ${
              overdue ? 'text-coral-text bg-coral/15' : 'text-muted bg-surface-subtle'
            }`}
          >
            {deadlineLabel}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={e => { e.stopPropagation(); onDelete(todo.id) }}
        aria-label={`Delete ${todo.title}`}
        className="shrink-0 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:p-1.5 -mr-2 sm:mr-0 flex items-center justify-center rounded-lg text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
          <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
        </svg>
      </button>
    </li>
  )
}