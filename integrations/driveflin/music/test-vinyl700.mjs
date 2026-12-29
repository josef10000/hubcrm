import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:false,hasTouch:false})
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')+read('../cinema/menu900.css')})
 await page.addScriptTag({content:[read('app.js'),read('../cinema/menu900.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:24},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Primeira linha\n[00:03]Segunda linha\n[00:05]Mais uma linha';playerUI()
 })
 page.on('pageerror',e=>console.error(e.message))
 page.setDefaultTimeout(3500)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.evaluate(()=>{
 for(let i=0;i<4;i++){
 const t=tracks[i],canvas=document.createElement('canvas')
 canvas.width=canvas.height=100
 const g=canvas.getContext('2d');g.fillStyle=['salmon','navy','teal','orange'][i];g.fillRect(0,0,100,100)
 art.set(t.id,canvas.toDataURL())
 state['list-'+i]={name:'Disco '+i,ids:tracks.slice(0,i+1).map(t=>t.id)}
 }
 tracks[0].added=Date.now()
 historyM=Array.from({length:3},()=>({track:'0',at:Date.now()-86400000*61,seconds:14,done:false}))
 navigate('lists')
 })
 const hit=(a,v)=>page.locator('[data-a="'+a+'"]'+(v===undefined?'':'[data-v="'+v+'"]')).first().click()
 for(const n of [1,2,3,4])assert.equal(await page.locator('.vc700[data-index="'+(n-1)+'"] .n'+n+' img').count(),n)
 assert.equal(await page.evaluate(()=>shelf700.filter(c=>['fresh','forgotten','skip'].includes(c.key)&&c.items.length===1).length),3)
 await hit('opts700',2);await hit('pin700')
 assert.equal(await page.locator('.vc700').first().getAttribute('data-index'),'2')
 await hit('mode700','vinyl')
 await hit('filter700','mine')
 assert.equal(await page.locator('.vinyl700 article').count(),4)
 await hit('opts700',2);await hit('edit700')
 await page.waitForSelector('.auto700')
 await page.selectOption('select[name=style]','Vinil')
 await page.waitForSelector('.cover95 canvas')
 await page.route('**/cinema/music',r=>r.fulfill({json:{ok:true}}))
 await page.click('form.form95 button.hot')
 await page.waitForSelector('.vinyl700')
 assert(await page.evaluate(()=>state['list-2'].art.startsWith('data:image/jpeg')))
 await hit('mode700','list')
 await hit('opts700',1);await hit('prev700')
 assert.equal(await page.locator('.vc700').nth(1).getAttribute('data-index'),'1')
 await page.evaluate(()=>{
 begin=(i,t)=>{pos=i;current=queue[i];window.testOffset=t}
 store700('pos:list-3',{order:['2','1','0','3'],id:'1',time:27,at:Date.now()})
 })
 await hit('listen700',3)
 assert.deepEqual(await page.evaluate(()=>[current.id,window.testOffset,queue[0].id]),['1',27,'2'])
 for(const width of [320,390,1280]){
 await page.setViewportSize({width,height:800})
 for(const mode of ['grid','list','vinyl']){
 await hit('mode700',mode)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 }
 }
 await hit('radio')
 await page.waitForSelector('.vc700')
 assert.equal(await page.locator('header .filters503 button:visible').count(),4)
 assert.deepEqual(errors,[])
 console.log('PASS mosaics, studio, rules, resume, order, modes, radio')
}finally{await browser.close()}
