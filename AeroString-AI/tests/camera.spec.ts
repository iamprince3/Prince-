import { test, expect } from '@playwright/test'
test('real MediaPipe worker processes synthetic blank video', async ({ page }) => {
  page.on('console', (m) => console.log(m.text().slice(0, 200)))
  page.on('pageerror', (e) => console.error(e))
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement('canvas')
      c.width = 640
      c.height = 360
      setInterval(() => c.getContext('2d')!.fillRect(0, 0, 640, 360), 50)
      const stream = c.captureStream(20)
      Object.assign(window, { disconnect: () => stream.getTracks()[0].dispatchEvent(new Event('ended')) })
      return stream
    }
  })
  await page.goto('/')
  await page.getByText('Enable camera').click()
  await expect(page.locator('.stats')).toContainText(/[1-9][0-9]* ms/, { timeout: 15000 })
  await page.getByTitle('Performance diagnostics').click()
  await page.waitForTimeout(1200)
  console.log('Blank frame diagnostic snapshot', await page.locator('.data').innerText())
  await page.keyboard.press('Escape')
  await page.evaluate('disconnect()')
  await expect(page.locator('body')).toContainText('Camera disconnected')
})
for (const [error, message] of [
  ['NotAllowedError', 'access denied'],
  ['NotFoundError', 'No camera found'],
]) {
  test('handles ' + error + ' and preserves pointer input', async ({ page }) => {
    await page.addInitScript((name) => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException('', name)
      }
    }, error)
    await page.goto('/')
    await page.getByText('Enable camera').click()
    await expect(page.getByRole('alert')).toContainText(message)
    await page.locator('.screen canvas').click()
    await expect(page.locator('.stats div').nth(4).locator('b')).not.toHaveText('—')
  })
}
