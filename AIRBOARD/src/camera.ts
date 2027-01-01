import type {Hand} from './gesture'
export class Camera{
 status='Off';error='';cost=0;delay=0;fps=0
 private stream?:MediaStream;private worker?:Worker;private raf=0;private timeout=0;private token=0
 constructor(public video:HTMLVideoElement,private receive:(h:Hand|undefined,t:number)=>void,private changed:()=>void){}
 stop(){
  this.token++;cancelAnimationFrame(this.raf);clearTimeout(this.timeout);this.worker?.terminate();this.worker=undefined;this.stream?.getTracks().forEach(t=>t.stop());this.stream=undefined;this.video.srcObject=null;this.status='Off';this.cost=this.delay=this.fps=0;this.receive(undefined,performance.now());this.changed()
 }
 async start(){
  this.stop();this.error='';this.status='Starting';this.changed();const token=this.token
  const fail=(e:string)=>{if(token===this.token){this.stop();this.error=e;this.changed()}}
  try{
   const probe=await fetch(new URL('hand.task',document.baseURI),{method:'HEAD'})
   if(token!==this.token)return
   if(!probe.ok)throw Error('Local hand model missing. Use the bundled launcher with verified Aerostring runtime assets.')
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera needs HTTPS or localhost.')
   const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:540},facingMode:'user'},audio:false})
   if(token!==this.token){stream.getTracks().forEach(t=>t.stop());return}
   this.stream=stream;this.video.srcObject=stream;await this.video.play();if(token!==this.token)return
   stream.getVideoTracks()[0].onended=()=>fail('Camera disconnected.')
   const w=this.worker=new Worker(new URL('./vision.worker.ts',import.meta.url),{type:'module'})
   let busy=false,last=-Infinity,previous=-1,lastResult=0
   const loop=async(t:number)=>{
    if(token!==this.token)return
    this.raf=requestAnimationFrame(loop)
    if(busy||t-last<41||this.video.readyState<2||previous===this.video.currentTime)return
    busy=true;last=t;previous=this.video.currentTime
    try{
     const {videoWidth:vw,videoHeight:vh}=this.video
     const k=Math.min(1,960/Math.max(vw,vh))
     const frame=await createImageBitmap(this.video,{resizeWidth:Math.round(vw*k),resizeHeight:Math.round(vh*k),resizeQuality:'medium'})
     if(token!==this.token){frame.close();return}w.postMessage({frame,time:t},[frame]);clearTimeout(this.timeout);this.timeout=window.setTimeout(()=>fail('Tracking frame timed out. Restart camera.'),5000)
    }catch{fail('Camera frame failed. Restart camera.')}
   }
   w.onerror=()=>fail('Local tracking worker failed.')
   w.onmessage=({data})=>{
    if(token!==this.token)return
    if(data.error){fail('Local tracking failed: '+data.error);return}
    if(data.ready){clearTimeout(this.timeout);this.status='Live';this.changed();this.raf=requestAnimationFrame(loop);return}
    clearTimeout(this.timeout);busy=false;this.cost=data.cost;this.delay=performance.now()-data.time;this.fps=lastResult?1000/(data.time-lastResult):0;lastResult=data.time;this.receive(data.hand,data.time);this.changed()
   }
   w.postMessage({base:new URL('./',document.baseURI).href})
   this.timeout=window.setTimeout(()=>fail('Tracking initialization timed out.'),30000)
  }catch(e){fail(e instanceof Error?e.message:String(e))}
 }
}
