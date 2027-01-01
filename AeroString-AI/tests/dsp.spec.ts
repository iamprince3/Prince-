import { test, expect } from '@playwright/test'
test('synthetic crossing schedules a worklet voice and generates bounded PCM', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    const { AudioEngine } = await import('/src/audio.ts' as string)
    const { Tracker } = await import('/src/tracking.ts' as string)
    const { Gestures, wires } = await import('/src/gestures.ts' as string)
    const { synthetic } = await import('/tests/fixtures.ts' as string)
    const audio = new AudioEngine(),
      t = new Tracker(),
      g = new Gestures()
    const button = document.createElement('button')
    button.textContent = 'Run DSP'
    button.onclick = async () => {
      const locked = audio.play('Air Harp', 60, 0.9)
      await audio.unlock()
      g.step(t.update([synthetic()], 0), wires(), 0)
      const notes = []
      for (const event of g.step(t.update([synthetic('Left', 0.42)], 30), wires(), 30)) {
        if (event.type === 'cross' && audio.play('Air Harp', 60 + event.index, event.strength))
          notes.push(60 + event.index)
      }
      const data = new Float32Array(2048)
      const peak = () => {
        audio.analyser.getFloatTimeDomainData(data)
        return Math.max(...data.map(Math.abs))
      }
      await new Promise((r) => setTimeout(r, 140))
      const onset = peak()
      audio.update({ volume: 100 })
      for (let i = 0; i < 40; i++) audio.play('Air Synth', 60, 1)
      await new Promise((r) => setTimeout(r, 100))
      const result = {
        locked,
        onset,
        notes,
        worklet: audio.worklet,
        voices: audio.voices.length,
        peak: peak(),
      }
      audio.close()
      Object.assign(window, { result })
    }
    document.body.prepend(button)
  })
  await page.getByText('Run DSP').click()
  const r = (await (await page.waitForFunction('window.result')).jsonValue()) as {
    locked: boolean
    worklet: boolean
    notes: number[]
    onset: number
    peak: number
    voices: number
  }
  console.log(r)
  expect(r.locked).toBe(false)
  expect(r.worklet).toBe(true)
  expect(r.notes.length).toBeGreaterThan(0)
  expect(r.onset).toBeGreaterThan(0.001)
  expect(r.peak).toBeLessThan(0.91)
  expect(r.voices).toBe(24)
})
test('suspended audio reports an error and can retry', async ({ page }) => {
  await page.addInitScript(() => {
    const resume = AudioContext.prototype.resume
    AudioContext.prototype.resume = async function () {
      await this.suspend()
      return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
    }
    Object.assign(window, { allow: () => (AudioContext.prototype.resume = resume) })
  })
  await page.goto('/')
  await page.getByTitle('Toggle audio').click()
  await expect(page.getByText(/Audio unavailable/)).toBeVisible()
  await page.evaluate('allow()')
  await page.getByTitle('Toggle audio').click()
  await expect(page.locator('.audio b')).toHaveText('Running')
})
test('synthetic single-hand control produces PCM in each mode and clears held notes on loss', async ({
  page,
}) => {
  await page.goto('/')
  const result = await page.evaluate(async () => {
    const { Studio } = await import('/src/studio.ts' as string)
    const { modes } = await import('/src/audio.ts' as string)
    const { synthetic } = await import('/tests/fixtures.ts' as string)
    const s = new Studio()
    if (!(await s.audio.unlock())) throw Error(s.audio.error)
    const data = new Float32Array(2048),
      results = []
    s.audio.update({ delay: 0, reverb: 0 })
    for (const m of modes) {
      s.setMode(m)
      const a = synthetic('Left', 0.34, 0.68),
        b = synthetic('Left', 0.34, 0.68)
      b.points[4] = { ...b.points[8] }
      const t = performance.now()
      s.track([a], t)
      await new Promise((r) => setTimeout(r, 45))
      s.track([b], performance.now())
      const count = s.audio.voices.filter(
        (v: { end: number }) => v.end > s.audio.ctx.currentTime + 0.1,
      ).length
      await new Promise((r) => setTimeout(r, 95))
      s.audio.analyser.getFloatTimeDomainData(data)
      s.track([], performance.now())
      results.push({
        mode: m,
        count,
        peak: Math.max(...data.map(Math.abs)),
        held: s.audio.voices.some((v: { held: boolean }) => v.held),
      })
    }
    s.audio.close()
    return results
  })
  console.log(result)
  for (const row of result) {
    expect(row.count).toBeGreaterThan(0)
    expect(row.peak).toBeGreaterThan(0.0001)
    expect(row.held).toBe(false)
  }
})
