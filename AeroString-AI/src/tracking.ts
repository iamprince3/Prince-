export type Point = { x: number; y: number; z: number }
export type RawHand = { side: string; score: number; points: Point[]; aspect?: number }
export type FingerQuality = { usable: boolean; reason: "ready" | "outside frame" | "geometry" | "calibrated geometry" }
export type Hand = RawHand & { velocity: Point[]; acceleration: Point[]; span: number; time: number; fingers: FingerQuality[] }
export const tips = [4, 8, 12, 16, 20]
export const bones = [
  0, 1, 2, 3, 4, 0, 5, 6, 7, 8, 5, 9, 10, 11, 12, 9, 13, 14, 15, 16, 13, 17, 18, 19, 20, 17, 0,
]
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi))
export const distance = (a: Point, b: Point, aspect = 1) => Math.hypot(a.x - b.x, (a.y - b.y) / aspect)
export function distalRatios(points: Point[], aspect: number) {
  const span = Math.max(.045, distance(points[0], points[9], aspect))
  return tips.map(i => Math.hypot(points[i].x-points[i-1].x,(points[i].y-points[i-1].y)/aspect,points[i].z-points[i-1].z)/span)
}
// Geometry-based safeguard, NOT model visibility/confidence. Perspective and
// occlusion can still produce plausible landmarks, so do not promise accuracy.
export function fingerQuality(points: Point[], aspect: number, references?: readonly number[]): FingerQuality[] {
  return distalRatios(points,aspect).map((r,k) => {
    const i=tips[k]
    const outside = [points[i],points[i-1]].some(p=>p.x<-.025 || p.x>1.025 || p.y<-.025 || p.y>1.025)
    const ref=references?.[k]
    const reason = outside ? 'outside frame' : r<.018 || r>2 ? 'geometry'
      : ref && (r < ref*.12 || r > ref*3.4) ? 'calibrated geometry' : 'ready'
    return {usable:reason==='ready', reason}
  })
}
export const pinchRatio = (h: Hand) => distance(h.points[4], h.points[8], h.aspect ?? 1) / h.span
const delta = (p: Point, q: Point, s: number) => ({
  x: (p.x - q.x) * s,
  y: (p.y - q.y) * s,
  z: (p.z - q.z) * s,
})
function mix(p: Point, q: Point, s: number) {
  return { x: p.x + (q.x - p.x) * s, y: p.y + (q.y - p.y) * s, z: p.z + (q.z - p.z) * s }
}
export class Tracker {
  hands: Hand[] = []
  minimum = 0.6
  private references = new Map<string, number[]>()
  setFingerReferences(side:string, values:readonly number[]) {
    if(values.length!==5 || values.some(v=>!Number.isFinite(v)||v<.018||v>2)) return false
    this.references.set(side,[...values]);return true
  }
  clearFingerReferences(){this.references.clear()}
  isFingerCalibrated(side:string){return this.references.has(side)}
  reset() {
    this.hands = []
  }
  update(raw: RawHand[], time: number) {
    const next: Hand[] = []
    for (const h of [...raw].sort((a,b)=>b.score-a.score)) {
      if (!Number.isFinite(time) || !Number.isFinite(h.score) || h.score < this.minimum || h.points.length !== 21 || h.points.some(p=>![p.x,p.y,p.z].every(Number.isFinite)) || next.some((v) => v.side === h.side)) continue
      const aspect = clamp(Number.isFinite(h.aspect) ? h.aspect! : 1, 0.35, 4)
      const old = this.hands.find(
        (v) => v.side === h.side && time > v.time && time - v.time < 180 && Math.abs((v.aspect??1)-aspect)<0.02 && distance(h.points[0], v.points[0],aspect) < 0.35,
      )
      const dt = Math.max(0.005, (time - (old?.time ?? time)) / 1000)
      const fingers=fingerQuality(h.points,aspect,this.references.get(h.side))
      const resetTip=(i:number)=>tips.includes(i)&&(!fingers[tips.indexOf(i)].usable || !old?.fingers[tips.indexOf(i)].usable)
      const points = h.points.map((p, i) =>
        old && !resetTip(i)
          ? mix(
              old.points[i],
              p,
              clamp(1 - Math.exp(-dt * (24 + distance(p, old.points[i], aspect) * 320)), 0.25, 0.96),
            )
          : p,
      )
      const velocity = points.map((p, i) => delta(p, !resetTip(i) ? old?.points[i] ?? p : p, 1 / dt))
      const acceleration = velocity.map((v, i) => delta(v, !resetTip(i) ? old?.velocity[i] ?? v : v, 1 / dt))
      const span = clamp(distance(points[0], points[9], aspect), 0.045, 0.6)
      next.push({
        ...h,
        aspect,
        points,
        velocity,
        acceleration,
        time,
        fingers,
        span: old ? old.span * 0.85 + span * 0.15 : span,
      })
    }
    return (this.hands = next)
  }
}
export function cross(a: Point, b: Point, x: number, top: number, bottom: number) {
  if (a.x < x === b.x < x) return false
  const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
  return y >= top && y <= bottom
}
