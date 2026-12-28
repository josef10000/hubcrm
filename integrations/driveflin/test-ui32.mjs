// Playwright smoke test. Run against a staging URL with mocked data.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try {
 for(const [width,height] of [[360,760],[1000,670],[1920,1080]]){
 const p=await browser.newPage({viewport:{width,height},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const items=['Viagem à Lua','Frankenstein','Teste','Amanhecer','O trem'].map((title,n)=>({id:'movie'+n,title,kind:'Movie',duration:600,meta:{genres:['Aventura'],extra:{country:['Brazil']}}}))
 await p.route('**/cinema/**',r=>{
 const op=new URL(r.request().url()).pathname.split('/').pop()
 return r.fulfill({json:op==='me'?{owner:true,active:'p',profiles:[{id:'p',name:'Teste'}],style:{}}:op==='list'?{items,history:[],top:[],wishes:[],notes:items.map((i,n)=>({item:'note'+n,kind:'studio25',value:JSON.stringify({item:i.id,type:'ticket',date:'2031-12-01T20:00'})}))}:{}})
 })
 await p.goto(process.env.PLAY_URL||'https://filmes.hubsymples.com.br/')
 await p.waitForSelector('.hero')
 const posters=p.locator('[data-rail="Em cartaz"] article')
 assert.equal(await posters.count(),4)
 assert.equal(await posters.evaluateAll(nodes=>nodes.filter(n=>n.offsetTop===nodes[0].offsetTop).length),width<=760?2:4)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.waitForTimeout(1400)
 await p.screenshot({path:'play-'+width+'-catalog.png',fullPage:true})
 await p.evaluate(()=>preferences())
 const color=()=>p.locator('#feature12 .hot').first().evaluate(b=>getComputedStyle(b).backgroundColor)
 const before=await color()
 await p.locator('button[data-skin="aurora"]').click({timeout:4000})
 await p.waitForTimeout(400)
 const chosen=await color()
 console.log(width,before,chosen)
 assert.notEqual(chosen,before)
 await p.keyboard.press("Escape")
 await p.reload()
 await p.waitForSelector('.hero')
 await p.waitForTimeout(1400)
 assert.equal(await color(),chosen)
 await p.locator('[data-rail="Em cartaz"] .dots12').first().click({timeout:4500})
 const sheet=p.locator('.quick403[open]')
 await sheet.waitFor({timeout:3000})
 assert.equal(await sheet.locator(".rows403 button").count(),5)
 const bounds=await sheet.boundingBox()
 assert.ok(bounds.width<=270&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height,JSON.stringify(bounds))
 assert.equal(await sheet.locator('[data-action=restart12]').count(),0)
 await p.screenshot({path:'quick-'+width+'.png'})
 await p.keyboard.press("Escape")
 for(const action of ['user12' ,'hub12']){
 await p.locator('[data-action='+action+']:visible').first().click()
 const menu=p.locator('.menu32[open]')
 await menu.waitFor()
 assert.ok(await menu.evaluate(el=>{const actions=Array.from(el.querySelectorAll("[data-action]"),b=>b.dataset.action+"-"+b.dataset.id);return new Set(actions).size===actions.length}))
 assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await p.screenshot({path:'play-'+width+'-'+action+'.png'})
 if(action==='user12'){
  assert.equal(await menu.locator('[data-action=agenda251]').count(),0)
  await p.keyboard.press('Escape')
  continue
 }
 await menu.locator('[data-action=agenda251]').click()
 await p.locator('.schedule251 button').first().click()
 await p.locator('.ticket17 canvas').waitFor()
 assert.equal(await p.locator('.primary32 button').count(),2)
 await p.keyboard.press('Escape')
 }
 assert.deepEqual(errors,[])
 await p.close()
 }
}finally{await browser.close()}
