import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true})
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
 await page.addScriptTag({content:[read('app.js'),read('karaoke.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 page.setDefaultTimeout(3600)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.evaluate(()=>{
  profile={id:'test',name:'Perfil'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:18},(_,i)=>({id:String(i),album:'Disco',albumArtist:'Grupo',year:i%2?1996:2021,genre:'Jazz',artist:'Artista '+i,title:'Faixa '+i,ext:'mp3',duration:180}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  current=tracks[0];queue=tracks;pos=0;opts={vinyl:true};playerUI()
 })
 for(const width of [320,390,1366]){
  await page.setViewportSize({width,height:812})
  await page.evaluate(()=>sessionBuilder2000())
  const dialog=page.locator('dialog[open]')
  await dialog.locator('[name=minutes]').selectOption('15')
  await dialog.locator('[name=era]').selectOption('1990')
  assert.match(await dialog.locator('output').innerText(),/5 faixas/)
  assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  await page.evaluate(()=>libraryReport2000())
  assert.equal(await dialog.locator('summary').count(),6)
  await page.evaluate(()=>stage())
  await dialog.locator('summary').first().click()
  await dialog.locator('.choice2000 select').first().selectOption('45')
  assert.equal(await dialog.evaluate(d=>d.style.getPropertyValue('--rpm2000')),'1.333333s')
  await dialog.getByText('Contracapa',{exact:true}).click()
  assert.equal(await dialog.locator('.notes2000 div').count(),18)
  await page.evaluate(()=>night2000())
  assert.equal(await dialog.locator('h2').textContent(),'Faixa 0')
  await page.evaluate(()=>{
   const k={rows:[{title:'A',video:'alpha'},{title:'B',video:'beta'}]}
   roulette2000(k);roulette2000(k)
   if(k.draw2000.size!==2)throw Error('Sorteio repetido')
   roulette2000(k)
  })
  assert.equal(await dialog.locator('h2').textContent(),'Rodada completa')
  await page.evaluate(()=>close())
 }
 await page.evaluate(()=>notes2000(current))
 await page.fill('dialog[open] [name=note]','<b>Teste</b>')
 await page.click('dialog[open] [type=submit]')
 await page.evaluate(()=>memories2000())
 assert.equal(await page.innerText('dialog[open] section p'),'<b>Teste</b>')
 await page.evaluate(()=>keys2000())
 await page.fill('dialog[open] [name=stage]','w')
 await page.click('dialog[open] .hot')
 assert.equal(await page.evaluate(()=>read700('keys').stage),'w')
 await page.evaluate(()=>libraryReport2000())
 const pending=page.waitForEvent('download')
 await page.click('dialog[open] [data-a=backup2000]')
 const file=await pending
 assert.equal(JSON.parse(readFileSync(await file.path(),'utf8')).catalog.length,18)
 assert.deepEqual(errors,[])
 console.log('PASS session, quality, Vinyl, jacket, nightstand, roulette')
}finally{await browser.close()}
