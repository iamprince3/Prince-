/** Original four-lane educational percussion sequencer. No prerecorded music. */
export const DJ_LANES = [
  {label:'Kick', note:36, velocity:.88},
  {label:'Snare', note:38, velocity:.68},
  {label:'Tom', note:45, velocity:.60},
  {label:'Crash', note:49, velocity:.45},
] as const
export const DJ_STEPS=16
export type DJHit={lane:number;step:number;at:number;velocity:number;manual?:boolean}
export type Click={at:number;accent:boolean;countIn:boolean}
type Marker={step:number;at:number}
const bounded=(v:number,lo:number,hi:number,fallback:number)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:fallback))
const defaultPattern=()=>[[0,4,8,12],[4,12],[10,14],[2,6,10,14]].map(hits=>Array.from({length:DJ_STEPS},(_,i)=>hits.includes(i)))
export class DJTransport {
  bpm=120
  swing=0
  grid=defaultPattern()
  muted=DJ_LANES.map(()=>false)
  playing=false
  countIn=false
  metronome=false
  clickGain=35
  quantize=false
  private clicks:Click[]=[]
  private queued=new Map<number,number>()
  private counting=false
  private index=0
  private nextAt=0
  private markers:Marker[]=[]
  private taps:number[]=[]
  tempo(v:number){this.bpm=Math.round(bounded(v,60,200,this.bpm));return this.bpm}
  groove(v:number){this.swing=Math.round(bounded(v,0,40,this.swing));return this.swing}
  tap(ms:number){
    if(!Number.isFinite(ms))return this.bpm
    const last=this.taps.at(-1)
    if(last!==undefined&&(ms-last>1800||ms-last<250))this.taps=[]
    this.taps.push(ms)
    if(this.taps.length>6)this.taps.shift()
    if(this.taps.length>=2){
      const intervals=this.taps.slice(1).map((t,i)=>t-this.taps[i]).sort((a,b)=>a-b)
      const m=intervals.length>>1, median=intervals.length%2?intervals[m]:(intervals[m-1]+intervals[m])/2
      return this.tempo(60000/median)
    }
    return this.bpm
  }
  toggle(lane:number,step:number){
    if(!Number.isInteger(lane)||!Number.isInteger(step)||lane<0||lane>=DJ_LANES.length||step<0||step>=DJ_STEPS)return
    this.grid[lane][step]=!this.grid[lane][step]
  }
  mute(lane:number){
    if(Number.isInteger(lane)&&lane>=0&&lane<DJ_LANES.length)this.muted[lane]=!this.muted[lane]
  }
  clear(){this.grid=DJ_LANES.map(()=>Array<boolean>(DJ_STEPS).fill(false))}
  resetPattern(){this.grid=defaultPattern();this.muted.fill(false)}
  gain(v:number){this.clickGain=Math.round(bounded(v,0,100,this.clickGain));return this.clickGain}
  get isCounting(){return this.playing&&this.counting}
  get queuedPads(){return this.queued.size}
  // Quantization affects only manual pads during the actual loop.
  queuePad(lane:number,velocity:number){
    if(!this.playing||this.counting||!this.quantize||!DJ_LANES[lane]||!Number.isInteger(lane))return false
    this.queued.set(lane,bounded(velocity,.06,1,.8));return true
  }
  drainClicks(){const out=this.clicks;this.clicks=[];return out}
  countBeat(now:number){
    if(!this.playing)return 0
    for(let i=this.markers.length-1;i>=0;i--)if(this.markers[i].at<=now){const step=this.markers[i].step;return step<0?Math.floor((step+16)/4)+1:0}
    return 0
  }
  start(now:number){
    if(!Number.isFinite(now)||this.playing)return false
    this.playing=true;this.counting=this.countIn;this.index=this.countIn?-16:0;this.nextAt=now+.05;this.markers=[];this.clicks=[];this.queued.clear()
    return true
  }
  stop(){this.playing=false;this.counting=false;this.index=0;this.nextAt=0;this.markers=[];this.clicks=[];this.queued.clear()}
  playhead(now:number){
    if(!this.playing||!Number.isFinite(now))return -1
    for(let i=this.markers.length-1;i>=0;i--)if(this.markers[i].at<=now)return Math.max(-1,this.markers[i].step)
    return -1
  }
  pump(now:number,lookahead=.075):DJHit[]{
    if(!this.playing||!Number.isFinite(now))return []
    const ahead=bounded(lookahead,.025,.125,.075)
    // Tab stalls and suspended clocks never trigger a burst of old audio.
    if(this.nextAt<now-.08){this.nextAt=now+.02;this.markers=[];this.clicks=[];this.queued.clear()}
    const hits:DJHit[]=[]
    let iterations=0
    while(this.nextAt<=now+ahead&&iterations++<8){
      const step=this.index, at=Math.max(now,this.nextAt)
      this.markers.push({step,at})
      if(this.markers.length>32)this.markers.shift()
      if(step%4===0&&(this.metronome||step<0)&&this.clickGain>0){
        this.clicks.push({at,accent:step===0||step===-16,countIn:step<0})
        if(this.clicks.length>8)this.clicks.shift()
      }
      if(step>=0){
        this.counting=false
        for(let lane=0;lane<DJ_LANES.length;lane++){
          const manual=this.queued.get(lane)
          if(manual!==undefined||(!this.muted[lane]&&this.grid[lane][step])){
            hits.push({lane,step,at,velocity:manual??DJ_LANES[lane].velocity*(step%4===0?1:.92),...(manual!==undefined?{manual:true}:{})})
          }
        }
        this.queued.clear()
      }
      const sixteenth=15/this.bpm
      this.nextAt+=sixteenth*(1+(step%2===0?1:-1)*this.swing/100)
      this.index=step<0?step+1:(step+1)%DJ_STEPS
    }
    return hits
  }
}
