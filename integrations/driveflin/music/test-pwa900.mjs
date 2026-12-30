import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let rev='1300.0',requests=0
const asset=path=>readFileSync(new URL(path,import.meta.url))
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(req.method==='POST'){requests++;res.writeHead(405);res.end();return}
 res.setHeader('Cache-Control','no-store')
 if(path==='/music-sw.js'){res.setHeader('Content-Type','text/javascript');res.end(asset('sw.js').toString().replace(/symples-music-shell-[\w.-]+/, 'symples-music-shell-'+rev));return}
 if(path==='/music.webmanifest'){res.end(asset('music.webmanifest'));return}
 if(path==='/music.js'&&rev==='bad'){res.setHeader('Content-Type','text/html');res.end('<html>error</html>');return}
 if(path==='/'){res.setHeader('Content-Type','text/html');res.end('<title>local</title><audio></audio>');return}
 res.setHeader('Content-Type',path.endsWith('.js')?'text/javascript':'text/plain')
 res.end(rev)
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const context=await browser.newContext();const p=await context.newPage()
 p.setDefaultTimeout(9000)
 await p.goto(url)
 await p.evaluate(async()=>{await navigator.serviceWorker.register('/music-sw.js');await navigator.serviceWorker.ready})
 await p.waitForFunction(()=>navigator.serviceWorker.controller)
 await p.evaluate(()=>{
 const f=document.createElement('form')
 f.action='/?share900';f.method='POST';f.enctype='multipart/form-data'
 f.innerHTML='<input name="text" value="https://youtu.be/abcdefghijk">'
 document.body.append(f);f.submit()
 })
 await p.waitForURL(/take900=/)
 const take=()=>p.evaluate(async()=>{
 const channel=new MessageChannel()
 const token=location.hash.slice(9)
 const result=new Promise(ok=>channel.port1.onmessage=e=>ok(e.data?.link))
 navigator.serviceWorker.controller.postMessage({take900:token},[channel.port2]);return result
 })
 assert.equal(await take(),'https://youtu.be/abcdefghijk')
 assert.equal(await take(),undefined);assert.equal(requests,0)
 const other=await context.newPage();await other.goto(url)
 rev='1300.1'
 await p.evaluate(async()=>{
 const a=document.querySelector('audio'),buf=new Uint8Array(8044),v=new DataView(buf.buffer)
 for(const [pos,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])buf.set(new TextEncoder().encode(str),pos)
 for(const [pos,num] of [[4,8036],[16,16],[24,8000],[28,8000],[40,8000]])v.setUint32(pos,num,true)
 for(const [pos,num] of [[20,1],[22,1],[32,1],[34,8]])v.setUint16(pos,num,true)
 buf.fill(128,44);a.src=URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));a.loop=true;await a.play()
 window.reg=await navigator.serviceWorker.getRegistration();await reg.update()
 })
 await p.waitForFunction(async()=>navigator.serviceWorker.controller?.state==='activated'&&await (await fetch('/music.js')).text()==='1300.1')
 await other.reload()
 assert.equal(await other.evaluate(async()=>await (await fetch('/music.js')).text()),'1300.1')
 await other.close()
 assert.deepEqual(await p.evaluate(async()=>[document.querySelector('audio').paused,await (await fetch('/music.js')).text()]),[false,'1300.1'])
 await p.close()
 const q=await context.newPage()
 await q.goto(url);await q.waitForFunction(async()=>navigator.serviceWorker.controller&&await (await fetch('/music.js')).text()==='1300.1')
 rev='bad'
 await q.evaluate(async()=>{
 const reg=await navigator.serviceWorker.getRegistration()
 const failed=new Promise(resolve=>reg.addEventListener('updatefound',()=>{
 const sw=reg.installing;sw.addEventListener('statechange',()=>{if(sw.state==='redundant')resolve()})
 },{once:true}))
 await reg.update();await failed
 })
 assert.equal(await q.evaluate(async()=>await(await fetch('/music.js')).text()),'1300.1')
 await q.context().setOffline(true);await q.goto(url+'?source=test')
 assert.equal(await q.title(),'local')
 console.log('PASS local share, single use, uninterrupted multi-tab update and offline launch')
}finally{await browser.close();server.close()}
