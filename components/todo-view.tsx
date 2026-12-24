'use client'

import { useEffect, useRef, useState } from 'react'
import type { List, Todo } from '@/lib/types'
import TodoDetailsSidebar from '@/components/todo-details-sidebar'
import AddTodoForm from '@/components/add-todo-form'
import TodoListItem from '@/components/todo-list-item'
import ConfirmDialog from '@/components/confirm-dialog'

type Filter = 'all' | 'open' | 'done'

type Props = {
  list: List
  initialTodos: Todo[]
  autoFocusInput?: boolean
  onOpenCountChange: (listId: string, openCount: number) => void
}

const FILTER_OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
]

export default function TodoView({ list, initialTodos, autoFocusInput = false, onOpenCountChange }: Props) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos)
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

  const openCount = todos.filter(t => !t.completed).length
  const completedCount = todos.length - openCount
  const completionPct = todos.length > 0 ? Math.round((completedCount / todos.length) * 100) : 0
  const prevOpenCountRef = useRef(openCount)

  useEffect(() => {
    if (prevOpenCountRef.current !== openCount) {
      prevOpenCountRef.current = openCount
      onOpenCountChange(list.id, openCount)
    }
  }, [openCount, list.id, onOpenCountChange])

  async function handleToggle(todo: Todo) {
    setActionError(null)
    setTodos(prev => prev.map(t => t.id === todo.id ? { ...t, completed: !t.completed } : t))

    try {
      const res = await fetch(`/api/todos/${todo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !todo.completed }),
      })
      if (!res.ok) {
        setTodos(prev => prev.map(t => t.id === todo.id ? { ...t, completed: todo.completed } : t))
        setActionError('Could not update task. Please try again.')
      }
    } catch {
      setTodos(prev => prev.map(t => t.id === todo.id ? { ...t, completed: todo.completed } : t))
      setActionError('Could not update task. Please try again.')
    }
  }

  async function handleDelete(id: string) {
    setActionError(null)
    const deleted = todos.find(t => t.id === id)
    setTodos(prev => prev.filter(t => t.id !== id))
    if (selectedTodo?.id === id) setSelectedTodo(null)

    try {
      const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' })
      if (!res.ok && deleted) {
        setTodos(prev => [...prev, deleted])
        setActionError('Could not delete task. Please try again.')
      }
    } catch {
      if (deleted) setTodos(prev => [...prev, deleted])
      setActionError('Could not delete task. Please try again.')
    }
  }

  async function handleClearCompleted() {
    if (clearing) return
    setClearing(true)
    setActionError(null)

    try {
      const res = await fetch(
        `/api/todos?list_id=${encodeURIComponent(list.id)}&completed=true`,
        { method: 'DELETE' }
      )
      if (!res.ok) {
        setConfirmClearOpen(false)
        setActionError('Could not clear completed tasks. Please try again.')
        return
      }

      setTodos(prev => prev.filter(t => !t.completed))
      if (selectedTodo?.completed) setSelectedTodo(null)
      setConfirmClearOpen(false)
    } catch {
      setConfirmClearOpen(false)
      setActionError('Could not clear completed tasks. Please try again.')
    } finally {
      setClearing(false)
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const sorted = [...todos].sort((a, b) => Number(a.completed) - Number(b.completed))
  const visible = sorted.filter(t => {
    if (filter === 'open' && t.completed) return false
    if (filter === 'done' && !t.completed) return false
    if (normalizedQuery) {
      const inTitle = t.title.toLowerCase().includes(normalizedQuery)
      const inDesc = (t.description ?? '').toLowerCase().includes(normalizedQuery)
      return inTitle || inDesc
    }
    return true
  })

  return (
    <div className="h-full overflow-y-auto">
      <div className="w-full max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10 flex flex-col gap-6">

        <div className="flex flex-col gap-3">
          <div className="flex items-baseline gap-3 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink-strong tracking-tight break-words">{list.title}</h1>
            <span className="text-sm font-medium text-muted">
              {openCount} open
            </span>
          </div>

          {todos.length > 0 && (
            <div data-tour="progress-bar" className="flex items-center gap-3">
              <div
                role="progressbar"
                aria-label="List completion progress"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    completionPct === 100
                      ? 'bg-gradient-to-r from-turquoise to-gold'
                      : 'bg-turquoise'
                  }`}
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-muted whitespace-nowrap tabular-nums">
                {completedCount} of {todos.length} done ({completionPct}%)
              </span>
            </div>
          )}
        </div>

        <AddTodoForm
          listId={list.id}
          autoFocus={autoFocusInput}
          onAdded={(todoOrCreated, tempId) => {
            setTodos(prev => {
              const hasTemp = prev.some(t => t.id === tempId)
              if (hasTemp) return prev.map(t => (t.id === tempId ? todoOrCreated : t))
              return [...prev, todoOrCreated]
            })
          }}
          onAddFailed={tempId => setTodos(prev => prev.filter(t => t.id !== tempId))}
        />

        {todos.length > 0 && (
          <div data-tour="filters" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div
                role="group"
                aria-label="Filter tasks"
                className="inline-flex rounded-full border border-line bg-surface p-1"
              >
                {FILTER_OPTIONS.map(option => {
                  const active = filter === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(option.value)}
                      className={`min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-turquoise text-turquoise-ink'
                          : 'text-muted hover:text-ink-strong'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>

              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="min-h-[36px] px-3 text-sm font-semibold text-muted hover:text-coral-text transition-colors"
                >
                  Clear completed ({completedCount})
                </button>
              )}
            </div>

            <div className="relative">
              <svg
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className="w-full rounded-full border border-line bg-surface pl-10 pr-10 py-2.5 text-sm text-ink-body placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-turquoise shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-surface-subtle hover:text-ink-strong transition-colors text-xs"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {actionError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400 px-1">
            {actionError}
          </p>
        )}

        {todos.length === 0 ? (
          <p className="text-sm text-muted px-1">No tasks yet. Add one above.</p>
        ) : visible.length === 0 ? (
          <p className="text-sm text-muted px-1">
            {normalizedQuery
              ? `No tasks matching "${searchQuery.trim()}".`
              : filter === 'open'
                ? 'No open tasks.'
                : 'No completed tasks.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {visible.map(todo => (
              <TodoListItem
                key={todo.id}
                todo={todo}
                onToggle={handleToggle}
                onSelect={setSelectedTodo}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}

      </div>
      <TodoDetailsSidebar
        todo={selectedTodo}
        listTitle={list.title}
        onClose={() => setSelectedTodo(null)}
        onSaved={updated => {
          setTodos(prev => prev.map(t => t.id === updated.id ? updated : t))
          setSelectedTodo(updated)
        }}
        onDelete={handleDelete}
      />
      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear completed tasks?"
        message={`Delete ${completedCount} completed ${completedCount === 1 ? 'task' : 'tasks'} from "${list.title}"? This cannot be undone.`}
        confirmLabel="Clear completed"
        busy={clearing}
        onConfirm={handleClearCompleted}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  )
}
