import {useState} from 'react'
import {readPresets,writePresets,presetName,type StudioPreset} from './presets'
import type {Studio} from './studio'
export function PresetPanel({studio:s,refresh}:{studio:Studio;refresh:()=>void}){
 const [items,setItems]=useState<StudioPreset[]>(()=>{try{return readPresets(localStorage)}catch{return []}})
 const [name,setName]=useState(''),[status,setStatus]=useState('')
 function save(next:StudioPreset[]){
  let ok=false;try{ok=writePresets(localStorage,next)}catch{}
  if(ok)setItems(next)
  else setStatus('Local storage unavailable; presets were not changed.')
  return ok
 }
 function capture(){
  const title=presetName(name)
  if(!title){setStatus('Enter a preset name.');return}
  if(items.some(p=>p.name.toLowerCase()===title.toLowerCase())){setStatus('Choose a new name, or remove the existing preset first.');return}
  if(items.length>=16){setStatus('16 presets saved. Remove one to make room.');return}
  const p=s.capturePreset(title)
  if(!p){setStatus('Current settings are outside supported preset ranges.');return}
  if(save([p,...items])){setName('');setStatus('Saved locally · '+title)}
 }
 return <section className="preset-panel" aria-label="Local studio presets">
   <div className="row"><h3>Session presets</h3><span className="preset-count">{items.length}/16</span></div>
   <div className="preset-input"><input aria-label="Preset name" placeholder="Name this setup" value={name} maxLength={48} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')capture()}}/><button className="btn" onClick={capture}>Save</button></div>
   <div className="preset-scroll">{items.map(p=><div className="preset-item" key={p.name}><button className="preset-recall" onClick={()=>{if(s.recallPreset(p)){setStatus('Loaded · '+p.name);refresh()}else setStatus('Preset invalid')}}><strong>{p.name}</strong><small>{p.mode} · {p.bpm} BPM</small></button><button className="preset-delete" aria-label={'Remove preset '+p.name} onClick={()=>{if(save(items.filter(x=>x.name!==p.name)))setStatus('Removed · '+p.name)}}>×</button></div>)}</div>
   <small role="status">{status||'Local only. Recalls instrument, sound and DJ pattern; no recordings or camera data stored.'}</small>
 </section>
}
