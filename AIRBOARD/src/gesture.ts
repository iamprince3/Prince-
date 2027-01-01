import {clamp,type Point} from './state'
export type Hand={score:number;points:{x:number;y:number;z:number}[];aspect:number}
export type Mode='pointer'|'draw'|'navigate'
export type Action={type:'cursor'|'start'|'move'|'end'|'next'|'previous'|'lost';point?:Point}
export type Calibration={close:number;release:number}
const d=(a:Point,b:Point,aspect:number)=>Math.hypot(a.x-b.x,(a.y-b.y)/aspect)
export function metrics(h:Hand){
 if(!Number.isFinite(h.score)||h.score<.65||!Number.isFinite(h.aspect)||h.aspect<.3||h.aspect>4||h.points.length!==21||h.points.some(p=>![p.x,p.y,p.z].every(Number.isFinite)))return null
 const p=h.points,span=d(p[0],p[9],h.aspect)
 if(span<.035||span>.65)return null
 const ratio=d(p[4],p[8],h.aspect)/span
 const open=[8,12,16,20].filter(i=>d(p[0],p[i],h.aspect)>1.12*d(p[0],p[i-2],h.aspect)).length>=3
 return {point:{x:clamp(p[8].x),y:clamp(p[8].y)},ratio,open,span,wrist:p[0]}
}
export class Calibrator{
 phase:'open'|'pinch'|'done'='open';samples:number[]=[];private open=0;private previous?:Point;result?:Calibration
 step(h:Hand|undefined){
  if(this.phase==='done')return this.result
  const m=h&&metrics(h);if(!m){this.samples=[];this.previous=undefined;return}
  const stable=!this.previous||Math.hypot(m.point.x-this.previous.x,m.point.y-this.previous.y)<.04
  this.previous=m.point
  if(!stable||(this.phase==='open'?m.ratio<.6:m.ratio>.36)){this.samples=[];return}
  this.samples.push(m.ratio)
  if(this.samples.length<15)return
  const median=[...this.samples].sort((a,b)=>a-b)[7]
  this.samples=[];this.previous=undefined
  if(this.phase==='open'){this.open=median;this.phase='pinch';return}
  const close=clamp(median+(this.open-median)*.22,.16,.42)
  this.result={close,release:clamp(close+.17,.33,.68)};this.phase='done';return this.result
 }
}
export class CalibrationWindow{
 readonly expiresAt:number
 session=new Calibrator()
 constructor(now:number,limitMs=18000){this.expiresAt=now+limitMs}
 get expired(){return this.session.phase!=='done'}
 step(h:Hand|undefined){return this.session.step(h)}
 timedOut(now:number){return this.expired&&now>=this.expiresAt}
}
export class GestureController{
 mode:Mode='pointer';threshold:Calibration={close:.29,release:.47};private cursor?:Point;private last=0;private closed=false;private drawArmed=false;private closeFrames=0;private openFrames=0;private swipe?:{point:Point;time:number};private cooldown=0;private aspect=0
 setMode(mode:Mode):Action[]{const out=this.reset();this.mode=mode;return out}
 reset():Action[]{const a:Action[]=this.closed&&this.mode==='draw'?[{type:'end'}]:[];this.cursor=undefined;this.last=0;this.closed=false;this.drawArmed=false;this.closeFrames=this.openFrames=0;this.swipe=undefined;this.aspect=0;return [...a,{type:'lost'}]}
 step(h:Hand|undefined,t:number):Action[]{
  const m=h&&metrics(h)
  if(!m||!Number.isFinite(t)||(this.last&&t<=this.last))return this.reset()
  const out:Action[]=[]
  if(this.last&&(t-this.last>180||Math.abs(h!.aspect-this.aspect)>.035||this.cursor&&Math.hypot(m.point.x-this.cursor.x,m.point.y-this.cursor.y)>.45))out.push(...this.reset())
  const dt=this.last?Math.max(.005,(t-this.last)/1000):.033
  this.last=t;this.aspect=h!.aspect
  const prior=this.cursor
  const alpha=prior?clamp(1-Math.exp(-dt*(12+120*Math.hypot(m.point.x-prior.x,m.point.y-prior.y))),.18,.92):1
  this.cursor=prior?{x:prior.x+(m.point.x-prior.x)*alpha,y:prior.y+(m.point.y-prior.y)*alpha}:m.point
  out.push({type:'cursor',point:this.cursor})
  if(m.ratio>this.threshold.release){this.openFrames++;this.closeFrames=0}
  else if(m.ratio<this.threshold.close){this.closeFrames++;this.openFrames=0}
  else {this.closeFrames=this.openFrames=0}
  if(this.openFrames>=2){
   this.drawArmed=true
   if(this.closed){this.closed=false;if(this.mode==='draw')out.push({type:'end'})}
  }
  if(this.mode==='draw'&&this.drawArmed&&!this.closed&&this.closeFrames>=2){this.closed=true;out.push({type:'start',point:this.cursor})}
  else if(this.mode==='draw'&&this.closed)out.push({type:'move',point:this.cursor})
  if(this.mode==='navigate'){
    if(!m.open||m.ratio<this.threshold.release||t<this.cooldown){this.swipe=undefined;return out}
    if(!this.swipe)this.swipe={point:m.wrist,time:t}
    else{
     const dx=m.wrist.x-this.swipe.point.x,dy=m.wrist.y-this.swipe.point.y,elapsed=t-this.swipe.time
     if(elapsed>=100&&elapsed<=520&&Math.abs(dx)>.22&&Math.abs(dy)<.11&&Math.abs(dx)>Math.abs(dy)*2){
      out.push({type:dx<0?'next':'previous'});this.cooldown=t+1100;this.swipe=undefined
     } else if(elapsed>520)this.swipe={point:m.wrist,time:t}
    }
  }
  return out
 }
}
