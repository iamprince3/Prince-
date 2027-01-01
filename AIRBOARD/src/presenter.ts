/** Monotonic, local-only presentation rehearsal clock. Never advances slides. */
export class PresenterClock {
 private last=0
 private total=0
 private active=''
 private times=new Map<string,number>()
 private running=false
 private goalMs=10*60_000
 private settle(now:number){
  if(!Number.isFinite(now)||now<this.last)return
  const delta=now-this.last;this.last=now
  if(this.running){this.total+=delta;if(this.active)this.times.set(this.active,(this.times.get(this.active)??0)+delta)}
 }
 setSlide(id:string,now:number){this.settle(now);this.active=id}
 start(now:number){if(!Number.isFinite(now)||now<this.last)return false;this.settle(now);this.running=true;return true}
 pause(now:number){this.settle(now);this.running=false}
 reset(now:number){
  this.pause(now);this.total=0;this.times.clear()
 }
 setGoal(minutes:number){if(!Number.isInteger(minutes)||minutes<1||minutes>180)return false;this.goalMs=minutes*60_000;return true}
 get isRunning(){return this.running}
 snapshot(now:number){
  this.settle(now)
  return {running:this.running,elapsedMs:this.total,slideMs:this.times.get(this.active)??0,remainingMs:this.goalMs-this.total,overdue:this.total>=this.goalMs,goalMs:this.goalMs}
 }
}
export function duration(ms:number){
 if(!Number.isFinite(ms))return '00:00'
 const secs=Math.floor(Math.max(0,Math.abs(ms))/1000),h=Math.floor(secs/3600),m=Math.floor(secs%3600/60),s=secs%60
 return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')
}
