import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
const base=new URL("../../",import.meta.url)
const js=readFileSync(new URL("public/symples-motion.js",base),'utf8')
try{await Promise.all(['play','music','hub'].map(async kind=>{
const page=await browser.newPage({viewport:{width:390,height:520}})
page.on('pageerror',console.error)
const markup=kind==='hub'?'<div id="root"></div>':readFileSync(new URL("integrations/driveflin/"+(kind==='play'?'cinema':'music')+"/index.html",base),'utf8').split('<script')[0]
await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:markup+'<script>'+js+'</script>'}):r.abort())
await page.goto('https://local.test/')
const host=page.locator("symples-motion")
await host.waitFor({timeout:1500})
await page.evaluate(()=>document.querySelector("symples-motion").shadowRoot.getAnimations().forEach(a=>{a.pause();a.currentTime=1650}))
assert.equal(await host.locator("h1").count(),1)
 if(process.env.MOTION_SHOTS)await page.screenshot({path:'/tmp/'+kind+'motion.png'})
await host.locator('button').click({timeout:1500})
assert.equal(await page.evaluate(k=>localStorage.getItem('symples-motion-'+k+'-sound'),kind),'on')
await page.keyboard.press("Escape")
assert.equal(await host.count(),0)
await page.reload()
assert.equal(await host.count(),1)
await page.waitForTimeout(700)
assert.equal(await host.count(),0)
await page.emulateMedia({reducedMotion:'reduce'})
await page.reload()
assert.equal(await host.count(),0)
console.log('PASS',kind)
}))}finally{await browser.close()}
