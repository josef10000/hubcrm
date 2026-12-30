import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 for(const [profiles,expected] of [[[{id:'guest'}],1],[[{id:'guest',locked:true}],0],[[{id:'other'}],0],[[{id:'guest'},{id:'second'}],0]]){
  const page=await browser.newPage()
  page.setDefaultTimeout(5000)
  let entries=0
  await page.route('**/*',route=>{
   const path=new URL(route.request().url()).pathname
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<body></body>'})
   if(path==='/cinema/enter')entries++
   return route.fulfill({json:path==='/cinema/me'?{profiles}:{profile:'guest',ok:true}})
  })
  await page.goto('https://hubsymples-music.vercel.app/')
  await page.addScriptTag({content:readFileSync(new URL('id.js',import.meta.url),'utf8').replace('export function','function')})
  await page.evaluate(()=>symplesIdentity('signin'))
  await page.fill('[name=login]','user')
  await page.fill('[type=password]','test-account-only')
  const done=page.waitForEvent('framenavigated')
  await page.click('dialog footer button.main')
  await done
  assert.equal(entries,expected)
  await page.close()
 }
 console.log('PASS single, locked, changed and multiple profiles')
}finally{await browser.close()}
