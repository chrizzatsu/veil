import { expect, test } from '@playwright/test'

test('hide, then restore the AI answer', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('example').click()
  const safe = page.getByTestId('safe-output')
  await expect(safe).toContainText('[EMAIL_1]')
  await expect(safe).toContainText('[SECRET_1]')
  await expect(safe).not.toContainText('daniel.brooks@northwind.com')
  await expect(safe).not.toContainText('sk-proj-')

  await page.getByTestId('tab-restore').click()
  await page.getByTestId('reply').fill('I emailed [EMAIL_1] and called **[PHONE_1]**.')
  await expect(page.getByTestId('restored-output')).toHaveText('I emailed daniel.brooks@northwind.com and called **+1 415 555 0134**.')
})

test('hide a selection by hand', async ({ page }) => {
  await page.goto('/')
  const input = page.getByTestId('input')
  await input.fill('Project Bluebird launches soon. Bluebird is secret.')
  await input.evaluate((el: HTMLTextAreaElement) => {
    el.focus()
    el.setSelectionRange(8, 16)
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  })
  await page.getByTestId('hide-selection').click()
  await expect(page.getByTestId('safe-output')).toContainText('Project [PRIVATE_1] launches soon. [PRIVATE_1] is secret.')
})

test('switches language', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('language').selectOption('de')
  await expect(page.locator('h1')).toHaveText('KI nutzen, ohne private Daten preiszugeben.')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
})

test('sends no request to any other host while working', async ({ page }) => {
  const foreign: string[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost:4173')) foreign.push(r.url())
  })
  await page.goto('/')
  await page.getByTestId('example').click()
  await page.getByTestId('tab-restore').click()
  await page.getByTestId('reply').fill('Hi [PERSON_1]')
  expect(foreign).toEqual([])
})
