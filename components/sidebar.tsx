'use client'

import { useState, useEffect, useRef } from 'react'
import type { List } from '@/lib/types'
import LogoutButton from '@/components/logout-button'
import ConfirmDialog from '@/components/confirm-dialog'

type Props = {
  lists: List[]
  selectedId: string | null
  onSelect: (list: List | null) => void
  onCreated: (list: List) => void
  onRenamed: (list: List) => void
  onDeleted: (listId: string) => void
  onClose: () => void
  isOpen: boolean
  autoOpenCreate?: boolean
}

export default function Sidebar({
  lists,
  selectedId,
  onSelect,
  onCreated,
  onRenamed,
  onDeleted,
  onClose,
  isOpen,
  autoOpenCreate = false,
}: Props) {
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)
  const [sidebarError, setSidebarError] = useState<string | null>(null)
  const newInputRef = useRef<HTMLInputElement>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [renameError, setRenameError] = useState<string | null>(null)
  const savingRenameRef = useRef(false)

  const [pendingDelete, setPendingDelete] = useState<List | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (isOpen && autoOpenCreate) {
      setCreating(true)
      setSidebarError(null)
      requestAnimationFrame(() => newInputRef.current?.focus())
    }
    if (!isOpen) {
      setCreating(false)
      setNewName('')
      setEditingId(null)
      setEditTitle('')
      setRenameError(null)
      setSidebarError(null)
    }
  }, [isOpen, autoOpenCreate])

  async function handleCreate(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!newName.trim() || adding) return

    setAdding(true)
    setSidebarError(null)
    try {
      const res = await fetch('/api/lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newName.trim() }),
      })

      if (res.ok) {
        const created: List = await res.json()
        onCreated({ ...created, open_count: created.open_count ?? 0 })
        setNewName('')
        setCreating(false)
      } else {
        setSidebarError('Could not create list. Please try again.')
      }
    } catch {
      setSidebarError('Could not create list. Please try again.')
    } finally {
      setAdding(false)
    }
  }

  function startRename(list: List) {
    setEditingId(list.id)
    setEditTitle(list.title)
    setRenameError(null)
    setSidebarError(null)
  }

  function cancelRename() {
    setEditingId(null)
    setEditTitle('')
    setRenameError(null)
  }

  async function handleRenameSubmit(e: React.FormEvent, list: List) {
    e.preventDefault()
    if (savingRenameRef.current) return

    const trimmed = editTitle.trim()
    if (trimmed.length === 0) {
      setRenameError('List name is required')
      return
    }
    if (trimmed.length > 100) {
      setRenameError('List name must be 100 characters or fewer')
      return
    }
    if (trimmed === list.title) {
      cancelRename()
      return
    }

    savingRenameRef.current = true
    setRenameError(null)

    try {
      const res = await fetch(`/api/lists/${list.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      })

      if (res.ok) {
        const updated: Partial<List> = await res.json()
        onRenamed({ ...list, title: updated.title ?? trimmed })
        cancelRename()
      } else {
        setRenameError('Could not rename list')
      }
    } catch {
      setRenameError('Could not rename list')
    } finally {
      savingRenameRef.current = false
    }
  }

  async function confirmDelete() {
    if (!pendingDelete || deleting) return
    setDeleting(true)
    setSidebarError(null)
    const target = pendingDelete
    try {
      const res = await fetch(`/api/lists/${target.id}`, { method: 'DELETE' })
      if (res.ok) {
        onDeleted(target.id)
        setPendingDelete(null)
      } else {
        setPendingDelete(null)
        setSidebarError('Could not delete list. Please try again.')
      }
    } catch {
      setPendingDelete(null)
      setSidebarError('Could not delete list. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <aside className="flex flex-col h-full border-r border-line bg-surface w-80 max-w-[85vw] shrink-0">
      <div className="px-0 flex items-center justify-between" style={{ height: '68px' }}>
        {creating ? (
          <form onSubmit={handleCreate} className="flex items-center gap-1.5 px-2 w-full min-w-0">
            <button
              type="button"
              onClick={() => { setCreating(false); setNewName(''); setSidebarError(null) }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-subtle hover:text-ink-body transition-colors text-xl font-light leading-none shrink-0"
              aria-label="Cancel"
            >
              ✕
            </button>
            <input
              ref={newInputRef}
              autoFocus
              type="text"
              value={newName}
              onChange={e => {
                const val = e.target.value
                setNewName(val.length === 1 ? val.toUpperCase() : val)
              }}
              onKeyDown={e => e.key === 'Escape' && (setCreating(false), setNewName(''), setSidebarError(null))}
              placeholder="List name"
              aria-label="List name"
              className="flex-1 min-w-0 px-3 py-2 text-base rounded-lg border border-line bg-surface-muted text-ink-body placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-turquoise"
            />
            <button
              type="submit"
              disabled={adding}
              className="min-h-[44px] text-base font-semibold text-coral-ink bg-coral px-3 py-1.5 rounded-lg hover:bg-coral/85 transition-colors disabled:opacity-50 shrink-0"
            >
              {adding ? '…' : 'Add'}
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={() => { setCreating(true); setSidebarError(null) }}
              className="group min-h-[44px] flex items-center gap-2 text-muted hover:text-ink-body pl-3.5 pr-3 py-1.5"
            >
              <span className="flex items-center gap-2 transition-transform duration-150 group-hover:scale-110 origin-left">
                <span className="text-2xl leading-none" aria-hidden="true">+</span>
                <span className="text-lg font-semibold">New List</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="mr-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-subtle hover:text-ink-body transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.8"/>
                <line x1="9" y1="3" x2="9" y2="21" stroke="currentColor" strokeWidth="1.8"/>
              </svg>
            </button>
          </>
        )}
      </div>

      {sidebarError && (
        <p role="alert" className="mx-3 mb-2 text-xs text-red-600 dark:text-red-400">
          {sidebarError}
        </p>
      )}

      <nav className="flex-1 overflow-y-auto px-3">
        {lists.length === 0 && (
          <p className="text-base text-muted px-3 py-3">No lists yet.</p>
        )}
        {lists.map(list => {
          const isEditing = editingId === list.id
          return (
            <div key={list.id} className="mb-0.5">
              <div
                className={`group flex items-center justify-between px-3 py-1.5 md:py-2.5 rounded-lg cursor-pointer transition-colors ${
                  selectedId === list.id
                    ? 'bg-turquoise/20'
                    : 'hover:bg-surface-subtle'
                }`}
                onClick={() => {
                  if (!isEditing) onSelect(list)
                }}
              >
                {isEditing ? (
                  <form
                    onSubmit={e => handleRenameSubmit(e, list)}
                    onClick={e => e.stopPropagation()}
                    className="flex-1 min-w-0"
                  >
                    <input
                      autoFocus
                      type="text"
                      value={editTitle}
                      onChange={e => {
                        setEditTitle(e.target.value)
                        if (renameError) setRenameError(null)
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Escape') {
                          e.preventDefault()
                          e.stopPropagation()
                          cancelRename()
                        }
                      }}
                      onBlur={() => {
                        if (!savingRenameRef.current) cancelRename()
                      }}
                      aria-label={`Rename ${list.title}`}
                      aria-invalid={Boolean(renameError)}
                      className="w-full px-2.5 py-1.5 text-base rounded-lg border border-line-strong bg-surface text-ink-body focus:outline-none focus:ring-2 focus:ring-turquoise"
                    />
                    {renameError && (
                      <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400 px-1">
                        {renameError}
                      </p>
                    )}
                  </form>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-lg font-medium text-ink-body truncate">{list.title}</span>
                      <span
                        aria-label={`${list.open_count} open`}
                        className="shrink-0 rounded-full bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-muted"
                      >
                        {list.open_count}
                      </span>
                    </div>
                    <div className="flex items-center shrink-0 ml-1">
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); startRename(list) }}
                        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 focus-visible:opacity-100 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:p-1.5 flex items-center justify-center rounded-md text-muted hover:text-ink-strong transition-all"
                        aria-label={`Rename ${list.title}`}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); setPendingDelete(list) }}
                        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 focus-visible:opacity-100 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:p-1.5 flex items-center justify-center rounded-md text-muted hover:text-ink-strong transition-all text-sm"
                        aria-label={`Delete ${list.title}`}
                      >
                        ✕
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="p-5 border-t border-line">
        <LogoutButton />
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete list?"
        message={
          pendingDelete
            ? `Delete "${pendingDelete.title}"? All items in this list will also be deleted.`
            : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </aside>
  )
}
