import { it, expect } from 'vitest'
import { Tracker, cross } from '../src/tracking'
import { synthetic } from './fixtures'
it('tracks 42 normalized joints, rejects low score and resets after loss', () => {
  const t = new Tracker(),
    h = synthetic()
  expect(t.update([h, synthetic('Right', 0.7)], 0).flatMap((h) => h.points)).toHaveLength(42)
  expect(t.update([{ ...h, score: 0.2 }], 20)).toHaveLength(0)
  expect(t.update([synthetic('Left', 0.45)], 40)[0].velocity[8].x).toBe(0)
})
it('smooths jitter, measures acceleration and crosses a finite string', () => {
  const t = new Tracker(),
    a = t.update([synthetic()], 0)[0],
    b = t.update([synthetic('Left', 0.26)], 30)[0]
  expect(b.points[8].x).toBeLessThan(0.26 - 0.047)
  expect(b.acceleration[8].x).toBeGreaterThan(0)
  expect(cross(a.points[8], b.points[8], 0.205, 0.1, 0.9)).toBe(true)
  expect(cross(a.points[8], b.points[8], 0.205, 0.5, 0.9)).toBe(false)
})
