import {chromium,webkit} from 'playwright'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {musicRoutes} from './routes.mjs'
const files=JSON.parse(musicRoutes().split('string,string]>=')[1].split('\napp.use')[0])
let vinyl=0
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(!files[path]){res.writeHead(404).end();return}
 if(path==='/vinyl4000.js')vinyl++
 const [body,type]=files[path]
 res.setHeader('Content-Type',type)
 res.end(type==='image/png'?Buffer.from(body,'base64'):body.replace('const lyricsEnabled=false','const lyricsEnabled=true').replace(/boot\(\)\s*$/,''))
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 for(const width of [390,1440]){
  const p=await browser.newPage({viewport:{width,height:844},hasTouch:width===390,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  await p.goto('http://127.0.0.1:'+server.address().port)
  const nullInfo=await p.evaluate(async()=>{
   profile={id:'demo',name:'Exemplo'};privateM=false;onlineMode=true;me={owner:true}
   api=async()=>({kind:'missing'})
   current={id:'z',album:'Teste',artist:'Teste',title:'Faixa 1',duration:10};queue=tracks=[current];byId=new Map([[current.id,current]]);pos=0
   stage()
   await new Promise(r=>setTimeout(r,180))
   const a=document.querySelector('dialog[open] .verses151')
   const range=document.createRange();range.selectNodeContents(a)
   return [a.textContent,a.clientHeight,Math.round(range.getBoundingClientRect().height),a.closest('.right152').clientHeight]
  })
  console.log('Empty state',width,nullInfo)
  assert.equal(nullInfo[0],'Letra indisponível para esta música.');assert.ok(nullInfo[1]<=52)
  const test=async eco=>await p.evaluate(async eco=>{
   close()
   const lines=Array.from({length:14},(_,i)=>'[00:'+(0.42+i*0.337).toFixed(3).padStart(6,'0')+']T'+i+' <00:0'+(0.59+i*0.337).toFixed(3)+'>X').join('\n')
   current={...current,id:eco?'b':'a',lyrics:lines}
   queue=tracks=[current];byId=new Map([[current.id,current]]);pos=0
   const wav=new ArrayBuffer(44+16000*7)
   const v=new DataView(wav)
   const str=(n,s)=>[...s].forEach((c,i)=>v.setUint8(n+i,c.charCodeAt(0)))
   str(0,'RIFF');v.setUint32(4,wav.byteLength-8,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,wav.byteLength-44,true)
   audio.muted=true;audio.src=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}))
   document.body.classList.toggle('eco600',eco);low2500=eco
   stage()
   await new Promise(r=>setTimeout(r,120))
   const a=document.querySelector('dialog[open] .verses151')
   const offsets=[],op=[],delta=shift151(current)
   const observer=new MutationObserver(()=>{
    const el=a.querySelector('[aria-current]')
    if(!el)return
    const ix=Array.from(a.children).indexOf(el)
    offsets.push(Math.round(1000*(audio.currentTime+delta-.42-ix*.337)))
    op.push(getComputedStyle(el).opacity)
   })
   observer.observe(a,{subtree:true,attributes:true,attributeFilter:['aria-current']})
   await audio.play()
   await new Promise(r=>setTimeout(r,5280))
   audio.pause()
   observer.disconnect()
   const stats=[economical2500(),a.children.length,a.querySelectorAll('[data-at]').length,delta,offsets,op.slice(0,3)]
   close()
   return stats
  },eco)
  if(width===390)for(const eco of [false,true]){const s=await test(eco);console.log('Timing in ms',s);assert.deepEqual(s.slice(0,4),[eco,14,28,0]);assert.ok(s[4].length>=12)}
  console.log('errors',errors.slice(0,2))
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await browser.close();server.close()}
