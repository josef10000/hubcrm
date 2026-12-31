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
      if(kind==='hub'){
        const segments=root.querySelectorAll('.satellite,.arm')
        if(segments.length!==16||[...segments].some(c=>getComputedStyle(c).transform!=='none'))
          throw Error('Spokes must stay fully extended while waiting')
        const m=new DOMMatrixReadOnly(getComputedStyle(root.querySelector('.orbit')).transform)
        if(!m.is2D||Math.abs(Math.hypot(m.a,m.b)-1)>.001)throw Error('Expected a planar turn')
        return [Math.atan2(m.b,m.a)*180/Math.PI]
      }
      return ['.sun','.ember'].map(s=>getComputedStyle(root.querySelector(s)).transform)
    }
    const values=[read()]
    for(let i=0;i<14;i++){
      await new Promise(resolve=>setTimeout(resolve,90))
      values.push(read())
    }
    return values
  },kind)
  if(kind==='hub'){
    const delta=samples.slice(1).map(([value],i)=>(value-samples[i][0]+90)%90)
    assert.ok(delta.some(d=>d>0)&&delta.every(d=>d<45),'Continuous clockwise motion')
    return
  }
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
      let icon=document.querySelector('header .brand img')
      if(kind==='music')icon.style.cssText='position:fixed;top:12px;left:22px;width:32px;height:32px'
      document.querySelector('main,#root').innerHTML='<section>Início</section>'
      if(kind==='hub'){
        document.querySelector('#root').insertAdjacentHTML('afterbegin','<header><span data-hub-logo><img style="position:fixed;left:29px;top:14px;width:34px;height:34px"><span data-hub-name>Hub Central</span></span></header>')
        icon=document.querySelector('[data-hub-logo] img')
      }
      for(let n=0;n<12&&!el.classList.contains('exit');n++)await new Promise(requestAnimationFrame)
      const animations=root.getAnimations()
      const find=selector=>animations.find(a=>a.effect.getTiming().iterations===1&&a.effect.target===root.querySelector(selector))
      const duration=find('h1').effect.getTiming().duration
      if(kind==='hub'){
        const set=t=>animations.filter(a=>a.effect.getTiming().iterations===1).forEach(a=>{a.pause();a.currentTime=duration*t})
        const all=(selector,fn)=>[...root.querySelectorAll(selector)].every(c=>fn(new DOMMatrixReadOnly(getComputedStyle(c).transform)))
        set(.375)
        const folded=all('.satellite',m=>m.f>22.5)&&all('.arm',m=>m.d<.02)&&+getComputedStyle(root.querySelector('.core')).opacity>.45
        set(1)
        const restored=all('.satellite',m=>Math.abs(m.f)<.01)&&all('.arm',m=>m.d===1)
        const a=root.querySelector('.logo').getBoundingClientRect(),b=icon.getBoundingClientRect()
        const landed=Math.abs(a.left-b.left)<.5&&Math.abs(a.top-b.top)<.5&&Math.abs(a.width-b.width)<.5
        animations.forEach(a=>a.play())
        return {duration,valid:folded&&restored&&landed,folded,restored,landed}
      }
      if(kind==='music'){
        const move=find('.scene')
        move.pause()
        move.currentTime=duration
        const a=root.querySelector('.logo').getBoundingClientRect(),b=icon.getBoundingClientRect()
        move.play()
        return {duration,valid:Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1&&Math.abs(a.width-b.width)<1}
      }
      return {duration,valid:!!find('.upper')&&!!find('.lower')}
    },kind)
    assert.ok(transition.valid,kind+' must reveal the incoming view '+JSON.stringify(transition))
    assert.ok(transition.duration<=(kind==='hub'?480:320))
    await host.waitFor({state:'detached',timeout:950})
    assert.equal(await page.locator('section').innerText(),'Início')
    if(kind==='hub'){
      assert.ok(await page.locator('[data-hub-logo]').evaluate(el=>[...el.children].every(c=>getComputedStyle(c).opacity==='1'&&!c.getAnimations().length)))
      await page.setViewportSize({width:390,height:844})
      await page.reload()
      await page.evaluate(()=>document.querySelector('#root').innerHTML='<header><span data-hub-logo><img width="40" height="40"><span data-hub-name>Hub Central</span></span></header>')
      await page.locator('symples-motion.exit').waitFor({timeout:1500})
      await page.keyboard.press('Escape')
      assert.equal(await host.count(),0)
      assert.ok(await page.locator('[data-hub-logo]').evaluate(el=>[...el.children].every(c=>getComputedStyle(c).opacity==='1'&&!c.getAnimations().length)))
    }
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
