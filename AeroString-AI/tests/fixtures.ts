// Synthetic points in mirrored display coordinates, never sourced from a camera.
import type { RawHand } from '../src/tracking'
export function synthetic(side = 'Left', x = 0.25, y = 0.6): RawHand {
  const points = Array.from({ length: 21 }, (_, i) => {
    const finger = Math.floor((i - 1) / 4),
      joint = (i - 1) % 4
    return i
      ? { x: x + (finger - 2) * 0.047, y: y - 0.13 - joint * 0.045, z: -0.01 * joint }
      : { x, y, z: 0 }
  })
  points[4] = { x: x - 0.16, y: y - 0.13, z: 0 }
  return { points, side, score: 0.98 }
}
