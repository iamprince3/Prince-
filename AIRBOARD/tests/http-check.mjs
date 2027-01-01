import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
const root=process.env.AIRBOARD_ASSETS
if(!root)throw Error('Set AIRBOARD_ASSETS')
const server=spawn(process.execPath,['serve.mjs'],{env:{...process.env,PORT:'4181'},stdio:'ignore'})
const base='http://127.0.0.1:4181'
try {
 let home
 for(let i=0;i<20;i++){try{home=await fetch(base);break}catch{await new Promise(r=>setTimeout(r,100))}}
 let n=0
 const check=(name,v)=>{if(!v)throw new Error(name);console.log('PASS',name);n++}
 check('HTTP production entry',home?.ok)
 const html=await home.text()
 check('AIRBOARD branded page',html.includes('AIRBOARD'))
 check('Camera same-origin, microphone denied',home.headers.get('permissions-policy')==='camera=(self), microphone=()')
 check('Local connections and no external framing',home.headers.get('content-security-policy')?.includes("connect-src 'self'")&&home.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"))
 for(const m of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)){const r=await fetch(new URL(m[1],base));check('Compiled '+m[1],r.ok&&(await r.arrayBuffer()).byteLength>500)}
 const worker=fs.readdirSync('dist/assets').find(f=>f.includes('vision.worker'))
 check('Local worker fetch',(await fetch(base+'/assets/'+worker)).ok)
 const head=await fetch(base+'/hand.task',{method:'HEAD'})
 check('Local model HEAD',head.status===200&&Number(head.headers.get('content-length'))===7819105)
 const model=await(await fetch(base+'/hand.task')).arrayBuffer()
 check('Exact hand model SHA',createHash('sha256').update(Buffer.from(model)).digest('hex')==='fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1')
 for(const file of fs.readdirSync(path.join(root,'wasm'))){const r=await fetch(base+'/wasm/'+file,{method:'HEAD'});check('Local WASM '+file,r.status===200&&+r.headers.get('content-length')===fs.statSync(path.join(root,'wasm',file)).size)}
 check('Traversal not served',(await fetch(base+'/../package.json')).status===404)
 check('POST denied',(await fetch(base,{method:'POST',body:'test'})).status===405)
 console.log(n+' production HTTP checks passed; no camera requested')
}finally{server.kill()}
