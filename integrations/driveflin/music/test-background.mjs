import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
const local='http://127.0.0.1:8802/'
if(process.env.CINEMA_DISPOSABLE_DB!=='yes')throw Error('Somente banco de teste')
const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:840}})
p.setDefaultTimeout(4000)
const errors=[]
p.on('response',r=>{if(r.status()>=500)console.log('HTTP',r.status(),new URL(r.url()).pathname)})
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})
const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
try{
const bytes=(await import('node:fs')).readFileSync(process.env.SAMPLE_MP3)
await p.route('**/cinema/music?action=stream*',r=>{
 const start=parseInt(r.request().headers().range?.split('=')[1]||0)
 return r.fulfill({status:206,headers:{'Content-Range':'bytes '+start+'-'+(bytes.length-1)+'/'+bytes.length,'Accept-Ranges':'bytes'},body:bytes.subarray(start),contentType:'audio/mpeg'})
})
await p.addInitScript(()=>{
 Object.defineProperty(navigator,'maxTouchPoints',{value:5})
 const handlers=window.handlers={}
 const set=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession)
 navigator.mediaSession.setActionHandler=(a,h)=>{handlers[a]=h;set(a,h)}
})
await p.goto(local+'#records=1')
await click('login')
await p.fill('[name=pass]',process.env.LOCAL_CINEMA_TEST_PASSWORD)
await p.click('form button')
await p.click('[data-a=choose][data-v=home]')
await click('album30');await click('play')
await p.waitForFunction(()=>audio.currentTime>.25)
assert.ok(await p.evaluate(()=>nativePlayback&&!ctx&&navigator.mediaSession.playbackState==='playing'))
await p.evaluate(()=>{window.firstDeck=audio;handlers.pause()})
await p.waitForFunction(()=>navigator.mediaSession.playbackState==='paused')
await p.evaluate(()=>{window.dispatchEvent(new Event('pageshow'));handlers.play()})
await p.waitForFunction(()=>navigator.mediaSession.playbackState==='playing'&&audio.currentTime>.4)
await p.evaluate(()=>{queue=[current];queue.push({...current,title:'Próxima'});handlers.nexttrack()})
await p.waitForFunction(()=>audio===window.firstDeck&&audio.currentTime>.25&&navigator.mediaSession.metadata.title==='Próxima')
await click('stage')
for(const name of ['Neon','Lareira','Apartamento 23h','Café','Estúdio','Aurora','Oceano']){
 await p.locator('dialog[open] .extras60 summary').click()
 await click('spaces')
 await p.locator('dialog[open] [data-a=room30][data-v="'+name+'"]').click()
 await p.waitForSelector('dialog[open] canvas.scenery')
}
await click('close')
await p.evaluate(()=>{queue=[current,{...current,title:'Fim automático'}];pos=0;audio.currentTime=audio.duration-.3})

await p.waitForFunction(()=>pos===1&&!audio.paused&&navigator.mediaSession.metadata.title==='Fim automático')
assert(await p.evaluate(()=>{privateM=true;syncMedia(true);const hidden=navigator.mediaSession.metadata.title==='Symples Music'&&!navigator.mediaSession.metadata.artist;privateM=false;syncMedia(true);return hidden}))
await p.context().setOffline(true)
await p.waitForFunction(()=>!navigator.onLine)
await p.evaluate(()=>{window.gen500=serial;retry500(serial)})
await p.context().setOffline(false)
await p.waitForFunction(()=>serial>window.gen500&&!audio.paused&&pocket500.intent)
await p.evaluate(()=>{window.gen500=serial;retry500(serial);handlers.pause();window.dispatchEvent(new Event('online'))})
await p.waitForTimeout(1500)
assert(await p.evaluate(()=>audio.paused&&serial===window.gen500&&!pocket500.intent))
await p.evaluate(()=>handlers.play())
await p.waitForFunction(()=>!audio.paused&&pocket500.intent)
await p.evaluate(()=>handlers.pause())
await p.evaluate(()=>{location.hash='attach=Filme%20local';startApp()})
await click('filmLink')
assert.equal(await p.locator('[name=film]').inputValue(),'Filme local')
await click('close')
assert.deepEqual(errors,[])
console.log('PASS mobile controls and scenery')
}finally{await browser.close()}
