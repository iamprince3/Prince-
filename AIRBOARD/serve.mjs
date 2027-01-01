import {createServer} from 'node:http'
import {createReadStream,existsSync,readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve,relative,sep,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
const base=fileURLToPath(new URL('./dist/',import.meta.url))
const source=process.env.AIRBOARD_ASSETS?resolve(process.env.AIRBOARD_ASSETS):null
const map=new Map()
function scan(p,root){for(const e of readdirSync(p,{withFileTypes:true})){const f=join(p,e.name);if(e.isDirectory())scan(f,root);else if(e.isFile())map.set('/'+relative(root,f).split(sep).join('/'),f)}}
if(!existsSync(join(base,'index.html')))throw Error('Build missing. Run npm run build.')
scan(base,base)
if(source&&existsSync(join(source,'hand.task'))&&existsSync(join(source,'wasm'))){
 const file=join(source,'hand.task')
 const hash=createHash('sha256');for await(const c of createReadStream(file))hash.update(c)
 if(hash.digest('hex')!=='fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1')throw Error('Hand model SHA mismatch')
 map.set('/hand.task',file);scan(join(source,'wasm'),source);console.log('Verified hand task + local WASM available')
}else console.log('Pointer-only mode. Set AIRBOARD_ASSETS to the verified Aerostring dist folder for hand tracking.')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.txt':'text/plain','.png':'image/png','.json':'application/json'}
const port=Number(process.env.PORT||4180)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port')
createServer((req,res)=>{
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return}
 const path=(req.url??'/').split('?')[0],file=map.get(path==='/'?'/index.html':path)
 if(!file){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':statSync(file).size,'Permissions-Policy':'camera=(self), microphone=()','Content-Security-Policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'})
 if(req.method==='HEAD'){res.end();return}createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('AIRBOARD http://127.0.0.1:'+port))
