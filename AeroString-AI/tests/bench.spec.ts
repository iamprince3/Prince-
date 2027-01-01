import { test, expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
test('synthetic two-hand stage and audio benchmark', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(95000)
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.evaluate(async () => {
    const { Studio } = await import('/src/studio.ts' as string)
    const { Stage } = await import('/src/render.ts' as string)
    const { fixture } = await import('/tests/replay.ts' as string)
    const s = new Studio()
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'width:880px;height:560px'
    const button = document.createElement('button')
    button.textContent = 'Synthetic benchmark'
    const label = document.createElement('h1')
    label.textContent = 'SYNTHETIC LANDMARK REPLAY · NO CAMERA'
    document.body.replaceChildren(label, canvas, button)
    const renderer = new Stage(canvas, s)
    button.onclick = async () => {
      await s.audio.unlock()
      s.calibrate()
      for (let i = 0; i < 20; i++) s.track(fixture(i), performance.now())
      const calibrated = s.calibrated
      let frame = 0,
        peak = 0,
        webgl = false,
        draws = 0,
        last = performance.now(),
        start = last
      const update: number[] = [],
        intervals: number[] = [],
        sizes: number[] = []
      const interval = setInterval(() => {
        const before = performance.now()
        s.track(fixture(frame++), before)
        update.push(performance.now() - before)
        peak = Math.max(peak, s.audio.voices.length)
        if (renderer.holo) webgl = true
        if (frame % 60 === 0) sizes.push((performance as any).memory?.usedJSHeapSize)
      }, 1000 / 30)
      const loop = (time: number) => {
        if (time - last > 0) intervals.push(time - last)
        draws++
        last = time
        if (time - start < 15000) {
          requestAnimationFrame(loop)
          return
        }
        clearInterval(interval)
        const elapsed = time - start
        s.track([], time)
        const finish = () => {
          const percentile = (arr: number[], q: number) =>
            Number(arr.sort((a, b) => a - b)[Math.floor(arr.length * q)].toFixed(2))
          const result = {
            source: 'Synthetic input, no camera or inference',
            userAgent: navigator.userAgent,
            calibrated,
            webgl,
            elapsed,
            draws,
            frames: frame,
            fps: (1000 * draws) / elapsed,
            frameMedianMs: percentile(intervals, 0.5),
            frameP95Ms: percentile(intervals, 0.95),
            trackingMedianMs: percentile(update, 0.5),
            trackingP95Ms: percentile(update, 0.95),
            voicePeak: peak,
            afterDecay: s.audio.voices.length,
            heapSamples: sizes,
          }
          renderer.close()
          s.audio.close()
          Object.assign(window, { result })
        }
        setTimeout(finish, 3100)
      }
      requestAnimationFrame(loop)
    }
  })
  await page.getByText('Synthetic benchmark').click()
  await page.waitForTimeout(3200)
  await page.screenshot({ path: 'docs/synthetic.png' })
  const result = (await (
    await page.waitForFunction('window.result', undefined, { timeout: 60000 })
  ).jsonValue()) as Record<string, number | string | boolean>
  writeFileSync('docs/benchmark.json', JSON.stringify(result, null, 2))
  console.log(result)
  expect(errors).toEqual([])
  expect(result.calibrated).toContain('Calibrated')
  expect(result.webgl).toBe(true)
  expect(result.voicePeak).toBeGreaterThan(0)
  expect(result.voicePeak).toBeLessThanOrEqual(24)
  expect(result.afterDecay).toBe(0)
})
