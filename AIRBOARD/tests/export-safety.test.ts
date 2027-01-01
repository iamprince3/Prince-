import {describe,it,expect} from 'vitest'
import {Board,serializedSession,MAX_SESSION_BYTES,saveSession} from '../src/state'
describe('Offline session safety',()=>{
 it('does not propagate unknown restored slide, stroke or coordinate metadata',()=>{const b=new Board();const original=b.snapshot();const s={...original,slides:[{...original.slides[0],unknown:'metadata',strokes:[{color:'#112233',width:5,unknown:'drop',points:[{x:.4,y:.5,other:'untrusted'}]}]}]};expect(b.restore(s)).toBe(true);const clean=b.snapshot().slides[0];expect(clean).not.toHaveProperty('unknown');expect(clean.strokes[0]).toEqual({color:'#112233',width:5,points:[{x:.4,y:.5}]})})
 it('outbound text size uses same byte limit as restore input, including unicode',()=>{const b=new Board();const s=b.snapshot();expect(serializedSession(s)).toBe(JSON.stringify(s));const huge={...s,slides:[{...s.slides[0],title:'漢'.repeat(Math.ceil(MAX_SESSION_BYTES/3))}]};expect(serializedSession(huge)).toBe(null)})
 it('offline save refuses oversized lesson rather than creating unrestorable session',()=>{const b=new Board();const big='data:image/png;base64,'+'A'.repeat(3_990_000);for(let i=0;i<9;i++)expect(b.add('image '+i,big)).toBe(true);let saved=false;expect(saveSession({setItem(){saved=true}},b)).toBe(false);expect(saved).toBe(false)})
})
