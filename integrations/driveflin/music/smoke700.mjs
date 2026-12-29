import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const music='https://hubsymples-music.vercel.app',karaoke='https://symples-karaoke.hubsymples.workers.dev'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const p=await browser.newPage({ignoreHTTPSErrors:true,serviceWorkers:'block',viewport:{width:390,height:844}})
p.setDefaultTimeout(13000)
const data={}
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,135))})
try{
await p.route(music+'/cinema/**',r=>{
 const b=r.request().postDataJSON()||{}
 let obj={}
 if(r.request().url().endsWith('/me'))obj={profiles:[{name:'Demo',id:'demo'}],active:'demo',owner:false}
 if(b.action==='library')obj={rows:[{id:'1',title:'Faixa teste',artist:'Demo',album:'Noite',duration:175,genre:'ambient'}],report:{at:Date.now()},state:[]}
 if(b.action==='karaoke300')obj=Object.assign(data,b.changes)
 return r.fulfill({json:obj})
})
await p.goto(music+'/?build=700')
for(const width of [390,1280]){
 await p.setViewportSize({width,height:844})
 await p.click('header .filters503 [data-a=lists]')
 await p.waitForSelector('.vc700')
 await p.click('[data-a=mode700][data-v=vinyl]')
 await p.waitForSelector('.vinyl700 article')
 await p.click('header .filters503 [data-a=radio]')
 await p.click('[data-a=mode700][data-v=grid]')
 await p.waitForSelector('.grid700 .art700')
 assert.equal(await p.locator('header .filters503 button:visible').count(),4)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 console.log('OK published collection',width)
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
