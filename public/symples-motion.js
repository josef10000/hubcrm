// The same self-contained opening is included in the Play and Music shells.
;(() => {
  document.getElementById('motionFirst')?.remove()
  const kind = document.querySelector('.splash900') ? 'music' : document.querySelector('main .boot') ? 'play' : document.getElementById('root') ? 'hub' : ''
  if (!kind || window.top !== window || location.pathname !== '/' || location.hash || document.hidden || document.querySelector('dialog[open]') || document.querySelector('symples-motion')) return
  const play = kind === 'play', music = kind === 'music'
  const key = 'symples-motion-'+kind
  let short, muted
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.getItem(key+'-off') === '1') return
    short = performance.getEntriesByType('navigation')[0]?.type === 'reload'
    if (!short && sessionStorage.getItem(key)) return
    sessionStorage.setItem(key,'1')
    muted = localStorage.getItem(key+'-sound') !== 'on'
  } catch { return }
  const title = play ? 'Symples Play' : music ? 'Symples Music' : 'Hub Central'
  const colors = play ? ['#ff4c39','#ffae63','#ffdd9c'] : music ? ['#ec3c86','#ab68ff','#ff9969'] : ['#ff930b','#00b6cb','#fddf77']
  const host = document.createElement('symples-motion')
  const root = host.attachShadow({mode:'open'})
  const count = innerWidth<620 ? 18 : 38
  const motes = Array.from({length:count},(_,i)=>{
    const angle=i*2.39996, radius=65+(i*57)%230
    return '<i style="--x:'+Math.round(Math.cos(angle)*radius)+'px;--y:'+Math.round(Math.sin(angle)*radius*.58)+'px;--c:'+colors[i%3]+';animation-delay:'+((i*61)%530)+'ms"></i>'
  }).join('')
  root.innerHTML=`<style>
  :host{all:initial;position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;background:#030305;color:white;overflow:hidden;isolation:isolate;cursor:pointer;font-family:Inter,"Segoe UI",system-ui,sans-serif;--a:${colors[0]};--b:${colors[1]};--gold:${colors[2]};animation:away ${short?600:2480}ms both}
  .scene{position:relative;width:100%;height:0;display:grid;place-items:center;transform:translateY(-24px);pointer-events:none}
  .scene>*{position:absolute}
  .mist{width:min(1140px,140vw);height:min(660px,95vh);background:radial-gradient(ellipse at 43% 50%,var(--a),transparent 47%),radial-gradient(ellipse at 62% 52%,var(--b),transparent 50%);opacity:.14;animation:breathe 2.45s both}
  .ray{height:1px;width:min(950px,98vw);background:linear-gradient(90deg,transparent,var(--a),white,var(--b),transparent);animation:ray 1.55s both;box-shadow:0 0 14px var(--a)}
  .ray:after{content:'';position:absolute;inset:-24px 0;background:radial-gradient(ellipse,var(--gold),transparent 68%);filter:blur(9px);opacity:.45}
  .pool{top:calc(var(--size)*.5);width:calc(var(--size)*2.5);height:18px;background:radial-gradient(ellipse,var(--a),transparent 67%);filter:blur(7px);animation:pool 2.2s both}
  .logo{width:var(--size);height:var(--size);filter:drop-shadow(0 0 18px ${colors[0]}44);animation:arrive 1.55s cubic-bezier(.16,.76,.2,1) both}
  .logo svg{width:100%;height:100%;overflow:visible}
  .logo path,.logo circle{transform-origin:center;transform-box:fill-box}
  .play path:first-of-type{animation:fold 830ms 140ms both}
  .play path:last-of-type{animation:ribbon 720ms 370ms both}
  .music path{animation:wave 1.4s var(--delay) both}
  .hub path,.hub circle{animation:node .78s var(--delay) both}
  .glint{position:absolute;inset:0;mix-blend-mode:screen;background:linear-gradient(115deg,transparent 35%,#fff9 49%,transparent 62%);background-size:320% 100%;animation:sweep .93s .91s both;mask:var(--mark) center/contain no-repeat}
  i{height:2px;width:2px;border-radius:50%;background:var(--c);box-shadow:0 0 7px var(--c);animation:drift 1.55s both}
  h1{margin:0;top:calc(var(--size)*.5 + 17px);font-size:clamp(26px,4vw,42px);font-weight:720;letter-spacing:-.055em;white-space:nowrap;animation:word .72s .91s both}
  h1 span{color:${play?'#ff9678':music?'#ff7998':'#f3f5fc'};font-weight:${kind==='hub'?680:440}}
  button{position:absolute;bottom:max(20px,env(safe-area-inset-bottom));right:22px;display:grid;place-items:center;border:1px solid #ffffff21;background:#ffffff08;color:#d6d4dd;width:42px;height:42px;border-radius:50%;cursor:pointer}
  button:hover,button:focus-visible{background:#fff2}
  button svg{width:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
  .scene{--size:clamp(92px,min(20vw,22vh),144px)}
  @keyframes away{0%,82%{opacity:1}100%{opacity:0;visibility:hidden;pointer-events:none}}
  @keyframes ray{0%{opacity:0;transform:scaleX(.01)}22%{opacity:1}65%{opacity:.42}100%{opacity:0;transform:scaleX(1)}}
  @keyframes breathe{0%{opacity:0;transform:scale(.36)}48%{opacity:.19}100%{opacity:.075;transform:scale(1.15)}}
  @keyframes pool{0%,30%{opacity:0;transform:scaleX(.2)}65%{opacity:.32}100%{opacity:.12}}
  @keyframes arrive{0%{opacity:0;transform:perspective(460px) rotateY(-46deg) scale(.46)}35%{opacity:1}75%{transform:scale(1.035)}100%{transform:scale(1)}}
  @keyframes fold{from{opacity:0;transform:translate(-9px,-12px) rotate(-17deg)}to{opacity:1;transform:none}}
  @keyframes ribbon{from{opacity:0;transform:translate(-29px,18px)}to{opacity:1;transform:none}}
  @keyframes wave{0%{transform:scaleY(.01)}25%{transform:scaleY(1.2)}47%{transform:scaleY(.26)}68%{transform:scaleY(1.08)}85%{transform:scaleY(.74)}100%{transform:scaleY(1)}}
  @keyframes node{0%{opacity:0;transform:scale(.05)}72%{transform:scale(1.18)}100%{transform:scale(1)}}
  @keyframes sweep{0%{background-position:100% 0;opacity:0}40%,60%{opacity:1}100%{background-position:0 0;opacity:0}}
  @keyframes drift{0%{opacity:0;transform:translate(var(--x),var(--y))}35%{opacity:.84}100%{opacity:0;transform:translate(0,0)}}
  @keyframes word{from{opacity:0;transform:translateY(9px);letter-spacing:.06em}to{opacity:1;transform:none}}
  ${short?'.scene *{animation:none!important}.ray,i,.glint,.pool,button{display:none}':''}
  </style><div class="scene"><div class="mist"></div><div class="ray"></div>${motes}<div class="pool"></div><div class="logo ${kind}"></div><h1>${title.split(' ')[0]} <span>${title.split(' ')[1]}</span></h1></div><button type="button"></button>`
  const logo=root.querySelector('.logo')
  const svg=play?"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 96 96\" fill=\"none\"><defs><linearGradient id=\"sun\" x1=\"15\" y1=\"7\" x2=\"76\" y2=\"75\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FFE4AA\"/><stop offset=\".5\" stop-color=\"#FFA563\"/><stop offset=\"1\" stop-color=\"#FF544D\"/></linearGradient><linearGradient id=\"ember\" x1=\"79\" y1=\"45\" x2=\"14\" y2=\"85\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FFAC67\"/><stop offset=\".52\" stop-color=\"#FF5B56\"/><stop offset=\"1\" stop-color=\"#D9336B\"/></linearGradient></defs><path d=\"M17 61V24C17 14 28 9 37 14L78 38Q87 43 82 53L65 63L35 45V31L53 42L62 47L34 63L17 73Z\" fill=\"url(#sun)\"/><path d=\"M17 61L54 40L67 48L34 67V77L17 75Z\" fill=\"#080607\"/><path d=\"M17 70L64 43Q77 36 82 44Q88 54 77 60L36 84Q20 92 17 76Z\" fill=\"url(#ember)\"/></svg>":music?"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 128 128\"><defs><linearGradient id=\"g\" x1=\"16\" y1=\"20\" x2=\"105\" y2=\"110\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#ffdb85\"/><stop offset=\".45\" stop-color=\"#ff646a\"/><stop offset=\"1\" stop-color=\"#bf6dff\"/></linearGradient></defs><g fill=\"none\" stroke=\"url(#g)\" stroke-linecap=\"round\" stroke-width=\"13\"><path d=\"M24 58v22\"/><path d=\"M44 39v54\"/><path d=\"M64 22v84\"/><path d=\"M84 32v53\"/><path d=\"M104 48v18\"/></g></svg>":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 96 96\"><defs><linearGradient id=\"ring\" x1=\"26\" y1=\"35\" x2=\"68\" y2=\"60\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#ff9a09\"/><stop offset=\".36\" stop-color=\"#f5c526\"/><stop offset=\".69\" stop-color=\"#81bc57\"/><stop offset=\"1\" stop-color=\"#11a99b\"/></linearGradient><mask id=\"shape\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"96\" height=\"96\"><circle cx=\"48\" cy=\"48\" r=\"15\" fill=\"none\" stroke=\"white\" stroke-width=\"5.5\"/><g stroke=\"white\" stroke-width=\"6.3\"><path d=\"M48.00 33.00 L48.00 10.00\"/><path d=\"M58.61 37.39 L74.87 21.13\"/><path d=\"M63.00 48.00 L86.00 48.00\"/><path d=\"M58.61 58.61 L74.87 74.87\"/><path d=\"M48.00 63.00 L48.00 86.00\"/><path d=\"M37.39 58.61 L21.13 74.87\"/><path d=\"M33.00 48.00 L10.00 48.00\"/><path d=\"M37.39 37.39 L21.13 21.13\"/></g><g fill=\"white\"><circle cx=\"48.00\" cy=\"10.00\" r=\"7.5\"/><circle cx=\"74.87\" cy=\"21.13\" r=\"7.5\"/><circle cx=\"86.00\" cy=\"48.00\" r=\"7.5\"/><circle cx=\"74.87\" cy=\"74.87\" r=\"7.5\"/><circle cx=\"48.00\" cy=\"86.00\" r=\"7.5\"/><circle cx=\"21.13\" cy=\"74.87\" r=\"7.5\"/><circle cx=\"10.00\" cy=\"48.00\" r=\"7.5\"/><circle cx=\"21.13\" cy=\"21.13\" r=\"7.5\"/></g></mask><radialGradient id=\"tip-0\" cx=\"48.00\" cy=\"10.00\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#ff8800\"/><stop offset=\"1\" stop-color=\"#ff8800\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"tip-1\" cx=\"74.87\" cy=\"21.13\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#53b56e\"/><stop offset=\"1\" stop-color=\"#53b56e\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"tip-2\" cx=\"86.00\" cy=\"48.00\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#008dbd\"/><stop offset=\"1\" stop-color=\"#008dbd\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"tip-3\" cx=\"74.87\" cy=\"74.87\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#007eb3\"/><stop offset=\"1\" stop-color=\"#007eb3\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"tip-4\" cx=\"48.00\" cy=\"86.00\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#00a99f\"/><stop offset=\"1\" stop-color=\"#00a99f\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"tip-5\" cx=\"21.13\" cy=\"74.87\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#ffb321\"/><stop offset=\"1\" stop-color=\"#ffb321\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"tip-6\" cx=\"10.00\" cy=\"48.00\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#ff4800\"/><stop offset=\"1\" stop-color=\"#ff4800\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"tip-7\" cx=\"21.13\" cy=\"21.13\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\".28\" stop-color=\"#ff3200\"/><stop offset=\"1\" stop-color=\"#ff3200\" stop-opacity=\"0\"/></radialGradient></defs><g mask=\"url(#shape)\"><rect width=\"96\" height=\"96\" fill=\"url(#ring)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-0)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-1)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-2)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-3)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-4)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-5)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-6)\"/><rect width=\"96\" height=\"96\" fill=\"url(#tip-7)\"/></g></svg>"
  logo.innerHTML=svg
  logo.querySelectorAll('path,circle').forEach((node,i)=>node.style.setProperty('--delay',(music?Math.abs(i-2)*85:((i%8)*75))+'ms'))
  const glint=document.createElement('div')
  glint.className='glint'
  glint.style.setProperty('--mark','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")')
  logo.append(glint)
  let ctx,closed=false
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
    if(muted||closed||short||!window.AudioContext)return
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
  button.onclick=e=>{e.stopPropagation();muted=!muted;icon();try{localStorage.setItem(key+'-sound',muted?'off':'on')}catch{};muted?silence():sound()}
  host.addEventListener('pointerdown',e=>e.stopPropagation())
  host.onclick=e=>{e.stopPropagation();stop()}
  window.addEventListener('keydown',keyDown,true)
  document.addEventListener('visibilitychange',stop)
  document.addEventListener('play',stop,true)
  window.addEventListener('pagehide',stop)
  document.body.append(host)
  setTimeout(stop,short?605:2490)
  sound()
})()
