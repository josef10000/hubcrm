import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launchPersistentContext('',{isMobile:true,hasTouch:true,viewport:{width:390,height:844},executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:'+(Number(process.env.TEST_PORT)||8802)+'/')
 await page.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:5000})
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Page.enable')
 const result=await cdp.send('Page.getInstallabilityErrors')
 console.log('Installability:',result.installabilityErrors)
 assert.equal(result.installabilityErrors.length,0)
 await page.context().setOffline(true)
 await page.reload()
 const sizes=await page.evaluate(async()=>{
  const manifest=await (await fetch('/music.webmanifest')).json()
  return Promise.all(manifest.icons.map(async icon=>{
    const image=new Image();image.src=icon.src;await image.decode()
    return image.naturalWidth
  }))
 })
 assert.deepEqual(sizes.slice(0,3),[192,512,1024])
 console.log('PASS offline shell, icons',sizes)
}finally{await browser.close()}
