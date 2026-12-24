import { test, expect } from '@playwright/test'
import { signUpRandomUser } from './helpers'

test.describe('cross-user and signed-out isolation', () => {
  test('user B cannot read, modify, or delete user A lists or todos', async ({ browser }) => {
    const contextA = await browser.newContext()
    const contextB = await browser.newContext()

    try {
      const pageA = await contextA.newPage()
      const pageB = await contextB.newPage()

      await signUpRandomUser(pageA)
      await signUpRandomUser(pageB)

      // User A creates a list and a todo via API responses
      const listRes = await pageA.request.post('/api/lists', {
        data: { title: `Private List ${Date.now()}` },
      })
      expect(listRes.status()).toBe(201)
      const listA = (await listRes.json()) as { id: string; title: string }

      const todoTitle = `Private Todo ${Date.now()}`
      const todoRes = await pageA.request.post('/api/todos', {
        data: { title: todoTitle, list_id: listA.id },
      })
      expect(todoRes.status()).toBe(201)
      const todoA = (await todoRes.json()) as { id: string; title: string; completed: boolean }

      // User B attempts to access user A's resources
      const bGetTodos = await pageB.request.get(`/api/todos?list_id=${listA.id}`)
      expect(bGetTodos.status()).toBe(404)

      const bPatchTodo = await pageB.request.patch(`/api/todos/${todoA.id}`, {
        data: { title: 'Hacked title', completed: true },
      })
      expect(bPatchTodo.status()).toBe(404)

      const bDeleteTodo = await pageB.request.delete(`/api/todos/${todoA.id}`)
      expect(bDeleteTodo.status()).toBe(404)

      const bDeleteList = await pageB.request.delete(`/api/lists/${listA.id}`)
      expect(bDeleteList.status()).toBe(404)

      // User B visiting /dashboard/<A list id> must not see A's data
      await pageB.goto(`/dashboard/${listA.id}`)
      await expect(pageB.getByText(listA.title)).toHaveCount(0)
      await expect(pageB.getByText(todoTitle)).toHaveCount(0)

      // User A still has the list and unchanged todo
      const aGetLists = await pageA.request.get('/api/lists')
      expect(aGetLists.status()).toBe(200)
      const aLists = (await aGetLists.json()) as Array<{ id: string; title: string }>
      expect(aLists.some(l => l.id === listA.id && l.title === listA.title)).toBe(true)

      const aGetTodos = await pageA.request.get(`/api/todos?list_id=${listA.id}`)
      expect(aGetTodos.status()).toBe(200)
      const aTodos = (await aGetTodos.json()) as Array<{ id: string; title: string; completed: boolean }>
      const intact = aTodos.find(t => t.id === todoA.id)
      expect(intact).toBeDefined()
      expect(intact?.title).toBe(todoTitle)
      expect(intact?.completed).toBe(false)
    } finally {
      await contextA.close()
      await contextB.close()
    }
  })

  test('signed-out requests receive 401 and dashboard redirects to login', async ({ browser }) => {
    const context = await browser.newContext()
    try {
      const page = await context.newPage()

      const listsRes = await page.request.get('/api/lists')
      expect(listsRes.status()).toBe(401)

      const todosRes = await page.request.get('/api/todos?list_id=x')
      expect(todosRes.status()).toBe(401)

      await page.goto('/dashboard')
      await expect(page).toHaveURL('/login')
    } finally {
      await context.close()
    }
  })
})
