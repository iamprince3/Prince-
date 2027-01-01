import {describe,it,expect} from 'vitest'
import {Tracker} from '../src/tracking'
import {Gestures} from '../src/gestures'
import {synthetic} from './fixtures'
const open=()=>synthetic()
const closed=()=>{const h=open();h.points[4]={...h.points[8],x:h.points[8].x-.01};return h}
const pinch=(es:ReturnType<Gestures['step']>)=>es.filter(e=>e.type==='pinch')
describe('V5.1 timestamp discontinuity (synthetic only)',()=>{
 for(const time of [100,99,0,280])it('rejects closed first frame at '+time+' and rearms',()=>{
  const t=new Tracker(),g=new Gestures()
  const step=(h:ReturnType<typeof open>,ms:number)=>g.step(t.update([h],ms),[],ms)
  step(open(),100);expect(pinch(step(closed(),time))).toHaveLength(0);expect(g.pinched.size).toBe(0)
  for(let i=1;i<=8;i++)step(open(),time+i*33)
  const ev=[];for(let i=9;i<=16;i++)ev.push(...step(closed(),time+i*33))
  expect(pinch(ev)).toHaveLength(1)
 })
 for(const empty of [false,true])it('clears stale cooldown after actual attack and rewind; empty='+empty,()=>{
  const t=new Tracker(),g=new Gestures()
  const run=(h:ReturnType<typeof open>,ms:number)=>Array.from({length:8},(_,i)=>g.step(t.update([h],ms+i*33),[],ms+i*33)).flat()
  run(open(),10000);expect(pinch(run(closed(),10264))).toHaveLength(1)
  if(empty)g.step(t.update([],10528),[],10528)
  expect(pinch(run(closed(),0))).toHaveLength(0);expect(g.pinched.size).toBe(0)
  run(open(),264);expect(pinch(run(closed(),528))).toHaveLength(1)
 })
 it('rejects nonfinite time and retains calibration',()=>{
  const t=new Tracker(),g=new Gestures();g.setPinchThreshold('Left',.2);g.sensitivity=.8
  g.step(t.update([open()],100),[],100)
  expect(g.step(t.update([closed()],133),[],NaN)).toEqual([])
  expect(g.pinched.size).toBe(0);expect(g.thresholdFor('Left')).toBe(.2);expect(g.sensitivity).toBe(.8)
 })
})
