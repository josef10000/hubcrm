import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
if(process.env.CINEMA_DISPOSABLE_DB!=='yes')throw Error('Use banco descartável')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
const bytes=readFileSync(process.env.SAMPLE_MP3),errors=[]
try{
 const pages=[]
 for(const width of [1366,390]){
  const page=await browser.newPage({viewport:{width,height:855}})
  pages.push(page)
  page.setDefaultTimeout(14000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/cinema/music?action=stream*',r=>{
   const start=parseInt(r.request().headers().range?.split('=')[1]||0)
   return r.fulfill({status:206,headers:{'Content-Range':'bytes '+start+'-'+(bytes.length-1)+'/'+bytes.length,'Accept-Ranges':'bytes'},body:bytes.subarray(start),contentType:'audio/mpeg'})
  })
  await page.goto('http://127.0.0.1:'+(Number(process.env.TEST_PORT)||8802))
  await page.click('[data-a=login]')
  await page.fill('[name=pass]',process.env.LOCAL_CINEMA_TEST_PASSWORD)
  await page.click('form button')
  await page.click('[data-a=choose][data-v=home]')
  await page.waitForFunction(()=>tracks.length>=2)
  await page.evaluate(()=>{tracks.forEach(t=>{t.inspected=true;t.lyrics=' '})})
 }
 const [host,peer]=pages
 await host.evaluate(()=>playQueue(tracks,0,8))
 await host.waitForFunction(()=>audio.currentTime>8&&!audio.paused)
 for(const p of pages){
  await p.evaluate(()=>act('connect50','',null))
  await p.click(p===host?'[data-host]':'.connect2 button:last-child')
  await p.waitForFunction(()=>link2?.connected)
 }
 await peer.waitForFunction(()=>current?.id===tracks[0].id&&audio.currentTime>7&&!audio.paused)
 const drift=Math.abs(await host.evaluate(()=>audio.currentTime)-await peer.evaluate(()=>audio.currentTime))
 assert(drift<2)
 await host.evaluate(()=>pause500())
 await peer.waitForFunction(()=>audio.paused)
 await host.evaluate(()=>begin(1))
 await peer.waitForFunction(()=>current?.id===tracks[1].id&&!audio.paused)
 await host.click('#link2')
 await peer.waitForFunction(()=>!link2&&audio.paused)
 await host.evaluate(()=>{opts.vinyl=true;stage()})
 assert.equal(await host.locator('.sides2 button').count(),2)
 await host.locator('dialog[open] .extras60 summary').click()
 await host.locator('.sides2 button').last().click()
 await host.waitForFunction(()=>queue.length===2)
 await host.evaluate(()=>{close();atlas2()})
 await host.selectOption('.atlas2 [name=country]','BR')
 await host.click('.atlas2 button.hot')
 assert.match(await host.innerText('.countries2'),/Brasil/)
 await host.evaluate(()=>{close();auto2()})
 await host.selectOption('.auto2 [name=curve]','up')
 await host.click('.auto2 button.hot')
 await host.waitForFunction(()=>djSession2?.queue===queue)
 assert.deepEqual(errors,[])
 console.log('PASS separate contexts, sync, pause, next, stop, Vinyl B, map and DJ. Initial drift',drift)
}finally{await browser.close()}
