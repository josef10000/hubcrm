// Run against a local build. All catalog entries and playback are synthetic.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const root=process.env.PLAY_URL||'http://127.0.0.1:8802/'
assert(['127.0.0.1','localhost'].includes(new URL(root).hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const p=await browser.newPage({viewport:{width:390,height:810},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const item={id:'fixture',title:'Teste',kind:'Movie',duration:600,position:20,liked:true,meta:{genres:[],people:[]}}
 await p.route('**/cinema/**',r=>r.fulfill({json:r.request().url().endsWith('/me')?
  {owner:true,active:'p',profiles:[{id:'p',name:'Teste'}],style:{}}:
  {items:[item],history:[],top:[],wishes:[],notes:[]}}))
 await p.goto(root+'#buscar')
 await p.waitForSelector('#search.open12')
 await p.waitForFunction(()=>navigator.serviceWorker.controller)
 const keys=await p.evaluate(async()=>{
   const name=(await caches.keys()).find(k=>k.startsWith('symples-static-'))
   return (await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname).sort()
 })
 assert.deepEqual(keys,['/play-qr.js','/play.js','/play.svg','/play.webmanifest','/play180.png','/play192.png','/play512.png'])
 await p.context().setOffline(true)
 await p.reload()
 await p.getByRole('heading',{name:'Sem conexão'}).waitFor()
 await p.context().setOffline(false)
 await p.waitForSelector('.hero')
 await p.goto(root+'?open=1#lista')
 await p.waitForFunction(()=>screen==='liked')
 await p.goto(root+'?open=2#sala')
 await p.waitForSelector('#watchPanel900')
 const result=await p.evaluate(async()=>{
  document.querySelector('#watchPanel900').close()
  const actions={}
  Object.defineProperty(navigator.mediaSession,'setActionHandler',{value:(k,f)=>actions[k]=f})
  play('fixture')
  const video=document.querySelector('video')
  let loads=0,plays=0
  Object.defineProperties(video,{
   currentTime:{value:48,writable:true},duration:{value:600},error:{value:{code:2}},
   load:{value:()=>loads++},play:{value:async()=>{plays++}}
  })
  video.dispatchEvent(new Event('timeupdate'))
  window.dispatchEvent(new Event('online'))
  video.currentTime=0
  video.onloadedmetadata()
  const time=video.currentTime
  actions.seekforward({seekOffset:10})
  const forward=video.currentTime
  actions.seekbackward({seekOffset:100})
  const backward=video.currentTime
  const reg=await navigator.serviceWorker.register('/play-sw.js?next')
  await new Promise((resolve,reject)=>{
   const t=setInterval(()=>{if(reg.waiting){clearInterval(t);resolve()}},40)
   setTimeout(()=>{clearInterval(t);reject(Error('Update did not wait'))},5000)
  })
  const waiting=!!reg.waiting&&navigator.serviceWorker.controller.scriptURL.endsWith('/play-sw.js')
  home()
  return {loads,plays,time,forward,backward,waiting,removed:!actions.play}
 })
 assert.deepEqual(result,{loads:1,plays:1,time:48,forward:58,backward:0,waiting:true,removed:true})
 assert.deepEqual(errors,[])
 console.log('PASS shortcuts, cache isolation, offline and reconnect')
}finally{await browser.close()}
