import { it, expect } from 'vitest'
import { synthetic } from './fixtures'
import { Gestures, wires } from '../src/gestures'
import { Tracker } from '../src/tracking'
import { hz, nameOf } from '../src/audio'
it('pinches once, ignores jitter, stretches and releases', () => {
  const t = new Tracker(),
    g = new Gestures()
  function run(time: number, gap: number) {
    const raw = [synthetic(), synthetic('Right', 0.78)]
    raw.forEach((h) => (h.points[4] = { ...h.points[8], x: h.points[8].x - gap }))
    return g.step(t.update(raw, time), [], time).map((e) => e.type)
  }
  run(0, 0.15)
  const second = run(40, 0.01)
  expect(second.filter((k) => k === 'pinch')).toHaveLength(2)
  expect(second).toContain('stretch')
  expect(run(80, 0.042)).not.toContain('release')
  expect(run(120, 0.13)).toContain('release')
})
it('detects simultaneous crossings, flicks, taps, swipes and suppresses bounce', () => {
  const t = new Tracker(),
    g = new Gestures()
  function run(x: number, y: number, time: number) {
    return g.step(t.update([synthetic('Left', x, y)], time), wires(), time)
  }
  expect(run(0.21, 0.64, 0)).toEqual([])
  const events = run(0.39, 0.74, 30)
  expect(events.filter((e) => e.type === 'cross').length).toBeGreaterThan(2)
  expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['flick', 'tap', 'right', 'open']))
  expect(run(0.21, 0.64, 60).filter((e) => e.type === 'cross')).toHaveLength(0)
})
it('maps MIDI semitones', () => {
  expect(hz(69)).toBe(440)
  expect(nameOf(60)).toBe('C4')
})
import { replay } from './replay'
import { midi } from '../src/record'
it('replays deterministically and clears state on dropout', () => {
  const result = replay(180)
  expect(result).toEqual(replay(180))
  expect(result.peak).toBe(42)
  expect(result.hands).toBe(0)
  expect(result.pinches).toBe(0)
  expect(result.events.pinch).toBe(2)
  expect(result.events.release).toBe(2)
})
it('rejects minute jitter and prevents a stale crossing on return', () => {
  const t = new Tracker(),
    g = new Gestures()
  for (let i = 0; i < 100; i++) {
    const x = 0.5 + 0.047 + (i % 2 ? 0.001 : -0.001)
    const hands = t.update(i === 60 ? [] : [synthetic('Left', i > 60 ? 0.3 : x)], 33 * i)
    expect(
      g
        .step(hands, wires(7), 33 * i)
        .filter((e) => ['flick', 'cross', 'pinch', 'release', 'tap'].includes(e.type)),
    ).toEqual([])
  }
})
it('detects fist transition and vertical swipe', () => {
  const t = new Tracker(),
    g = new Gestures()
  g.step(t.update([synthetic()], 0), [], 0)
  const h = synthetic('Left', 0.25, 0.42)
  for (const i of [8, 12, 16, 20]) h.points[i].y = 0.39
  const events = g.step(t.update([h], 30), [], 30)
  expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['fist', 'up']))
})
it('encodes variable-length MIDI deltas and percussion on channel ten', () => {
  const bytes = midi([
    { note: 36, drum: true, velocity: 1, ms: 0 },
    { note: 36, drum: true, velocity: 0, ms: 500 },
  ])
  expect([...bytes.slice(-13)]).toEqual([0, 153, 36, 127, 131, 116, 137, 36, 0, 0, 255, 47, 0])
})
it('runs one simulated hour at 30 Hz and returns to neutral', () => {
  const start = performance.now(),
    result = replay(108000)
  console.log(
    'Synthetic replay',
    JSON.stringify({ frames: 108000, elapsedMs: performance.now() - start, ...result }),
  )
  expect(result.hands).toBe(0)
  expect(result.pinches).toBe(0)
  expect(result.events.pinch).toBe(1200)
}, 30000)
