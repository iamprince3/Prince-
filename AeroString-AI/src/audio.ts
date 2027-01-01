import { clamp } from './tracking'
export const modes = ['Air Harp', 'Air Guitar', 'Air Piano', 'Air Drums', 'Air Synth', 'DJ Mode'] as const
export type Mode = (typeof modes)[number]
export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
export const keys = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const nameOf = (m: number) => keys[Math.round(m) % 12] + (Math.floor(Math.round(m) / 12) - 1)
export const scales = {
  Major: [0, 2, 4, 5, 7, 9, 11],
  Minor: [0, 2, 3, 5, 7, 8, 10],
  Pentatonic: [0, 2, 4, 7, 9],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
}
export const defaults = {
  volume: 55,
  reverb: 32,
  delay: 16,
  lowpass: 12000,
  highpass: 30,
  attack: 0.018,
  decay: 0.27,
  sustain: 0.48,
  release: 0.54,
  wave: 'sawtooth' as OscillatorType,
  bend: 0,
  pan: 0,
}
export type Patch = typeof defaults
type Voice = {
  base: number
  id: string
  note: number
  end: number
  gain: GainNode
  pan: StereoPannerNode
  sources: AudioScheduledSourceNode[]
  tune: Array<[AudioParam, number]>
  string?: AudioWorkletNode
  timer: number
  held: boolean
}
export class AudioEngine {
  ctx?: AudioContext
  patch = { ...defaults }
  private input!: GainNode
  private master!: GainNode
  private low!: BiquadFilterNode
  private high!: BiquadFilterNode
  private wet!: GainNode
  private echo!: GainNode
  analyser!: AnalyserNode
  output!: MediaStreamAudioDestinationNode
  voices: Voice[] = []
  private noise!: AudioBuffer
  private ready?: Promise<void>
  private clickVoices=new Set<{osc:OscillatorNode;gain:GainNode}>()
  worklet = false
  error = ''
  get status() {
    return this.ctx?.state ?? 'off'
  }
  async unlock() {
    try {
      this.error = ''
      if (!this.ctx) {
        const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' }))
        this.input = c.createGain()
        this.low = c.createBiquadFilter()
        this.high = c.createBiquadFilter()
        this.high.type = 'highpass'
        this.master = c.createGain()
        this.wet = c.createGain()
        this.echo = c.createGain()
        const convolution = c.createConvolver(),
          ir = c.createBuffer(2, c.sampleRate * 1.65, c.sampleRate)
        for (let i = 0; i < 2; i++) {
          const d = ir.getChannelData(i)
          for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / d.length) ** 3
        }
        convolution.buffer = ir
        const delay = c.createDelay(),
          feedback = c.createGain()
        delay.delayTime.value = 0.265
        feedback.gain.value = 0.31
        this.input.connect(this.high).connect(this.low).connect(this.master)
        this.low.connect(convolution).connect(this.wet).connect(this.master)
        this.low.connect(delay).connect(this.echo).connect(this.master)
        delay.connect(feedback).connect(delay)
        const limiter = c.createWaveShaper(),
          curve = new Float32Array(4097)
        for (let i = 0; i < curve.length; i++) curve[i] = 0.9 * Math.tanh((i / 2048 - 1) * 1.12)
        limiter.curve = curve
        this.analyser = c.createAnalyser()
        this.analyser.fftSize = 2048
        this.output = c.createMediaStreamDestination()
        this.master.connect(limiter).connect(this.analyser).connect(c.destination)
        this.analyser.connect(this.output)
        this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
        const d = this.noise.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
        this.update()
        this.ready = c.audioWorklet
          ?.addModule(new URL('./string.js', document.baseURI).href)
          .then(() => {
            this.worklet = true
          })
          .catch(() => {
            this.worklet = false
          })
      }
      let timer = 0
      try {
        const resume = this.ctx.resume()
        await Promise.race([
          Promise.all([resume, this.ready]),
          new Promise((_, reject) => {
            timer = window.setTimeout(() => reject(Error('Audio startup timed out')), 3500)
          }),
        ])
      } finally {
        clearTimeout(timer)
      }
      if (this.ctx.state !== 'running') throw Error()
      return true
    } catch {
      this.error = 'Audio unavailable. Check the output device, then tap the speaker to retry.'
      return false
    }
  }
  update(change: Partial<Patch> = {}) {
    Object.assign(this.patch, change)
    if (!this.ctx) return
    const p = this.patch,
      t = this.ctx.currentTime
    for (const [a, x] of [
      [this.master.gain, p.volume / 100],
      [this.low.frequency, p.lowpass],
      [this.high.frequency, p.highpass],
      [this.echo.gain, p.delay / 130],
      [this.wet.gain, p.reverb / 85],
    ] as const)
      a.setTargetAtTime(x, t, 0.012)
    if (change.bend !== undefined) for (const v of this.voices) this.tune(v, v.note)
  }
  tune(v: Voice, m: number) {
    v.note = m
    for (const [param, ratio] of v.tune)
      param.setTargetAtTime(hz(m + this.patch.bend) * ratio, this.ctx!.currentTime, 0.014)
  }
  private dispose(v: Voice) {
    clearTimeout(v.timer)
    v.sources.forEach((s) => {
      try {
        s.stop()
      } catch {}
      s.disconnect()
    })
    v.string?.port.postMessage('stop')
    v.string?.disconnect()
    v.gain.disconnect()
    v.pan.disconnect()
    this.voices = this.voices.filter((a) => a !== v)
  }
  release(id?: string) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    for (const v of this.voices)
      if (!id || v.id === id) {
        const duration = id ? this.patch.release : 0.05
        v.held = false
        v.gain.gain.cancelAndHoldAtTime?.(t)
        if (!v.gain.gain.cancelAndHoldAtTime) v.gain.gain.cancelScheduledValues(t)
        v.gain.gain.setTargetAtTime(0, t, duration / 6)
        clearTimeout(v.timer)
        v.end = t + duration
        v.timer = window.setTimeout(() => this.dispose(v), duration * 1000 + 30)
      }
  }
  // Cancel only sequencer/pad voices selected by identifier; preserve hand/pointer notes.
  stopGroup(prefix: string) {
    this.voices.filter(v=>v.id.startsWith(prefix)).forEach(v=>this.dispose(v))
  }
  play(mode: Mode, note: number, velocity: number, x = 0.5, id = '', held = false, at?: number) {
    const c = this.ctx
    if (!c || c.state !== 'running') return false
    const t = at !== undefined && Number.isFinite(at) ? Math.max(c.currentTime, Math.min(c.currentTime+.2,at)) : c.currentTime,
      p = this.patch
    const active = this.voices.find((v) => held && v.held && v.id === id)
    if (active) {
      this.tune(active, note)
      active.pan.pan.setTargetAtTime(clamp(x * 1.3 - 0.65 + p.pan, -1, 1), t, 0.02)
      return true
    }
    if (this.voices.length >= 24) this.dispose(this.voices[0])
    const drum = mode === 'Air Drums',
      synth = mode === 'Air Synth' || mode === 'DJ Mode',
      string = mode === 'Air Harp' || mode === 'Air Guitar'
    const f = hz(note + p.bend),
      g = c.createGain(),
      pan = c.createStereoPanner()
    pan.pan.value = clamp(x * 1.3 - 0.65 + p.pan, -1, 1)
    g.connect(pan).connect(this.input)
    const v: Voice = {
      base: Math.round(note),
      id,
      note,
      end: Infinity,
      gain: g,
      pan,
      sources: [],
      tune: [],
      held,
      timer: 0,
    }
    const osc = (type: OscillatorType, ratio: number, level: number) => {
      const o = c.createOscillator(),
        a = c.createGain()
      o.type = type
      o.frequency.value = f * ratio
      a.gain.value = level
      o.connect(a).connect(g)
      o.start(t)
      v.sources.push(o)
      if (!drum) v.tune.push([o.frequency, ratio])
      return o
    }
    if (string) {
      if (this.worklet) {
        const node = (v.string = new AudioWorkletNode(c, 'string-voice', {
          numberOfInputs: 0,
          outputChannelCount: [1],
          parameterData: { hz: f },
          processorOptions: { hz: f, guitar: mode === 'Air Guitar' },
        }))
        node.connect(g)
        v.tune.push([node.parameters.get('hz')!, 1])
      }
      osc('sine', 1, this.worklet ? 0.44 : 0.82)
      osc('sine', 2, 0.16)
      osc('sine', 3, 0.086)
    } else if (drum) {
      if (note !== 49) {
        const base = note === 36 ? 48 : note === 38 ? 175 : 98
        const o = osc('sine', 1, note === 38 ? 0.45 : 1)
        o.frequency.setValueAtTime(base * 3, t)
        o.frequency.exponentialRampToValueAtTime(base, t + 0.084)
      }
      if (note === 38 || note === 49) {
        const n = c.createBufferSource(),
          filter = c.createBiquadFilter()
        n.buffer = this.noise
        filter.type = 'highpass'
        filter.frequency.value = note === 49 ? 6500 : 1350
        n.connect(filter).connect(g)
        n.start(t)
        v.sources.push(n)
      }
    } else if (synth) {
      osc(p.wave, 1, 0.72)
      osc('sine', 0.5, 0.32)
    } else {
      osc('sine', 1, 0.78)
      osc('sine', 2.001, 0.24)
      osc('sine', 3.005, 0.13)
      osc('sine', 5.01, 0.06)
    }
    const peak = clamp(velocity, 0.06, 1) * (drum ? 0.42 : 0.23),
      attack = synth ? p.attack : drum ? 0.002 : 0.006
    const decay = synth ? p.decay : drum ? 0.08 : 0.23,
      sustain = synth ? p.sustain : drum ? 0.16 : 0.52
    const length = drum
      ? note === 49
        ? 0.83
        : 0.43
      : synth
        ? p.release
        : mode === 'Air Guitar'
          ? 1.32
          : 2.3
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.linearRampToValueAtTime(peak * sustain, t + attack + decay)
    if (!held) {
      v.end = t + attack + decay + length
      g.gain.exponentialRampToValueAtTime(0.00001, v.end)
      v.timer = window.setTimeout(() => this.dispose(v), (v.end - c.currentTime) * 1000 + 40)
    }
    this.voices.push(v)
    return true
  }
  /** Short generated practice click on the master bus, never a musical sample. */
  click(at:number,accent:boolean,level:number){
    const c=this.ctx
    if(!c||c.state!=='running'||!Number.isFinite(at)||!Number.isFinite(level)||level<=0||at>c.currentTime+.2)return false
    const t=Math.max(c.currentTime,at),o=c.createOscillator(),g=c.createGain(),voice={osc:o,gain:g}
    o.type='sine';o.frequency.value=accent?1760:1100
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(clamp(level)*.13,t+.003)
    g.gain.exponentialRampToValueAtTime(.00001,t+.055)
    o.connect(g).connect(this.master);this.clickVoices.add(voice)
    o.onended=()=>{o.disconnect();g.disconnect();this.clickVoices.delete(voice)}
    o.start(t);o.stop(t+.065);return true
  }
  stopClicks(){
    for(const v of this.clickVoices){try{v.osc.stop()}catch{};v.osc.disconnect();v.gain.disconnect()}
    this.clickVoices.clear()
  }
  close() {
    this.stopClicks()
    this.voices.slice().forEach((v) => this.dispose(v))
    this.output?.stream.getTracks().forEach((t) => t.stop())
    void this.ctx?.close()
  }
}
