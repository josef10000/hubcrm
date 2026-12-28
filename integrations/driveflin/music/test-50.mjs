import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
const local='http://127.0.0.1:8802/'
if(process.env.CINEMA_DISPOSABLE_DB!=='yes')throw Error('Somente banco de teste')
const p=await browser.newPage({viewport:{width:1320,height:840}})
p.setDefaultTimeout(4000)
const errors=[]
p.on('response',r=>{if(r.status()>=500)console.log('HTTP',r.status(),new URL(r.url()).pathname)})
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})
const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
try{
p.on('response',async r=>{if(r.status()===500)console.log((await r.text()).slice(0,180))})
const bytes=(await import('node:fs')).readFileSync(process.env.SAMPLE_MP3)
await p.route('**/cinema/music?action=stream*',r=>{
 const range=r.request().headers().range
 const [a,end]=(range||'bytes=0-').slice(6).split('-')
 const last=Math.min(bytes.length-1,Number(end||bytes.length-1))
 return r.fulfill({status:206,headers:{'Content-Range':'bytes '+a+'-'+last+'/'+bytes.length,'Accept-Ranges':'bytes'},body:bytes.subarray(+a,last+1),contentType:'audio/mpeg'})
})
await p.goto(local)
await click('login');await p.fill('[name=pass]',process.env.LOCAL_CINEMA_TEST_PASSWORD);await p.click('form button')
await p.click('[data-a=choose][data-v=home]');await p.waitForSelector('[data-a=flow]')
const id=await p.evaluate(async()=>{
 const target=tracks.at(-1)
 await tags(target,true,true)
 if(!target.picture)throw Error('Não salvou a imagem')
 return target.id
})
await p.reload()
await p.waitForSelector('[data-a=flow], [data-a=choose]')
if(await p.locator('[data-a=choose]').count())await p.click('[data-a=choose][data-v=home]')
await p.waitForSelector('[data-a=flow]')
assert.ok(await p.evaluate(async id=>{
 const t=byId.get(id)
 const img=new Image()
 img.src=picture50(t)
 await img.decode()
 return t.picture&&img.naturalWidth>0&&img.naturalHeight>0&&!art.has(id)
},id))
await click('search');await p.fill('#filter','caruso')
await click('all');await click('manage75');await click('quality50');await click('close')
await click('new50');await click('smart50');await p.fill('[name=name]','Meus testes');await p.fill('[name=query]','nunca ouvi');await p.click('form button')
await click('rule50');await click('home');await click('flow')
await p.waitForFunction(()=>!audio.paused)
await click('account');await click('connect50');await click('send50')
await click('account');await click('connect50');await click('receive50')
await p.waitForFunction(()=>!audio.paused)
await click('account');await click('year50');await p.waitForSelector('.wrap50')
assert.deepEqual(errors,[])
console.log('PASS persistent image, playlist, queue and year')
}finally{await browser.close()}
