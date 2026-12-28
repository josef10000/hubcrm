import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:false})
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:24},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
  current=tracks[0];queue=tracks;pos=0;opts={vinyl:true};playerUI();stage()
 })
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.evaluate(()=>{profile.name='José';startApp()})
 for(const width of [320,390,768,1024,1100,1366,1920,2560]){
  await page.setViewportSize({width,height:width>2100?1440:width>1600?1080:800})
  const metrics=await page.evaluate(()=>{
   const r=n=>n.getBoundingClientRect()
   return ['home','profile95','edit95','build95','custom95','storage95','lab95','search','lists','all','likes','records','radio','dna','group','recent'].map(a=>{
    navigate(a,a==='group'?'artist':'')
    const bottom=Math.max(...[...main.children].map(n=>r(n).bottom))
    return [a,Math.round(r(main).width),Math.round(Math.max(0,r($('footer')).top-bottom)),document.documentElement.scrollWidth-innerWidth]
   })
  })
  console.log(width,metrics.filter(i=>i[3]||i[0]==='profile95'))
  if(process.env.SNAP&&[390,1366,1920].includes(width)){
   for(const a of ['profile95','build95','search']){
    await page.evaluate(a=>navigate(a),a)
    await page.screenshot({path:'/tmp/'+a+width+'.jpg'})
   }
  }
  errors.push(...metrics.filter(i=>i[3]>1))
 }
 await page.evaluate(()=>navigate('build95'))
 assert.ok(await page.locator('.cover95 canvas').evaluate(c=>Math.abs(c.clientHeight-c.clientWidth)<=1))
 await page.evaluate(()=>navigate('profile95'))
 assert.ok(await page.locator('.profile95').evaluate(p=>p.clientWidth>=2000))
 await page.evaluate(()=>navigate('search'))
 await page.fill('#filter','Faixa 8')
 assert.equal(await page.locator('#results .song[data-track="8"]').count(),1)
 await page.evaluate(()=>navigate('custom95'))
 await page.locator('[data-a=down120]').first().click()
 assert.equal(await page.evaluate(()=>order120()[0]),'quick50')
 await page.evaluate(()=>act120('tools120'))
 const win=page.waitForEvent('popup',{timeout:4000})
 await page.click('[data-a=display120]')
 const display=await win
 assert.equal(await display.innerText('h1'),'Faixa 0')
 await page.evaluate(()=>closeDisplay120())
 assert.deepEqual(errors,[])
}finally{await browser.close()}
