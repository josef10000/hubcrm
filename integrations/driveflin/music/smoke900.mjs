import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const music=process.env.MUSIC_ORIGIN||'https://hubsymples-music.vercel.app'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const p=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:844}})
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
await p.goto(music+'/?build=1200')
await p.waitForFunction(()=>navigator.serviceWorker.controller&&profile?.id==='demo')
const manifest=await p.evaluate(async()=>(await fetch('/music.webmanifest')).json())
assert.equal(manifest.share_target.method,'POST')
assert(manifest.shortcuts.some(s=>s.name==='Karaokê'))
for(const width of [390,1280]){
 await p.setViewportSize({width,height:844})
 await p.click('#who')
 await p.click('[data-a=health1200]')
 await p.waitForSelector('.stats1200')
 assert.match(await p.locator('.stats1200').innerText(),/1200\.0/)
 await p.click('dialog[open] .close')
 await p.click('[data-a=device900]')
 await p.waitForSelector('#route900')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await p.click('dialog[open] .close')
 await p.click('header .filters503 [data-a=lists]')
}
await p.context().setOffline(true)
await p.reload()
assert.equal(await p.evaluate(async()=>await caches.has('symples-music-shell-1300.0-sessions')),true)
assert.deepEqual(errors,[])
console.log('PASS installed shell, profile controls, share target, offline reload')
}finally{await browser.close()}
