// Remotion calls this with a deterministic sampler. The browser version
// receives only numbers and emits native CSS for the active brand.
export function scene(kind,tracks,still) {
  const play=kind==='play',music=kind==='music'
  const title = play ? 'Symples Play' : music ? 'Symples Music' : 'Hub Central'
  const colors = play ? ['#ff4c39','#ffae63','#ffdd9c'] : music ? ['#ec3c86','#ab68ff','#ff9969'] : ['#ff930b','#00b6cb','#fddf77']
  const frames=tracks[kind]
  const ms=tracks.ms[kind]
  const styles=[]
  function animate(target,name,format,delay=0) {
    if(still){
      styles.push(target+'{'+format(...still(frames,ms,delay))+'}')
      return
    }
    const keys=frames.map((row,i)=>Number((i*100/(frames.length-1)).toFixed(3))+'%{'+format(row,i/(frames.length-1))+'}').join('')
    styles.push(target+'{animation:'+name+' '+ms+'ms linear '+delay+'ms infinite both}@keyframes '+name+'{'+keys+'}')
  }

  function equalizer(){
    const ids=[0,1,2,3,4]
    // The reflected strip and moving highlight reuse the live silhouettes.
    const bars=ids.map(i=>{
      animate('.bar'+i,'beat'+i,p=>'y:'+p[2*i]+'px;height:'+p[2*i+1]+'px')
      return '<rect class="bar bar'+i+'" x="'+(17.5+i*20)+'" width="13" rx="6.5"/>'
    }).join('')
    animate('.wave','wave',p=>'transform:translateX('+(p[1]-40)+'px);opacity:'+(p[5]/132).toFixed(2))
    animate('.lightband','sweep',(_,i)=>'transform:translateX('+(i*235-100)+'px)')
    return '<svg class="equalizer" viewBox="0 0 128 128"><defs>'+
      '<linearGradient id="ink" x1="16" y1="20" x2="105" y2="110" gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="#ffda84"/><stop offset=".45" stop-color="#ff566a"/><stop offset="1" stop-color="#be64ff"/></linearGradient>'+
      '<linearGradient id="band" x1="0" y1="0" x2="1" y2=".18"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".48" stop-color="#fff1cb" stop-opacity=".72"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>'+
      '<linearGradient id="fade" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white" stop-opacity=".32"/></linearGradient>'+
      '<mask id="feet"><rect width="128" height="128" fill="url(#fade)"/></mask>'+
      '<g id="columns">'+bars+'</g><mask id="bars" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><use href="#columns" fill="white"/></mask></defs>'+
      '<g id="voice"><use href="#columns" fill="url(#ink)"/>'+
      '<g mask="url(#bars)"><rect class="lightband" width="66" height="132" fill="url(#band)"/></g></g>'+
      '<g style="filter:blur(2px)"><g transform="translate(0 143) scale(1 -.18)" mask="url(#feet)"><use href="#voice"/></g></g></svg>'
  }
  // The eight spokes turn by two positions per cycle. The radial wave reaches
  // each hub in sequence, with the colour field fixed in the light behind it.
  function network(){
    animate('.orbit','turn',p=>'transform:rotate('+p[0]+'deg)')
    const inward=p=>'transform:translateY('+p[1]+'px)'
    const contract=p=>'transform:scaleY('+(1-p[1]/23).toFixed(3)+')'
    const signal=p=>'transform:translateY('+p[3]+'px);opacity:'+p[2]
    if(!still){
      animate('.satellite','inward',inward)
      animate('.arm','contract',contract)
      animate('.signal','signal',signal)
    }
    animate('.core','core',p=>'opacity:'+(p[2]*.8).toFixed(2)+';transform:scale('+(1+p[2]*.43).toFixed(2)+')')
    const tips=['#ff8800','#53b56e','#008dbd','#007eb3','#00a99f','#ffb321','#ff4800','#ff3200']
    const patches=tips.map((color,i)=>{
      const theta=i*Math.PI/4
      return '<radialGradient id="tip'+i+'" cx="'+(48+38*Math.sin(theta))+'" cy="'+(48-38*Math.cos(theta))+'" r="31" gradientUnits="userSpaceOnUse">'+
        '<stop offset=".28" stop-color="'+color+'"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient>'
    }).join('')
    const spokes=tips.map((_,i)=>{
      return '<g transform="rotate('+45*i+' 48 48)" class="ray'+i+'">'+
        '<line class="arm" x1="48" x2="48" y1="33" y2="10" stroke="white" stroke-width="6.3"/>'+
        '<circle class="satellite" cx="48" cy="10" r="7.5"/></g>'
    }).join('')
    const signals=tips.map((_,i)=>{
      const delay=i*122
      if(still){
        const [p]=still(frames,ms,delay)
        styles.push('.ray'+i+' .satellite{'+inward(p)+'}.ray'+i+' .arm{'+contract(p)+'}.ray'+i+' .signal{'+signal(p)+'}')
      }else styles.push('.ray'+i+'>*{animation-delay:'+delay+'ms}')
      return '<g transform="rotate('+45*i+' 48 48)" class="ray'+i+'"><circle class="signal" cx="48" cy="32" r="2.6" fill="#ffffca"/></g>'
    }).join('')
    return '<svg viewBox="0 0 96 96"><defs><linearGradient id="ring" x1="26" y1="35" x2="68" y2="60" gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="#ff9a09"/><stop offset=".36" stop-color="#f5c526"/><stop offset=".69" stop-color="#81bc57"/><stop offset="1" stop-color="#11a99b"/></linearGradient>'+
      patches+'<mask id="shape" maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="96">'+
      '<circle cx="48" cy="48" r="15" stroke="white" stroke-width="5.5" fill="none"/>'+
      '<g fill="white" class="orbit">'+
      spokes+'</g></mask></defs><circle class="core" cx="48" cy="48" r="9" fill="none" stroke="#ffda82" stroke-width="1.1"/><g mask="url(#shape)"><rect width="96" height="96" fill="url(#ring)"/>'+
      tips.map((_,i)=>'<rect width="96" height="96" fill="url(#tip'+i+')"/>').join('')+'<g class="orbit">'+signals+'</g></g></svg>'
  }

  // The Play mark has two real faces. Pivot them at the right-hand fold, with
  // a separate inner edge and a moving specular band clipped to each face.
  function ribbons(){
    animate('.fold','turn',p=>'transform:translateX('+(p[0]*.11).toFixed(1)+'%) rotateY('+p[0]+'deg) rotateX('+(-p[0]*.36).toFixed(1)+'deg) scale('+(1+p[1]/100).toFixed(3)+')')
    animate('.sun','arch',p=>'transform:rotateZ('+p[2]+'deg) rotateY('+(1.6*p[2]).toFixed(1)+'deg)')
    animate('.ember','lift',p=>'transform:rotateZ('+p[3]+'deg) rotateY('+p[4]+'deg)')
    animate('.sun .glint','shine',p=>'transform:translateX('+p[5]+'px)')
    animate('.ember .glint','shine2',p=>'transform:translateX('+p[5]+'px)',145)
    const faces=[
      ['sun','M17 61V24C17 14 28 9 37 14L78 38Q87 43 82 53L66 51L54 40Z',
        'x1="15" y1="7" x2="76" y2="75"','#ffe4aa','#ffa563','#ff544d','#b13f28'],
      ['ember','M17 70L64 43Q77 36 82 44Q88 54 77 60L36 84Q20 92 17 76Z',
        'x1="79" y1="45" x2="14" y2="85"','#ffac67','#ff5b56','#d9336b','#8a1734']
    ]
    return '<div class="fold">'+faces.map(([id,d,axis,a,b,c,edge])=>
      '<svg class="'+id+'" viewBox="0 0 96 96"><defs><linearGradient id="'+id+'" '+axis+' gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="'+a+'"/><stop offset=".5" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>'+
      '<linearGradient id="light-'+id+'" x1="0" x2="68" y1="0" y2="24" gradientUnits="userSpaceOnUse">'+
      '<stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="#fffce0" stop-opacity=".55"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>'+
      '<path id="face-'+id+'" d="'+d+'"/><clipPath id="clip-'+id+'"><use href="#face-'+id+'"/></clipPath></defs>'+
      '<use href="#face-'+id+'" fill="'+edge+'" y="2.5"/><use href="#face-'+id+'" fill="'+c+'" y="1.3"/><use href="#face-'+id+'" fill="url(#'+id+')"/>'+
      '<g clip-path="url(#clip-'+id+')"><rect class="glint" width="96" height="96" fill="url(#light-'+id+')"/></g>'+
      '</svg>'
    ).join('')+'</div>'
  }

  const mark=play?ribbons():music?equalizer():network()
  return `<style>
  :host{all:initial;position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;overflow:hidden;isolation:isolate;color:#fff;cursor:pointer;font:500 16px "Segoe UI",system-ui,sans-serif;--warm:${colors[0]};--cool:${colors[1]}}
  .veil,.shutter{position:absolute;inset:0;background:#030305;pointer-events:none}
  .upper{clip-path:polygon(0 0,100% 0,100% 27%,0 76%)}
  .lower{clip-path:polygon(0 74%,100% 25%,100% 100%,0 100%)}
  .scene{position:relative;isolation:isolate;display:grid;justify-items:center;gap:clamp(24px,4.1vh,42px);pointer-events:none;--size:clamp(118px,min(34vw,25vh),186px)}
  .scene:before,.scene:after{content:"";position:absolute;top:calc(var(--size)*.5);left:50%;width:calc(var(--size)*4.8);height:calc(var(--size)*3.7);background:radial-gradient(ellipse,var(--warm),transparent 66%);opacity:.12;transform:translate(-58%,-50%);z-index:-1}
  .scene:after{background:radial-gradient(ellipse,var(--cool),transparent 65%);transform:translate(-39%,-51%)}
  .logo{position:relative;width:var(--size);height:var(--size);perspective:calc(var(--size)*3.1)}
  .logo svg,.fold{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .logo:after{content:"";position:absolute;top:106%;left:-19%;width:138%;height:7%;background:radial-gradient(ellipse at 39% center,var(--warm),transparent 51%),radial-gradient(ellipse at 65% center,var(--cool),transparent 48%);filter:blur(5px);opacity:.24}
  .music:after{opacity:.14}
  .music .wave{position:absolute;left:0;right:0;top:15%;bottom:15%;background:radial-gradient(ellipse,#ff847d47,transparent 65%);filter:blur(10px)}
  .orbit,.core{transform-origin:48px 48px}
  .arm{transform-origin:48px 33px}
  .fold{perspective:calc(var(--size)*3.6)}
  .fold svg{transform-origin:82% 50%;backface-visibility:hidden}
  ${styles.join('')}
  h1{font:750 clamp(28px,min(7.4vw,5.5vh),48px)/1.2 "Segoe UI",system-ui,sans-serif;margin:0;letter-spacing:-.04em;white-space:nowrap}
  h1 span{font-weight:${kind==='hub'?700:420};color:${play?'#ff9678':music?'#ff7998':'#f3f5fc'}}
  button{position:absolute;bottom:max(20px,env(safe-area-inset-bottom));right:22px;display:grid;place-items:center;border:1px solid #ffffff21;background:#ffffff08;color:#d6d4dd;width:44px;height:44px;border-radius:50%;cursor:pointer}
  button:hover,button:focus-visible{background:#fff2}
  button svg{width:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
  .choices{position:absolute;bottom:12%;display:flex;justify-content:center;gap:12px}
  .choices button{position:static;width:auto;padding:0 18px;border-radius:24px;color:white;font:500 15px system-ui}
  :host(.exit){pointer-events:none}
  :host(.exit) button{visibility:hidden}
  @media(max-height:420px){.scene{--size:26vh;gap:4vh}.choices{bottom:3%}h1{font-size:24px}}
  </style>${play?'<div class="shutter upper"></div><div class="shutter lower"></div>':'<div class="veil"></div>'}<div class="scene"><div aria-hidden="true" class="logo ${kind}">${music?'<div class="wave"></div>':''}${mark}</div>
    <h1>${title.split(' ')[0]} <span>${title.split(' ')[1]}</span></h1></div><div class="choices"></div><button type="button"></button>`
}
