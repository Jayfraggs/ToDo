'use client'

import { useEffect, useRef, useState } from 'react'
import type { List, Todo } from '@/lib/types'
import TodoDetailsSidebar from '@/components/todo-details-sidebar'
import AddTodoForm from '@/components/add-todo-form'
import TodoListItem from '@/components/todo-list-item'

type Props = {
  list: List
  initialTodos: Todo[]
  autoFocusInput?: boolean
  onOpenCountChange: (listId: string, openCount: number) => void
}

export default function TodoView({ list, initialTodos, autoFocusInput = false, onOpenCountChange }: Props) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos)
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const openCount = todos.filter(t => !t.completed).length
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

  const sorted = [...todos].sort((a, b) => Number(a.completed) - Number(b.completed))

  return (
    <div className="h-full overflow-y-auto">
      <div className="w-full max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10 flex flex-col gap-6">

        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink-strong tracking-tight break-words">{list.title}</h1>
          <span className="text-sm font-medium text-muted">
            {openCount} open
          </span>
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

        {actionError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400 px-1">
            {actionError}
          </p>
        )}

        {todos.length === 0 ? (
          <p className="text-sm text-muted px-1">No tasks yet. Add one above.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sorted.map(todo => (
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
    </div>
  )
}
