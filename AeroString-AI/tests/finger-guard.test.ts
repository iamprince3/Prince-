import {describe,it,expect} from 'vitest'
import {Tracker,distalRatios,fingerQuality,type RawHand} from '../src/tracking'
import {Gestures,wires} from '../src/gestures'
import {synthetic} from './fixtures'
const closed = (side='Left')=>{const h=synthetic(side);h.points[4]={...h.points[8],x:h.points[8].x-.01};return h}
const open=()=>synthetic()
const clip=(h:RawHand)=>{h.points[8].x=1.2;return h}
describe('V5 fingertip geometry guard (synthetic only)',()=>{
  it('identifies clipped index independently from middle and ring',()=>{
    const h=clip(open())
    const q=fingerQuality(h.points,1)
    expect(q[1]).toEqual({usable:false,reason:'outside frame'})
    expect(q[2].usable).toBe(true);expect(q[3].usable).toBe(true)
  })
  it('rejects nonfinite scores and does not fabricate fingertip confidence',()=>{
    const h=open();h.score=NaN
    expect(new Tracker().update([h],0)).toHaveLength(0)
  })
  it('calibrates reference lengths per hand, clears only on explicit reset',()=>{
    const tracker=new Tracker(),h=open(),ref=distalRatios(h.points,1)
    expect(tracker.setFingerReferences('Left',ref)).toBe(true)
    expect(tracker.setFingerReferences('Right',[NaN,1,1,1,1])).toBe(false)
    expect(tracker.isFingerCalibrated('Left')).toBe(true)
    expect(tracker.isFingerCalibrated('Right')).toBe(false)
    tracker.reset();expect(tracker.isFingerCalibrated('Left')).toBe(true)
    tracker.clearFingerReferences();expect(tracker.isFingerCalibrated('Left')).toBe(false)
  })
  it('rejects implausibly stretched calibrated distal segment without blocking adjacent fingers',()=>{
    const h=open(),ref=distalRatios(h.points,1),tracker=new Tracker()
    tracker.setFingerReferences('Left',ref)
    h.points[8].x+=.21
    const result=tracker.update([h],0)[0]
    expect(result.fingers[1]).toEqual({usable:false,reason:'calibrated geometry'})
    expect(result.fingers[2].usable).toBe(true)
  })
  it('never emits an index attack from clipped tip or first recovered frame',()=>{
    const tracker=new Tracker(),g=new Gestures()
    g.step(tracker.update([open()],0),wires(),0)
    const a=g.step(tracker.update([clip(open())],33),wires(),33)
    expect(a.filter(e=>e.finger===8)).toEqual([])
    const returning=tracker.update([open()],66)[0]
    expect(returning.velocity[8]).toEqual({x:0,y:0,z:0})
    expect(g.step([returning],wires(),66).filter(e=>e.finger===8)).toEqual([])
  })
  it('retains independent calibrated pinch thresholds and rejects invalid values',()=>{
    const g=new Gestures()
    expect(g.setPinchThreshold('Left',.20)).toBe(true)
    expect(g.setPinchThreshold('Right',NaN)).toBe(false)
    expect(g.thresholdFor('Left')).toBe(.20)
    expect(g.thresholdFor('Right')).toBe(.29)
    g.reset();expect(g.thresholdFor('Left')).toBe(.20)
    g.clearPinchThresholds();expect(g.thresholdFor('Left')).toBe(.29)
  })
  it('never arms a pinch on an already closed hand entering view',()=>{
    const tracker=new Tracker(),g=new Gestures()
    for(let i=0;i<8;i++)g.step(tracker.update([closed()],i*33),[],i*33)
    expect(g.pinched.size).toBe(0)
    for(let i=8;i<15;i++)g.step(tracker.update([open()],i*33),[],i*33)
    const events=[]
    for(let i=15;i<23;i++)events.push(...g.step(tracker.update([closed()],i*33),[],i*33))
    expect(events.filter(e=>e.type==='pinch')).toHaveLength(1)
    expect(g.pinched.has('Left')).toBe(true)
  })
  it('cancels an active pinch on occlusion, ignores closed return, then re-arms after open',()=>{
    const t=new Tracker(),g=new Gestures(),events=[]
    const step=(h:RawHand,i:number)=>g.step(t.update([h],i*33),[],i*33)
    step(open(),0)
    for(let i=1;i<8;i++)events.push(...step(closed(),i))
    expect(g.pinched.has('Left')).toBe(true)
    expect(step(clip(closed()),8).filter(x=>x.type==='release')).toHaveLength(0)
    expect(g.pinched.size).toBe(0)
    for(let i=9;i<16;i++)expect(step(closed(),i).filter(x=>x.type==='pinch')).toHaveLength(0)
    expect(g.pinched.size).toBe(0)
    for(let i=16;i<23;i++)step(open(),i)
    for(let i=23;i<30;i++)events.push(...step(closed(),i))
    expect(events.filter(x=>x.type==='pinch')).toHaveLength(2)
  })
})
