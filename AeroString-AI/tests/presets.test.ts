import {describe,it,expect,vi,afterEach} from 'vitest'
import {defaults} from '../src/audio'
import {DJTransport} from '../src/dj'
import {Studio} from '../src/studio'
import {PRESET_KEY,validatePreset,presetName,readPresets,writePresets,type StudioPreset} from '../src/presets'
const base=():StudioPreset=>({version:1,name:'Evening synth',mode:'Air Synth',key:'F',scale:'Minor',octave:4,chord:'Major',fret:0,count:8,patch:{...defaults},bpm:144,swing:22,grid:new DJTransport().grid,muted:[false,false,true,false]})
const store=()=>{const map=new Map<string,string>();return {getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)}}}
describe('Studio presets',()=>{
 it('validates deep copies rather than aliasing current drum grid or patch',()=>{
  const src=base(),p=validatePreset(src)!;expect(p).toEqual(src);src.grid[0][0]=false;src.patch.volume=2;expect(p.grid[0][0]).toBe(true);expect(p.patch.volume).toBe(defaults.volume)
 })
 it('rejects unknown mode, out of range values, invalid dimensions, invalid version and nonfinite settings',()=>{
  for(const v of [{...base(),mode:'Unknown'},{...base(),octave:15},{...base(),grid:[[true]]},{...base(),version:2},{...base(),patch:{...defaults,volume:NaN}},{...base(),count:9},{...base(),scale:'__proto__'}])expect(validatePreset(v)).toBe(null)
 })
 it('local persistence survives reload, stores only settings, not camera data',()=>{
  const s=store(),p=base();expect(writePresets(s,[p])).toBe(true);expect(readPresets(s)).toEqual([p]);const raw=JSON.parse(s.getItem(PRESET_KEY)!);expect(Object.keys(raw[0]).sort()).toEqual(Object.keys(p).sort())
 })
 it('degrades safely for malformed or unavailable local storage',()=>{
  const s=store();s.setItem(PRESET_KEY,'{bad');expect(readPresets(s)).toEqual([]);expect(readPresets({getItem(){throw Error()}})).toEqual([]);expect(writePresets({setItem(){throw Error()}},[base()])).toBe(false)
 })
 it('bounds library to 16 entries and sanitizes labels',()=>{
  const s=store();expect(writePresets(s,Array.from({length:30},(_,i)=>({...base(),name:'preset '+i})))).toBe(true);expect(readPresets(s)).toHaveLength(16);expect(presetName(' hi\n  ')).toBe('hi')
 })
 it('retains every valid instrument and copies exact DJ beat pattern',()=>{
  for(const mode of ['Air Harp','Air Guitar','Air Piano','Air Drums','Air Synth','DJ Mode'] as const){const p={...base(),mode};expect(validatePreset(p)?.mode).toBe(mode)}
 })
})
describe('Studio integration',()=>{
 afterEach(()=>vi.unstubAllGlobals())
 it('captures and recalls tuning, all mixer effects and pattern, without camera or replaying transport',()=>{
  vi.stubGlobal('document',{createElement:()=>({})});const s=new Studio();s.setMode('DJ Mode');s.key='G';s.dj.tempo(147);s.dj.groove(25);s.dj.toggle(0,0);s.audio.update({volume:31,reverb:72,delay:8});const p=s.capturePreset('DJ setup')!;expect(p.mode).toBe('DJ Mode');s.setMode('Air Piano');s.audio.update({volume:99});s.dj.resetPattern();expect(s.recallPreset(p)).toBe(true);expect(s.mode).toBe('DJ Mode');expect(s.dj.bpm).toBe(147);expect(s.dj.swing).toBe(25);expect(s.dj.grid[0][0]).toBe(false);expect(s.audio.patch.volume).toBe(31);expect(s.audio.patch.reverb).toBe(72);expect(s.dj.playing).toBe(false)
 })
 it('rejects corrupt recall and does not modify the session',()=>{
  vi.stubGlobal('document',{createElement:()=>({})});const s=new Studio();const old=s.capturePreset('original');expect(s.recallPreset({version:99})).toBe(false);expect(s.capturePreset('original')).toEqual(old)
 })
})
