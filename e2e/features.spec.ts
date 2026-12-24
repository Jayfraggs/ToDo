import { test, expect } from '@playwright/test'
import { signUpRandomUser } from './helpers'

test('list rename, delete confirmation cancel, and live open counts', async ({ page }) => {
  await signUpRandomUser(page)

  // First-run empty state opens new-list input
  const initialName = `Initial ${Date.now()}`
  await page.getByRole('button', { name: /create your first list/i }).click()
  await page.getByPlaceholder('List name').fill(initialName)
  await page.getByRole('button', { name: /^add$/i }).click()
  await expect(page.getByRole('heading', { name: initialName })).toBeVisible({ timeout: 10000 })
  await expect(page.getByText('0 open')).toBeVisible()

  // Rename list
  const renamed = `Renamed ${Date.now()}`
  await page.getByRole('button', { name: /open sidebar/i }).click()
  const row = page.locator('aside nav > div', { hasText: initialName })
  await row.hover()
  await row.getByRole('button', { name: new RegExp(`rename ${initialName}`, 'i') }).click()
  const renameInput = page.getByLabel(new RegExp(`rename ${initialName}`, 'i'))
  await renameInput.fill(renamed)
  await renameInput.press('Enter')
  await expect(page.getByRole('heading', { name: renamed })).toBeVisible({ timeout: 5000 })

  // Delete list shows confirm dialog; Cancel keeps it
  const renamedRow = page.locator('aside nav > div', { hasText: renamed })
  await renamedRow.hover()
  await renamedRow.getByRole('button', { name: new RegExp(`delete ${renamed}`, 'i') }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText(renamed)
  await dialog.getByRole('button', { name: /^cancel$/i }).click()
  await expect(dialog).not.toBeVisible()
  await expect(renamedRow).toBeVisible()

  // Close sidebar to interact with todos
  await page.getByRole('button', { name: /close sidebar/i }).click()

  // Add todo -> 1 open
  const todoTitle = `Count Task ${Date.now()}`
  await page.getByPlaceholder('Add a new task...').fill(todoTitle)
  await page.getByRole('button', { name: /^add$/i }).click()
  const item = page.locator('li', { hasText: todoTitle })
  await expect(item).toBeVisible({ timeout: 5000 })
  await expect(page.getByText('1 open')).toBeVisible()

  // Complete -> 0 open
  await item.getByRole('button', { name: new RegExp(`mark "${todoTitle}" complete`, 'i') }).click()
  await expect(page.getByText('0 open')).toBeVisible()

  // Un-complete -> 1 open
  await item.getByRole('button', { name: new RegExp(`mark "${todoTitle}" incomplete`, 'i') }).click()
  await expect(page.getByText('1 open')).toBeVisible()

  // Delete -> 0 open
  await item.getByRole('button', { name: new RegExp(`delete ${todoTitle}`, 'i') }).click()
  await expect(item).not.toBeVisible({ timeout: 5000 })
  await expect(page.getByText('0 open')).toBeVisible()
})

test('duplicate signup shows duplicate account error', async ({ browser }) => {
  const ctx1 = await browser.newContext()
  const ctx2 = await browser.newContext()
  try {
    const page1 = await ctx1.newPage()
    const user = await signUpRandomUser(page1)

    const page2 = await ctx2.newPage()
    await page2.goto('/signup')
    await page2.getByLabel('First name').fill(user.firstName)
    await page2.getByLabel('Last name').fill(user.lastName)
    await page2.getByLabel('Email').fill(user.email)
    await page2.getByLabel('Password').fill(user.password)
    await page2.getByRole('button', { name: /create account/i }).click()

    await expect(page2.getByRole('alert')).toHaveText(
      'An account with this email already exists. Log in instead.',
      { timeout: 10000 }
    )
  } finally {
    await ctx1.close()
    await ctx2.close()
  }
})

test('empty field errors on login and signup', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: /log in/i }).click()
  await expect(page.getByRole('alert')).toHaveText('Email is required.')

  await page.getByLabel('Email').fill('user@example.com')
  await page.getByRole('button', { name: /log in/i }).click()
  await expect(page.getByRole('alert')).toHaveText('Password is required.')

  await page.goto('/signup')
  await page.getByRole('button', { name: /create account/i }).click()
  await expect(page.getByRole('alert')).toHaveText('First name is required.')
})

test('dark mode toggle persists after reload', async ({ page }) => {
  await page.goto('/')
  const html = page.locator('html')
  const toggle = page.getByRole('button', { name: /switch to (dark|light) mode/i })

  const initiallyDark = await html.evaluate(el => el.classList.contains('dark'))
  await toggle.click()
  await expect
    .poll(() => html.evaluate(el => el.classList.contains('dark')))
    .toBe(!initiallyDark)

  await page.reload()
  await expect
    .poll(() => html.evaluate(el => el.classList.contains('dark')))
    .toBe(!initiallyDark)
})

test('filter tasks (All/Open/Done) and clear completed with confirmation', async ({ page }) => {
  await signUpRandomUser(page)

  const listName = `Filter List ${Date.now()}`
  await page.getByRole('button', { name: /create your first list/i }).click()
  await page.getByPlaceholder('List name').fill(listName)
  await page.getByRole('button', { name: /^add$/i }).click()
  await expect(page.getByRole('heading', { name: listName })).toBeVisible({ timeout: 10000 })

  const openTask = `Open Task ${Date.now()}`
  const doneTask = `Done Task ${Date.now()}`
  await page.getByPlaceholder('Add a new task...').fill(openTask)
  await page.getByRole('button', { name: /^add$/i }).click()
  await expect(page.getByText(openTask)).toBeVisible({ timeout: 5000 })

  await page.getByPlaceholder('Add a new task...').fill(doneTask)
  await page.getByRole('button', { name: /^add$/i }).click()
  await expect(page.getByText(doneTask)).toBeVisible({ timeout: 5000 })

  const doneItem = page.locator('li', { hasText: doneTask })
  await doneItem.getByRole('button', { name: new RegExp(`mark "${doneTask}" complete`, 'i') }).click()
  await expect(page.getByText('1 open')).toBeVisible()

  const filterGroup = page.getByRole('group', { name: /filter tasks/i })
  await filterGroup.getByRole('button', { name: 'Open' }).click()
  await expect(filterGroup.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(openTask)).toBeVisible()
  await expect(page.getByText(doneTask)).toHaveCount(0)

  await filterGroup.getByRole('button', { name: 'Done' }).click()
  await expect(filterGroup.getByRole('button', { name: 'Done' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(doneTask)).toBeVisible()
  await expect(page.getByText(openTask)).toHaveCount(0)

  await filterGroup.getByRole('button', { name: 'All' }).click()
  await expect(filterGroup.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: /clear completed/i }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /clear completed/i }).click()

  await expect(page.getByText(doneTask)).toHaveCount(0)
  await expect(page.getByText(openTask)).toBeVisible()
  await expect(page.getByText('1 open')).toBeVisible()
  await expect(page.getByRole('button', { name: /clear completed/i })).toHaveCount(0)
})
