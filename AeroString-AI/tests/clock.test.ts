import {describe,it,expect,vi,afterEach} from 'vitest'
import {DJTransport,type Click,type DJHit} from '../src/dj'
import {Studio} from '../src/studio'
import {AudioEngine} from '../src/audio'
import {validatePreset} from '../src/presets'
function run(d:DJTransport,seconds:number,begin=0){
 const hits:DJHit[]=[],clicks:Click[]=[]
 for(let t=begin;t<begin+seconds;t+=.01){hits.push(...d.pump(t));clicks.push(...d.drainClicks())}
 return {hits,clicks}
}
describe('DJ audio-clock timing',()=>{
 it('one-bar count-in at 120 BPM gives four quarter clicks and no percussion before beat 1',()=>{
  const d=new DJTransport();d.tempo(120);d.countIn=true;d.start(0)
  const {hits,clicks}=run(d,2.5)
  expect(clicks).toHaveLength(4);for(let i=0;i<4;i++)expect(clicks[i].at).toBeCloseTo(.05+i*.5,9)
  expect(clicks[0].accent).toBe(true);expect(clicks.slice(1).every(c=>!c.accent&&c.countIn)).toBe(true)
  expect(hits[0].at).toBeCloseTo(2.05,9);expect(hits.every(h=>h.step>=0)).toBe(true)
 })
 it('metronome stays quarter-aligned despite 40% swing',()=>{
  const d=new DJTransport();d.tempo(150);d.groove(40);d.metronome=true;d.start(0)
  const {clicks}=run(d,3.2);expect(clicks.length).toBeGreaterThan(6)
  clicks.forEach((c,i)=>expect(c.at).toBeCloseTo(.05+i*.4,8))
  expect(clicks.map(c=>c.accent).slice(0,5)).toEqual([true,false,false,false,true])
 })
 it('count-in visual beat follows actual audio time, not lookahead',()=>{
  const d=new DJTransport();d.countIn=true;d.start(0);d.pump(0)
  expect(d.countBeat(.01)).toBe(0);expect(d.countBeat(.06)).toBe(1);expect(d.playhead(.06)).toBe(-1)
  run(d,.65,.01);expect(d.countBeat(.57)).toBe(2)
 })
 it('quantization puts manual pads on next unscheduled sixteenth and coalesces duplicates',()=>{
  const d=new DJTransport();d.quantize=true;d.clear();d.start(0);d.pump(0)
  expect(d.queuePad(1,.7)).toBe(true);expect(d.queuePad(1,.9)).toBe(true);expect(d.queuedPads).toBe(1)
  const {hits}=run(d,.28,.01);expect(hits).toHaveLength(1);expect(hits[0]).toMatchObject({step:1,lane:1,velocity:.9,manual:true});expect(hits[0].at).toBeCloseTo(.175,9);expect(d.queuedPads).toBe(0)
 })
 it('does not double-fire step with both manual hit and pattern; lane mute affects pattern only',()=>{
  const d=new DJTransport();d.quantize=true;d.start(0);d.pump(0);d.toggle(0,1);expect(d.queuePad(0,.8)).toBe(true);const a=run(d,.18,.01).hits.filter(h=>h.lane===0&&h.step===1);expect(a).toHaveLength(1);expect(a[0].manual).toBe(true)
  d.mute(1);expect(d.queuePad(1,.7)).toBe(true);expect(run(d,.18,.20).hits.some(h=>h.lane===1&&h.manual)).toBe(true)
 })
 it('no queue when stopped/counting/disabled and no stale queued hit on stall or restart',()=>{
  const d=new DJTransport();d.quantize=true;expect(d.queuePad(0,.8)).toBe(false);d.countIn=true;d.start(0);expect(d.queuePad(0,.8)).toBe(false)
  d.stop();d.countIn=false;d.start(0);d.pump(0);d.queuePad(0,.8);d.pump(20);expect(d.queuedPads).toBe(0);d.queuePad(0,.8);d.stop();d.start(30);expect(d.queuedPads).toBe(0)
 })
 it('zero click gain suppresses even count-in audio while still delaying pattern',()=>{
  const d=new DJTransport();d.countIn=true;d.gain(0);d.start(0);const {clicks,hits}=run(d,2.11)
  expect(clicks).toEqual([]);expect(hits[0].at).toBeCloseTo(2.05,8)
 })
})
describe('Studio V4 integration',()=>{
 afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals()})
 it('generated click schedules audio and disconnects on stop, master only',()=>{
  const a=new AudioEngine(),set=vi.fn(),ramp=vi.fn(),exp=vi.fn(),connect=vi.fn(),disconnect=vi.fn(),start=vi.fn(),stop=vi.fn()
  const o={type:'sine',frequency:{value:0},connect,disconnect,start,stop,onended:null}
  const g={gain:{setValueAtTime:set,linearRampToValueAtTime:ramp,exponentialRampToValueAtTime:exp},connect,disconnect}
  connect.mockImplementation(()=>g)
  a.ctx={currentTime:1,state:'running',createOscillator:()=>o,createGain:()=>g} as unknown as AudioContext
  expect(a.click(1.05,true,.5)).toBe(true);expect(o.frequency.value).toBe(1760);expect(start).toHaveBeenCalledWith(1.05);expect(ramp.mock.calls[0][0]).toBeCloseTo(.065,10);expect(ramp.mock.calls[0][1]).toBeCloseTo(1.053,10);expect(a.click(2,true,.5)).toBe(false)
  a.stopClicks();expect(stop).toHaveBeenCalledTimes(2);expect(disconnect).toHaveBeenCalled()
 })
 it('counts in before recording MIDI percussion, clicks only in audio path, safe transport stop',async()=>{
  vi.useFakeTimers();vi.setSystemTime(0);vi.stubGlobal('window',{setTimeout,clearTimeout,setInterval,clearInterval});vi.stubGlobal('document',{createElement:()=>({}),hidden:false})
  const s=new Studio();s.audio.ctx={get currentTime(){return Date.now()/1000},state:'running'} as AudioContext
  vi.spyOn(s.audio,'unlock').mockResolvedValue(true);vi.spyOn(s.audio,'release').mockImplementation(()=>{});vi.spyOn(s.audio,'stopGroup').mockImplementation(()=>{})
  const click=vi.spyOn(s.audio,'click').mockReturnValue(true),record=vi.spyOn(s.rec,'note')
  const play=vi.spyOn(s.audio,'play').mockImplementation((_m,n,_v,_x,id,_held,at)=>{s.audio.voices.push({id:id??'',note:n,end:(at??0)+.4,held:false} as unknown as typeof s.audio.voices[number]);return true})
  s.setMode('DJ Mode');s.dj.countIn=true;s.dj.metronome=true;expect(await s.startDJ()).toBe(true)
  vi.advanceTimersByTime(1600);expect(click).toHaveBeenCalledTimes(4);expect(play).not.toHaveBeenCalled();expect(record).not.toHaveBeenCalled()
  vi.advanceTimersByTime(600);expect(play).toHaveBeenCalled();expect(record.mock.calls.every(c=>c[2]===true)).toBe(true)
  s.stopDJ();const n=click.mock.calls.length;vi.advanceTimersByTime(500);expect(click.mock.calls.length).toBe(n)
 })
 it('new clock preset roundtrips and old V3 preset restores safe defaults',()=>{
  vi.stubGlobal('document',{createElement:()=>({})});const s=new Studio();s.dj.countIn=true;s.dj.metronome=true;s.dj.quantize=true;s.dj.gain(65)
  const p=s.capturePreset('Clock')!;expect(p.clock).toEqual({countIn:true,metronome:true,quantize:true,clickGain:65})
  s.dj.gain(10);expect(s.recallPreset(p)).toBe(true);expect(s.dj.clickGain).toBe(65)
  const old={...p};delete old.clock;expect(validatePreset(old)).not.toBe(null);expect(s.recallPreset(old)).toBe(true);expect(s.dj.quantize).toBe(false);expect(s.dj.clickGain).toBe(35)
  expect(validatePreset({...p,clock:{...p.clock,clickGain:999}})).toBe(null)
 })
})
