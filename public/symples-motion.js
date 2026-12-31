// The same self-contained opening is included in the Play and Music shells.
;(() => {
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
  const title = play ? 'Symples Play' : music ? 'Symples Music' : 'Hub Central'
  const colors = play ? ['#ff4c39','#ffae63','#ffdd9c'] : music ? ['#ec3c86','#ab68ff','#ff9969'] : ['#ff930b','#00b6cb','#fddf77']
  const host = document.createElement('symples-motion')
  const root = host.attachShadow({mode:'open'})
  // Use the CSS timeline: SVG <animate> starts only after window.load in
  // Chromium. Keep each capsule's width and end radius constant as it moves.
  function equalizer(){
    const notes = [
      [[58,80],[39,93],[22,106],[32,85],[48,66]],
      [[35,91],[22,106],[43,82],[53,72],[37,80]],
      [[53,76],[36,85],[13,114],[27,101],[50,71]],
      [[48,89],[51,74],[42,91],[18,106],[28,92]],
      [[32,91],[27,106],[49,76],[39,81],[53,71]],
      [[51,76],[45,85],[24,106],[15,110],[42,87]],
      [[36,84],[22,109],[17,113],[37,92],[50,73]],
      [[53,79],[48,86],[36,91],[52,70],[36,79]],
      [[58,80],[39,93],[22,106],[32,85],[48,66]]
    ]
    const columns=notes[0].map(([top,bottom],i)=>{
      const frames=notes.map((frame,j)=>{
        const [a,b]=frame[i]
        return (j*100/(notes.length-1))+'%{y:'+(a-6.5)+'px;height:'+(b-a+13)+'px}'
      })
      return '<style>@keyframes beat'+i+'{'+frames.join('')+'}</style>'+
        '<rect class="bar" x="'+(17.5+i*20)+'" y="'+(top-6.5)+'" width="13" height="'+(bottom-top+13)+'" rx="6.5" style="animation-name:beat'+i+'"/>'
    })
    return '<svg viewBox="0 0 128 128"><defs><linearGradient id="ink" x1="16" y1="20" x2="105" y2="110" gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="#ffdb85"/><stop offset=".45" stop-color="#ff646a"/><stop offset="1" stop-color="#bf6dff"/></linearGradient></defs>'+
      '<g fill="url(#ink)">'+columns.join('')+'</g></svg>'
  }

  // The eight spokes turn by two positions per cycle. The radial wave reaches
  // each hub in sequence, with the colour field fixed in the light behind it.
  function network(){
    const tips=['#ff8800','#53b56e','#008dbd','#007eb3','#00a99f','#ffb321','#ff4800','#ff3200']
    const patches=tips.map((color,i)=>{
      const theta=i*Math.PI/4
      return '<radialGradient id="tip'+i+'" cx="'+(48+38*Math.sin(theta))+'" cy="'+(48-38*Math.cos(theta))+'" r="31" gradientUnits="userSpaceOnUse">'+
        '<stop offset=".28" stop-color="'+color+'"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>'
    }).join('')
    const spokes=tips.map((_,i)=>{
      return '<g transform="rotate('+45*i+' 48 48)" style="--delay:'+(i*95)+'ms">'+
        '<line class="arm" x1="48" x2="48" y1="33" y2="10" stroke="white" stroke-width="6.3"/>'+
        '<circle class="satellite" cx="48" cy="10" r="7.5"/></g>'
    }).join('')
    return '<svg viewBox="0 0 96 96"><defs><linearGradient id="ring" x1="26" y1="35" x2="68" y2="60" gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="#ff9a09"/><stop offset=".36" stop-color="#f5c526"/><stop offset=".69" stop-color="#81bc57"/><stop offset="1" stop-color="#11a99b"/></linearGradient>'+
      patches+'<mask id="shape" maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="96">'+
      '<circle cx="48" cy="48" r="15" stroke="white" stroke-width="5.5" fill="none"/>'+
      '<g fill="white" class="orbit">'+
      spokes+'</g></mask></defs><g mask="url(#shape)"><rect width="96" height="96" fill="url(#ring)"/>'+
      tips.map((_,i)=>'<rect width="96" height="96" fill="url(#tip'+i+')"/>').join('')+'</g></svg>'
  }

  // The Play mark has two real faces. Pivot them at the right-hand fold, with
  // a separate inner edge and a moving specular band clipped to each face.
  function ribbons(){
    const faces=[
      ['sun','M17 61V24C17 14 28 9 37 14L78 38Q87 43 82 53L66 51L54 40Z',
        'x1="15" y1="7" x2="76" y2="75"','#ffe4aa','#ffa563','#ff544d','#b13f28'],
      ['ember','M17 70L64 43Q77 36 82 44Q88 54 77 60L36 84Q20 92 17 76Z',
        'x1="79" y1="45" x2="14" y2="85"','#ffac67','#ff5b56','#d9336b','#8a1734']
    ]
    return '<div class="fold">'+faces.map(([id,d,axis,a,b,c,edge],i)=>
      '<svg class="'+id+'" viewBox="0 0 96 96"><defs><linearGradient id="'+id+'" '+axis+' gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="'+a+'"/><stop offset=".5" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>'+
      '<linearGradient id="light-'+id+'" x1="0" x2="68" y1="0" y2="24" gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="#fffce0" stop-opacity=".55"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>'+
      '<path id="face-'+id+'" d="'+d+'"/><clipPath id="clip-'+id+'"><use href="#face-'+id+'"/></clipPath></defs>'+
      '<use href="#face-'+id+'" fill="'+edge+'" y="1.7"/><use href="#face-'+id+'" fill="url(#'+id+')"/>'+
      '<g clip-path="url(#clip-'+id+')"><rect class="glint" style="animation-delay:'+i*160+'ms" width="96" height="96" fill="url(#light-'+id+')"/></g>'+
      '</svg>'
    ).join('')+'</div>'
  }

  root.innerHTML=`<style>
  :host{all:initial;position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;overflow:hidden;isolation:isolate;background:#030305;color:#fff;cursor:pointer;font:500 16px "Segoe UI",system-ui,sans-serif;--warm:${colors[0]};--cool:${colors[1]}}
  .scene{position:relative;display:grid;justify-items:center;gap:clamp(24px,4.1vh,42px);pointer-events:none;--size:clamp(118px,min(34vw,25vh),186px)}
  .scene:before,.scene:after{content:"";position:absolute;top:calc(var(--size)*.5);left:50%;width:calc(var(--size)*4.8);height:calc(var(--size)*3.7);background:radial-gradient(ellipse,var(--warm),transparent 66%);animation:halo 3.6s ease-in-out infinite alternate;z-index:-1}
  .scene:after{background:radial-gradient(ellipse,var(--cool),transparent 65%);animation-direction:alternate-reverse;animation-delay:-1s}
  .logo{position:relative;width:var(--size);height:var(--size);perspective:calc(var(--size)*3.1)}
  .logo svg,.fold{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .logo:after{content:"";position:absolute;top:106%;left:-19%;width:138%;height:7%;background:radial-gradient(ellipse at 39% center,var(--warm),transparent 51%),radial-gradient(ellipse at 65% center,var(--cool),transparent 48%);filter:blur(5px);opacity:.27;animation:floor 2.2s ease-in-out infinite}
  .music:after{animation-duration:1.04s}
  .play:after{animation-duration:2.35s}
  .bar{animation:2.08s cubic-bezier(.33,0,.22,1) infinite}
  .orbit{transform-origin:48px 48px;animation:orbit 2.2s infinite}
  .satellite,.arm{animation:inward 2.2s var(--delay) cubic-bezier(.37,0,.26,1) infinite}
  .arm{transform-origin:48px 33px;animation-name:contract}
  @keyframes orbit{0%{transform:rotate(0);animation-timing-function:cubic-bezier(.35,0,.25,.9)}46%{transform:rotate(66deg);animation-timing-function:cubic-bezier(.24,.42,.4,1)}100%{transform:rotate(90deg)}}
  @keyframes inward{0%,40%,100%{transform:translateY(0)}13%{transform:translateY(11px)}27.5%{transform:translateY(-2px)}}
  @keyframes contract{0%,40%,100%{transform:scaleY(1)}13%{transform:scaleY(.522)}27.5%{transform:scaleY(1.087)}}
  .glint{animation:glint 2.35s linear infinite both}
  @keyframes glint{0%{transform:translateX(-96px)}56%,100%{transform:translateX(100px)}}
  .fold{perspective:calc(var(--size)*3.8);animation:turn 2.35s cubic-bezier(.42,0,.22,1) infinite}
  .fold svg{transform-origin:82% 50%;backface-visibility:hidden}
  .sun{animation:arch 2.35s cubic-bezier(.42,0,.24,1) infinite}
  .ember{animation:lift 2.35s cubic-bezier(.42,0,.22,1) infinite}
  h1{font:750 clamp(28px,min(7.4vw,5.5vh),48px)/1.2 "Segoe UI",system-ui,sans-serif;margin:0;letter-spacing:-.04em;white-space:nowrap}
  h1 span{font-weight:${kind==='hub'?700:420};color:${play?'#ff9678':music?'#ff7998':'#f3f5fc'}}
  button{position:absolute;bottom:max(20px,env(safe-area-inset-bottom));right:22px;display:grid;place-items:center;border:1px solid #ffffff21;background:#ffffff08;color:#d6d4dd;width:44px;height:44px;border-radius:50%;cursor:pointer}
  button:hover,button:focus-visible{background:#fff2}
  button svg{width:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
  .choices{position:absolute;bottom:12%;display:flex;justify-content:center;gap:12px}
  .choices button{position:static;width:auto;padding:0 18px;border-radius:24px;color:white;font:500 15px system-ui}
  :host(.exit){pointer-events:none;animation:reveal var(--out) ease-out both}
  :host(.exit) .scene{animation:push var(--out) ease-in both}
  :host(.exit) button{visibility:hidden}
  @keyframes turn{
    0%,87%,100%{transform:rotateY(0) rotateX(0)}
    21%{transform:translateX(-3%) rotateY(-34deg) rotateX(12deg)}
    52%{transform:translateX(4%) rotateY(32deg) rotateX(-11deg)}
    74%{transform:rotateY(-4deg) rotateX(2deg)}
  }
  @keyframes arch{0%,80%,100%{transform:none}24%{transform:rotateZ(4deg) rotateY(6deg)}54%{transform:rotateZ(-3deg) rotateY(-8deg)}}
  @keyframes lift{0%,80%,100%{transform:translateZ(1px)}26%{transform:translateZ(1px) rotateZ(-5deg) rotateY(26deg)}54%{transform:translateZ(1px) rotateZ(1deg) rotateY(-11deg)}}
  @keyframes floor{0%,100%{opacity:.23;transform:scaleX(1)}35%{opacity:.36;transform:scaleX(.7)}63%{opacity:.19;transform:scaleX(1.1)}}
  @keyframes halo{from{opacity:.065;transform:translate(-60%,-52%) scale(.8)}to{opacity:.135;transform:translate(-42%,-48%) scale(1)}}
  @keyframes push{to{transform:scale(1.075)}}
  @keyframes reveal{from{opacity:1}to{opacity:0}}
  @media(max-height:420px){.scene{--size:26vh;gap:4vh}.choices{bottom:3%}h1{font-size:24px}}
  </style><div class="scene"><div aria-hidden="true" class="logo ${kind}">${play?ribbons():music?equalizer():network()}</div>
    <h1>${title.split(' ')[0]} <span>${title.split(' ')[1]}</span></h1></div><div class="choices"></div><button type="button"></button>`
  let ctx,closed=false,frame,retry,exit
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
        const elapsed=performance.now()-started
        const duration=elapsed<320?120:230
        host.style.setProperty('--out',duration+'ms')
        host.classList.add('exit')
        observer.disconnect()
        exit=setTimeout(stop,duration)
      })
    })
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
})()
