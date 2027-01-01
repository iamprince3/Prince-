import { test, expect } from '@playwright/test'
import { modes } from '../src/audio'
test('one-minute Chromium heap and voice recovery smoke test', async ({ page, browserName }) => {
  test.skip(!process.env.ENDURANCE || browserName !== 'chromium', 'Set ENDURANCE=1 for a sustained run')
  test.setTimeout(150000)
  const cdp = await page.context().newCDPSession(page)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await page.locator('.screen canvas').click()
  const samples = []
  for (let i = 0; i < 6; i++) {
    for (const mode of modes) {
      await page.getByRole('button', { name: mode, exact: true }).click()
      const b = (await page.locator('.screen canvas').boundingBox())!
      for (let j = 0; j < 12; j++) {
        await page.mouse.click(b.x + b.width * (0.1 + (0.8 * (j % 9)) / 8), b.y + b.height * 0.55)
        await page.waitForTimeout(80)
      }
    }
    await page.waitForTimeout(3300)
    await expect(page.locator('.stats div').nth(4).locator('b')).toHaveText('—')
    await cdp.send('HeapProfiler.collectGarbage')
    samples.push({
      bytes: (await cdp.send('Runtime.getHeapUsage')).usedSize,
      nodes: (await cdp.send('Memory.getDOMCounters')).nodes,
    })
    console.log('cycle', i + 1, samples.at(-1))
  }
  expect(errors).toEqual([])
  expect(samples.at(-1)!.bytes - samples[0].bytes).toBeLessThan(8 * 1024 * 1024)
  expect(samples.at(-1)!.nodes - samples[0].nodes).toBeLessThan(100)
})
