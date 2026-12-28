import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const music='https://hubsymples-music.vercel.app',karaoke='https://symples-karaoke.hubsymples.workers.dev'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const p=await browser.newPage({ignoreHTTPSErrors:true,serviceWorkers:'block',viewport:{width:390,height:844}})
p.setDefaultTimeout(13000)
const data={book:crypto.randomUUID()}
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,135))})
try{
await p.route(music+'/cinema/**',r=>{
 const b=r.request().postDataJSON()||{}
 let obj={}
 if(r.request().url().endsWith('/me'))obj={profiles:[{name:'Demo',id:'demo'}],active:'demo',owner:false}
 if(b.action==='library')obj={rows:[],report:{at:Date.now()},state:[]}
 if(b.action==='karaoke300')obj=Object.assign(data,b.changes)
 return r.fulfill({json:obj})
})
await p.goto(music+'/?build=300#karaoke=home')
await p.waitForSelector('.hero300')
await p.click('[data-v=create][data-a=k300]')
assert.equal(await p.locator('[name=name]').inputValue(),'Demo')
await p.click('#create .primary')
await p.waitForSelector('#live')
await p.click('nav [data-a=search]')
await p.click('#return300 button')
await p.waitForSelector('#live')
await p.click('#tabs [data-id=sala]')
p.on('dialog',d=>d.accept())
await p.click('[data-a=end]')
await p.waitForSelector('.hero300')
assert.deepEqual(errors,[])
console.log('OK deployed UI + real room with disposable profile fixture')
} catch(e){console.error(errors,(await p.locator('body').innerText()).slice(-350));throw e}finally{await browser.close()}
