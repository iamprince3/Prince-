export type Point={x:number;y:number}
export type Stroke={color:string;width:number;points:Point[]}
export type Slide={id:string;title:string;image?:string;notes?:string;strokes:Stroke[];redo:Stroke[]}
export type Session={version:1;active:number;slides:Slide[]}
export const MAX_SESSION_BYTES=32_000_000
export const colors=['#122a43','#1466d2','#0b9475','#e14653','#df8a13','#8055c8','#ffffff'] as const
export const clamp=(x:number,min=0,max=1)=>Math.max(min,Math.min(max,x))
const point=(p:Point)=>({x:clamp(p.x),y:clamp(p.y)})
const validPoint=(p:unknown):p is Point=>!!p&&typeof p==='object'&&['x','y'].every(k=>{const a=(p as Record<string,unknown>)[k];return typeof a==='number'&&Number.isFinite(a)&&a>=0&&a<=1})
const validStroke=(s:unknown):s is Stroke=>{
 const p=s as Stroke
 return !!p&&typeof p==='object'&&/^#[0-9a-f]{6}$/i.test(p.color)&&Number.isFinite(p.width)&&p.width>=1&&p.width<=24&&Array.isArray(p.points)&&p.points.length>0&&p.points.length<=4096&&p.points.every(validPoint)
}
const validImage=(s:unknown)=>typeof s==='string'&&s.length<4_000_000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)
const fresh=(title:string,image?:string):Slide=>({id:crypto.randomUUID(),title,image,strokes:[],redo:[]})
export class Board{
 slides:Slide[]=[fresh('Whiteboard 01')];active=0;private draft?:Stroke
 get slide(){return this.slides[this.active]}
 get drawing(){return this.draft}
 /** Presenter notes remain slide-local, optional in existing v1 JSON. */
 setNotes(notes:string){if(typeof notes!=='string'||notes.length>4000)return false;if(notes)this.slide.notes=notes;else delete this.slide.notes;return true}
 start(p:Point,color:string,width:number){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!/^#[0-9a-f]{6}$/i.test(color)||!Number.isFinite(width))return false
  this.end();if(this.slide.strokes.length>=300)return false
  this.draft={points:[point(p)],color,width:clamp(width,1,24)};return true
 }
 move(p:Point){
  if(!this.draft||!Number.isFinite(p.x)||!Number.isFinite(p.y)||this.draft.points.length>=4096)return false
  const q=point(p),last=this.draft.points.at(-1)!
  if(Math.hypot(q.x-last.x,q.y-last.y)<.0008)return false
  this.draft.points.push(q);return true
 }
 end(){if(!this.draft)return false;this.slide.strokes.push(this.draft);this.slide.redo=[];this.draft=undefined;return true}
 cancel(){this.draft=undefined}
 undo(){this.end();const s=this.slide.strokes.pop();if(!s)return false;this.slide.redo.push(s);return true}
 redo(){this.end();const s=this.slide.redo.pop();if(!s)return false;this.slide.strokes.push(s);return true}
 clear(){this.cancel();this.slide.strokes=[];this.slide.redo=[]}
 go(i:number){this.end();if(!Number.isInteger(i)||i<0||i>=this.slides.length)return false;this.active=i;return true}
 next(direction:1|-1){return this.go(this.active+direction)}
 add(title:string,image?:string){if(this.slides.length>=32||typeof title!=='string'||(image!==undefined&&!validImage(image)))return false;this.end();this.slides.push(fresh(title.trim().slice(0,80)||'Untitled',image));this.active=this.slides.length-1;return true}
 reorder(i:number,j:number){if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>=this.slides.length||j>=this.slides.length)return false;this.end();const id=this.slide.id;const [s]=this.slides.splice(i,1);this.slides.splice(j,0,s);this.active=this.slides.findIndex(k=>k.id===id);return true}
 remove(){if(this.slides.length===1)return false;this.cancel();this.slides.splice(this.active,1);this.active=Math.min(this.active,this.slides.length-1);return true}
 snapshot():Session{this.end();return structuredClone({version:1,active:this.active,slides:this.slides})}
 restore(raw:unknown){
  const s=raw as Session
  if(!s||s.version!==1||!Array.isArray(s.slides)||s.slides.length<1||s.slides.length>32||!Number.isInteger(s.active)||s.active<0||s.active>=s.slides.length)return false
  if(!s.slides.every(v=>v&&typeof v.id==='string'&&v.id.length<100&&typeof v.title==='string'&&v.title.length<=80&&(v.image===undefined||validImage(v.image))&&(v.notes===undefined||(typeof v.notes==='string'&&v.notes.length<=4000))&&Array.isArray(v.strokes)&&Array.isArray(v.redo)&&v.strokes.length+v.redo.length<=300&&v.strokes.every(validStroke)&&v.redo.every(validStroke)))return false
  if(new Set(s.slides.map(s=>s.id)).size!==s.slides.length)return false
  // Copy only accepted fields; unknown JSON metadata cannot propagate into saved lessons.
  const cleanStroke=(t:Stroke):Stroke=>({color:t.color,width:t.width,points:t.points.map(p=>({x:p.x,y:p.y}))})
  const slides=s.slides.map(v=>({id:v.id,title:v.title,...(v.image!==undefined?{image:v.image}:{}),...(v.notes!==undefined?{notes:v.notes}:{}),strokes:v.strokes.map(cleanStroke),redo:v.redo.map(cleanStroke)}))
  if(serializedSession({version:1,active:s.active,slides})===null)return false
  this.cancel();this.active=s.active;this.slides=slides;return true
 }
}
export function serializedSession(session:Session):string|null{
 try{const json=JSON.stringify(session);return new TextEncoder().encode(json).byteLength<=MAX_SESSION_BYTES?json:null}catch{return null}
}
export function loadSession(storage:Pick<Storage,'getItem'>,board:Board){try{const s=storage.getItem('airboard-session-v1');return s?board.restore(JSON.parse(s)):false}catch{return false}}
export function saveSession(storage:Pick<Storage,'setItem'>,board:Board){try{const json=serializedSession(board.snapshot());if(json===null)return false;storage.setItem('airboard-session-v1',json);return true}catch{return false}}
