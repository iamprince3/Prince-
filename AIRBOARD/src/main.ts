import './style.css'
import {Board,colors,loadSession,saveSession,serializedSession,MAX_SESSION_BYTES,clamp,type Point,type Stroke} from './state'
import {GestureController,CalibrationWindow,metrics,type Action,type Mode,type Hand} from './gesture'
import {Camera} from './camera'
import {PresenterClock,duration} from './presenter'
const app=document.querySelector<HTMLDivElement>('#app')!
app.innerHTML=`<header><a class="brand" href="#" aria-label="Airboard home"><span class="mark">A</span><div>AIRBOARD<small>CLASSROOM STUDIO</small></div></a><div class="head-right"><span class="privacy"><i></i> LOCAL / PRIVATE</span><button id="help">Guide</button><button id="fullscreen">Full screen</button></div></header>
<main><aside class="sidebar"><div class="side-head"><small>YOUR LESSON</small><h2>Slide deck</h2><span id="count"></span></div><div id="slides" class="slides"></div><button id="new" class="wide primary">+ Blank board</button><label class="file-btn"><input id="imageFiles" type="file" accept="image/png,image/jpeg,image/webp" multiple>Import image slides</label><p class="micro">PNG · JPEG · WebP. Export PDF/PPT slides as images before importing.</p><div class="row"><button id="up" title="Move slide earlier">↑ Move</button><button id="down" title="Move slide later">↓ Move</button><button id="delete">Remove</button></div><section class="presenter" aria-label="Private presenter tools"><div class="kicker">PRESENTER DESK</div><label for="notes">Slide cue notes</label><textarea id="notes" maxlength="4000" rows="4" placeholder="Your private talking points"></textarea><p class="micro">Saved with session JSON, not on board or PNG. Hidden when presenting full screen.</p><label for="goal">Lesson target (minutes)</label><input id="goal" type="number" min="1" max="180" step="1" value="10"><div class="presenter-grid"><div><small>LESSON</small><b id="lessonClock">00:00</b></div><div><small>THIS SLIDE</small><b id="slideClock">00:00</b></div></div><p id="clockStatus" role="status" class="micro">Paused · 10:00 remaining</p><div class="row"><button id="clockToggle">Start clock</button><button id="clockReset">Reset clock</button></div></section></aside>
<section class="work"><div class="work-header"><div><div class="kicker">LIVE LESSON WORKSPACE</div><h1 id="title"></h1></div><div class="nav"><button id="prev" aria-label="Previous slide">←</button><span id="page"></span><button id="next" aria-label="Next slide">→</button></div></div><div class="board-shell"><canvas id="board" width="1600" height="900" aria-label="Interactive whiteboard drawing surface" tabindex="0"></canvas><div id="cursor" aria-hidden="true"></div><span class="board-chip" id="boardMode">PEN</span></div><div class="tools"><div class="tools-group"><span>INK</span><div id="colors"></div></div><label class="width">Width <input id="width" type="range" min="1" max="24" value="5"><output id="widthValue">5</output></label><div class="tools-group"><button id="undo">Undo</button><button id="redo">Redo</button><button id="clear">Clear</button></div></div><div class="foot"><div id="status" role="status">Ready · mouse, touch or keyboard</div><div><button id="exportPNG">Export PNG</button><button id="save">Save local</button></div></div></section>
<aside class="control"><div class="profile"><div class="kicker">CONTROL CENTER</div><h2>Gesture control</h2><p>Present naturally, without touching the keyboard.</p></div><button id="cameraButton" class="wide primary">Enable camera</button><div class="camera-preview"><video id="camera" muted playsinline></video><span id="cameraIdle">Camera off · your choice</span><canvas id="cameraOverlay" width="320" height="180"></canvas></div><div class="metrics"><div><small>TRACKING</small><b id="confidence">—</b></div><div><small>INFERENCE</small><b id="latency">—</b></div></div><p class="micro" id="cameraStatus">The camera is disabled by default. No footage leaves this device.</p><button id="calibrate" class="wide">Calibrate open + pinch</button><div id="calibration" role="status"></div><div class="modes"><small>HAND MODE</small><button data-mode="pointer" aria-pressed="true"><b>01 · Laser pointer</b><span>Point with index finger</span></button><button data-mode="draw" aria-pressed="false"><b>02 · Draw</b><span>Pinch to draw, release to finish</span></button><button data-mode="navigate" aria-pressed="false"><b>03 · Slide navigation</b><span>Open palm, deliberate horizontal swipe</span></button></div><div class="session"><h3>Session files</h3><button id="exportSession" class="wide">Export session JSON</button><label class="file-btn"><input id="sessionFile" type="file" accept=".json,application/json">Restore session JSON</label><p class="micro">Your session is stored only if you choose Save local or export a file.</p></div></aside></main>
<dialog id="guide"><h2>Start a lesson</h2><ol><li>Import PNG/JPEG/WebP slides or add a blank board.</li><li>Use mouse or touch to draw. Arrow keys change slides; Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z undo/redo. Press P, D or N for hand modes.</li><li>Enable camera only if you want gestures. Keep your hand within the frame, use good front lighting, and calibrate open hand then pinch.</li><li>Laser mode points without marking. Draw mode requires a deliberate open-to-pinch transition. Navigation mode uses a deliberate open-palm horizontal swipe, left for next and right for previous.</li><li>Export current annotated slide as PNG or the entire session as JSON. Use the Presenter Desk for private slide notes and a manual lesson clock; notes belong to session files, not PNG. Save local stores a copy in this browser. Imported PDF/PPT is not supported; export slides as images first.</li></ol><p>Tracking runs locally. Camera frames are not uploaded or recorded. Webcam performance depends on hardware and lighting.</p><button id="closeGuide" class="primary">Start presenting</button></dialog>`
const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const button=(id:string,fn:()=>void)=>get<HTMLButtonElement>(id).addEventListener('click',fn)
const b=new Board(),presenter=new PresenterClock();let localLoaded=false;try{localLoaded=loadSession(localStorage,b)}catch{}
const gestures=new GestureController(),canvas=get<HTMLCanvasElement>('board'),ctx=canvas.getContext('2d')!,cursor=get('cursor')
const overlay=get<HTMLCanvasElement>('cameraOverlay'),ox=overlay.getContext('2d')!
let ink=colors[0] as string,width=5,cal:CalibrationWindow|undefined,latestHand:Hand|undefined,gestureLast=0,pointerId:number|undefined,laserUntil=0,dirty=true
let image:HTMLImageElement|undefined,imageId='',imageStatus:'ready'|'loading'|'error'='ready',renderFrame=0,mouseMode:'draw'|'pointer'='draw'
const msg=(m:string)=>{get('status').textContent=m}
let lastClockUpdate=-Infinity
function clockUI(t:number,force=false){
 if(!force&&t-lastClockUpdate<250)return
 lastClockUpdate=t;const a=presenter.snapshot(t)
 get('lessonClock').textContent=duration(a.elapsedMs)
 get('slideClock').textContent=duration(a.slideMs)
 get('clockToggle').textContent=a.running?'Pause clock':'Start clock'
 const status=(a.running?'Running':'Paused')+' · '+duration(a.remainingMs)+(a.overdue?' overtime':' remaining')
 if(get('clockStatus').textContent!==status)get('clockStatus').textContent=status
 get('clockStatus').classList.toggle('overtime',a.overdue)
}
function sync(){
 presenter.setSlide(b.slide.id,performance.now());clockUI(performance.now(),true)
 const notes=get<HTMLTextAreaElement>('notes');if(notes.value!==(b.slide.notes??''))notes.value=b.slide.notes??''
 get('title').textContent=b.slide.title;get('count').textContent=b.slides.length+' slides'
 get('page').textContent=(b.active+1)+' / '+b.slides.length
 const list=get('slides');list.replaceChildren()
 b.slides.forEach((slide,i)=>{const btn=document.createElement('button');btn.className='slide '+(i===b.active?'selected':'');btn.setAttribute('aria-current',i===b.active?'page':'false');const num=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');const title=document.createElement('span');title.textContent=slide.title;const sub=document.createElement('small');sub.textContent=slide.image?'IMAGE SLIDE':'WHITEBOARD';btn.append(num,title,sub);btn.onclick=()=>{finishHand();b.go(i);sync()};list.append(btn)})
 get<HTMLButtonElement>('prev').disabled=b.active===0;get<HTMLButtonElement>('next').disabled=b.active===b.slides.length-1;get<HTMLButtonElement>('up').disabled=b.active===0;get<HTMLButtonElement>('down').disabled=b.active===b.slides.length-1;get<HTMLButtonElement>('delete').disabled=b.slides.length===1
 get<HTMLButtonElement>('undo').disabled=!b.slide.strokes.length;get<HTMLButtonElement>('redo').disabled=!b.slide.redo.length
 if(imageId!==b.slide.id){imageId=b.slide.id;image=undefined;imageStatus=b.slide.image?'loading':'ready';if(b.slide.image){const im=new Image();const id=imageId;im.onload=()=>{if(id===imageId){image=im;imageStatus='ready';dirty=true;get<HTMLButtonElement>('exportPNG').disabled=false}};im.onerror=()=>{if(id===imageId){imageStatus='error';get<HTMLButtonElement>('exportPNG').disabled=true;msg('Slide image could not be decoded.')}};im.src=b.slide.image}}
 get<HTMLButtonElement>('exportPNG').disabled=imageStatus!=='ready'
 dirty=true
}
function line(s:Stroke){const w=canvas.width,h=canvas.height;ctx.lineWidth=s.width*w/1600;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.beginPath();const [p,...rest]=s.points;ctx.moveTo(p.x*w,p.y*h);if(!rest.length){ctx.arc(p.x*w,p.y*h,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}else{for(const q of rest)ctx.lineTo(q.x*w,q.y*h);ctx.stroke()}}
function draw(){ctx.fillStyle='#f7fafc';ctx.fillRect(0,0,canvas.width,canvas.height);if(image){const s=Math.min(canvas.width/image.width,canvas.height/image.height),w=image.width*s,h=image.height*s;ctx.drawImage(image,(canvas.width-w)/2,(canvas.height-h)/2,w,h)}else{ctx.strokeStyle='#dce7ed';ctx.lineWidth=1;ctx.beginPath();for(let x=0;x<canvas.width;x+=40){ctx.moveTo(x,0);ctx.lineTo(x,canvas.height)}for(let y=0;y<canvas.height;y+=40){ctx.moveTo(0,y);ctx.lineTo(canvas.width,y)}ctx.stroke()}for(const s of b.slide.strokes)line(s);if(b.drawing)line(b.drawing);dirty=false}
function showCursor(p:Point,drawn=false){cursor.style.left=(p.x*100)+'%';cursor.style.top=(p.y*100)+'%';cursor.className=drawn?'inking':'';cursor.hidden=false;laserUntil=performance.now()+280}
function resetTracking(){gestures.reset().forEach(act);if(pointerId===undefined)cursor.hidden=true;gestureLast=0}
function finishHand(){
 const id=pointerId;pointerId=undefined
 if(id!==undefined&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
 resetTracking();if(b.end())sync();cursor.hidden=true
}
function cancelCalibration(message='Calibration cancelled'){
 cal=undefined;get('calibration').textContent=message;cameraState();resetTracking()
}
function navigate(d:1|-1){finishHand();if(b.next(d)){sync();msg('Slide '+(b.active+1))}else msg('Deck boundary')}
function act(a:Action){
 if(a.type==='cursor'&&a.point)showCursor(a.point,!!b.drawing)
 if(a.type==='lost'){if(pointerId===undefined)cursor.hidden=true;return}
 if(pointerId!==undefined)return
 if(a.type==='start'&&a.point){b.start(a.point,ink,width);dirty=true}
 if(a.type==='move'&&a.point&&b.move(a.point))dirty=true
 if(a.type==='end'&&b.end())sync()
 if(a.type==='next'&&b.next(1)){sync();msg('Gesture · next slide')}
 if(a.type==='previous'&&b.next(-1)){sync();msg('Gesture · previous slide')}
}
function cameraState(){
 get('cameraButton').textContent=cam.status==='Off'?'Enable camera':'Disable camera'
 get('cameraIdle').hidden=cam.status==='Live';get('cameraStatus').textContent=cam.error|| (cam.status==='Live'?'Local tracking active · no uploads.':cam.status==='Starting'?'Initializing local tracking…':'Camera off. Mouse and touch remain available.')
 get('latency').textContent=cam.status==='Live'?cam.cost.toFixed(0)+' ms':'—'
 get('confidence').textContent=latestHand?Math.round(latestHand.score*100)+'%':'—'
 get<HTMLButtonElement>('calibrate').disabled=cam.status!=='Live'
 get('calibrate').textContent=cal?'Cancel calibration':'Calibrate open + pinch'
 if(cam.status==='Off'&&cal){cal=undefined;get('calibration').textContent='Calibration ended: camera off';get('calibrate').textContent='Calibrate open + pinch'}
}
const cam=new Camera(get<HTMLVideoElement>('camera'),(h,t)=>{
 latestHand=h;gestureLast=performance.now();ox.clearRect(0,0,overlay.width,overlay.height)
 if(h){const p=h.points;ox.strokeStyle='#22e6c0';ox.lineWidth=2;for(const i of [4,8,12,16,20]){ox.beginPath();ox.arc(p[i].x*320,p[i].y*180,4,0,Math.PI*2);ox.stroke()}const m=metrics(h);if(m)get('confidence').textContent=Math.round(h.score*100)+'%'}
 if(cal){
  const r=cal.step(h),phase=cal.session.phase,count=cal.session.samples.length
  get('calibration').textContent=phase==='open'?'Open hand · '+count+'/15 frames':phase==='pinch'?'Touch thumb/index · '+count+'/15 frames':'Calibration complete'
  if(r){gestures.threshold=r;cal=undefined;resetTracking();cameraState();msg('Pinch thresholds personalized')}return
 }
 if(pointerId===undefined)gestures.step(h,t).forEach(act)
},cameraState)
const mode=(m:Mode)=>{finishHand();gestures.setMode(m).forEach(act);cal=undefined;get('calibration').textContent='';cameraState();mouseMode=m==='draw'?'draw':'pointer';document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===m)));get('boardMode').textContent=m==='draw'?'PEN':m==='navigate'?'NAVIGATION':'LASER';msg('Mode · '+m)}
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(x=>x.onclick=()=>mode(x.dataset.mode as Mode))
button('cameraButton',()=>{if(cam.status==='Off')void cam.start();else{cal=undefined;cam.stop();finishHand()}})
button('calibrate',()=>{if(cal){cancelCalibration();return}if(cam.status==='Live'){finishHand();cal=new CalibrationWindow(performance.now());cameraState();get('calibration').textContent='Open hand · 0/15 frames'}})
const coord=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}}
canvas.onpointerdown=e=>{if(e.button!==0||pointerId!==undefined)return;e.preventDefault();finishHand();pointerId=e.pointerId;canvas.setPointerCapture(e.pointerId);const p=coord(e);if(mouseMode==='draw')b.start(p,ink,width);showCursor(p,!!b.drawing);dirty=true}
canvas.onpointermove=e=>{if(pointerId!==e.pointerId&&e.pointerType!=='mouse')return;const p=coord(e);if(pointerId===e.pointerId&&b.move(p))dirty=true;showCursor(p,!!b.drawing)}
const release=(e:PointerEvent)=>{if(pointerId!==e.pointerId)return;pointerId=undefined;if(b.end())sync();gestures.reset();cursor.hidden=true}
canvas.onpointerup=release;canvas.onpointercancel=release;canvas.onlostpointercapture=release
button('prev',()=>navigate(-1));button('next',()=>navigate(1));button('undo',()=>{finishHand();if(b.undo())sync()});button('redo',()=>{finishHand();if(b.redo())sync()})
button('clear',()=>{if(confirm('Clear all annotations on this slide?')){finishHand();b.clear();sync();msg('Slide cleared')}})
button('new',()=>{finishHand();if(b.add('Whiteboard '+String(b.slides.length+1).padStart(2,'0')))sync();else msg('Maximum 32 slides')})
button('up',()=>{finishHand();if(b.reorder(b.active,b.active-1))sync()});button('down',()=>{finishHand();if(b.reorder(b.active,b.active+1))sync()})
button('delete',()=>{if(confirm('Remove this slide and its annotations?')){finishHand();if(b.remove())sync()}})
for(const c of colors){const x=document.createElement('button');x.className='swatch';x.style.background=c;x.setAttribute('aria-label','Ink '+c);x.setAttribute('aria-pressed',String(c===ink));x.onclick=()=>{ink=c;document.querySelectorAll<HTMLButtonElement>('.swatch').forEach(el=>el.setAttribute('aria-pressed',String(el===x)))};get('colors').append(x)}
get<HTMLInputElement>('width').oninput=e=>{width=+(e.target as HTMLInputElement).value;get('widthValue').textContent=String(width)}
function download(blob:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
button('exportPNG',()=>{if(imageStatus!=='ready'){msg('Wait for the imported slide image to finish loading.');return}finishHand();draw();const name='AIRBOARD-slide-'+(b.active+1)+'.png';canvas.toBlob(blob=>{if(blob)download(blob,name)},'image/png')})
button('save',()=>{finishHand();let ok=false;try{ok=saveSession(localStorage,b)}catch{}msg(ok?'Saved to this browser':'Storage limit reached. Export session JSON instead.')})
button('exportSession',()=>{finishHand();const json=serializedSession(b.snapshot());if(json===null){msg('Session exceeds the 32 MB restore limit. Export individual slide PNGs, then split the lesson.');return}download(new Blob([json],{type:'application/json'}),'AIRBOARD-session.json');msg('Session exported')})
get<HTMLInputElement>('sessionFile').onchange=async e=>{const input=e.target as HTMLInputElement,f=input.files?.[0];if(!f)return;try{if(f.size>MAX_SESSION_BYTES)throw Error();const raw=JSON.parse(await f.text());if(confirm('Replace the current session with the selected file?')&&b.restore(raw)){finishHand();presenter.reset(performance.now());imageId='';sync();msg('Session restored')}else msg('Restore cancelled or invalid session')}catch{msg('Invalid or oversized session file')}finally{input.value=''}}
get<HTMLInputElement>('imageFiles').onchange=async e=>{const input=e.target as HTMLInputElement;let n=0;for(const f of Array.from(input.files??[]).slice(0,32-b.slides.length)){try{if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>25_000_000)continue;const im=await createImageBitmap(f);const out=document.createElement('canvas'),s=Math.min(1,1600/Math.max(im.width,im.height));out.width=Math.max(1,Math.round(im.width*s));out.height=Math.max(1,Math.round(im.height*s));const ox=out.getContext('2d')!;ox.fillStyle='#ffffff';ox.fillRect(0,0,out.width,out.height);ox.drawImage(im,0,0,out.width,out.height);im.close();const data=out.toDataURL('image/jpeg',.85);finishHand();if(b.add(f.name.replace(/\.[^.]+$/,''),data))n++}catch{}}input.value='';sync();msg(n+' image slides imported; invalid/oversized files skipped')}
get<HTMLTextAreaElement>('notes').oninput=e=>{b.setNotes((e.target as HTMLTextAreaElement).value)}
get<HTMLInputElement>('goal').onchange=e=>{const el=e.target as HTMLInputElement;if(!presenter.setGoal(el.valueAsNumber)){el.value=String(presenter.snapshot(performance.now()).goalMs/60_000);msg('Choose 1 – 180 whole minutes')}clockUI(performance.now(),true)}
button('clockToggle',()=>{const now=performance.now();if(presenter.isRunning)presenter.pause(now);else presenter.start(now);clockUI(now,true)})
button('clockReset',()=>{presenter.reset(performance.now());clockUI(performance.now(),true);msg('Presenter clock reset; notes retained')})
button('help',()=>get<HTMLDialogElement>('guide').showModal());button('closeGuide',()=>get<HTMLDialogElement>('guide').close());button('fullscreen',()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.querySelector('.work')?.requestFullscreen()})
document.addEventListener('keydown',e=>{if((e.target as HTMLElement)?.matches('input,textarea,select')||get<HTMLDialogElement>('guide').open)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();finishHand();if(e.shiftKey?b.redo():b.undo())sync()}else if(e.key==='ArrowRight'){e.preventDefault();navigate(1)}else if(e.key==='ArrowLeft'){e.preventDefault();navigate(-1)}else if(!e.ctrlKey&&!e.metaKey){if(e.key.toLowerCase()==='p')mode('pointer');if(e.key.toLowerCase()==='d')mode('draw');if(e.key.toLowerCase()==='n')mode('navigate')}})
document.addEventListener('visibilitychange',()=>{if(document.hidden){presenter.pause(performance.now());clockUI(performance.now(),true);cal=undefined;cam.stop();finishHand()}})
window.addEventListener('pagehide',()=>{cam.stop();cancelAnimationFrame(renderFrame)})
function render(t:number){clockUI(t);if(dirty)draw();if(t>laserUntil)cursor.hidden=true;if(cal?.timedOut(t))cancelCalibration('Calibration timed out. Use good light and retry.');if(gestureLast&&t-gestureLast>250){resetTracking();latestHand=undefined;cameraState()}renderFrame=requestAnimationFrame(render)}
mode('draw');sync();cameraState();cursor.hidden=true;requestAnimationFrame(render);if(localLoaded)msg('Local lesson restored')
