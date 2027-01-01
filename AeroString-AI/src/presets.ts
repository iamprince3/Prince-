import {defaults,keys,modes,scales,type Mode,type Patch} from './audio'
import {clamp} from './tracking'
export type StudioPreset={version:1;name:string;mode:Mode;key:string;scale:keyof typeof scales;octave:number;chord:string;fret:number;count:number;patch:Patch;bpm:number;swing:number;grid:boolean[][];muted:boolean[];clock?:{countIn:boolean;metronome:boolean;quantize:boolean;clickGain:number}}
export const PRESET_KEY='aerostring-studio-presets-v1'
const waves:readonly OscillatorType[]=['sine','triangle','square','sawtooth'] as const
const bounds:Record<Exclude<keyof Patch,'wave'>,[number,number]>={volume:[0,100],reverb:[0,100],delay:[0,100],lowpass:[200,16000],highpass:[20,2200],attack:[.01,1],decay:[.01,1],sustain:[.01,1],release:[.01,3],bend:[-2,2],pan:[-1,1]}
const validNum=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
export function presetName(value:string){return value.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,48)}
export function validatePreset(raw:unknown):StudioPreset|null {
 if(!raw||typeof raw!=='object')return null
 const p=raw as StudioPreset
 if(p.version!==1||typeof p.name!=='string'||!presetName(p.name)||!modes.includes(p.mode)||!keys.includes(p.key)||!Object.hasOwn(scales,p.scale)||!['Major','Minor','Sus4'].includes(p.chord)||!validNum(p.octave,2,6)||!Number.isInteger(p.octave)||!validNum(p.fret,0,5)||!Number.isInteger(p.fret)||![5,6,7,8,10,12].includes(p.count)||!validNum(p.bpm,60,200)||!validNum(p.swing,0,40))return null
 if(!p.patch||!waves.includes(p.patch.wave)||!(Object.keys(bounds) as Array<keyof typeof bounds>).every(k=>validNum(p.patch[k],...bounds[k])))return null
 if(!Array.isArray(p.grid)||p.grid.length!==4||!p.grid.every(r=>Array.isArray(r)&&r.length===16&&r.every(x=>typeof x==='boolean'))||!Array.isArray(p.muted)||p.muted.length!==4||!p.muted.every(x=>typeof x==='boolean'))return null
 if(p.clock!==undefined&&(!p.clock||![p.clock.countIn,p.clock.metronome,p.clock.quantize].every(x=>typeof x==='boolean')||!validNum(p.clock.clickGain,0,100)))return null
 const patch={...defaults}
 for(const k of Object.keys(bounds) as Array<keyof typeof bounds>)patch[k]=clamp(p.patch[k],...bounds[k])
 patch.wave=p.patch.wave
 return {version:1,name:presetName(p.name),mode:p.mode,key:p.key,scale:p.scale,octave:p.octave,chord:p.chord,fret:p.fret,count:p.count,patch,bpm:p.bpm,swing:p.swing,grid:p.grid.map(r=>[...r]),muted:[...p.muted],...(p.clock?{clock:{...p.clock}}:{})}
}
export function readPresets(storage:Pick<Storage,'getItem'>):StudioPreset[]{
 try{const raw:unknown=JSON.parse(storage.getItem(PRESET_KEY)??'[]');if(!Array.isArray(raw))return [];return raw.slice(0,16).map(validatePreset).filter((p):p is StudioPreset=>p!==null)}catch{return []}
}
export function writePresets(storage:Pick<Storage,'setItem'>,presets:StudioPreset[]){
 const clean=presets.slice(0,16).map(validatePreset)
 if(clean.some(p=>p===null))return false
 try{storage.setItem(PRESET_KEY,JSON.stringify(clean));return true}catch{return false}
}
