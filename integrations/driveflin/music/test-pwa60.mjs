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
  if(new URL(r.request().url()).searchParams.get('action')==='picture'){
   if(!r.request().url().includes('retry='))return r.fulfill({status:503})
   return r.fulfill({body:readFileSync(new URL('music180.png',import.meta.url)),contentType:'image/png'})
  }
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
 assert.equal(queries[1].covers,true)
 await page.evaluate(()=>{
  const c=document.createElement('canvas')
  c.width=c.height=64
  primeCovers([['test','v1',c.toDataURL('image/jpeg').split(',')[1]]])
  const t={title:'Test',id:'test',picture:'v1'}
  document.body.insertAdjacentHTML('afterbegin','<div id="cover-test">'+cover(t)+cover({...t,picture:'v2'})+'</div>')
 })
 await page.waitForFunction(()=>{
  const [a,b]=document.querySelectorAll('#cover-test img')
  return a.naturalWidth===64&&b.naturalWidth>0&&b.dataset.retry==='1'&&!b.style.visibility
 })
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
