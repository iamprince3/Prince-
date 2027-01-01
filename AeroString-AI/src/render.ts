import { clamp, tips } from './tracking'
import { Studio } from './studio'
import type { Hologram } from './hologram'
type C = CanvasRenderingContext2D
const colors = ['#47ffd2', '#38f7e5', '#28e5ff', '#38bbff', '#718bff', '#a279ff', '#cb78ff', '#f083ff']
function color(i: number, n = 8) {
  return colors[Math.round((i * 7) / (n - 1))]
}
function glow(c: C, x: number, y: number, r: number, rgb: string, strength: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, rgb)
  g.addColorStop(1, rgb + '00')
  c.save()
  c.globalAlpha *= strength
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.restore()
}
function dot(c: C, x: number, y: number, r: number, fill: string) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
}
function box(c: C, x: number, y: number, w: number, h: number, r: number, fill: string, stroke: string) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = stroke
  c.stroke()
}
function sky(c: C, w: number, h: number) {
  let seed = 78
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  c.fillStyle = '#050b18'
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  glow(c, w * 0.02, h * 0.43, w * 0.6, '#036779', 0.34)
  glow(c, w * 0.97, h * 0.55, w * 0.62, '#59239c', 0.29)
  glow(c, w * 0.45, h * 0.6, w * 0.5, '#0a3f96', 0.21)
  for (let j = 0; j < 2; j++) {
    const g = c.createLinearGradient(0, 0, w, 0)
    ;['#16ffca', '#09dfff', '#3277ff', '#8e4dff', '#eb62ff'].forEach((v, k) => g.addColorStop(k / 4, v))
    c.strokeStyle = g
    const wave = (u: number, v: number) =>
      j === 0
        ? 0.54 +
          0.107 * Math.sin(u * 6.6 - 1.45 + v * 0.8) +
          0.038 * Math.sin(u * 13 + v * 2) +
          v * 0.17 * Math.cos(u * 4.5 + 0.3)
        : 0.5 +
          0.125 * Math.cos(u * 7.4 + 0.2 + v * 0.6) +
          0.043 * Math.sin(u * 14 - v * 0.9) +
          0.17 * v * Math.cos(u * 6 - 1.7)
    for (let k = 0; k < 96; k++) {
      const v = k / 95 - 0.5
      c.lineWidth = 0.62
      c.globalAlpha = 0.036 + 0.08 * (1 - Math.abs(v * 2))
      c.beginPath()
      for (let x = -1; x < w + 4; x += 3) c.lineTo(x, h * wave(x / w, v))
      c.stroke()
    }
    for (let i = 0; i < w * 3; i++) {
      const u = rand(),
        v = rand() - 0.5
      c.globalAlpha = rand() ** 2 * 0.65
      dot(
        c,
        u * w,
        h * (wave(u, v) + (rand() - 0.5) * 0.12 * rand()),
        rand() * 0.91,
        color(Math.round(u * 7)),
      )
    }
    c.globalAlpha = 1
    for (let i = 0; i < 24; i++)
      glow(c, (w * i) / 23, h * wave(i / 23, 0), w * 0.11, color(Math.round((i / 23) * 7)), 0.025)
  }
  for (let i = 0; i < w * 1.35; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = rand() ** 5 * 1.22 + 0.24,
      col = color(Math.round((x / w) * 7))
    c.globalAlpha = rand() * 0.72 + 0.07
    if (r > 1.27) glow(c, x, y, r * 4, col, 0.35)
    dot(c, x, y, r, col)
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  const fade = c.createLinearGradient(0, 0, 0, h)
  fade.addColorStop(0, '#040916ad')
  fade.addColorStop(0.32, '#05091500')
  fade.addColorStop(0.64, '#06091500')
  fade.addColorStop(1, '#070c19f5')
  c.fillStyle = fade
  c.fillRect(0, 0, w, h)
}
export class Stage {
  private backdrop = document.createElement('canvas')
  private ctx: C
  private holo?: Hologram
  private loading = false
  private stopped = false
  private raf = 0
  private then = performance.now()
  private frames = 0
  private low = 0
  private waveSamples = new Float32Array(2048)
  private particles = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random()])
  constructor(
    public canvas: HTMLCanvasElement,
    public s: Studio,
  ) {
    this.ctx = canvas.getContext('2d')!
    this.raf = requestAnimationFrame(this.frame)
  }
  close() {
    cancelAnimationFrame(this.raf)
    this.stopped = true
    this.holo?.close()
  }
  private frame = (t: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const { s, ctx: c, canvas } = this
    this.frames++
    if (t - this.then > 800) {
      s.fps = Math.round((this.frames * 1000) / (t - this.then))
      this.frames = 0
      this.then = t
      if (s.fps < 32) this.low = Math.min(3, this.low + 1)
      else if (s.fps > 51) this.low = Math.max(0, this.low - 1)
    }
    const small = s.quality === 'Low' || (s.quality === 'Auto' && this.low >= 2)
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(small ? 1 : 1.75, devicePixelRatio)
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = this.backdrop.width = width
      canvas.height = this.backdrop.height = height
      const b = this.backdrop.getContext('2d')!
      b.scale(ratio, ratio)
      sky(b, w, h)
    }
    s.cam.aspect = w / h
    s.tick(t)
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    const live = s.cam.status === 'Live' && s.cam.video.readyState >= 2
    if (!live || !s.transparent) c.drawImage(this.backdrop, 0, 0, w, h)
    if (live) {
      c.save()
      c.globalAlpha = s.transparent ? 1 : 0.58
      c.translate(w, 0)
      c.scale(-1, 1)
      c.drawImage(s.cam.video, ...s.cam.crop(), 0, 0, w, h)
      c.restore()
    }
    c.save()
    c.globalAlpha = clamp((t - s.started) / 230, 0.04, 1)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (!small && !s.reduced)
      for (const [u, v, r] of this.particles) {
        const x = u * w,
          y = ((v + 1 - ((t * 0.00002 * (0.6 + r)) % 1)) % 1) * h
        const rgb = color(Math.round(u * 7))
        glow(c, x, y, 6, rgb, 0.42)
        dot(c, x, y, r + 0.4, rgb)
      }
    if (s.index < 2) this.strings(c, w, h, t, small)
    else this.other(c, w, h, t)
    if (s.skeleton && s.tracker.hands.length) {
      if (!this.loading) {
        this.loading = true
        import('./hologram')
          .then(({ Hologram }) => {
            if (!this.stopped) this.holo = new Hologram()
          })
          .catch(() => {})
      }
      if (this.holo) {
        const scale = small ? 0.5 : 1
        c.drawImage(
          this.holo.draw(s.tracker.hands, Math.round(width * scale), Math.round(height * scale)),
          0,
          0,
          w,
          h,
        )
      }
      for (const hand of s.tracker.hands) {
        const p = hand.points,
          col = hand.side === 'Left' ? colors[0] : colors[6]
        c.strokeStyle = col + 'cc'
        c.lineWidth = this.holo ? 1 : 2
        c.beginPath()
        for (let i = 1; i <= 20; i++) {
          const q = p[i % 4 === 1 ? (i <= 5 ? 0 : i - 4) : i - 1]
          c.moveTo(q.x * w, q.y * h)
          c.lineTo(p[i].x * w, p[i].y * h)
        }
        c.moveTo(p[0].x * w, p[0].y * h)
        c.lineTo(p[17].x * w, p[17].y * h)
        c.stroke()
        p.forEach((q, i) => {
          const x = q.x * w,
            y = q.y * h
          dot(c, x, y, clamp(2 - q.z * 12, 2, 6), col)
          if (tips.includes(i)) {
            glow(c, x, y, 18, col, 0.65)
            dot(c, x, y, 3, 'white')
            c.beginPath()
            c.arc(x, y, 8 + Math.sin(t / 160) * 1.5, 0, Math.PI * 2)
            c.stroke()
          }
        })
        c.font = '600 12px Inter Variable'
        c.fillStyle = 'white'
        c.fillText(hand.side, p[0].x * w, p[0].y * h + 16)
      }
    }
    // Indicators derive only from actual tracked fingertips or active pointer input.
    // Flat canvas feedback, no additional scene objects or shaders.
    for(const p of s.activePointers) this.cursor(c,p.x*w,p.y*h,'#93ffe1',true,small)
    for(const hand of s.tracker.hands){
      const p=hand.points[8],pinched=s.gestures.pinched.has(hand.side)
      this.cursor(c,p.x*w,p.y*h,hand.side==='Left'?'#47ffd2':'#f083ff',pinched,small)
    }
    const last=s.pulses.at(-1)
    if(last&&t-last.time<550){
      const strength=clamp(last.velocity)
      const bw=Math.min(170,w*.34),x=w*.5-bw*.5,y=h*.115
      box(c,x,y,bw,23,5,'#07121bd9','#6ea9d75c')
      c.fillStyle='#40c9ae';c.fillRect(x+4,y+19,(bw-8)*strength,2)
      c.font='600 11px Inter Variable';c.fillStyle='white'
      c.fillText(last.label+' · '+Math.round(strength*127)+' velocity',w*.5,y+10)
    }
    for (const pulse of s.pulses) {
      const k = (t - pulse.time) / 850
      if (k < 0 || k > 1) continue
      const col = color(pulse.index, s.index < 2 ? s.range.length : s.index === 2 ? 10 : 4)
      const x = (s.index < 2 ? s.range[pulse.index].x : pulse.p.x) * w,
        y = pulse.p.y * h
      c.save()
      c.globalAlpha = 1 - k
      glow(c, x, y, 70, col, 0.56)
      if (!s.reduced) {
        c.beginPath()
        c.arc(x, y, 5 + k * 60, 0, Math.PI * 2)
        c.strokeStyle = col + '77'
        c.stroke()
        for (let j = 0; j < (small ? 5 : 15); j++) {
          const r = k * (38 + ((j * 31) % 70))
          dot(c, x + r * Math.cos(j * 5), y + r * Math.sin(j * 5) - 25 * k, 1.6, col)
        }
      }
      c.fillStyle = 'white'
      c.font = 'bold 16px Space Grotesk Variable'
      c.fillText(pulse.label, x, y - 18 - 52 * k)
      c.restore()
    }
    c.restore()
  }
  private cursor(c:C,x:number,y:number,col:string,active:boolean,small:boolean){
    c.save();c.strokeStyle=col;c.lineWidth=active?2.5:1.5
    const radius=active?13:9
    c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.stroke()
    c.beginPath();c.moveTo(x-radius-5,y);c.lineTo(x-radius+2,y);c.moveTo(x+radius-2,y);c.lineTo(x+radius+5,y)
    c.moveTo(x,y-radius-5);c.lineTo(x,y-radius+2);c.moveTo(x,y+radius-2);c.lineTo(x,y+radius+5);c.stroke()
    if(active&&!small)dot(c,x,y,3,col)
    c.restore()
  }
  private strings(c: C, w: number, h: number, t: number, small: boolean) {
    const s = this.s,
      n = s.range.length
    if (s.index === 1) {
      const width = (w * 0.88) / 6
      for (let i = 0; i < 6; i++) {
        const x = w * 0.06 + i * width
        box(c, x, h * 0.162, width - 3, 29, 5, i === s.fret ? '#48efd0' : '#121e35', '#68ecd25a')
        c.fillStyle = i === s.fret ? '#050916' : 'white'
        c.font = '600 12px Inter Variable'
        c.fillText(i === 0 ? 'Open' : '+' + i, x + width / 2, h * 0.162 + 15)
      }
    }
    s.range.forEach(({ x: u, top, bottom }, i) => {
      const col = color(i, n),
        x = u * w,
        y = top * h,
        b = bottom * h
      const recent = s.pulses.some((p) => p.index === i && t - p.time < 2200)
      const draw = (time: number) => {
        c.beginPath()
        if (!recent) {
          c.moveTo(x, y)
          c.lineTo(x, b)
        } else
          for (let j = 0; j <= 44; j++)
            c.lineTo(x + s.displacement(i, time, j / 44) * w, y + ((b - y) * j) / 44)
      }
      c.save()
      c.globalCompositeOperation = 'lighter'
      if (recent && !small && !s.reduced)
        for (let j = 1; j <= 4; j++) {
          draw(t - j * 9)
          c.strokeStyle = col + '35'
          c.lineWidth = 1
          c.stroke()
        }
      draw(t)
      c.lineCap = 'round'
      for (const [size, a] of [
        [29, 0.017],
        [18, 0.032],
        [10, 0.07],
        [6, 0.15],
        [3, 0.4],
        [1.6, 0.83],
      ]) {
        c.lineWidth = size
        c.globalAlpha = a
        c.strokeStyle = col
        c.stroke()
      }
      c.globalAlpha = 1
      c.strokeStyle = '#ffffffbb'
      c.lineWidth = 0.82
      c.stroke()
      c.restore()
      for (const v of [y, b]) {
        glow(c, x, v, 25, col, 0.42)
        glow(c, x, v, 12, col, 0.75)
        c.beginPath()
        c.arc(x, v, 7, 0, Math.PI * 2)
        c.strokeStyle = col + 'aa'
        c.lineWidth = 1
        c.stroke()
        dot(c, x, v, 4, col)
        dot(c, x, v, 2.6, 'white')
      }
      const r = Math.min((w * 0.4) / n, 19)
      c.font = '600 ' + (w < 520 ? 11 : 14) + 'px Space Grotesk Variable'
      c.fillStyle = col
      const labelY = b + (h < 400 ? 21 : 29)
      if (r > 14) box(c, x - r, labelY - 12, r * 2, 24, 7, col + '10', col + '38')
      c.fillStyle = col
      c.fillText(s.label(i), x, labelY + 1)
    })
  }
  private other(c: C, w: number, h: number, t: number) {
    const s = this.s
    if (s.index < 4) {
      const n = s.index === 2 ? 10 : 4,
        step = (w * 0.88) / n
      for (let i = 0; i < n; i++) {
        const x = w * 0.06 + (i + 0.5) * step,
          y = h * 0.48,
          col = color(i, n),
          recent = s.pulses.findLast(p=>p.index===i),
          energy=recent?clamp(1-(t-recent.time)/240)*recent.velocity:0,
          active = energy>0
        if (n === 10) {
          const dip=active?energy*6:0
          box(c, x - step * 0.46, h * 0.24+dip, step * 0.92, h * 0.48-dip, 8, col + (active ? 'cc' : '2b'), col)
          if (s.label(i).includes('♯'))
            box(c, x - step * 0.38, h * 0.24, step * 0.76, h * 0.24, 5, '#081528', col)
        } else {
          const radius = Math.min(step * 0.44, h * 0.2)*(1-energy*.045)
          glow(c, x, y, radius * 1.3, col, 0.35)
          dot(c, x, y, radius, col + (active ? 'bb' : '20'))
          c.strokeStyle = col
          c.lineWidth = 2
          c.stroke()
          c.beginPath()
          c.arc(x, y, radius * 0.86, 0, Math.PI * 2)
          c.strokeStyle = active ? '#ffffff' : col + '65'
          c.stroke()
        }
        c.fillStyle = 'white'
        c.font = '600 ' + (w < 520 ? 11 : 16) + 'px Space Grotesk Variable'
        c.fillText(s.label(i), x, n === 10 ? h * 0.65 : y)
      }
    } else {
      const g = c.createLinearGradient(0, 0, w, 0)
      g.addColorStop(0, colors[0])
      g.addColorStop(1, colors[7])
      box(c, w * 0.07, h * 0.2, w * 0.86, h * 0.55, 18, '#020c1c78', '#91cfff66')
      for (let i = 1; i < 12; i++) {
        c.strokeStyle = '#a7dbff22'
        c.beginPath()
        c.moveTo(w * (0.07 + (0.86 * i) / 12), h * 0.2)
        c.lineTo(w * (0.07 + (0.86 * i) / 12), h * 0.75)
        c.stroke()
      }
      const a = s.audio.analyser
      const data = this.waveSamples
      data.fill(0)
      a?.getFloatTimeDomainData(data)
      c.strokeStyle = g
      c.lineWidth = 2
      c.beginPath()
      for (let i = 0; i < 1024; i++)
        c.lineTo(w * (0.07 + (0.86 * i) / 1024), h * (0.475 + clamp(data[i], -0.26, 0.26)))
      c.stroke()
      c.fillStyle = 'white'
      c.font = '600 13px Inter Variable'
      c.fillText(
        s.index === 4 ? '←  Pitch  →       ↑  Brightness' : '←  Filter  →       ↑  Volume',
        w / 2,
        h * 0.81,
      )
    }
  }
}
