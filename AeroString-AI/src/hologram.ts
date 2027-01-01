import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
  Points,
  PointsMaterial,
} from 'three'
import type { Hand } from './tracking'
export class Hologram {
  renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  scene = new Scene()
  cam = new OrthographicCamera(0, 1, 1, 0, 0.01, 10)
  geometry = new BufferGeometry()
  dots = new BufferGeometry()
  lineMat = new LineBasicMaterial({ color: 0x72ffec, blending: AdditiveBlending, transparent: true })
  pointMat = new PointsMaterial({ color: 0xb5ffff, size: 5, blending: AdditiveBlending, transparent: true })
  constructor() {
    this.cam.position.z = 2
    this.geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(2 * 21 * 6), 3))
    this.dots.setAttribute('position', new Float32BufferAttribute(new Float32Array(2 * 21 * 3), 3))
    for (const o of [new LineSegments(this.geometry, this.lineMat), new Points(this.dots, this.pointMat)]) {
      o.frustumCulled = false
      this.scene.add(o)
    }
  }
  draw(hands: Hand[], w: number, h: number) {
    const renderer = this.renderer
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
    const lines = this.geometry.getAttribute('position'),
      dots = this.dots.getAttribute('position')
    let n = 0,
      d = 0
    for (const hand of hands) {
      for (const [i, p] of hand.points.entries()) {
        dots.setXYZ(d++, p.x, 1 - p.y, p.z)
        if (!i) continue
        const q = hand.points[i % 4 === 1 ? (i <= 5 ? 0 : i - 4) : i - 1]
        lines.setXYZ(n++, p.x, 1 - p.y, p.z)
        lines.setXYZ(n++, q.x, 1 - q.y, q.z)
      }
      for (const i of [0, 17]) {
        const p = hand.points[i]
        lines.setXYZ(n++, p.x, 1 - p.y, p.z)
      }
    }
    lines.needsUpdate = dots.needsUpdate = true
    this.geometry.setDrawRange(0, n)
    this.dots.setDrawRange(0, d)
    renderer.render(this.scene, this.cam)
    return renderer.domElement
  }
  close() {
    this.geometry.dispose()
    this.dots.dispose()
    this.pointMat.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.lineMat.dispose()
  }
}
