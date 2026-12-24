'use client'

import { useEffect, useRef, useState } from 'react'
import type { Todo } from '@/lib/types'

type Props = {
  listId: string
  autoFocus?: boolean
  onAdded: (created: Todo, tempId: string) => void
  onAddFailed?: (tempId: string) => void
}

export default function AddTodoForm({ listId, autoFocus = false, onAdded, onAddFailed }: Props) {
  const [newTitle, setNewTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus()
    }
  }, [autoFocus])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!newTitle.trim() || adding) return
    setAdding(true)
    setError(null)

    const title = newTitle.trim()
    const tempId = `temp-${Date.now()}`
    const optimistic: Todo = { id: tempId, list_id: listId, title, completed: false, created_at: new Date().toISOString() }
    setNewTitle('')
    onAdded(optimistic, tempId)

    try {
      const res = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, list_id: listId }),
      })

      if (res.ok) {
        const created: Todo = await res.json()
        onAdded(created, tempId)
      } else {
        if (onAddFailed) onAddFailed(tempId)
        setNewTitle(title)
        setError('Could not add task. Please try again.')
      }
    } catch {
      if (onAddFailed) onAddFailed(tempId)
      setNewTitle(title)
      setError('Could not add task. Please try again.')
    } finally {
      setAdding(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} data-tour="add-todo" className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <input
          ref={inputRef}
          type="text"
          value={newTitle}
          onChange={e => {
            const val = e.target.value
            setNewTitle(val.length === 1 ? val.toUpperCase() : val)
            if (error) setError(null)
          }}
          placeholder="Add a new task..."
          aria-label="New task title"
          className="flex-1 min-w-0 px-5 py-3 md:px-6 md:py-4 rounded-full border border-line bg-surface text-base text-ink-body placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-turquoise shadow-sm"
        />
        <button
          type="submit"
          disabled={adding}
          className="min-h-[44px] px-5 py-3 md:px-7 md:py-4 rounded-full bg-coral text-coral-ink font-semibold text-base hover:bg-coral/85 transition-colors shadow-sm shrink-0 disabled:opacity-50"
        >
          {adding ? 'Adding…' : 'Add'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400 px-2">
          {error}
        </p>
      )}
    </form>
  )
}
