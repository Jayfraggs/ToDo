'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/sidebar'
import TodoView from '@/components/todo-view'
import AppHeader from '@/components/app-header'
import GuidedTour, { TourButton } from '@/components/guided-tour'
import type { List, Todo } from '@/lib/types'
type Props = {
  initialLists: List[]
  initialTodosByList: Record<string, Todo[]>
  initials: string
}
export default function DashboardShell({ initialLists, initialTodosByList, initials }: Props) {
  const router = useRouter()
  const [lists, setLists] = useState<List[]>(initialLists)
  const [selectedListId, setSelectedListId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return initialLists[0]?.id ?? null
    const storedId = window.localStorage.getItem('selectedListId')
    if (storedId && initialLists.some(l => l.id === storedId)) {
      return storedId
    }
    return initialLists[0]?.id ?? null
  })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [autoOpenCreate, setAutoOpenCreate] = useState(false)
  const [lastCreatedListId, setLastCreatedListId] = useState<string | null>(null)

  useEffect(() => {
    const storedId = window.localStorage.getItem('selectedListId')
    if (!storedId) return
    if (initialLists.some(l => l.id === storedId)) {
      setSelectedListId(storedId)
    }
  }, [initialLists])

  const selectedList = lists.find(l => l.id === selectedListId) ?? null

  function handleSelect(list: List | null) {
    setSelectedListId(list?.id ?? null)
    if (list) {
      window.localStorage.setItem('selectedListId', list.id)
    } else {
      window.localStorage.removeItem('selectedListId')
    }
    setDrawerOpen(false)
    setAutoOpenCreate(false)
  }

  function handleCreated(created: List) {
    setLists(prev => [...prev, created])
    setLastCreatedListId(created.id)
    handleSelect(created)
  }

  function handleRenamed(updated: List) {
    setLists(prev => prev.map(l => (l.id === updated.id ? { ...l, title: updated.title } : l)))
  }

  function handleDeleted(listId: string) {
    setLists(prev => prev.filter(l => l.id !== listId))
    if (selectedListId === listId) {
      handleSelect(null)
    }
  }

  const handleOpenCountChange = useCallback((listId: string, openCount: number) => {
    setLists(prev => {
      const target = prev.find(l => l.id === listId)
      if (!target || target.open_count === openCount) return prev
      return prev.map(l => (l.id === listId ? { ...l, open_count: openCount } : l))
    })
  }, [])

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      {/* Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20"
          onClick={() => { setDrawerOpen(false); setAutoOpenCreate(false) }}
        />
      )}

      {/* Drawer */}
      <div className={`fixed top-0 left-0 h-full z-30 transition-transform duration-300 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar
          lists={lists}
          selectedId={selectedList?.id ?? null}
          onSelect={handleSelect}
          onCreated={handleCreated}
          onRenamed={handleRenamed}
          onDeleted={handleDeleted}
          onClose={() => { setDrawerOpen(false); setAutoOpenCreate(false) }}
          isOpen={drawerOpen}
          autoOpenCreate={autoOpenCreate}
        />
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0">
        <AppHeader
          left={
            <button
              type="button"
              data-tour="sidebar-btn"
              onClick={() => setDrawerOpen(true)}
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-muted hover:text-ink-strong transition-colors"
              aria-label="Open sidebar"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          }
          right={
            <div className="flex items-center gap-1.5 sm:gap-2">
              <TourButton />
              <button
                type="button"
                aria-label="Profile"
                onClick={() => router.push('/profile')}
                className="w-10 h-10 rounded-full bg-coral flex items-center justify-center shrink-0 hover:bg-coral/85 transition-colors"
              >
                <span className="text-coral-ink text-sm font-bold leading-none">{initials}</span>
              </button>
            </div>
          }
        />

        <main
          className="relative flex-1 overflow-hidden bg-surface-muted"
        >
          {selectedList ? (
            <TodoView
              key={selectedList.id}
              list={selectedList}
              initialTodos={initialTodosByList[selectedList.id] ?? []}
              autoFocusInput={lastCreatedListId === selectedList.id}
              onOpenCountChange={handleOpenCountChange}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6">
              <div className="text-5xl" aria-hidden="true">✨</div>
              <h1 className="text-2xl font-bold text-ink-strong">Nothing here yet!</h1>
              <p className="text-muted text-sm max-w-xs">
                Create a list to organize your tasks and start getting things done.
              </p>
              <button
                type="button"
                onClick={() => { setAutoOpenCreate(true); setDrawerOpen(true) }}
                className="mt-2 min-h-[44px] px-6 py-3 rounded-full bg-coral text-coral-ink text-base font-semibold hover:bg-coral/85 transition-colors shadow-sm"
              >
                Create your first list
              </button>
            </div>
          )}
        </main>
      </div>
      <GuidedTour />
    </div>
  )
}
