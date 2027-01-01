import {useEffect,useRef,useState} from 'react'
import {DJ_LANES,DJ_STEPS} from './dj'
import type {Studio} from './studio'

/** Meters read the existing live master analyser; no fabricated waveform. */
function DJMeter({studio}:{studio:Studio}){
 const [rms,setRms]=useState(-90),[peak,setPeak]=useState(-90)
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const cv=ref.current!,g=cv.getContext('2d')!,samples=new Float32Array(2048),bins=new Uint8Array(1024)
  const toDb=(x:number)=>Math.max(-90,20*Math.log10(Math.max(.0000316,x)))
  const draw=()=>{
   g.clearRect(0,0,240,56)
   const a=studio.audio.analyser
   if(!a||studio.audio.status!=='running'){setRms(-90);setPeak(-90);return}
   a.getFloatTimeDomainData(samples);a.getByteFrequencyData(bins)
   let total=0,max=0
   for(const v of samples){total+=v*v;max=Math.max(max,Math.abs(v))}
   setRms(toDb(Math.sqrt(total/samples.length)));setPeak(toDb(max))
   const gradient=g.createLinearGradient(0,56,0,0);gradient.addColorStop(0,'#24b9a8');gradient.addColorStop(1,'#9ff9cd');g.fillStyle=gradient
   for(let i=0;i<48;i++){
    const lo=Math.max(1,Math.floor((i/48)**2*640)),hi=Math.max(lo+1,Math.floor(((i+1)/48)**2*640))
    let v=0;for(let j=lo;j<hi;j++)v=Math.max(v,bins[j])
    const h=Math.max(1,v/255*54);g.fillRect(i*5,56-h,3,h)
   }
  }
  draw();const id=window.setInterval(draw,80);return()=>clearInterval(id)
 },[studio])
 return <div className="dj-meter"><div className="dj-meter-text"><b>Master analysis</b><span>RMS {rms.toFixed(1)} dBFS · Peak {peak.toFixed(1)} dBFS</span></div><div className="dj-level" role="meter" aria-label="Master RMS level" aria-valuemin={-90} aria-valuemax={0} aria-valuenow={rms}><i style={{width:Math.max(0,Math.min(100,100*(rms+90)/90))+'%'}}/></div><canvas ref={ref} width={240} height={56} aria-label="Live master frequency spectrum"/></div>
}
export function DJDeck({studio:s,refresh}:{studio:Studio;refresh:()=>void}){
 const d=s.dj,[head,setHead]=useState(-1),[count,setCount]=useState(0),[starting,setStarting]=useState(false)
 useEffect(()=>{const id=window.setInterval(()=>{const now=s.audio.ctx?.currentTime??0;setHead(d.playhead(now));setCount(d.countBeat(now))},32);return()=>clearInterval(id)},[s,d])
 const edited=(type:string,value:unknown)=>{s.rec.log({type,value});refresh()}
 return <section className="panel dj-deck" aria-label="DJ rhythm workstation">
  <div className="dj-title"><div><span className="dj-kicker">AEROSTRING / LIVE PERFORMANCE</span><h2>Rhythm Workstation</h2><p>Original procedural percussion. Gesture surface and mixer remain live.</p></div><div className="dj-status" aria-live="polite">{d.playing?(count?'● COUNT-IN '+count+'/4':head<0?'● PREPARING':'● LOOP RUNNING'):'○ TRANSPORT STOPPED'}</div></div>
  <div className="dj-work-controls">
   <div className="dj-transport"><button className={'btn '+(!d.playing?'primary':'')} disabled={starting} onClick={async()=>{if(d.playing){s.stopDJ();refresh();return}setStarting(true);try{await s.startDJ()}finally{setStarting(false);refresh()}}}>{starting?'Enabling…':d.playing?'■ Stop loop':'▶ Play loop'}</button>
    <button className="btn" onClick={()=>edited('dj_tap_bpm',d.tap(performance.now()))}>Tap BPM</button>
    <label>Tempo <input type="number" min={60} max={200} step={1} aria-label="DJ tempo BPM" value={d.bpm} onChange={e=>edited('dj_bpm',d.tempo(e.target.valueAsNumber))}/> BPM</label></div>
   <label className="dj-swing">Swing <input type="range" min="0" max="40" step="1" value={d.swing} aria-label="DJ swing" onChange={e=>edited('dj_swing',d.groove(+e.target.value))}/><output>{d.swing}%</output></label>
   <div className="dj-actions"><button className="btn" onClick={()=>{d.clear();edited('dj_pattern','clear')}}>Clear grid</button><button className="btn" onClick={()=>{d.resetPattern();edited('dj_pattern','default')}}>Reset grid</button></div>
  </div>
  <div className="dj-clock-panel" aria-label="Performance timing">
   <div className="dj-clock-heading"><span className="dj-kicker">TEMPO / METRONOME</span><div className="dj-beats" aria-label={count?'Count-in beat '+count:head>=0?'Beat '+(Math.floor(head/4)+1):'Stopped'}>{[1,2,3,4].map(n=><span key={n} className={(count|| (head>=0?Math.floor(head/4)+1:0))===n?'active':''}>{n}</span>)}</div></div>
   <div className="dj-clock-options">
    <label><input type="checkbox" checked={d.countIn} onChange={e=>{d.countIn=e.target.checked;edited('dj_count_in',d.countIn)}}/> One-bar count-in (next start)</label>
    <label><input type="checkbox" checked={d.metronome} onChange={e=>{d.metronome=e.target.checked;edited('dj_metronome',d.metronome)}}/> Metronome</label>
    <label><input type="checkbox" checked={d.quantize} onChange={e=>{d.quantize=e.target.checked;edited('dj_quantize',d.quantize)}}/> Quantize live pads</label>
    <label>Click level <input type="range" min={0} max={100} value={d.clickGain} aria-label="Metronome click level" onChange={e=>edited('dj_click_gain',d.gain(+e.target.value))}/><output>{d.clickGain}%</output></label>
   </div>
   <div className="dj-timing"><span>Pad handler: {s.djPadHandlerMs===undefined?'—':s.djPadHandlerMs.toFixed(1)+' ms'}</span><span>Scheduler lead: {s.djScheduleLeadMs===undefined?'—':s.djScheduleLeadMs.toFixed(1)+' ms'}</span><span>Queued pads: {d.queuedPads}</span><small>Software timings only; not measured acoustic or webcam latency. Click is included in audio capture, not MIDI note events.</small></div>
  </div>
  <div className="dj-grid-scroll" tabIndex={0} aria-label="Beat grid, scroll horizontally on small screens">
   <div className="dj-grid"><div className="dj-lane-label">TRACK</div>{Array.from({length:DJ_STEPS},(_,i)=><span className={'dj-step-number '+(head===i?'now':'')} key={i}>{i+1}</span>)}
   {DJ_LANES.map((lane,l)=><div className="dj-row" key={lane.label}><button type="button" className="dj-lane-label" aria-label={'Mute '+lane.label} aria-pressed={d.muted[l]} title={'Toggle '+lane.label+' mute'} onClick={()=>{d.mute(l);edited('dj_lane_mute',{lane:lane.label,muted:d.muted[l]})}}>{lane.label}{d.muted[l]?' ×':''}</button>{d.grid[l].map((on,i)=><button type="button" className={'dj-step '+(i%4===0?'beat ':'')+(head===i?'now ':'')+(d.muted[l]?'dim':'')} aria-label={lane.label+' step '+(i+1)} aria-pressed={on} key={i} onClick={()=>{d.toggle(l,i);edited('dj_step',{lane:lane.label,step:i+1,on:d.grid[l][i]})}}/>)}</div>)}</div>
  </div>
  <div className="dj-perform"><div className="dj-pads"><span className="dj-kicker">PERFORMANCE PADS</span><div>{DJ_LANES.map((x,i)=><button className="dj-pad" key={x.label} onClick={async()=>{await s.djPad(i);refresh()}}>{x.label}<small>MIDI {x.note}</small></button>)}</div></div><DJMeter studio={s}/></div>
  <small className="dj-note">Record before playing the loop to capture its synthesized audio and drum-channel MIDI. Switching instrument, muting audio, opening a blocking dialog or hiding the tab stops transport; restart manually.</small>
 </section>
}
