import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { modes } from '../src/audio'
test('record all six modes, play video and download each export', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await page.getByRole('checkbox').check()
  await page.getByText('Start recording').click()
  await expect(page.getByText('Stop', { exact: true })).toBeVisible()
  for (const m of modes) {
    await page.getByRole('button', { name: m, exact: true }).click()
    const b = (await page.locator('.screen canvas').boundingBox())!
    await page.mouse.move(b.x + 0.13 * b.width, b.y + b.height * 0.5)
    await page.mouse.down()
    await page.mouse.move(b.x + 0.83 * b.width, b.y + b.height * 0.43, { steps: 8 })
    await expect(page.locator('.stats div').nth(4).locator('b')).not.toHaveText('—')
    await page.mouse.up()
    await page.waitForTimeout(240)
  }
  await page.getByText('Stop', { exact: true }).click()
  await expect(page.locator('video')).toBeVisible()
  await page.locator('video').evaluate(async (v: HTMLVideoElement) => {
    v.muted = true
    await v.play()
  })
  await expect
    .poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.05)
  for (const label of ['Audio', 'Video', 'MIDI', 'Events']) {
    const promise = page.waitForEvent('download')
    await page.getByRole('link', { name: label }).click()
    const buf = await readFile(await (await promise).path())
    console.log(label, buf.length)
    expect(buf.length).toBeGreaterThan(100)
    if (label === 'Events') {
      const data = JSON.parse(buf.toString())
      expect(data.events.filter((e: { mode: string }) => e.mode).length).toBeGreaterThanOrEqual(6)
      expect(data.notes.every((n: { ms: number }) => Number.isFinite(n.ms))).toBeTruthy()
    }
    if (label === 'MIDI') expect(buf.subarray(0, 4).toString()).toBe('MThd')
  }
  expect(errors).toEqual([])
})
test('audio only, tutorial, settings, restart, fullscreen and scale controls', async ({ page }) => {
  await page.goto('/')
  await page.getByTitle('Tutorial').click()
  for (let i = 0; i < 3; i++) await page.getByText('Next', { exact: true }).click()
  await page.getByText('Play', { exact: true }).click()
  await page.getByTitle('Settings').click()
  await page.getByLabel('Camera width').selectOption('640')
  await page.getByLabel('Graphics quality').selectOption('Low')
  await page.keyboard.press('Escape')
  await page.getByLabel('Scale', { exact: true }).selectOption('Minor')
  await page.getByText('Sound design').click()
  await page.getByLabel('Strings', { exact: true }).selectOption('12')
  await page.getByText('Done').click()
  await page.getByTitle('Fullscreen', { exact: true }).click()
  await expect(page.locator('.full')).toBeVisible()
  await page.getByTitle('Exit fullscreen').click()
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await page.getByText('Start recording').click()
  await page.locator('.screen canvas').click()
  await page.waitForTimeout(550)
  await page.getByText('Stop', { exact: true }).click()
  await expect(page.locator('audio')).toBeVisible()
  await page.reload()
  await expect(page.locator('.audio b')).toHaveText('Off')
  await page.getByText('Recordings', { exact: true }).click()
  await expect(page.getByText('No takes yet')).toBeVisible()
})
