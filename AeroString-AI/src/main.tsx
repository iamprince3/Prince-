import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  AudioLines,
  Camera,
  CameraOff,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Disc3,
  FolderClosed,
  Hand,
  Layers,
  Maximize,
  Minimize,
  Minus,
  MousePointer2,
  Music2,
  Plus,
  RotateCcw,
  Scan,
  Settings2,
  Settings,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
  Download,
  Trash2,
  Timer,
  ArrowLeftRight,
  Grip,
  MoveHorizontal,
  ArrowRight,
} from 'lucide-react'
import { Studio, instructions, handInstructions } from './studio'
import { Stage } from './render'
import { Instrument } from './Instrument'
import {DJDeck} from './DJDeck'
import {PresetPanel} from './PresetPanel'
import { keys, modes, scales, nameOf, type Patch } from './audio'
import { clock } from './record'
import { clamp, type Point } from './tracking'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './style.css'

type Content =
  | 'Settings'
  | 'Calibrate'
  | 'Tutorial'
  | 'Record performance'
  | 'Diagnostics'
  | 'Sound design'
  | 'Recordings'
  | ''
function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string | number
  options: readonly (string | number)[]
  onChange: (v: string) => void
}) {
  return (
    <label className="select">
      {label}
      <span>
        <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  )
}
function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = '%',
  icon,
}: {
  label: string
  value: number
  onChange: (x: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
  icon?: ReactNode
}) {
  return (
    <label className="slider">
      <span>
        {icon}
        {label}
        <output>
          {unit === 'Hz' && value >= 1000 ? (value / 1000).toFixed(1) + ' kHz' : value + unit}
        </output>
      </span>
      <input
        type="range"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(+e.target.value)}
        style={{ '--progress': ((value - min) * 100) / (max - min) + '%' } as CSSProperties}
      />
    </label>
  )
}
function Scope({ s }: { s: Studio }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [fft, set] = useState(false)
  useEffect(() => {
    const c = canvas.current!.getContext('2d')!
    const data = new Uint8Array(1024)
    const draw = () => {
      const a = s.audio.analyser
      c.clearRect(0, 0, 400, 72)
      if (fft) a?.getByteFrequencyData(data)
      else if (a) a.getByteTimeDomainData(data)
      else data.fill(128)
      c.strokeStyle = '#54efd0'
      c.lineWidth = 2
      c.beginPath()
      for (let i = 0; i < 400; i++) {
        if (fft) {
          c.moveTo(i, 72)
          c.lineTo(i, 71 - data[i] * 0.27)
        } else c.lineTo(i, 36 + (data[i] - 128) * 0.68)
      }
      c.stroke()
    }
    draw()
    const id = setInterval(draw, 50)
    return () => clearInterval(id)
  }, [s, fft])
  return (
    <button className="scope" title="Switch waveform / spectrum" onClick={() => set(!fft)}>
      <span>
        {fft ? 'Spectrum' : 'Waveform'} <ArrowLeftRight size={13} />
      </span>
      <canvas ref={canvas} width="400" height="72" />
    </button>
  )
}
function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <article>
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </article>
    </dialog>
  )
}
function Mirror({ source }: { source: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const id = setInterval(() => {
      if (source.width && source.height) c.getContext('2d')!.drawImage(source, 0, 0, c.width, c.height)
    }, 66)
    return () => clearInterval(id)
  }, [source])
  return (
    <canvas
      ref={ref}
      width={370}
      height={Math.round((370 * source.height) / source.width)}
      style={{ width: '100%', maxHeight: 200, objectFit: 'contain' }}
    />
  )
}
function FingerMonitor({s}:{s:Studio}){
  const hands=s.tracker.hands
  return <section className="finger-monitor" aria-label="Fingertip geometry monitor">
    <h3>FINGERTIP GUARD</h3>
    <small>Geometry checks, not vision-model confidence. Blocked tips cannot trigger notes. After tracking loss, open the hand before pinching again.</small>
    {hands.length===0?<p>No live hand landmarks.</p>:hands.map(h=><div key={h.side}>
      <header>{h.side} hand <span>{s.tracker.isFingerCalibrated(h.side)?'CALIBRATED':'STANDARD'} · pinch {s.gestures.thresholdFor(h.side).toFixed(2)}</span></header>
      <div className="finger-grid">{h.fingers.map((f,i)=><div key={i} className={f.usable?'tip-ready':'tip-blocked'}><b>{['Thumb','Index','Middle','Ring','Pinky'][i]}</b><small>{f.usable?'Ready':f.reason}</small></div>)}</div>
    </div>)}
  </section>
}
function App() {
  const [s] = useState(() => new Studio()),
    [panel, open] = useState<Content>(''),
    [step, next] = useState(0)
  const [, refresh] = useState(0),
    update = () => refresh((n) => n + 1)
  const canvas = useRef<HTMLCanvasElement>(null),
    workspace = useRef<HTMLElement>(null)
  const [full, setFull] = useState(false)
  const [video, setVideo] = useState(false)
  const pending = useRef(new Map<number, { p: Point; pressure: number }[]>())
  const { cam, tracker, audio, rec } = s,
    p = audio.patch
  const live = cam.status === 'Live',
    off = cam.status === 'Off'
  useEffect(() => {
    const renderer = new Stage(canvas.current!, s)
    const id = setInterval(update, 125)
    const visibility = () => {
      if (document.hidden) {
        s.silence()
        pending.current.clear()
        if (rec.startTime) void rec.stop()
        cam.stop()
      }
    }
    const exit = () => setFull(!!document.fullscreenElement)
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) setFull(false)
    }
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('fullscreenchange', exit)
    window.addEventListener('keydown', escape)
    return () => {
      renderer.close()
      s.stopDJ()
      clearInterval(id)
      cam.stop()
      audio.close()
      rec.takes.forEach((t) => rec.remove(t))
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('fullscreenchange', exit)
      window.removeEventListener('keydown', escape)
    }
  }, [s])
  useEffect(() => {
    s.paused = !!panel && !['Calibrate', 'Diagnostics', 'Sound design', 'Tutorial'].includes(panel)
    if (s.paused) s.silence()
    if (panel === 'Tutorial') next(0)
    if (panel !== 'Calibrate') s.calibrating = 0
  }, [panel])
  async function toggleCamera() {
    if (!off) {
      cam.stop()
      s.silence()
      s.calibrating = 0
    } else {
      void audio.unlock()
      await cam.start()
    }
    update()
  }
  function pointer(e: PointerEvent<HTMLCanvasElement>, kind: 'down' | 'move' | 'up') {
    const rect = e.currentTarget.getBoundingClientRect(),
      id = e.pointerId
    const p = {
      x: clamp((e.clientX - rect.left) / rect.width),
      y: clamp((e.clientY - rect.top) / rect.height),
      z: 0,
    }
    const pressure = e.pointerType === 'mouse' ? 0.76 : clamp(e.pressure + 0.25, 0.4, 1)
    const queue = pending.current.get(id)
    if (kind === 'down') {
      e.currentTarget.setPointerCapture(id)
      if (audio.status !== 'running') {
        const list = [{ p, pressure }]
        pending.current.set(id, list)
        void audio.unlock().then((ok) => {
          if (pending.current.get(id) !== list) return
          pending.current.delete(id)
          if (ok)
            list.forEach(({ p, pressure }, i) =>
              s.pointer(id, p, !i ? 'down' : pressure ? 'move' : 'up', pressure),
            )
        })
        return
      }
    } else if (queue) {
      if (queue.length > 90) queue.splice(1, 1)
      queue.push({ p, pressure: kind === 'up' ? 0 : pressure })
      return
    }
    s.pointer(id, p, kind, pressure)
  }
  function patch(k: keyof Patch, v: number | string) {
    audio.update({ [k]: v })
    rec.log({ type: 'control', control: k, value: v })
    update()
  }
  function fullscreen() {
    if (full) {
      if (document.fullscreenElement) void document.exitFullscreen()
      setFull(false)
    } else {
      setFull(true)
      void workspace.current?.requestFullscreen?.().catch(() => {})
    }
  }
  function cameraButton() {
    return (
      <button className={'btn camera ' + (off ? 'primary' : '')} onClick={toggleCamera}>
        {off ? <Camera /> : <CameraOff />}
        {off ? 'Enable camera' : live ? 'Stop camera' : 'Cancel startup'}
      </button>
    )
  }
  const hands = tracker.hands,
    score = hands.length
      ? Math.round((100 * hands.reduce((a, b) => a + b.score, 0)) / hands.length) + '%'
      : '—'
  const notes = [
    ...new Set(
      audio.voices.filter((v) => v.end > (audio.ctx?.currentTime ?? 0)).map((v) => nameOf(v.note)),
    ),
  ]
  const latency = cam.delay ? Math.round(cam.delay) + ' ms' : '—'
  const stats = [
    [<Activity />, 'Frame rate', s.fps ? s.fps + ' FPS' : '—'],
    [<Hand />, 'Hands', hands.length],
    [<Grip />, 'Landmarks', hands.length * 21],
    [<Timer />, 'Latency', latency],
    [
      <Music2 />,
      'Active notes',
      notes.length ? notes.slice(0, 3).join(' ') + (notes.length > 3 ? ' +' : '') : '—',
    ],
    [<MoveHorizontal />, 'Gesture', performance.now() - s.lastEventTime < 1200 ? s.lastEvent || '—' : '—'],
  ]
  const tutorial = [
    [
      'Play your first note',
      instructions[s.index] +
        '. Close this guide and use a mouse, touch or pen. The first interaction enables audio.',
    ],
    [
      'Set up your camera',
      'Enable the camera and allow access. Open Calibrate and hold your palm in view. Face a light source and keep your wrists visible.',
    ],
    [
      s.mode + ' gestures',
      handInstructions[s.index] +
        '. Use gentle, deliberate movements. Hold still or close your hand to avoid accidental sweeps.',
    ],
    [
      'Capture a take',
      'Select Record and choose audio only or add the stage video. Stop to review, then download your take before you refresh.',
    ],
  ]
  const error = cam.error || audio.error || rec.error
  return (
    <>
      <header>
        <div className="top">
          <div className="logo">
            <img src="./mark.svg" alt="" />
            AEROSTRING <b>AI</b>
          </div>
          <nav>
            <button className={panel !== 'Recordings' ? 'current' : ''} onClick={() => open('')}>
              <AudioLines />
              Studio
            </button>
            <button className={panel === 'Recordings' ? 'current' : ''} onClick={() => open('Recordings')}>
              <FolderClosed />
              Recordings{rec.takes.length > 0 && <small>{rec.takes.length}</small>}
            </button>
          </nav>
          <div className="actions">
            <button title="Tutorial" onClick={() => open('Tutorial')}>
              <CircleHelp />
              <span>Tutorial</span>
            </button>
            <i />
            <button title="Settings" aria-label="Settings" onClick={() => open('Settings')}>
              <Settings />
            </button>
          </div>
        </div>
      </header>
      <main className={s.index===5?'dj-mode':''}>
        <aside className="instruments panel">
          <h3>Instruments</h3>
          <div>
            {modes.map((m, i) => (
              <button
                key={m}
                aria-pressed={s.index === i}
                onClick={() => {
                  s.setMode(m)
                  update()
                }}
              >
                <Instrument index={i} />
                {m}
                {s.index === i && <i />}
              </button>
            ))}
          </div>
        </aside>
        <section className={'workspace panel ' + (full ? 'full' : '')} ref={workspace}>
          <div className="screen">
            <canvas
              aria-label={s.mode + ' playing surface'}
              ref={canvas}
              onPointerDown={(e) => pointer(e, 'down')}
              onPointerMove={(e) => pointer(e, 'move')}
              onPointerUp={(e) => pointer(e, 'up')}
              onPointerCancel={(e) => pointer(e, 'up')}
            />
            <div className="hud">
              <span className="badge">
                {live ? (
                  <>
                    <i />
                    Camera live
                  </>
                ) : off ? (
                  <>
                    <MousePointer2 />
                    Pointer mode
                  </>
                ) : (
                  'Starting camera…'
                )}
              </span>
              <div className="row">
                {live && (
                  <button
                    className="glass"
                    aria-pressed={s.transparent}
                    title="Toggle clear AR view"
                    onClick={() => {
                      s.transparent = !s.transparent
                      update()
                    }}
                  >
                    <Layers />
                  </button>
                )}
                <button
                  className="glass"
                  title={full ? 'Exit fullscreen' : 'Fullscreen'}
                  onClick={fullscreen}
                >
                  {full ? <Minimize /> : <Maximize />}
                </button>
              </div>
            </div>
            <div className="hint">
              {live ? <Hand /> : <MousePointer2 />}
              {live ? handInstructions[s.index] : instructions[s.index]}
            </div>
            {error && (
              <div className="alert" role="alert">
                {error}
                <button
                  onClick={() => {
                    cam.error = audio.error = rec.error = ''
                    update()
                  }}
                >
                  <X />
                </button>
              </div>
            )}
          </div>
          <div className="transport">
            {cameraButton()}
            <button className="btn calibrate" title="Calibrate" onClick={() => open('Calibrate')}>
              <Scan />
              <span>Calibrate</span>
            </button>
            {full && s.index===5 && s.dj.playing && <button className="btn" onClick={()=>{s.stopDJ();update()}}>Stop loop</button>}
            <div className="spacer" />
            <button
              disabled={rec.busy}
              className={'btn record ' + (rec.startTime ? 'recording' : '')}
              onClick={async () => {
                if (rec.startTime) {
                  await rec.stop()
                  open('Recordings')
                } else {
                  setVideo(false)
                  open('Record performance')
                }
              }}
            >
              {rec.startTime ? <Square fill="currentColor" /> : <i />}
              {rec.startTime ? 'Stop' : 'Record'}
            </button>
            <time>{clock(rec.elapsed)}</time>
          </div>
          {panel && (
            <Dialog key={panel} title={panel} close={() => open('')}>
              {panel === 'Settings' && (
                <>
                  <p>
                    Processing stays on this device. Changing resolution restarts a live camera. Switching
                    tabs stops the camera and finishes a recording.
                  </p>
                  <div className="pair">
                    <Select
                      label="Camera width"
                      value={cam.resolution}
                      options={[640, 960, 1280, 1920]}
                      onChange={(v) => {
                        cam.resolution = +v
                        if (live) void cam.start()
                        update()
                      }}
                    />
                    <Select
                      label="Inference cap (FPS)"
                      value={cam.fps}
                      options={[15, 24, 30, 45, 60]}
                      onChange={(v) => {
                        cam.fps = +v
                        update()
                      }}
                    />
                  </div>
                  <Select
                    label="Graphics quality"
                    value={s.quality}
                    options={['Auto', 'High', 'Low']}
                    onChange={(v) => {
                      s.quality = v
                      update()
                    }}
                  />
                  {(['skeleton', 'transparent', 'reduced'] as const).map((k, i) => (
                    <label className="check" key={k}>
                      <input
                        type="checkbox"
                        checked={s[k]}
                        onChange={(e) => {
                          s[k] = e.target.checked
                          update()
                        }}
                      />
                      {
                        ['Show hand skeleton', 'Clear AR view over camera', 'Reduce particles and trails'][
                          i
                        ]
                      }
                    </label>
                  ))}
                  <button className="btn" onClick={() => open('Diagnostics')}>
                    Performance diagnostics <ChevronRight />
                  </button>
                </>
              )}
              {panel === 'Calibrate' && (
                <>
                  <p>
                    Show an open hand with wrist visible, then touch thumb and index fingertips when prompted. Hold each pose still. The threshold adapts to your hand, and measurements account for camera aspect ratio.
                  </p>
                  {live && canvas.current && <Mirror source={canvas.current} />}
                  {off ? (
                    cameraButton()
                  ) : (
                    <button
                      className="btn primary"
                      disabled={!live || !!s.calibrating}
                      onClick={() => {
                        s.calibrate()
                        update()
                      }}
                    >
                      <Scan />
                      {s.calibrating ? 'Measuring…' : 'Calibrate open + pinch'}
                    </button>
                  )}
                  {error && <p>{error}</p>}
                  <strong>{s.calibrated || hands.length + ' hands detected'}</strong>
                  <Slider
                    label="Motion sensitivity"
                    min={50}
                    max={175}
                    value={Math.round(s.gestures.sensitivity * 100)}
                    onChange={(v) => {
                      s.gestures.sensitivity = v / 100
                      update()
                    }}
                  />
                  <div className="pair">{hands.map(h=><div key={h.side}><strong>{h.side}</strong><p>Handedness {Math.round(h.score*100)}% · Pinch ratio {(Math.hypot(h.points[4].x-h.points[8].x,(h.points[4].y-h.points[8].y)/(h.aspect??1))/h.span).toFixed(2)}</p><small>Index {Math.round(h.points[8].x*100)}%, {Math.round(h.points[8].y*100)}%</small></div>)}</div>
                  <FingerMonitor s={s}/>
                  <button className="btn" onClick={()=>{s.tracker.clearFingerReferences();s.gestures.clearPinchThresholds();s.gestures.threshold=.29;s.silence();s.calibrating=0;s.calibrated="Calibration cleared";update()}}>Reset fingertip calibration</button>
                  <Select label="Tracking detail" value={cam.inferenceWidth} options={[640,960,1280]} onChange={v=>{cam.inferenceWidth=+v;update()}}/>
                  <Slider
                    label="Minimum handedness score"
                    min={50}
                    max={95}
                    value={Math.round(tracker.minimum * 100)}
                    onChange={(v) => {
                      tracker.minimum = v / 100
                      update()
                    }}
                  />
                  <button
                    className="btn"
                    onClick={() => {
                      s.calibrating = 0
                      open('')
                    }}
                  >
                    Done
                  </button>
                </>
              )}
              {panel === 'Tutorial' && (
                <>
                  <div className="lesson">
                    <Instrument index={s.index} />
                    <h2>{tutorial[step][0]}</h2>
                    <p>{tutorial[step][1]}</p>
                  </div>
                  <div className="row">
                    <button className="btn" disabled={!step} onClick={() => next(step - 1)}>
                      Back
                    </button>
                    <span>{step + 1} / 4</span>
                    <button className="btn primary" onClick={() => (step < 3 ? next(step + 1) : open(''))}>
                      {step === 3 ? 'Play' : 'Next'}
                      <ArrowRight />
                    </button>
                  </div>
                </>
              )}
              {panel === 'Diagnostics' && (
                <>
                  <div className="data">
                    {[
                      ['Camera', live ? cam.video.videoWidth + ' × ' + cam.video.videoHeight : cam.status],
                      ['Inference', live ? cam.cost.toFixed(1) + ' ms' : '—'],
                      ['Inference rate', live ? s.inferenceRate.toFixed(1) + ' Hz' : '—'],
                      ['Frame to result', latency],
                      [
                        'Frame to note scheduling',
                        s.lastNoteDelay === undefined ? '—' : s.lastNoteDelay.toFixed(1) + ' ms',
                      ],
                      ['Handedness confidence', score],
                      [
                        'Detection continuity',
                        live && s.continuity !== undefined ? Math.round(s.continuity * 100) + '%' : '—',
                      ],
                      ['Audio', audio.status + (audio.ctx ? ' · ' + audio.ctx.sampleRate + ' Hz' : '')],
                      [
                        'String synthesis',
                        audio.ctx ? (audio.worklet ? 'AudioWorklet' : 'Oscillators') : '—',
                      ],
                      ['Voices', audio.voices.length + ' / 24'],
                    ].map(([k, v]) => (
                      <div className="row" key={k}>
                        {k}
                        <b>{v}</b>
                      </div>
                    ))}
                  </div>
                  <p>
                    Continuity measures the share of recent frames with an accepted hand. Confidence refers
                    to left/right classification. Latency excludes camera exposure and speaker output.
                  </p>
                  <FingerMonitor s={s}/>
                  <h3>Recent gestures</h3>
                  {s.history.length === 0
                    ? 'No gestures detected.'
                    : s.history.slice(0, 5).map((g, i) => (
                        <div key={i} className="row">
                          {g.side} · {g.type}
                          <code>{g.speed.toFixed(2)} units/s</code>
                        </div>
                      ))}
                </>
              )}
              {panel === 'Sound design' && (
                <>
                  {s.index === 0 && (
                    <Select
                      label="Strings"
                      value={s.count}
                      options={[5, 6, 7, 8, 10, 12]}
                      onChange={(v) => {
                        s.count = +v
                        s.setMode(s.mode)
                        update()
                      }}
                    />
                  )}
                  {s.index === 1 && (
                    <Select
                      label="Chord"
                      value={s.chord}
                      options={['Major', 'Minor', 'Sus4']}
                      onChange={(v) => {
                        s.chord = v
                        update()
                      }}
                    />
                  )}
                  {s.index >= 4 && (
                    <>
                      <Select
                        label="Waveform"
                        value={p.wave}
                        options={['sine', 'triangle', 'square', 'sawtooth']}
                        onChange={(v) => patch('wave', v)}
                      />
                      {(['attack', 'decay', 'sustain', 'release'] as const).map((k) => (
                        <Slider
                          key={k}
                          label={k}
                          value={p[k]}
                          unit={k === 'sustain' ? '' : ' s'}
                          min={0.01}
                          max={k === 'release' ? 3 : 1}
                          step={0.01}
                          onChange={(v) => patch(k, v)}
                        />
                      ))}
                    </>
                  )}
                  <Slider
                    label="High-pass"
                    value={p.highpass}
                    min={20}
                    max={2200}
                    step={10}
                    unit="Hz"
                    onChange={(v) => patch('highpass', v)}
                  />
                  {s.index !== 3 && (
                    <Slider
                      label="Pitch bend"
                      value={p.bend}
                      min={-2}
                      max={2}
                      step={0.01}
                      unit=" st"
                      onChange={(v) => patch('bend', v)}
                    />
                  )}
                  <Slider
                    label="Stereo balance"
                    value={p.pan}
                    min={-1}
                    max={1}
                    step={0.01}
                    unit=""
                    onChange={(v) => patch('pan', v)}
                  />
                  <button className="btn primary" onClick={() => open('')}>
                    Done
                  </button>
                </>
              )}
              {panel === 'Record performance' && (
                <>
                  <p>
                    Record synthesized audio, MIDI notes and a timestamped event log in this tab. Your
                    microphone is never used.
                  </p>
                  <label className="check">
                    <input type="checkbox" checked={video} onChange={(e) => setVideo(e.target.checked)} />
                    Include stage video and any live webcam footage
                  </label>
                  <p>Download before leaving. Refreshing clears your takes.</p>
                  <button
                    className="btn primary"
                    onClick={async () => {
                      if (await audio.unlock()) {
                        rec.start(audio.output.stream, video ? canvas.current! : undefined)
                        rec.log({ mode: s.mode, key: s.key, scale: s.scale, patch: { ...p } })
                      }
                      open('')
                    }}
                  >
                    Start recording
                  </button>
                </>
              )}
              {panel === 'Recordings' && (
                <>
                  {rec.takes.length === 0 ? (
                    <div className="lesson">
                      <Disc3 size={48} />
                      <h2>No takes yet</h2>
                      <p>Use Record in the studio to capture a performance.</p>
                      <button className="btn primary" onClick={() => open('')}>
                        Back to studio
                      </button>
                    </div>
                  ) : (
                    <>
                      <p>
                        Takes are kept in this tab until you refresh. Download the files you want to keep.
                      </p>
                      {rec.takes.map((t, i) => (
                        <div className="take" key={t.midi}>
                          <div className="row">
                            <input aria-label={'Take name '+(i+1)} className="take-name" maxLength={80} defaultValue={t.name} onBlur={e=>{const title=e.target.value.trim().replace(/[\u0000-\u001f\u007f]/g,'');if(title){t.name=title;update()}else e.target.value=t.name}}/>
                            <button
                              title="Delete take"
                              onClick={() => {
                                if (confirm('Delete this take from memory?')) {
                                  rec.remove(t)
                                  update()
                                }
                              }}
                            >
                              <Trash2 />
                            </button>
                          </div>
                          <small>
                            {clock(t.duration)} · {t.count} notes
                          </small>
                          {t.video ? (
                            <video controls playsInline src={t.video} />
                          ) : t.audio ? (
                            <audio controls src={t.audio} />
                          ) : (
                            <p>No audio captured.</p>
                          )}
                          <div className="links">
                            {[
                              [t.audio, 'Audio', t.extension],
                              [t.video, 'Video', t.videoExtension],
                              [t.midi, 'MIDI', 'mid'],
                              [t.events, 'Events', 'json'],
                            ].map(
                              ([href, label, ext]) =>
                                href && (
                                  <a
                                    key={label}
                                    href={href}
                                    download={(t.name.replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'')||'aerostring-'+(rec.takes.length-i)) + '.' + ext}
                                  >
                                    <Download />
                                    {label}
                                  </a>
                                ),
                            )}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </>
              )}
            </Dialog>
          )}
        </section>
        <aside className="panel mixer">
          <div className="row">
            <h2>
              <SlidersHorizontal />
              Mixer
            </h2>
            <button
              className="icon"
              title="Reset sound"
              onClick={() => {
                s.resetSound()
                update()
              }}
            >
              <RotateCcw />
            </button>
          </div>
          <div className="tuning">
            {s.index === 3 ? (
              <span>Velocity-sensitive drum kit</span>
            ) : (
              <>
                <div className="pair">
                  <Select
                    label="Key"
                    value={s.key}
                    options={keys}
                    onChange={(v) => {
                      s.key = v
                      update()
                    }}
                  />
                  {s.index === 1 ? (
                    <Select
                      label="Chord"
                      value={s.chord}
                      options={['Major', 'Minor', 'Sus4']}
                      onChange={(v) => {
                        s.chord = v
                        update()
                      }}
                    />
                  ) : s.index >= 4 ? (
                    <Select
                      label="Waveform"
                      value={p.wave}
                      options={['sine', 'triangle', 'square', 'sawtooth']}
                      onChange={(v) => patch('wave', v)}
                    />
                  ) : (
                    <Select
                      label="Scale"
                      value={s.scale}
                      options={Object.keys(scales)}
                      onChange={(v) => {
                        s.scale = v as keyof typeof scales
                        update()
                      }}
                    />
                  )}
                </div>
                <div className="row">
                  Octave
                  <div className="counter">
                    <button
                      aria-label="Lower octave"
                      disabled={s.octave <= 2}
                      onClick={() => {
                        s.octave--
                        update()
                      }}
                    >
                      <Minus />
                    </button>
                    {s.octave}
                    <button
                      aria-label="Raise octave"
                      disabled={s.octave >= 6}
                      onClick={() => {
                        s.octave++
                        update()
                      }}
                    >
                      <Plus />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          <Slider label="Volume" value={p.volume} icon={<Volume2 />} onChange={(v) => patch('volume', v)} />
          <div className="effects">
            <h3>Effects</h3>
            <Slider label="Reverb" value={p.reverb} onChange={(v) => patch('reverb', v)} />
            <Slider label="Delay" value={p.delay} onChange={(v) => patch('delay', v)} />
            <Slider
              label="Low-pass"
              value={p.lowpass}
              min={200}
              max={16000}
              step={10}
              unit="Hz"
              onChange={(v) => patch('lowpass', v)}
            />
          </div>
          <button className="btn more" onClick={() => open('Sound design')}>
            <Settings2 />
            Sound design
            <ChevronRight />
          </button>
          <PresetPanel studio={s} refresh={update}/>
        </aside>
        {s.index===5 && <DJDeck studio={s} refresh={update}/>}
        <footer className="panel">
          <button
            className="audio"
            title="Toggle audio"
            onClick={async () => {
              if (!audio.error && audio.status === 'running') {
                s.silence()
                await audio.ctx!.suspend()
              } else await audio.unlock()
              update()
            }}
          >
            {audio.status === 'running' ? <Volume2 /> : <VolumeX />}
            <div>
              Audio
              <b>
                {audio.status === 'running'
                  ? 'Running'
                  : audio.status === 'suspended'
                    ? 'Suspended'
                    : 'Off'}
              </b>
            </div>
          </button>
          <Scope s={s} />
          <button className="stats" title="Performance diagnostics" onClick={() => open('Diagnostics')}>
            {stats.map(([icon, key, v]) => (
              <div key={String(key)}>
                <span>
                  {icon}
                  {key}
                </span>
                <b>{v}</b>
              </div>
            ))}
            <ChevronRight />
          </button>
        </footer>
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
