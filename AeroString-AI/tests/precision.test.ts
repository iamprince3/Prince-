import {describe,expect,it} from 'vitest'
import {Tracker,pinchRatio,type RawHand} from '../src/tracking'
import {Gestures} from '../src/gestures'
import {synthetic} from './fixtures'
function format(h:RawHand,aspect:number):RawHand {
 return {...h,aspect,points:h.points.map(p=>({...p,y:.5+(p.y-.5)*aspect}))}
}
describe('Precision fingertip mapping (synthetic landmarks, not webcam)',()=>{
 it('preserves physical pinch ratio across portrait, square and widescreen crops',()=>{
  const raw=synthetic();raw.points[4]={x:raw.points[8].x-.025,y:raw.points[8].y+.02,z:0}
  const ratios=[.6,1,1.6,2].map(a=>pinchRatio(new Tracker().update([format(raw,a)],0)[0]))
  for(const ratio of ratios)expect(ratio).toBeCloseTo(ratios[0],10)
 })
 it('does not generate stale movement on viewport crop change',()=>{
  const t=new Tracker(),g=new Gestures()
  g.step(t.update([format(synthetic(),1)],0),[],0)
  const h=t.update([format(synthetic(),1.8)],33)[0]
  expect(h.velocity.every(v=>v.x===0&&v.y===0&&v.z===0)).toBe(true)
  expect(g.step([h],[],33)).toEqual([])
 })
 it('rejects invalid coordinates and retains strongest duplicate handedness detection',()=>{
  const t=new Tracker(),a=synthetic(),b={...synthetic(),score:.8}
  expect(t.update([b,a],0)[0].score).toBe(.98)
  a.points[4].x=NaN
  expect(t.update([a],33)).toHaveLength(0)
 })
 it('maintains one pinch and one release under noisy close and hold input',()=>{
  const t=new Tracker(),g=new Gestures(),events:string[]=[]
  for(let i=0;i<80;i++){
   const h=synthetic();const d=i<8||i>60?.16:.018+(i%2?.003:-.003)
   h.points[4]={...h.points[8],x:h.points[8].x-d}
   events.push(...g.step(t.update([format(h,1.6)],i*33),[],i*33).map(e=>e.type))
  }
  expect(events.filter(x=>x==='pinch')).toHaveLength(1)
  expect(events.filter(x=>x==='release')).toHaveLength(1)
 })
 it('does not emit gesture when tracking reappears at a different screen position',()=>{
  const t=new Tracker(),g=new Gestures()
  g.step(t.update([synthetic()],0),[],0)
  g.step(t.update([],33),[],33)
  const h=t.update([synthetic('Left',.75)],66)[0]
  expect(g.step([h],[],66)).toEqual([])
 })
})
