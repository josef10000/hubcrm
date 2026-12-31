import { hubPose } from './hub.mjs'
import { scene } from './scene.mjs'
export function start(tracks) {
  const curtain = document.getElementById('motionFirst')
  const kind = curtain?.dataset.brand || (document.getElementById('root') ? 'hub' : '')
  // The transparent Symples ID round trip must never flash the other app's header.
  const returning = /^#id-return=(?:none|[a-f0-9]{64})$/.test(location.hash)
  if (kind !== 'hub' && /^#id-request=[a-f0-9]{64}$/.test(location.hash) && location.pathname==='/' && !location.search && window.top===window) {
    const release = new MutationObserver(()=>{
      if(!document.querySelector('main')||document.querySelector('main>[data-opening]'))return
      release.disconnect()
      curtain?.remove()
      document.getElementById('openingRetry')?.remove()
    })
    release.observe(document.body,{childList:true,subtree:true})
    return
  }
  curtain?.remove()
  document.getElementById('openingRetry')?.remove()
  if (!kind || window.top !== window || location.pathname !== '/' || (location.hash && !returning) || document.hidden || document.querySelector('dialog[open]') || document.querySelector('symples-motion')) return
  const play = kind === 'play', music = kind === 'music'
  const key = 'symples-motion-'+kind
  // Repeat visits still animate. Only the optional sound is limited to the first visit.
  let quiet=true, muted=true
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.getItem(key+'-off') === '1') return
    quiet = returning || performance.getEntriesByType('navigation')[0]?.type === 'reload'
    quiet ||= !!sessionStorage.getItem(key)
    sessionStorage.setItem(key,'1')
    muted = localStorage.getItem(key+'-sound') !== 'on'
  } catch { /* Animations work even when storage is restricted. */ }
  const host = document.createElement('symples-motion')
  const root = host.attachShadow({mode:'open'})
  root.innerHTML=scene(kind,tracks)
  let ctx,closed=false,frame,retry,exit
  const landing=[]
  const started=performance.now()
  const surface=()=>document.querySelector(kind==='hub'?'#root':'main')
  const pending=()=>!surface()?.childElementCount || !!surface().querySelector('[data-opening]')
  const observer=new MutationObserver(check)
  function check(){
    if(closed||frame||exit)return
    if(document.querySelector('dialog[open]'))return stop()
    if(pending())return
    // Confirm the new view survived layout and a paint, including lazy route fallbacks.
    frame=requestAnimationFrame(()=>{
      frame=requestAnimationFrame(()=>{
        frame=0
        if(closed||pending())return
        observer.disconnect()
        try{reveal()}catch{stop()}
      })
    })
  }
  function reveal(){
    // The application controls the start of this transition, even mid-beat.
    const quick=performance.now()-started<320
    const hub=kind==='hub'
    const duration=hub?(quick?tracks.ms.quick:tracks.ms.finish):(quick?165:320)
    const one=s=>root.querySelector(s)
    const logo=one('.logo')
    const box=logo.getBoundingClientRect()
    const cx=box.left+box.width/2,cy=box.top+box.height/2
    const out=(el,keys,curve='cubic-bezier(.32,0,.18,1)')=>
      el.animate(keys,{duration,easing:curve,fill:'both'})
    host.classList.add('exit')
    exit=setTimeout(stop,duration+120)
    const end=out(host,[{opacity:1},{opacity:1,offset:hub ? .93 : .78},{opacity:0}],'linear')
    end.onfinish=stop
    if(hub){
      const mark=[...document.querySelectorAll('#root header [data-hub-logo] img')].find(img=>{
        const b=img.getBoundingClientRect()
        return b.width&&b.height&&b.top>=0&&b.left>=0&&b.bottom<=innerHeight&&b.right<=innerWidth&&
          getComputedStyle(img).visibility==='visible'&&(!img.checkVisibility||img.checkVisibility({opacityProperty:true}))
      })
      const target=mark?.getBoundingClientRect()
      const stage=one('.scene'),bounds=stage.getBoundingClientRect()
      stage.style.transformOrigin=(cx-bounds.left)+'px '+(cy-bounds.top)+'px'
      const matrix=new DOMMatrixReadOnly(getComputedStyle(one('.orbit')).transform)
      const angle=Math.atan2(matrix.b,matrix.a)*180/Math.PI
      const poses=tracks.finish.map(row=>hubPose(row,angle,box,target))
      for(const selector in poses[0]){
        const keys=poses.map(p=>p[selector])
        if(selector==='[data-hub-name]'){
          const name=mark?.parentElement.querySelector(selector)
          if(name)landing.push(out(name,keys,'linear'))
        }else root.querySelectorAll(selector).forEach(el=>out(el,keys,'linear'))
      }
      if(mark)landing.push(out(mark,[{opacity:0},{opacity:0,offset:.9},{opacity:1,offset:.95},{opacity:1}],'linear'))
      return
    }
    out(one('h1'),[{opacity:1},{opacity:0,offset:.36},{opacity:0}])
    if(play){
      // The two sides slide away along the same diagonal as the ribbon.
      out(one('.upper'),[{transform:'none'},{transform:'translateY(-78%)'}])
      out(one('.lower'),[{transform:'none'},{transform:'translateY(78%)'}])
      out(one('.scene'),[{transform:'none',opacity:1},{transform:'scale(1.65)',opacity:0}])
      return
    }
    const veil=one('.veil')
    if(music){
      out(veil,[{opacity:1},{opacity:0}])
      const img=document.querySelector('header .brand img')
      const dest=img?.getBoundingClientRect()
      if(dest?.width&&dest.height&&dest.bottom>0&&dest.top<innerHeight&&dest.right>0&&dest.left<innerWidth&&getComputedStyle(img).visibility==='visible'){
        const dx=dest.left+dest.width/2-cx,dy=dest.top+dest.height/2-cy
        const scale=Math.min(dest.width,dest.height)/box.width
        // Transform the whole scene around the mark so its light follows it.
        const stage=one('.scene'),bounds=stage.getBoundingClientRect()
        stage.style.transformOrigin=(cx-bounds.left)+'px '+(cy-bounds.top)+'px'
        out(stage,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'}],'cubic-bezier(.36,.05,.19,1)')
        return
      }
    }
    out(one('.scene'),[{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.22)'}])
  }
  function offer(label,action){
    const choice=document.createElement('button')
    choice.textContent=label
    choice.onclick=e=>{e.stopPropagation();action()}
    root.querySelector('.choices').append(choice)
  }
  function offline(){
    offer('Ouvir offline',()=>{stop();surface().querySelector('[data-opening] button')?.click()})
  }
  const button=root.querySelector('button')
  function icon(){
    button.title=muted?'Ativar som da abertura':'Silenciar abertura'
    button.setAttribute('aria-label',button.title)
    button.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z M16 9'+(muted?'l6 6m0-6-6 6':'q3 3 0 6m3-9q6 6 0 12')+'"/></svg>'
  }
  function silence(){
    const c=ctx
    ctx=null
    if(c)c.close().catch(()=>{})
  }
  function sound(){
    if(muted||closed||quiet||!window.AudioContext)return
    try{
      const c=ctx=new AudioContext()
      if(c.state!=='running'){silence();return}
      const now=c.currentTime
      for(const [start,end,at,peak] of [[play?122:175,play?44:76,0,.096],[music?410:610,music?930:1240,.32,.012],[1800,kind==='hub'?880:1320,.63,.01]]){
        const osc=c.createOscillator(),amp=c.createGain(),t=now+at
        osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+.46)
        amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(peak,t+.045);amp.gain.exponentialRampToValueAtTime(.00001,t+1.19)
        osc.connect(amp).connect(c.destination);osc.start(t);osc.stop(t+1.2)
      }
    }catch{silence()}
  }
  function stop(){
    if(closed)return
    closed=true;silence();host.remove()
    landing.forEach(a=>a.cancel())
    observer.disconnect()
    cancelAnimationFrame(frame)
    clearTimeout(retry)
    clearTimeout(exit)
    window.removeEventListener('symples-offline-available',offline)
    window.removeEventListener('keydown',keyDown,true)
    document.removeEventListener('visibilitychange',stop)
    document.removeEventListener('play',stop,true)
    window.removeEventListener('pagehide',stop)
  }
  function keyDown(e){
    if(e.target===host&&['Enter',' '].includes(e.key))return
    if(!['Tab','Shift','Control','Alt','Meta'].includes(e.key))stop()
  }
  icon()
  button.onclick=e=>{e.stopPropagation();quiet=false;muted=!muted;icon();try{localStorage.setItem(key+'-sound',muted?'off':'on')}catch{};muted?silence():sound()}
  host.addEventListener('pointerdown',e=>e.stopPropagation())
  host.onclick=e=>{e.stopPropagation();stop()}
  window.addEventListener('keydown',keyDown,true)
  document.addEventListener('visibilitychange',stop)
  document.addEventListener('play',stop,true)
  window.addEventListener('pagehide',stop)
  document.body.append(host)
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-opening','open']})
  window.addEventListener('symples-offline-available',offline,{once:true})
  retry=setTimeout(()=>offer('Tentar novamente',()=>location.reload()),15000)
  check()
  sound()
}
