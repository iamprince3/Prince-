import type { RawHand } from './tracking'
export class Camera {
  video = document.createElement('video')
  private worker?: Worker
  private stream?: MediaStream
  private serial = 0
  private raf = 0
  private timeout = 0
  status = 'Off'
  resolution = 960
  inferenceWidth = 960
  aspect = 0
  crop() {
    const { videoWidth: w, videoHeight: h } = this.video
    const aspect = this.aspect || w / h
    const width = Math.round(Math.min(w, h * aspect)),
      height = Math.round(Math.min(h, w / aspect))
    return [Math.floor((w - width) / 2), Math.floor((h - height) / 2), width, height] as const
  }
  fps = 30
  error = ''
  cost = 0
  delay = 0
  constructor(public receive: (r: RawHand[], t: number) => void) {}
  stop() {
    this.serial++
    clearTimeout(this.timeout)
    cancelAnimationFrame(this.raf)
    this.worker?.terminate()
    this.worker = undefined
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = undefined
    this.video.srcObject = null
    this.status = 'Off'
    this.cost = this.delay = 0
    this.receive([], performance.now())
  }
  async start() {
    this.stop()
    this.status = 'Starting'
    this.error = ''
    const id = this.serial
    const fail = (msg: string) => {
      if (id === this.serial) {
        this.stop()
        this.error = msg
      }
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        return fail('Camera unavailable. Open via HTTPS or localhost.')
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: this.resolution },
          height: { ideal: (this.resolution * 9) / 16 },
          facingMode: 'user',
        },
        audio: false,
      })
      if (id !== this.serial) return stream.getTracks().forEach((t) => t.stop())
      this.stream = stream
      const track = stream.getVideoTracks()[0]
      track.onended = () => fail('Camera disconnected. Reconnect and try again.')
      const v = this.video
      v.playsInline = v.muted = true
      v.srcObject = stream
      await v.play()
      if (id !== this.serial) return
      const worker = (this.worker = new Worker(new URL('./vision.worker.ts', import.meta.url), {
        type: 'module',
      }))
      let busy = false,
        last = -Infinity,
        previous = -1
      const loop = async (t: number) => {
        if (id !== this.serial) return
        this.raf = requestAnimationFrame(loop)
        if (busy || t - last < 1000 / this.fps - 2 || v.readyState < 2 || previous === v.currentTime) return
        busy = true
        last = t
        previous = v.currentTime
        try {
          const crop = this.crop()
          const scale = Math.min(1, this.inferenceWidth / Math.max(crop[2], crop[3]))
          const frame = await createImageBitmap(v, ...crop, {
            resizeWidth: Math.round(crop[2] * scale),
            resizeHeight: Math.round(crop[3] * scale),
            resizeQuality: 'medium',
          })
          if (id !== this.serial) return frame.close()
          worker.postMessage({ frame, time: t }, [frame])
        } catch {
          fail('Camera frame interrupted. Restart the camera.')
        }
      }
      worker.onerror = () => fail('Tracking worker failed. Check the local assets and retry.')
      worker.onmessage = ({ data }) => {
        if (id !== this.serial) return
        if (data.error) return fail('Hand tracking failed. ' + data.error)
        if (data.ready) {
          clearTimeout(this.timeout)
          this.status = 'Live'
          this.raf = requestAnimationFrame(loop)
          return
        }
        busy = false
        this.cost = data.cost
        this.delay = performance.now() - data.time
        // Drop frames from an old crop after a resize; otherwise fingers jump.
        const current=this.crop()
        if(data.raw.some((h:RawHand)=>Math.abs((h.aspect??1)-current[2]/current[3])>0.02)) {this.receive([],data.time);return}
        this.receive(data.raw, data.time)
      }
      worker.postMessage({ base: new URL('./', document.baseURI).href })
      this.timeout = window.setTimeout(() => fail('Tracking startup timed out. Retry the camera.'), 30000)
    } catch (e) {
      const name = (e as Error).name
      fail(
        name === 'NotAllowedError'
          ? 'Camera access denied. Allow camera access in your browser and retry.'
          : name === 'NotFoundError'
            ? 'No camera found. Connect a camera and retry.'
            : 'Camera unavailable. Close other camera apps and retry.',
      )
    }
  }
}
