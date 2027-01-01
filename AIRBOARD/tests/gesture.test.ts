import {describe,it,expect} from 'vitest'
import {GestureController,Calibrator,metrics,type Hand} from '../src/gesture'
function hand(x=.5,gap=.12,aspect=1):Hand{
 const y=.65
 const points=Array.from({length:21},(_,i)=>i?{x:x+(Math.floor((i-1)/4)-2)*.035,y:y-(.1+(i-1)%4*.035)*aspect,z:0}:{x,y,z:0})
 points[4]={x:points[8].x-gap,y:points[8].y,z:0}
 return {score:.95,aspect,points}
}
const types=(a:ReturnType<GestureController['step']>)=>a.map(v=>v.type)
describe('Gesture precision — synthetic only',()=>{
 it('corrects physical thumb/index ratio for different camera aspect ratios',()=>{const a=metrics(hand(.5,.025,1))!.ratio;for(const ratio of [.6,1.6,2])expect(metrics(hand(.5,.025,ratio))?.ratio).toBeCloseTo(a,8)})
 it('filters poor confidence and nonfinite landmarks',()=>{const h=hand();expect(metrics({...h,score:.2})).toBe(null);h.points[8].x=NaN;expect(metrics(h)).toBe(null)})
 it('requires open-to-pinch transition, emits one draw start then moves then release',()=>{const g=new GestureController();g.setMode('draw');const events=[];for(let i=0;i<12;i++)events.push(...types(g.step(hand(.5,i<4||i>=9?.14:.01),i*33+1)));expect(events.filter(x=>x==='start')).toHaveLength(1);expect(events.filter(x=>x==='end')).toHaveLength(1);expect(events).toContain('move')})
 it('does not draw when reacquired already pinched',()=>{const g=new GestureController();g.setMode('draw');for(let i=0;i<8;i++)expect(types(g.step(hand(.5,.01),i*30+1))).not.toContain('start')})
 it('ends drawing on tracking loss and never bridges gap on reacquire',()=>{const g=new GestureController();g.setMode('draw');g.step(hand(.5,.14),1);g.step(hand(.5,.14),34);g.step(hand(.5,.01),67);expect(types(g.step(hand(.5,.01),100))).toContain('start');expect(types(g.step(undefined,133))).toContain('end');expect(types(g.step(hand(.75,.01),166))).not.toContain('start')})
 it('prevents stale cross-crop motion and resets drawing on resize',()=>{const g=new GestureController();g.setMode('draw');g.step(hand(.5,.14),1);g.step(hand(.5,.14),34);g.step(hand(.5,.01),67);g.step(hand(.5,.01),100);expect(types(g.step(hand(.5,.01,1.6),133))).toContain('end')})
 it('laser mode never draws or navigates',()=>{const g=new GestureController();for(let i=0;i<15;i++){const a=types(g.step(hand(.3+i*.02,i%2?.01:.14),1+i*30));expect(a).not.toContain('start');expect(a).not.toContain('next')}})
 it('requires deliberate horizontal open palm swipe and enforces cooldown',()=>{const g=new GestureController();g.setMode('navigate');let a:string[]=[];for(let i=0;i<12;i++)a.push(...types(g.step(hand(.85-i*.045,.14),i*30+1)));expect(a.filter(x=>x==='next')).toHaveLength(1);for(let i=0;i<10;i++)a.push(...types(g.step(hand(.35+i*.04,.14),400+i*30)));expect(a.filter(x=>x==='previous')).toHaveLength(0)})
 it('blocks navigation on pinch or vertical/noisy movement',()=>{const g=new GestureController();g.setMode('navigate');for(let i=0;i<15;i++){const a=types(g.step(hand(.8-i*.03,.01),1+i*30));expect(a).not.toContain('next')}})
 it('two-pose calibration computes bounded close and wider release thresholds',()=>{const c=new Calibrator();for(let i=0;i<15;i++)c.step(hand(.5,.14));expect(c.phase).toBe('pinch');for(let i=0;i<15;i++)c.step(hand(.5,.01));expect(c.phase).toBe('done');expect(c.result!.close).toBeGreaterThanOrEqual(.16);expect(c.result!.release).toBeGreaterThan(c.result!.close)})
})
