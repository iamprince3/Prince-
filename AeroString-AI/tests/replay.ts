// Explicitly synthetic. Feed a virtual 30 Hz clock to the production algorithms.
import { synthetic } from './fixtures'
import { Tracker } from '../src/tracking'
import { Gestures, wires } from '../src/gestures'
export function fixture(frame: number) {
  const k = frame % 180
  if (k >= 170) return []
  return ['Left', 'Right'].map((side, i) => {
    const x = 0.31 + 0.38 * i + Math.sin(frame * 0.12 + i) * 0.105
    const hand = synthetic(side, x, 0.64 + 0.042 * Math.cos(frame * 0.18))
    if (k >= 50 && k < 72) hand.points[4] = { ...hand.points[8], x: hand.points[8].x - 0.008 }
    if (k === 98) hand.score = 0.22
    return hand
  })
}
export function replay(frames: number) {
  const t = new Tracker(),
    g = new Gestures(),
    grid = wires()
  const events: Record<string, number> = {}
  let peak = 0
  for (let i = 0; i < frames; i++) {
    const time = (i * 1000) / 30
    const hands = t.update(fixture(i), time)
    peak = Math.max(peak, hands.length * 21)
    for (const e of g.step(hands, grid, time)) events[e.type] = (events[e.type] ?? 0) + 1
  }
  return { events, peak, hands: t.hands.length, pinches: g.pinched.size }
}
