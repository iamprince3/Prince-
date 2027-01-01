export type MidiEvent = { ms: number; note: number; velocity: number; drum: boolean }
export type Take = {
  name: string
  duration: number
  audio?: string
  video?: string
  events: string
  midi: string
  count: number
  extension: string
  videoExtension: string
}
const url = (b: Blob) => URL.createObjectURL(b)
function variable(n: number) {
  const bytes = [n & 127]
  while ((n >>= 7)) bytes.unshift((n & 127) | 128)
  return bytes
}
// Type 0, 500 ticks per quarter at 120 BPM gives 1 ms per tick.
export function midi(events: MidiEvent[]) {
  const track = [0, 255, 81, 3, 7, 161, 32]
  let last = 0
  for (const e of events) {
    const time = Math.max(last, Math.round(e.ms))
    track.push(
      ...variable(time - last),
      (e.velocity ? 144 : 128) + (e.drum ? 9 : 0),
      Math.round(e.note),
      Math.round(e.velocity * 127),
    )
    last = time
  }
  track.push(0, 255, 47, 0)
  const n = track.length
  return new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    1,
    244,
    77,
    84,
    114,
    107,
    n >>> 24,
    n >>> 16,
    n >>> 8,
    n,
    ...track,
  ])
}
export const clock = (ms: number) =>
  [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60].map((n) => String(n).padStart(2, '0')).join(':')
export class Recorder {
  takes: Take[] = []
  startTime = 0
  busy = false
  error = ''
  private notes: MidiEvent[] = []
  private djNoteOffs = new Map<string,{on:MidiEvent;off:MidiEvent}>()
  private events: unknown[] = []
  private captures: { rec: MediaRecorder; done: Promise<Blob> }[] = []
  private videoStream?: MediaStream
  private capture(stream: MediaStream) {
    const rec = new MediaRecorder(stream),
      chunks: Blob[] = []
    const done = new Promise<Blob>((resolve) => {
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType }))
      rec.onerror = () => {
        this.error = 'Browser recording interrupted. Check the take before leaving.'
        void this.stop()
      }
    })
    rec.start(1000)
    this.captures.push({ rec, done })
  }
  start(stream: MediaStream, canvas?: HTMLCanvasElement) {
    if (this.startTime || this.busy) return
    this.error = ''
    this.notes = []
    this.djNoteOffs.clear()
    this.events = []
    this.captures = []
    try {
      this.capture(stream)
      if (canvas) {
        this.videoStream = canvas.captureStream(30)
        this.capture(new MediaStream([...this.videoStream.getVideoTracks(), ...stream.getAudioTracks()]))
      }
      this.startTime = performance.now()
    } catch {
      this.captures.forEach((c) => c.rec.stop())
      this.videoStream?.getTracks().forEach((t) => t.stop())
      this.error = 'This recording format is unavailable. Try audio only in Chrome or Edge.'
    }
  }
  get elapsed() {
    return this.startTime ? performance.now() - this.startTime : 0
  }
  note(note: number, velocity: number, drum: boolean, duration: number, id: string, plannedPerformanceMs?:number) {
    if (!this.startTime) return
    // Audio scheduler converts planned AudioContext onset to monotonic performance-clock time.
    // It is deliberately an estimated scheduling timestamp, not acoustic output timing.
    const ms=plannedPerformanceMs===undefined?this.elapsed:plannedPerformanceMs-this.startTime
    if(!Number.isFinite(ms)||ms<0)return
    const off={ms:ms+duration,note,velocity:0,drum}
    const on={ms,note,velocity,drum}
    this.notes.push(on,off)
    if(id.startsWith('djseq:')){
      const now=this.elapsed
      for(const [key,value] of this.djNoteOffs)if(value.off.ms<=now)this.djNoteOffs.delete(key)
      this.djNoteOffs.set(id,{on,off})
    }
    this.log({type:'note',note,velocity,id,...(plannedPerformanceMs!==undefined?{plannedOnsetMs:ms}: {})})
  }
  finishNoteGroup(prefix:string){
    const now=this.elapsed
    for(const [id,{on,off}] of this.djNoteOffs){
      if(!id.startsWith(prefix))continue
      if(this.startTime){
        if(on.ms>=now){
          this.notes=this.notes.filter(e=>e!==on&&e!==off)
          this.events=this.events.filter(e=>!(e&&typeof e==='object'&&'type' in e&&(e.type==='note'||e.type==='dj_hit')&&'id' in e&&e.id===id))
        }
        else off.ms=Math.max(on.ms,Math.min(off.ms,now))
      }
      this.djNoteOffs.delete(id)
    }
  }
  release(note: number) {
    if (this.startTime) {
      const off = this.notes.find((e) => !e.velocity && e.ms === Infinity && e.note === note)
      if (off) off.ms = this.elapsed
    }
  }
  log(value: object) {
    if (this.startTime) this.events.push({ ms: this.elapsed, ...value })
  }
  async stop() {
    if (!this.startTime) return
    const duration = this.elapsed
    this.startTime = 0
    this.busy = true
    this.captures.forEach(({ rec }) => {
      if (rec.state !== 'inactive') rec.stop()
    })
    const [audio, video] = await Promise.all(this.captures.map((c) => c.done))
    this.videoStream?.getTracks().forEach((t) => t.stop())
    // The recorder always stores adjacent note-on/off pairs. A lookahead note
    // may already be registered when capture stops before its planned onset.
    // Drop the whole pair, not merely clamp its onset to the recording boundary.
    const notes:MidiEvent[]=[]
    for(let i=0;i+1<this.notes.length;i+=2){
      const on=this.notes[i],off=this.notes[i+1]
      if(on.ms>=duration)continue
      notes.push({...on},{...off,ms:Math.max(on.ms,Math.min(off.ms,duration))})
    }
    notes.sort((a,b)=>a.ms-b.ms)
    const events=this.events.filter(e=>!(e&&typeof e==='object'&&'type' in e&&(e.type==='note'||e.type==='dj_hit')&&'plannedOnsetMs' in e&&typeof e.plannedOnsetMs==='number'&&e.plannedOnsetMs>=duration))
    this.takes.unshift({
      name:
        'Take ' + String(this.takes.length + 1).padStart(2, '0') + ' · ' + new Date().toLocaleTimeString(),
      duration,
      count: notes.length / 2,
      audio: audio?.size ? url(audio) : undefined,
      video: video?.size ? url(video) : undefined,
      extension: audio?.type.includes('mp4') ? 'm4a' : audio?.type.includes('ogg') ? 'ogg' : 'webm',
      videoExtension: video?.type.includes('mp4') ? 'mp4' : 'webm',
      events: url(
        new Blob([JSON.stringify({ duration, events, notes }, null, 2)], {
          type: 'application/json',
        }),
      ),
      midi: url(new Blob([midi(notes)], { type: 'audio/midi' })),
    })
    this.captures = []
    this.events = []
    this.notes = []
    this.djNoteOffs.clear()
    this.busy = false
  }
  remove(t: Take) {
    for (const link of [t.audio, t.video, t.events, t.midi]) if (link) URL.revokeObjectURL(link)
    this.takes = this.takes.filter((a) => a !== t)
  }
}
