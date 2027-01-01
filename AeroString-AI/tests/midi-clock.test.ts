import {describe,it,expect,vi,afterEach} from 'vitest'
import {Recorder,type MidiEvent} from '../src/record'
const inspect=(r:Recorder)=>(r as unknown as {notes:MidiEvent[]}).notes
describe('Transport MIDI scheduling regression',()=>{
 afterEach(()=>vi.restoreAllMocks())
 it('planned onset is independent of delayed JavaScript callback',()=>{
  let now=1000;vi.spyOn(performance,'now').mockImplementation(()=>now)
  const r=new Recorder();r.startTime=1000;now=1260
  r.note(36,.8,true,400,'djseq:1',1200)
  expect(inspect(r)).toEqual([{ms:200,note:36,velocity:.8,drum:true},{ms:600,note:36,velocity:0,drum:true}])
 })
 it('rejects scheduled onset belonging before current recording',()=>{
  vi.spyOn(performance,'now').mockReturnValue(1600);const r=new Recorder();r.startTime=1500
  r.note(36,.8,true,100,'djseq:old',1490);expect(inspect(r)).toEqual([])
 })
 it('stop clips only DJ sequencer note tails, retains unrelated notes',()=>{
  let now=1100;vi.spyOn(performance,'now').mockImplementation(()=>now);const r=new Recorder();r.startTime=1000
  r.note(36,.8,true,500,'djseq:1',1100);r.note(60,.5,false,500,'pointer1')
  now=1250;r.finishNoteGroup('djseq:')
  expect(inspect(r)).toEqual([{ms:100,note:36,velocity:.8,drum:true},{ms:250,note:36,velocity:0,drum:true},{ms:100,note:60,velocity:.5,drum:false},{ms:600,note:60,velocity:0,drum:false}])
 })
 it('cancelled planned note before onset does not create MIDI ghost',()=>{
  let now=1100;vi.spyOn(performance,'now').mockImplementation(()=>now);const r=new Recorder();r.startTime=1000
  r.note(36,.8,true,500,'djseq:early',1200);now=1150;r.finishNoteGroup('djseq:');expect(inspect(r)).toEqual([])
 })
 it('does not extend already-finished drum tail on transport stop',()=>{
  let now=1100;vi.spyOn(performance,'now').mockImplementation(()=>now);const r=new Recorder();r.startTime=1000
  r.note(36,.8,true,90,'djseq:1',1100);now=1400;r.finishNoteGroup('djseq:');expect(inspect(r)[1].ms).toBe(190)
 })
})
