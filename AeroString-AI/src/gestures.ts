import { clamp, cross, distance, pinchRatio, tips, type Hand, type Point } from './tracking'
export type Wire = { x: number; top: number; bottom: number }
export function wires(n = 8, left = 0.117, right = 0.883, center = 0.47, height = 1): Wire[] {
  return Array.from({ length: n }, (_, i) => {
    const k = i / Math.max(n - 1, 1),
      half = (0.286 - 0.082 * k + 0.012 * Math.sin(k * 6)) * height
    return { x: left + k * (right - left), top: center - half, bottom: center + half }
  })
}
export type Gesture = {
  type:
    | 'pinch'
    | 'release'
    | 'tap'
    | 'flick'
    | 'cross'
    | 'open'
    | 'fist'
    | 'stretch'
    | 'left'
    | 'right'
    | 'up'
    | 'down'
  side: string
  finger: number
  p: Point
  speed: number
  strength: number
  time: number
  index?: number
}
export class Gestures {
  previous: Hand[] = []
  pinched = new Set<string>()
  private armed = new Set<string>()
  private cooldown = new Map<string, number>()
  private pose = new Map<string, string>()
  private stretching = false
  private lastFrameTime: number | null = null
  threshold = 0.29
  private thresholds = new Map<string,number>()
  thresholdFor(side:string){return this.thresholds.get(side)??this.threshold}
  setPinchThreshold(side:string,value:number){
    if(!Number.isFinite(value)) return false
    this.thresholds.set(side,clamp(value,.18,.42));return true
  }
  clearPinchThresholds(){this.thresholds.clear()}
  sensitivity = 1
  reset() {
    this.previous = []
    this.pinched.clear()
    this.armed.clear()
    this.cooldown.clear()
    this.pose.clear()
    this.stretching = false
    this.lastFrameTime = null
  }
  step(hands: Hand[], strings: Wire[], time: number) {
    const events: Gesture[] = []
    // Frame time may repeat or rewind when a camera stream is restarted.
    // Reset pending gestures and cooldowns, even after an empty frame.
    if (!Number.isFinite(time)) { this.reset(); return events }
    if (this.lastFrameTime !== null && time <= this.lastFrameTime) this.reset()
    this.lastFrameTime = time
    for (const old of this.previous)
      if (!hands.some((h) => h.side === old.side)) {
        this.pinched.delete(old.side)
        this.armed.delete(old.side)
        this.pose.delete(old.side)
      }
    for (const h of hands) {
      const { side, points: p, span } = h
      const old = this.previous.find(
        (a) => a.side === side && time > a.time && time - a.time < 180 && Math.abs((a.aspect??1)-(h.aspect??1))<0.02 && distance(a.points[0], p[0], h.aspect) < 0.35,
      )
      const emit = (type: Gesture['type'], i: number, ms: number, index?: number, override?: number) => {
        const key = side + type + i + '-' + index
        if (time < (this.cooldown.get(key) ?? 0)) return
        this.cooldown.set(key, time + ms)
        const v = h.velocity[i],
          speed = override ?? Math.hypot(v.x, v.y/(h.aspect??1), v.z)
        events.push({
          type,
          side,
          finger: i,
          p: p[i],
          speed,
          strength: clamp(0.23 + (speed / span) * 0.09, 0.18, 1),
          time,
          index,
        })
      }
      const aspect=h.aspect??1
      const gap = pinchRatio(h), threshold=this.thresholdFor(side)
      const pinchUsable=h.fingers[0].usable&&h.fingers[1].usable
      const previousUsable=!!old?.fingers[0].usable&&!!old?.fingers[1].usable
      // Never infer a pinch from a returning, already-closed hand.
      // An unreliable pair cancels held notes silently; re-open to re-arm.
      if(!old || !pinchUsable || !previousUsable){
        this.pinched.delete(side)
        this.armed.delete(side)
        if(pinchUsable && gap>threshold+.19) this.armed.add(side)
        if(!old) continue
      } else if(gap>threshold+.19) this.armed.add(side)
      if (pinchUsable && previousUsable && this.armed.has(side) && !this.pinched.has(side) && gap < threshold) {
        this.pinched.add(side)
        emit('pinch', 8, 130)
      } else if (pinchUsable && previousUsable && this.pinched.has(side) && gap > threshold + 0.19) {
        this.pinched.delete(side)
        emit('release', 8, 90)
      }
      const count = tips
        .slice(1)
        .filter((i) => distance(p[i], p[0],aspect) > distance(p[i - 2], p[0],aspect) * 1.13).length
      const pose = h.fingers.slice(1).every(f=>f.usable) ? count === 4 ? 'open' : count === 0 ? 'fist' : '' : ''
      if (pose && pose !== this.pose.get(side)) emit(pose, 0, 250)
      this.pose.set(side, pose)
      const palm = h.velocity[9],
        s = span / this.sensitivity
      if (Math.max(Math.abs(palm.x), Math.abs(palm.y/aspect)) > s * 4)
        emit(
          Math.abs(palm.x) > Math.abs(palm.y/aspect)
            ? palm.x > 0
              ? 'right'
              : 'left'
            : palm.y > 0
              ? 'down'
              : 'up',
          9,
          380,
        )
      for (const i of tips) {
        const k=tips.indexOf(i)
        if(!h.fingers[k].usable||!old.fingers[k].usable) continue
        if (pose === 'fist' || (this.pinched.has(side) && (i === 4 || i === 8))) continue
        const v = h.velocity[i],
          prev = old.velocity[i]
        if ((v.y/aspect > s * 2.5 && prev.y/aspect <= s * 2.5) || (v.z < -s * 2.8 && prev.z >= -s * 2.8))
          emit('tap', i, 175)
        if (Math.hypot(v.x, v.y/aspect) > s * 5 && Math.hypot(prev.x, prev.y/aspect) <= s * 5) emit('flick', i, 210)
        if (Math.abs(v.x) > s * 0.85)
          strings.forEach(({ x, top, bottom }, k) => {
            if (cross(old.points[i], p[i], x, top, bottom)) emit('cross', i, 125, k)
          })
      }
    }
    if (hands.length === 2 && this.pinched.size === 2) {
      const length = distance(hands[0].points[8], hands[1].points[8])
      const dt = (time - (this.previous[0]?.time ?? time)) / 1000
      const before =
        this.previous.length === 2
          ? distance(this.previous[0].points[8], this.previous[1].points[8])
          : length
      if (!this.stretching || Math.abs(length - before) > 0.003)
        events.push({
          type: 'stretch',
          side: 'Both',
          p: hands[0].points[8],
          finger: 8,
          speed: Math.abs(length - before) / Math.max(0.005, dt),
          strength: length,
          time,
        })
      this.stretching = true
    } else this.stretching = false
    this.previous = hands
    return events
  }
}
