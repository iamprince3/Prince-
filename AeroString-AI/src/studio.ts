import { AudioEngine, defaults, keys, modes, nameOf, scales, type Mode } from './audio'
import { Camera } from './camera'
import { Gestures, wires, type Gesture } from './gestures'
import { Tracker, clamp, distance, pinchRatio, cross, distalRatios, fingerQuality, type Point, type RawHand } from './tracking'
import { Recorder } from './record'
import {DJTransport,DJ_LANES} from './dj'
import {validatePreset,type StudioPreset} from './presets'
export const drums = ['Kick', 'Snare', 'Tom', 'Crash']
export const instructions = [
  'Drag across the strings to play',
  'Drag to strum · Select a fret above the strings',
  'Tap the keys to play',
  'Tap a pad to play',
  'Hold and glide to change pitch and tone',
  'Hold and glide to mix volume and filter',
]
export const handInstructions = [
  'Sweep your fingers across the strings · Pinch with both hands to stretch',
  'Swipe to strum · Pinch over a fret to select it',
  'Tap downward or pinch over a key',
  'Tap down or pinch on a pad',
  'Pinch and move to shape pitch and tone',
  'Pinch and move to mix · Swipe to change effects',
]
export const zone = (x: number, n: number) => clamp(Math.floor(((x - 0.06) / 0.88) * n), 0, n - 1)
export class Studio {
  mode: Mode = modes[0]
  get index() {
    return modes.indexOf(this.mode)
  }
  audio = new AudioEngine()
  dj = new DJTransport()
  private djTimer=0
  private djGeneration=0
  private djSerial=0
  private djRecordTimers=new Set<number>()
  djScheduleLeadMs?:number
  djPadHandlerMs?:number
  async startDJ(){
    if(this.index!==5||this.paused||this.dj.playing)return false
    const generation=++this.djGeneration
    if(!(await this.audio.unlock())||generation!==this.djGeneration||this.index!==5||this.paused||document.hidden)return false
    const c=this.audio.ctx
    if(!c||!this.dj.start(c.currentTime))return false
    this.rec.log({type:'dj_transport',action:'start',bpm:this.dj.bpm})
    const pump=()=>{
      if(this.index!==5||this.paused||document.hidden||this.audio.status!=='running'){this.stopDJ();return}
      for(const hit of this.dj.pump(c.currentTime)){
        this.djScheduleLeadMs=Math.max(0,(hit.at-c.currentTime)*1000)
        this.djHit(hit.lane,hit.velocity,hit.at,true,!!hit.manual)
      }
      for(const click of this.dj.drainClicks()){
        if(this.audio.click(click.at,click.accent,this.dj.clickGain/100))this.rec.log({type:'metronome_click_scheduled',accent:click.accent,countIn:click.countIn,audioLeadMs:Math.max(0,(click.at-c.currentTime)*1000)})
      }
    }
    pump();this.djTimer=window.setInterval(pump,25)
    return true
  }
  stopDJ(){
    this.djGeneration++
    if(this.djTimer)clearInterval(this.djTimer)
    this.djTimer=0
    if(this.dj.playing)this.rec.log({type:'dj_transport',action:'stop'})
    this.dj.stop()
    for(const timer of this.djRecordTimers)clearTimeout(timer)
    this.djRecordTimers.clear()
    this.rec.finishNoteGroup('djseq:')
    this.audio.stopGroup('djseq:')
    this.audio.stopClicks()
    this.djScheduleLeadMs=undefined
  }
  async djPad(lane:number){
    if(this.index!==5||this.paused||!DJ_LANES[lane])return false
    const began=performance.now()
    const generation=this.djGeneration
    if(this.audio.status!=='running'&&!(await this.audio.unlock()))return false
    if(generation!==this.djGeneration||this.index!==5||this.paused||document.hidden)return false
    if(this.dj.queuePad(lane,.80)){
      this.djPadHandlerMs=performance.now()-began
      return true
    }
    const ok=this.djHit(lane,.80,this.audio.ctx!.currentTime,false)
    this.djPadHandlerMs=performance.now()-began
    return ok
  }
  private djHit(lane:number,velocity:number,at:number,sequenced:boolean,manual=false){
    const row=DJ_LANES[lane],c=this.audio.ctx
    if(!row||!c)return false
    const id=(sequenced?'djseq:':'djpad:')+(++this.djSerial)
    if(!this.audio.play('Air Drums',row.note,velocity,.5,id,false,at))return false
    const voice=this.audio.voices.at(-1)!
    const duration=Math.max(1,(voice.end-at)*1000)
    const planned=performance.now()+Math.max(0,(at-c.currentTime)*1000)
    // Register against the already-active take now. A timer that wakes late
    // cannot omit an onset that happened before the user stopped capture.
    // Recorder.stop/finishNoteGroup filter future notes on cancellation.
    const registeredTake=this.rec.startTime
    if(registeredTake)this.rec.note(row.note,velocity,true,duration,id,planned)
    const record=()=>{
      // If a new take started between scheduling and onset, register only
      // there, and only if the actual planned onset belongs to that take.
      if(!registeredTake||this.rec.startTime!==registeredTake)
        this.rec.note(row.note,velocity,true,duration,id,planned)
      if(this.rec.startTime&&planned>=this.rec.startTime)this.rec.log({type:'dj_hit',id,lane:row.label,sequenced,quantizedManual:manual,bpm:this.dj.bpm,plannedOnsetMs:planned-this.rec.startTime})
      this.lastEvent=manual?'Quantized '+row.label:sequenced?'Beat '+row.label:'Pad '+row.label
      this.lastEventTime=performance.now()
    }
    if(sequenced&&at>c.currentTime+.002){
      const timer=window.setTimeout(()=>{this.djRecordTimers.delete(timer);record()},(at-c.currentTime)*1000)
      this.djRecordTimers.add(timer)
    }else record()
    return true
  }
  rec = new Recorder()
  tracker = new Tracker()
  gestures = new Gestures()
  cam = new Camera((r, t) => this.track(r, t))
  key = 'C'
  scale: keyof typeof scales = 'Major'
  octave = 4
  chord = 'Major'
  fret = 0
  count = 8
  transparent = false
  skeleton = true
  quality = 'Auto'
  reduced = false
  fps = 0
  inferenceRate = 0
  private samples: boolean[] = []
  get continuity() {
    return this.samples.length ? this.samples.filter(Boolean).length / this.samples.length : undefined
  }
  lastFrame = 0
  lastEvent = ''
  lastEventTime = 0
  lastNoteDelay?: number
  calibrated = ''
  calibrating = 0
  private spans: number[] = []
  private closedSpans:number[]=[]
  private fingerSamples:number[][]=[]
  private calibrationSide=""
  calibrationStage: "open"|"pinch" = "open"
  private locks = new Map<number, number>()
  private pointers = new Map<number, Point>()
  get activePointers(){return this.pointers.values()}
  capturePreset(name:string){
    return validatePreset({version:1,name,mode:this.mode,key:this.key,scale:this.scale,octave:this.octave,chord:this.chord,fret:this.fret,count:this.count,patch:{...this.audio.patch},bpm:this.dj.bpm,swing:this.dj.swing,grid:this.dj.grid,muted:this.dj.muted,clock:{countIn:this.dj.countIn,metronome:this.dj.metronome,quantize:this.dj.quantize,clickGain:this.dj.clickGain}})
  }
  recallPreset(raw:unknown){
    const p=validatePreset(raw);if(!p)return false
    this.key=p.key;this.scale=p.scale;this.octave=p.octave;this.chord=p.chord;this.fret=p.fret;this.count=p.count
    this.setMode(p.mode);this.audio.update(p.patch);this.dj.tempo(p.bpm);this.dj.groove(p.swing)
    this.dj.grid=p.grid;this.dj.muted=p.muted
    this.dj.countIn=p.clock?.countIn??false;this.dj.metronome=p.clock?.metronome??false;this.dj.quantize=p.clock?.quantize??false;this.dj.gain(p.clock?.clickGain??35)
    this.rec.log({type:'preset_recall',name:p.name,mode:p.mode})
    return true
  }
  private stretched = false
  private tension = 1
  private stretchBend = 0
  range = wires()
  pulses: { p: Point; time: number; index: number; label: string; velocity: number }[] = []
  history: Gesture[] = []
  started = performance.now()
  paused = false
  get root() {
    return (this.octave + 1) * 12 + keys.indexOf(this.key)
  }
  note(i: number) {
    const offsets = scales[this.scale]
    if (this.index === 1) {
      const intervals =
        this.chord === 'Major'
          ? [0, 7, 12, 16, 19, 24]
          : this.chord === 'Minor'
            ? [0, 7, 12, 15, 19, 24]
            : [0, 7, 12, 17, 19, 24]
      return this.root - 12 + intervals[i] + this.fret
    }
    if (this.index === 3) return [36, 38, 45, 49][i]
    return this.root + offsets[i % offsets.length] + Math.floor(i / offsets.length) * 12
  }
  label(i: number) {
    return this.index === 3 ? drums[i] : nameOf(this.note(i))
  }
  setMode(m: Mode) {
    this.silence()
    this.mode = m
    this.started = performance.now()
    this.pulses = []
    this.locks.clear()
    this.range = wires(
      this.index === 1 ? 6 : this.count,
      undefined,
      undefined,
      this.index === 1 ? 0.54 : 0.47,
      this.index === 1 ? 0.82 : 1,
    )
    this.rec.log({ type: 'mode', mode: m })
  }
  silence() {
    this.stopDJ()
    for (const v of this.audio.voices) if (v.held) this.rec.release(v.note)
    this.audio.release()
    this.gestures.reset()
    this.pointers.clear()
    this.tracker.reset()
    this.stretched = false
    this.stretchBend = 0
    this.tension = 1
  }
  resetSound() {
    this.audio.update(defaults)
    this.key = 'C'
    this.scale = 'Major'
    this.octave = 4
    this.chord = 'Major'
    this.fret = 0
    this.count = 8
    this.setMode(this.mode)
  }
  calibrate() {
    this.silence()
    this.calibrating = performance.now()
    this.spans = []
    this.closedSpans=[]
    this.fingerSamples=[]
    this.calibrationSide=""
    this.calibrationStage="open"
    this.calibrated = 'Hold an open hand in view'
  }
  private release(id: string) {
    const v = this.audio.voices.find((v) => v.held && v.id === id)
    if (v) {
      this.rec.release(v.note)
      this.audio.release(id)
    }
  }
  trigger(i: number, p: Point, velocity: number, id = '', sourceTime?: number) {
    const now = performance.now(),
      continuous = this.index >= 4
    if (!continuous && now < (this.locks.get(i) ?? 0)) return
    let note = this.note(i)
    if (this.index === 4) {
      note = this.root + (p.x - 0.5) * 24
      this.audio.update({ lowpass: Math.round(240 + (1 - p.y) ** 2 * 15000) })
    } else if (this.index === 5) {
      note = this.root - 12
      this.audio.update({
        volume: Math.round(100 * (1 - p.y)),
        lowpass: Math.round(200 + p.x ** 2 * 15800),
      })
    } else if (this.index < 2) note += this.stretchBend
    const held = this.audio.voices.find((v) => continuous && v.id === id && v.held)
    if (held && Math.round(held.note) !== Math.round(note)) {
      this.rec.release(held.note)
      this.rec.note(note, velocity, false, Infinity, id)
    }
    if (!this.audio.play(this.mode, note, velocity, p.x, id, continuous)) return
    if (held) return
    this.locks.set(i, now + (this.index === 3 ? 95 : 65))
    const v = this.audio.voices.at(-1)!
    if (this.index < 2) v.base = this.note(i)
    if (sourceTime !== undefined) this.lastNoteDelay = performance.now() - sourceTime
    this.rec.note(note, velocity, this.index === 3, (v.end - this.audio.ctx!.currentTime) * 1000, id)
    this.pulses.push({
      p,
      time: now,
      index: i,
      label: this.index === 3 ? drums[i] : nameOf(note),
      velocity,
    })
    if (this.pulses.length > 48) this.pulses.shift()
  }
  private closest(x: number) {
    return this.range.reduce((k, s, i) => (Math.abs(s.x - x) < Math.abs(this.range[k].x - x) ? i : k), 0)
  }
  pointer(id: number, p: Point, kind: 'down' | 'move' | 'up', pressure = 0.7) {
    const old = this.pointers.get(id),
      key = 'pointer' + id
    if (kind === 'up') {
      this.pointers.delete(id)
      this.release(key)
      return
    }
    if (kind === 'move' && !old) return
    this.pointers.set(id, p)
    this.lastEvent = old ? 'Glide' : 'Touch'
    this.lastEventTime = performance.now()
    this.rec.log({ type: kind, x: p.x, y: p.y, pressure })
    if (this.index === 1 && p.y < 0.24) {
      this.fret = zone(p.x, 6)
      return
    }
    if (this.index < 2) {
      if (!old) this.trigger(this.closest(p.x), p, pressure)
      else
        this.range.forEach((s, i) => {
          if (cross(old, p, s.x, s.top, s.bottom)) this.trigger(i, p, clamp(0.4 + distance(p, old) * 7))
        })
    } else if (this.index === 2) {
      if (!old || zone(old.x, 10) !== zone(p.x, 10)) this.trigger(zone(p.x, 10), p, pressure)
    } else if (this.index === 3) {
      if (!old) this.trigger(zone(p.x, 4), p, pressure)
    } else this.trigger(0, p, pressure, key)
  }
  track(raw: RawHand[], time: number) {
    this.inferenceRate =
      this.lastFrame && time > this.lastFrame
        ? 0.8 * this.inferenceRate + (0.2 * 1000) / (time - this.lastFrame)
        : 0
    this.lastFrame = time
    const hands = this.tracker.update(raw, time)
    this.samples.push(!!hands.length)
    if (this.samples.length > 60) this.samples.shift()
    if (this.paused) return
    if (this.calibrating) {
      const h = hands.find(h=>!this.calibrationSide||h.side===this.calibrationSide)
      if(h) {
        const ratio=pinchRatio(h)
        const geometry=fingerQuality(h.points,h.aspect??1)
        const still=Math.hypot(h.velocity[0].x,h.velocity[0].y/(h.aspect??1)) < h.span * 1.5
        if(still && this.calibrationStage==='open' && ratio>0.6 && geometry.every(f=>f.usable)) {
          this.calibrationSide=h.side
          this.spans.push(ratio)
          this.fingerSamples.push(distalRatios(h.points,h.aspect??1))
          if(this.spans.length>=18) {
            this.calibrationStage='pinch'
            this.calibrated='Touch thumb and index tips, then hold still'
            this.calibrating=performance.now()
          }
        } else if(still && this.calibrationStage==='pinch' && ratio<0.38 && geometry[0].usable && geometry[1].usable) {
          this.closedSpans.push(ratio)
          if(this.closedSpans.length>=18) {
            const open=this.spans.sort((a,b)=>a-b)[9],closed=this.closedSpans.sort((a,b)=>a-b)[9]
            this.gestures.setPinchThreshold(this.calibrationSide,closed+(open-closed)*.24)
            const refs=Array.from({length:5},(_,i)=>this.fingerSamples.map(s=>s[i]).sort((a,b)=>a-b)[9])
            this.tracker.setFingerReferences(this.calibrationSide,refs)
            this.calibrating=0
            this.gestures.reset()
            this.calibrated='Calibrated · pinch '+this.gestures.thresholdFor(this.calibrationSide).toFixed(2)+' · '+this.calibrationSide
          }
        }
      }
      if(this.calibrating && time-this.calibrating>9000) {
        this.calibrating=0
        this.calibrated='No stable '+this.calibrationStage+' pose. Try again.'
      }
      return
    }
    const events = this.gestures.step(hands, this.index < 2 ? this.range : [], time)
    const returning = this.stretched
    this.stretched = hands.length === 2 && this.gestures.pinched.size === 2 && this.index < 2
    if (this.stretched) {
      const [a, b] = hands.map((h) => h.points[8]).sort((a, b) => a.x - b.x)
      const span = clamp(b.x - a.x, 0.15, 0.94),
        left = clamp(a.x, 0.03, 0.97 - span)
      this.tension = 0.5 + span * 1.4
      this.stretchBend = clamp(4 * (span - 0.5), -2, 2)
      this.range = wires(
        this.range.length,
        left,
        left + span,
        clamp((a.y + b.y) / 2, 0.37, 0.6),
        0.75 + span * 0.35,
      )
      for (const v of this.audio.voices) if (!v.held) this.audio.tune(v, v.base + this.stretchBend)
    } else {
      if (returning) for (const v of this.audio.voices) this.audio.tune(v, v.base)
      this.stretchBend = 0
      this.tension = 1
    }
    for (const e of events) {
      this.lastEvent = e.type
      this.lastEventTime = performance.now()
      this.history.unshift(e)
      this.history.length = Math.min(this.history.length, 24)
      this.rec.log({ ...e, mode: this.mode })
      if (this.index < 2) {
        if (
          e.type === 'release' &&
          this.gestures.pinched.size === 0 &&
          this.history.some((a) => a.side === e.side && a.type === 'fist' && Math.abs(a.time - time) < 120)
        )
          continue
        if (this.index === 1 && e.p.y < 0.24) {
          if (e.type === 'pinch') this.fret = zone(e.p.x, 6)
          continue
        }
        if (
          e.type === 'cross' ||
          e.type === 'pinch' ||
          e.type === 'release' ||
          (e.type === 'flick' &&
            Math.abs(hands.find((h) => h.side === e.side)!.velocity[e.finger].y) > e.speed * 0.78)
        ) {
          this.trigger(e.index ?? this.closest(e.p.x), e.p, e.strength, '', time)
        }
      } else if (this.index < 4 && (e.type === 'tap' || e.type === 'pinch'))
        this.trigger(zone(e.p.x, this.index === 2 ? 10 : 4), e.p, e.strength, '', time)
      if (this.index === 5 && ['left', 'right', 'up', 'down'].includes(e.type)) {
        const field = e.type === 'left' || e.type === 'right' ? 'delay' : 'reverb'
        this.audio.update({
          [field]: clamp(this.audio.patch[field] + (['up', 'right'].includes(e.type) ? 10 : -10), 0, 100),
        })
      }
    }
    if (this.index >= 4) {
      for (const side of ['Left', 'Right']) {
        const h = hands.find((h) => h.side === side)
        if (h && this.gestures.pinched.has(side)) this.trigger(0, h.points[8], 0.75, side, time)
        else this.release(side)
      }
    }
  }
  tick(now: number) {
    if (this.tracker.hands.length && now - this.lastFrame > 350) this.track([], now)
    if (this.calibrating && now - this.calibrating > 9000) {
      this.calibrating = 0
      this.calibrated = 'Calibration timed out. Try again.'
    }
    if (this.index < 2 && !this.stretched) {
      const rest = wires(
        this.range.length,
        undefined,
        undefined,
        this.index === 1 ? 0.54 : 0.47,
        this.index === 1 ? 0.82 : 1,
      )
      this.range.forEach((s, i) => {
        for (const a of ['top', 'bottom', 'x'] as const) s[a] += (rest[i][a] - s[a]) * 0.14
      })
    }
    while (this.pulses.length && now - this.pulses[0].time > 2600) this.pulses.shift()
  }
  displacement(i: number, t: number, u: number) {
    const p = this.pulses.findLast((p) => p.index === i)
    if (!p) return 0
    const age = (t - p.time) / 1000,
      wire = this.range[i]
    const phase = (age * 24 * Math.sqrt(this.tension)) / Math.max(0.1, wire.bottom - wire.top)
    return (
      p.velocity *
      0.035 *
      Math.exp(-2.2 * age) *
      (Math.sin(Math.PI * u) * Math.sin(phase) + 0.26 * Math.sin(2 * Math.PI * u) * Math.sin(2 * phase))
    )
  }
}
