// Small browser adapter. Never schedules a loop or holds playback/navigation.
export function install(curves){
  if(typeof document==='undefined'||typeof matchMedia!=='function')return
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const active=new Set(), owners=new WeakMap()
  const light=()=>navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2
  const enabled=()=>!document.hidden&&!reduced.matches&&!document.body?.classList.contains('eco600')&&!document.body?.classList.contains('economy40')&&document.documentElement.dataset.hubMotion!=='off'&&document.body?.dataset.motion!=='off'&&!!Element.prototype.animate
  function stop(){
    for(const a of active)a.cancel()
    active.clear()
  }
  reduced.addEventListener?.('change',stop)
  document.addEventListener('visibilitychange',stop)
  window.addEventListener('pagehide',stop)
  function run(el,name,frame,ms,delay=0,done){
    if(!enabled()||!el?.isConnected||!el.animate){done?.();return}
    const [duration,curve]=curves[name]
    const small=light()
    owners.get(el)?.cancel()
    const frames=curve.map(frame)
    let a
    try{
      a=el.animate(small?[frames[0],frames.at(-1)]:frames,{
        duration:small?Math.min(ms||duration,145):ms||duration,delay:small?0:delay,fill:'backwards',id:'symples-'+name,
      })
    }catch{done?.();return}
    owners.set(el,a)
    active.add(a)
    const release=()=>{
      active.delete(a)
      if(owners.get(el)===a)owners.delete(el)
      done?.()
    }
    a.finished.then(release,release)
    return a
  }
  function play(el,name='enter',delay=0){
    if(!el||!enabled())return
    switch(name){
      case 'pop':return run(el,'pop',v=>({scale:String(v)}))
      case 'slide':case 'prev':
        return run(el,'cross',v=>({translate:((name==='slide'?1:-1)*25*(1-v))+'px 0',opacity:.3+.7*v}),0,delay)
      case 'rise':return run(el,'rise',v=>({translate:'0 '+(18*(1-v))+'px',opacity:Math.min(1,v)}),0,delay)
      case 'menu':return run(el,'enter',v=>({scale:String(.964+.036*v),opacity:v}),155)
      case 'fade':return run(el,'enter',v=>({opacity:v}),0,delay)
      case 'echo':return run(el,'sweep',v=>({scale:String(.76+.36*v),opacity:Math.min(1,v*9,(1-v)*4)}),620)
      default:return run(el,'enter',v=>({translate:'0 '+(8*(1-v))+'px',opacity:.25+.75*v}),0,delay)
    }
  }
  function cascade(items){
    if(!enabled()||!items)return
    let i=0
    for(const el of items){
      if(i>=6)break
      play(el,'rise',i++*42)
    }
  }
  function box(el){
    if(!enabled()||!el?.isConnected||light())return
    const b=el.getBoundingClientRect()
    if(b.width&&b.height&&b.top<innerHeight&&b.bottom>0&&b.right>0&&b.left<innerWidth)return b
  }
  // Copy only decoded artwork, never duplicate video, controls or their IDs.
  function snapshot(el){
    const rect=box(el)
    if(!rect)return
    const img=el.matches('img')?el:el.querySelector('img.poster,img:not(.wordmark)')
    const style=getComputedStyle(el)
    const src=img?.naturalWidth&&img.currentSrc
    const background=style.backgroundImage
    if(!src&&background==='none')return
    return {rect,src,background,radius:style.borderRadius}
  }
  let flight
  function land(from,to,options={}){
    flight?.cancel()
    const b=from&&box(to)
    if(!b)return
    const a=from.rect
    const ghost=document.createElement(from.src?'img':'span')
    ghost.setAttribute('aria-hidden','true')
    ghost.dataset.symplesFlight=''
    if(from.src){ghost.src=from.src;ghost.alt=''}
    Object.assign(ghost.style,{
      position:'fixed',margin:'0',inset:'auto',left:'0',top:'0',pointerEvents:'none',
      maxWidth:'none',maxHeight:'none',width:a.width+'px',height:a.height+'px',
      objectFit:'cover',backgroundImage:from.src?'none':from.background,backgroundSize:'cover',
      transformOrigin:'0 0',borderRadius:from.radius,zIndex:'2147483500'
    })
    const parent=to.closest('dialog[open]')||document.body
    parent.append(ghost)
    const fit=Math.min(b.width/a.width,b.height/a.height)
    const x=b.left+(b.width-fit*a.width)/2,y=b.top+(b.height-fit*a.height)/2
    // Avoid stretching a portrait poster into a landscape backdrop.
    const dissolve=options.dissolve||Math.abs(b.width/b.height-a.width/a.height)>.3
    flight=run(ghost,'cross',v=>({
      transform:'translate('+(a.left+(x-a.left)*v)+'px,'+(a.top+(y-a.top)*v)+'px) scale('+(1+(fit-1)*v)+')',
      opacity:Math.min(1,(1-v)*(dissolve?2:10)),
    }),options.duration,0,()=>ghost.remove())
    return flight
  }
  function arrange(container,selector){
    if(!enabled()||!container||light())return ()=>{}
    const before=new Map()
    for(const el of container.querySelectorAll(selector)){
      const b=box(el)
      if(b)before.set(el,b)
      if(before.size>=32)break
    }
    return ()=>{
      for(const [el,a] of before){
        const b=box(el)
        if(!b||a.left===b.left&&a.top===b.top)continue
        run(el,'cross',v=>({translate:(a.left-b.left)*(1-v)+'px '+(a.top-b.top)*(1-v)+'px'}),270)
      }
    }
  }
  function signal(el,confirmed=false){
    if(!el||!enabled())return
    const bar=document.createElement('span')
    bar.setAttribute('aria-hidden','true')
    bar.style.cssText='position:absolute;inset:auto 0 0;height:2px;pointer-events:none;border-radius:2px;background:linear-gradient(90deg,transparent,currentColor,transparent);transform-origin:left'
    el.querySelector('[data-symples-signal]')?.remove()
    bar.dataset.symplesSignal=''
    el.append(bar)
    run(bar,'sweep',v=>({transform:confirmed?'scaleX('+v+')':'translateX('+(v*120-60)+'%) scaleX(.35)',opacity:Math.min(1,v*6,(1-v)*4)}),confirmed?460:850,0,()=>bar.remove())
  }
  function value(name,t){
    const values=curves[name][1],p=Math.min(1,Math.max(t,0))*(values.length-1)
    const n=Math.min(Math.floor(p),values.length-2)
    return values[n]+(values[n+1]-values[n])*(p-n)
  }
  globalThis.SymplesUI={enabled,light,play,cascade,snapshot,land,arrange,signal,run,value,stop,version:'motion-1'}
}
