import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 const rows=['A','B','Manual','Revisar','Na fila'].map((title,i)=>({id:String(i),title,bytes:3000000,ext:i===1?'flac':'mp3',meta:JSON.stringify([{audio54:'same',batchState:'done'},{audio54:'same',batchState:'done'},{manual:true},{batchState:'review'},{}][i])}))
 await page.route('https://music.test/**',route=>{
  if(route.request().url().includes('/cinema/music'))return route.fulfill({json:{rows,status:{stage:'concluído'},today:7}})
  return route.fulfill({contentType:'text/html',body:readFileSync(new URL('index.html',import.meta.url),'utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')})
 })
 await page.goto('https://music.test/')
 const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
 await page.addStyleTag({content:read('music.css')})
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{profile={id:'test'};me={owner:true};privateM=false;onlineMode=true;tracks=[];navigate('all')})
 for(const width of [390,1360]){
  await page.setViewportSize({width,height:800})
  await page.click('[data-a=manage75]')
  await page.click('[data-a=imports54]')
  await page.waitForSelector('.imports54 progress',{timeout:4000})
  assert.match(await page.innerText('.imports54'),/4 de 5/)
  await page.locator('summary').filter({hasText:'Possíveis duplicatas'}).click()
  assert.match(await page.innerText('.imports54'),/Preferida · B/)
  assert.ok(await page.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  await page.keyboard.press('Escape')
 }
 console.log('PASS: import modal, quotas, progress, duplicate preference, mobile and desktop')
}finally{await browser.close()}
