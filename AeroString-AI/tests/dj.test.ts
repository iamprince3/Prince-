import {afterEach,describe,expect,it,vi} from 'vitest'
import {DJTransport,DJ_LANES} from '../src/dj'
import {Studio} from '../src/studio'
const allSteps=(d:DJTransport)=>{d.clear();for(let i=0;i<16;i++)d.toggle(0,i)}
function simulate(d:DJTransport,seconds:number,dt=.01){
 const hits=[]
 for(let now=0;now<=seconds;now+=dt)hits.push(...d.pump(now))
 return hits
}
describe('DJ transport',()=>{
 it('has four original lanes and deterministic default pattern',()=>{
  const d=new DJTransport()
  expect(DJ_LANES.map(l=>l.note)).toEqual([36,38,45,49])
  expect(d.grid.map(row=>row.filter(Boolean).length)).toEqual([4,2,2,4])
  expect(d.grid.every(row=>row.length===16)).toBe(true)
 })
 it('schedules complete 16-step bars at actual sixteenth duration',()=>{
  const d=new DJTransport();allSteps(d);d.tempo(120);expect(d.start(0)).toBe(true)
  const hits=simulate(d,3.99)
  expect(hits.slice(0,16).map(h=>h.step)).toEqual(Array.from({length:16},(_,i)=>i))
  expect(hits[16].at-hits[0].at).toBeCloseTo(2,8)
  for(let i=1;i<16;i++)expect(hits[i].at-hits[i-1].at).toBeCloseTo(.125,8)
 })
 it('swings alternating intervals without changing bar length',()=>{
  const d=new DJTransport();allSteps(d);d.tempo(120);d.groove(40);d.start(0)
  const h=simulate(d,2.05)
  expect(h[1].at-h[0].at).toBeCloseTo(.175,8)
  expect(h[2].at-h[1].at).toBeCloseTo(.075,8)
  expect(h[16].at-h[0].at).toBeCloseTo(2,8)
 })
 it('uses median tap BPM with bounded tempo and discards stale taps',()=>{
  const d=new DJTransport();d.tap(1000);expect(d.tap(1500)).toBe(120)
  d.tap(2000);d.tap(2470);expect(d.tap(2500)).toBe(120) // accidental short tap resets chain
  expect(d.tap(5500)).toBe(120)
  expect(d.tap(5900)).toBe(150)
  expect(d.tempo(999)).toBe(200);expect(d.tempo(-20)).toBe(60);expect(d.tempo(NaN)).toBe(60)
 })
 it('supports grid editing, mute, clear, reset and invalid index guards',()=>{
  const d=new DJTransport();allSteps(d);d.toggle(-1,0);d.toggle(0,44);d.mute(99);d.mute(0)
  d.start(0);expect(simulate(d,1)).toEqual([])
  d.stop();d.resetPattern();expect(d.grid[0][0]).toBe(true);expect(d.muted).toEqual([false,false,false,false])
  d.clear();expect(d.grid.flat().some(Boolean)).toBe(false)
 })
 it('pauses then restarts first beat without stale playhead',()=>{
  const d=new DJTransport();allSteps(d);d.start(0);d.pump(0)
  expect(d.playhead(0)).toBe(-1);expect(d.playhead(.05)).toBe(0)
  d.stop();expect(d.playhead(2)).toBe(-1);expect(d.pump(2)).toEqual([])
  d.start(2);expect(d.pump(2)[0].step).toBe(0)
 })
 it('drops missed schedule after a long stall rather than bursting old hits',()=>{
  const d=new DJTransport();d.start(0);d.pump(0)
  const hits=d.pump(60)
  expect(hits.length).toBeLessThanOrEqual(DJ_LANES.length*2)
  expect(hits.every(h=>h.at>=60)).toBe(true)
 })
 it('keeps tempo changes continuous and finite',()=>{
  const d=new DJTransport();allSteps(d);d.start(0)
  const a=d.pump(0);d.tempo(180);const b=d.pump(.13)
  expect(b[0].at).toBeGreaterThan(a[0].at);expect(d.groove(Infinity)).toBe(0)
 })
})
describe('Studio DJ integration (audio/DOM doubles)',()=>{
 afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals()})
 function fixture(){
  vi.useFakeTimers();vi.setSystemTime(0)
  vi.stubGlobal('window',{setTimeout,clearTimeout,setInterval,clearInterval})
  vi.stubGlobal('document',{createElement:()=>({}),hidden:false})
  const s=new Studio()
  const ctx={get currentTime(){return Date.now()/1000},state:'running'}
  s.audio.ctx=ctx as AudioContext
  vi.spyOn(s.audio,'unlock').mockResolvedValue(true)
  vi.spyOn(s.audio,'release').mockImplementation(()=>{})
  vi.spyOn(s.audio,'stopGroup').mockImplementation(prefix=>{s.audio.voices=s.audio.voices.filter(v=>!v.id.startsWith(prefix))})
  const play=vi.spyOn(s.audio,'play').mockImplementation((_mode,note,_v,_x,id,_held,at)=>{
   s.audio.voices.push({id:id??'',note,end:(at??ctx.currentTime)+.4,held:false} as unknown as typeof s.audio.voices[number]);return true
  })
  const record=vi.spyOn(s.rec,'note')
  return {s,play,record}
 }
 it('runs only in DJ mode and routes all pad/loop notes to existing drum synth and recorder',async()=>{
  const {s,play,record}=fixture()
  expect(await s.startDJ()).toBe(false)
  s.setMode('DJ Mode');expect(await s.startDJ()).toBe(true)
  vi.advanceTimersByTime(600)
  expect(play.mock.calls.length).toBeGreaterThan(2)
  expect(play.mock.calls.every(c=>c[0]==='Air Drums'&&c[6]!==undefined)).toBe(true)
  expect(record.mock.calls.some(c=>c[2]===true)).toBe(true)
  await s.djPad(1);expect(play.mock.calls.at(-1)?.[1]).toBe(38)
  expect(record.mock.calls.at(-1)?.[2]).toBe(true)
  s.stopDJ()
 })
 it('mode change and tab visibility stop transport, cancel scheduled group and retain gesture group',async()=>{
  const {s,play,record}=fixture()
  s.setMode('DJ Mode');await s.startDJ()
  s.audio.voices.push({id:'pointer1',held:false,note:60,end:9} as unknown as typeof s.audio.voices[number])
  s.stopDJ()
  expect(s.audio.voices.some(v=>v.id==='pointer1')).toBe(true)
  const n=play.mock.calls.length,rec=record.mock.calls.length
  vi.advanceTimersByTime(500);expect(play.mock.calls.length).toBe(n);expect(record.mock.calls.length).toBe(rec)
  await s.startDJ();s.setMode('Air Harp');expect(s.dj.playing).toBe(false)
  s.setMode('DJ Mode');await s.startDJ();Object.assign(document,{hidden:true});vi.advanceTimersByTime(50);expect(s.dj.playing).toBe(false)
 })
})
