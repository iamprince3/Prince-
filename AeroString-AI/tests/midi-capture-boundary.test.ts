import {describe,it,expect,vi,afterEach} from 'vitest'
import {Recorder,type MidiEvent} from '../src/record'
import {Studio} from '../src/studio'
async function readTake(r:Recorder){
 await r.stop()
 const take=r.takes[0],json=await(await fetch(take.events)).json() as {notes:MidiEvent[];events:{type?:string;id?:string}[];duration:number}
 r.remove(take);return {take,json}
}
describe('Actual Recorder.stop serialization and scheduled boundary',()=>{
 afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();vi.unstubAllGlobals()})
 it('reproduces and drops early future DJ pair when recording stops 0.4 ms before onset',async()=>{
  let now=1199.3;vi.spyOn(performance,'now').mockImplementation(()=>now);const r=new Recorder();r.startTime=1000
  r.note(36,.8,true,500,'djseq:future',1200)
  r.log({type:'dj_hit',id:'djseq:future',plannedOnsetMs:200})
  now=1199.6;const {take,json}=await readTake(r)
  expect(take.count).toBe(0);expect(json.notes).toEqual([]);expect(json.events.filter(e=>e.id==='djseq:future')).toEqual([])
 })
 it('drops note exactly at capture boundary but retains earlier onset and clips tail',async()=>{
  let now=1150;vi.spyOn(performance,'now').mockImplementation(()=>now);const r=new Recorder();r.startTime=1000
  r.note(36,.8,true,500,'djseq:played',1150)
  r.note(38,.8,true,500,'djseq:edge',1200)
  now=1200;const {take,json}=await readTake(r)
  expect(take.count).toBe(1)
  expect(json.notes).toEqual([{ms:150,note:36,velocity:.8,drum:true},{ms:200,note:36,velocity:0,drum:true}])
 })
 it('preserves ordinary held note and finite notes that ended before stop',async()=>{
  let now=1100;vi.spyOn(performance,'now').mockImplementation(()=>now);const r=new Recorder();r.startTime=1000
  r.note(60,.6,false,Infinity,'pointer1')
  now=1120;r.note(38,.8,true,20,'pad')
  now=1200;const {take,json}=await readTake(r)
  expect(take.count).toBe(2)
  expect(json.notes).toEqual([{ms:100,note:60,velocity:.6,drum:false},{ms:120,note:38,velocity:.8,drum:true},{ms:140,note:38,velocity:0,drum:true},{ms:200,note:60,velocity:0,drum:false}])
 })
 it('transport stop removes pending note event too, not a misleading note log',async()=>{
  let now=1100;vi.spyOn(performance,'now').mockImplementation(()=>now);const r=new Recorder();r.startTime=1000
  r.note(36,.8,true,500,'djseq:future',1200)
  r.log({type:'dj_hit',id:'djseq:future',plannedOnsetMs:200})
  now=1150;r.finishNoteGroup('djseq:')
  now=1300;const {take,json}=await readTake(r);expect(take.count).toBe(0);expect(json.notes).toEqual([]);expect(json.events).toEqual([])
 })
 it('registers current take at scheduling, avoids duplicate on deferred timer',async()=>{
  vi.useFakeTimers();vi.setSystemTime(1000)
  vi.stubGlobal('window',{setTimeout,clearTimeout,setInterval,clearInterval});vi.stubGlobal('document',{createElement:()=>({}),hidden:false})
  const s=new Studio();s.audio.ctx={get currentTime(){return Date.now()/1000},state:'running'} as AudioContext
  vi.spyOn(s.audio,'unlock').mockResolvedValue(true);vi.spyOn(s.audio,'release').mockImplementation(()=>{});vi.spyOn(s.audio,'stopGroup').mockImplementation(()=>{})
  vi.spyOn(s.audio,'play').mockImplementation((_m,n,_v,_x,id,_held,at)=>{s.audio.voices.push({id:id??'',note:n,end:(at??0)+.4,held:false} as unknown as typeof s.audio.voices[number]);return true})
  const record=vi.spyOn(s.rec,'note')
  s.setMode('DJ Mode');s.dj.clear();s.dj.toggle(0,0)
  const base=performance.now();s.rec.startTime=base||.001
  expect(await s.startDJ()).toBe(true)
  expect(record).toHaveBeenCalledTimes(1) // first note scheduled 50 ms into future
  vi.advanceTimersByTime(70)
  expect(record).toHaveBeenCalledTimes(1) // onset timer does not duplicate
  s.stopDJ()
 })
})
