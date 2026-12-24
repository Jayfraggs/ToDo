import { Page, expect } from '@playwright/test'

export function hasCredentials(): boolean {
  return !!(process.env.TEST_EMAIL && process.env.TEST_PASSWORD)
}

export async function login(page: Page, email = process.env.TEST_EMAIL!, password = process.env.TEST_PASSWORD!) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: /log in/i }).click()
  await expect(page).toHaveURL('/dashboard')
}

export async function signUpRandomUser(page: Page) {
  const unique = `${Date.now()}-${Math.floor(Math.random() * 100000)}`
  const user = {
    firstName: 'Test',
    lastName: 'User',
    email: `e2e+${unique}@example.com`,
    password: `Pass!${unique}`,
  }

  await page.goto('/signup')
  await page.getByLabel('First name').fill(user.firstName)
  await page.getByLabel('Last name').fill(user.lastName)
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: /create account/i }).click()
  await expect(page).toHaveURL('/dashboard', { timeout: 15000 })

  return user
}

export async function openSidebarAndSelectList(page: Page, fallbackName = 'E2E List') {
  await page.getByRole('button', { name: /open sidebar/i }).click()
  await expect(page.getByRole('button', { name: /new list/i })).toBeVisible()

  const listItems = page.locator('aside nav > div')
  if ((await listItems.count()) > 0) {
    await listItems.first().click()
  } else {
    await page.getByRole('button', { name: /new list/i }).click()
    await page.getByPlaceholder('List name').fill(fallbackName)
    await page.getByRole('button', { name: /^add$/i }).click()
  }

  await expect(page.getByPlaceholder('Add a new task...')).toBeVisible({ timeout: 10000 })
}

export async function addTodo(page: Page, title: string) {
  await page.getByPlaceholder('Add a new task...').fill(title)
  await page.getByRole('button', { name: /^add$/i }).click()
  await expect(page.getByText(title)).toBeVisible({ timeout: 5000 })
}
