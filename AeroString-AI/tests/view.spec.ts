import { test, expect } from '@playwright/test'
test('responsive studio at seven viewport sizes', async ({ page, browserName }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [820, 1100],
    [600, 780],
    [390, 844],
    [320, 667],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(450)
    await expect(page.locator('.screen canvas')).toBeVisible()
    const overflow = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'body,main,.transport,.mixer,.instruments,footer,.instruments button,.stats',
        ),
      ]
        .filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)
        .map((e) => [e.className, e.scrollWidth, e.clientWidth, e.scrollHeight, e.clientHeight]),
    )
    expect.soft(overflow, 'overflow ' + width).toEqual([])
    if ([1440, 390, 1280].includes(width) && browserName === 'chromium') {
      await page.waitForTimeout(950)
      await page.screenshot({ path: 'docs/' + width + '.png', fullPage: true })
    }
  }
  expect(errors).toEqual([])
})
test('touch input', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const page = await context.newPage()
  await page.goto(process.env.PRODUCTION ? 'http://127.0.0.1:4173' : 'http://127.0.0.1:5173')
  await page.locator('.screen canvas').tap()
  await expect(page.locator('.audio b')).toHaveText('Running')
  await expect(page.locator('.stats div').nth(4).locator('b')).not.toHaveText('—')
  await context.close()
})
