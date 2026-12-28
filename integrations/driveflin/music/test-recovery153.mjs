import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 let failure='server'
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:820},serviceWorkers:'block'})
 const errors=[],queries=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(4500)
 const files={'/':'index.html','/music.css':'music.css','/music.webmanifest':'music.webmanifest','/icon.svg':'icon.svg'}
 await page.route('https://music.test/**',r=>{
  const path=new URL(r.request().url()).pathname
  if(path==='/music.js')return r.fulfill({body:['app.js','experience.js','recognition.js'].map(read).join('\n'),contentType:'text/javascript'})
  if(files[path])return r.fulfill({path:new URL(files[path],import.meta.url).pathname})
  if(path==='/cinema/me'&&failure==='server')return r.fulfill({status:503,body:'Unavailable'})
  if(path==='/cinema/me')return r.fulfill({json:{active:'p',profiles:[{id:'p',name:'Teste'}],owner:false}})
  const body=r.request().postDataJSON()||{}
  if(body.action==='library'){
   queries.push(body)
   if(failure==='cache'&&body.cache60)return r.abort()
   return r.fulfill({json:{rows:body.stamp?null:[{id:'a',title:'Teste',artist:'Grupo',album:'Disco',added:1,meta:'{}'}],history:[],state:[],stamp:'key',unlock:Array(32).fill(7),next:null}})
  }
  if(body.action==='summary50')return r.fulfill({json:{logs:[{track:'a',seconds:125}]}})
  return r.fulfill({json:{}})
 })
 await page.goto('https://music.test/')
 await page.waitForSelector('[data-a=retry]')
 assert.match(await page.innerText('main'),/503/)
 await page.click('[data-a=offline]')
 await page.waitForSelector('[data-a=unlock]')
 await page.keyboard.press('Escape')
 failure=''
 await page.click('[data-a=retry]')
 await page.waitForSelector('.home50')
 assert.equal(queries.at(-1).cache60,undefined)
 failure='cache'
 await page.reload()
 await page.waitForSelector('.home50')
 assert.equal(queries.at(-1).cache60,undefined)
 assert.deepEqual(errors,[])
 console.log('PASS 503, offline dialog, retry, cache recovery')
}finally{await browser.close()}
