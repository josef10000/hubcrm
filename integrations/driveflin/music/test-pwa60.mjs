import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:820},serviceWorkers:'block'})
 const errors=[],queries=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(4500)
 const files={'/':'index.html','/music.css':'music.css','/music.webmanifest':'music.webmanifest','/icon.svg':'icon.svg'}
 await page.route('https://music.test/**',r=>{
  const path=new URL(r.request().url()).pathname
  if(path==='/music.js')return r.fulfill({body:['app.js','experience.js','recognition.js'].map(read).join('\n'),contentType:'text/javascript'})
  if(files[path])return r.fulfill({path:new URL(files[path],import.meta.url).pathname})
  if(path==='/cinema/me')return r.fulfill({json:{active:'p',profiles:[{id:'p',name:'Teste'}],owner:false}})
  const body=r.request().postDataJSON()||{}
  if(body.action==='library'){
   queries.push(body)
   return r.fulfill({json:{rows:body.stamp?null:[{id:'a',title:'Teste',artist:'Grupo',album:'Disco',added:1,meta:'{}'}],history:[],state:[],stamp:'key',unlock:Array(32).fill(7),next:null}})
  }
  if(body.action==='summary50')return r.fulfill({json:{logs:[{track:'a',seconds:125}]}})
  return r.fulfill({json:{}})
 })
 await page.goto('https://music.test/')
 await page.waitForFunction(()=>localStorage.getItem('first60-p')==='key')
 await page.reload()
 await page.waitForSelector('.picks60')
 assert.equal(queries[1].stamp,'key')
 await page.evaluate(()=>new Promise(ok=>{indexedDB.deleteDatabase('symples-catalog30').onsuccess=ok}))
 await page.reload()
 await page.waitForSelector('.picks60')
 assert.equal(queries.length,4)
 await page.click('[data-a=story60]')
 await page.waitForSelector('.story60 progress')
 assert.match(await page.innerText('dialog h2'),/2 min/)
 await page.keyboard.press('Escape')
 await page.click('nav [data-a=all]')
 await page.evaluate(()=>{
  const el=document.querySelector('.song .text')
  queue=[];current=tracks[0]
  for(const [type,clientX] of [['touchstart',40],['touchend',190]]){
   const point=new Touch({identifier:1,target:el,clientX,clientY:60})
   el.dispatchEvent(new TouchEvent(type,{touches:[point],changedTouches:[point],bubbles:true,cancelable:true}))
  }
 })
 assert.equal(await page.evaluate(()=>queue.length),1)
 assert.deepEqual(errors,[])
 for(const icon of JSON.parse(read('music.webmanifest')).icons.filter(x=>x.type==='image/png')){
  const buffer=readFileSync(new URL(icon.src.slice(1).split('?')[0],import.meta.url))
  assert.equal(buffer.readUInt32BE(16)+'x'+buffer.readUInt32BE(20),icon.sizes)
 }
 console.log('PASS first page cache + fallback, story, single swipe, PWA icons')
}finally{await browser.close()}
