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
await p.route('**/cinema/music?action=stream*',r=>r.fulfill({status:200,body:bytes,contentType:'audio/mpeg'}))
await p.goto(local)
await click('login')
await p.fill('[name=pass]',process.env.LOCAL_CINEMA_TEST_PASSWORD)
await p.click('form button')
await p.click('[data-a=choose][data-v=home]')
await p.waitForFunction(()=>tracks.length&&profile?.id)
await p.evaluate(()=>navigate('profile95'))
await click('device900')
await p.selectOption('#route900','native')
await p.selectOption('#cap900','256')
await p.check('#auto900')
assert(await p.evaluate(()=>read700('cap')===256&&read700('auto')&&localStorage.getItem('music-output')==='native'))
await click('close')
await p.evaluate(()=>navigate('search'))
await p.fill('#filter','Minha pesquisa')
await p.click('header [data-a=lists]')
await p.click('nav [data-a=search]')
assert.equal(await p.inputValue('#filter'),'Minha pesquisa')
await p.evaluate(n=>{
 const t=tracks[0];t.bytes=n;t.lyrics=' ';t.inspected=true;likes=[t.id]
 state['list-demo']={ids:[t.id],name:'Viagem'}
 navigate('collection','list-demo')
},bytes.length)
await click('batch900')
const open=async()=>{
 await p.fill('dialog[open] [name=pass]','test-only-private-phrase')
 await click('unlock')
 await p.waitForFunction(()=>!document.querySelector('dialog[open]'),null,{timeout:16000})
}
await open()
assert(await p.evaluate(()=>offline700.has(tracks[0].id)&&unlock900?.owner===profile.id))
await p.evaluate(()=>auto900())
assert.equal(await p.evaluate(async()=>(await (await caches.open('downloads15')).keys()).filter(r=>r.url.includes('/_blob/')).length),1)
await p.context().setOffline(true)
await p.reload()
await open()
assert(await p.evaluate(()=>!onlineMode&&tracks.length===1))
await p.evaluate(()=>playQueue(tracks))
await p.waitForFunction(()=>audio.currentTime>.2)
assert.deepEqual(errors,[])
console.log('PASS app preferences, tab memory, encrypted playlist, duplicate prevention, offline playback')
}finally{await browser.close()}
