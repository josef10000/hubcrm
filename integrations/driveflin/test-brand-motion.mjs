import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {withMotion,motionSource} from './music/routes.mjs'

const base=new URL('../../',import.meta.url)
const read=file=>readFileSync(new URL(file,base),'utf8')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})

// Measure the actual SVG geometry or the two independent planes; a moving
// background, a fade or a container transform alone must not pass this test.
async function moving(host, kind) {
  const samples=await host.evaluate(async (el,kind)=>{
    const root=el.shadowRoot
    const read=()=>{
      if(kind==='music')return [...root.querySelectorAll('.bar')].map(p=>p.getTotalLength())
      if(kind==='hub')return [...root.querySelectorAll('.satellite')].map(c=>getComputedStyle(c).transform)
      return ['.sun','.ember'].map(s=>getComputedStyle(root.querySelector(s)).transform)
    }
    const values=[read()]
    for(let i=0;i<14;i++){
      await new Promise(resolve=>setTimeout(resolve,90))
      values.push(read())
    }
    return values
  },kind)
  const movingParts=samples[0].filter((value,i)=>samples.some(row=>row[i]!==value))
  assert.ok(movingParts.length>=(kind==='music'?4:2),kind+' logo must move independently')
}

try {
  await Promise.all(['play','music','hub'].map(async kind=>{
    const page=await browser.newPage({viewport:{width:kind==='hub'?1280:390,height:640}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const file=kind==='hub'?'index.html':'integrations/driveflin/'+(kind==='play'?'cinema':'music')+'/index.html'
    const html=read(file).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')
    assert.ok(html.includes('data-brand="'+kind+'"'))
    assert.doesNotMatch(html,/class="(splash900|boot)"/)
    const body=withMotion(html).replace(/(<\/body>\s*)?<\/html>/,'<script src="/pending.js"></script></body></html>')
    let resume
    const download=new Promise(done=>{resume=done})
    assert.ok(body.indexOf('function equalizer')<body.indexOf(kind==='hub'?'<div id="root"':'<main'))
    await page.route('**/*',async r=>{
      if(r.request().url().endsWith('/pending.js')){
        await download
        return r.fulfill({contentType:'text/javascript',body:'void 0'})
      }
      if(r.request().resourceType()!=='document')return r.abort()
      return r.fulfill({contentType:'text/html',body,headers:{'Content-Security-Policy':"script-src 'self' "+motionSource}})
    })
    const ready=()=>page.evaluate(()=>{document.querySelector('main,#root').innerHTML='<section>Início</section>'})
    const host=page.locator('symples-motion')
    await page.goto('https://local.test/',{waitUntil:'commit'})
    await host.waitFor({timeout:2000})
    await moving(host,kind)
    assert.equal(await page.evaluate(()=>document.readyState),'loading')
    resume()
    await page.waitForLoadState()
    if(process.env.MOTION_SHOTS)await page.screenshot({path:'/tmp/'+kind+'kinetic.png'})
    await page.waitForTimeout(2600)
    assert.equal(await host.evaluate(el=>getComputedStyle(el).opacity),'1')
    await moving(host,kind)
    if(kind!=='hub')assert.equal(await page.locator('[data-opening]').innerText(),'')
    assert.equal(await host.locator('h1').count(),1)
    await host.locator('button').click({timeout:2000})
    assert.equal(await page.evaluate(k=>localStorage.getItem('symples-motion-'+k+'-sound'),kind),'on')
    // Finish in the middle of a loop. Check the actual outgoing animations
    // instead of sleeping until the overlay has already disappeared.
    const transition=await page.evaluate(async kind=>{
      const el=document.querySelector('symples-motion')
      const root=el.shadowRoot
      const icon=document.querySelector('header .brand img')
      if(kind==='music')icon.style.cssText='position:fixed;top:12px;left:22px;width:32px;height:32px'
      document.querySelector('main,#root').innerHTML='<section>Início</section>'
      for(let n=0;n<12&&!el.classList.contains('exit');n++)await new Promise(requestAnimationFrame)
      const animations=root.getAnimations()
      const find=selector=>animations.find(a=>a.effect.target===root.querySelector(selector))
      const duration=find('h1').effect.getTiming().duration
      if(kind==='music'){
        const move=find('.scene')
        move.pause()
        move.currentTime=duration
        const a=root.querySelector('.logo').getBoundingClientRect(),b=icon.getBoundingClientRect()
        move.play()
        return {duration,valid:Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1&&Math.abs(a.width-b.width)<1}
      }
      if(kind==='play')return {duration,valid:!!find('.upper')&&!!find('.lower')}
      return {duration,valid:find('.veil').effect.getKeyframes()[1].clipPath.startsWith('polygon(')}
    },kind)
    assert.ok(transition.valid,kind+' must reveal the incoming view')
    assert.ok(transition.duration<=320)
    await host.waitFor({state:'detached',timeout:950})
    assert.equal(await page.locator('section').innerText(),'Início')
    await page.reload()
    await moving(host,kind)
    await page.keyboard.press('Escape')
    assert.equal(await host.count(),0)
    await page.reload()
    assert.equal(await host.count(),1)
    await ready()
    await host.waitFor({state:'detached',timeout:750})
    if(kind==='music'){
      await page.reload()
      await page.evaluate(()=>{
        const marker=document.querySelector('[data-opening]')
        marker.innerHTML='<button>Offline</button>'
        marker.firstChild.onclick=()=>document.querySelector('main').innerHTML='<section>Downloads</section>'
        window.dispatchEvent(new Event('symples-offline-available'))
      })
      await host.getByRole('button',{name:'Ouvir offline'}).click({timeout:1500})
      assert.equal(await page.locator('main').innerText(),'Downloads')
      assert.equal(await host.count(),0)
    }
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.reload()
    assert.equal(await host.count(),0)
    assert.deepEqual(errors,[])
    console.log('PASS',kind)
  }))
}finally{await browser.close()}
