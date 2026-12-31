'use strict'
// Millimetre-scale deck, top view from the listener's side.
function turntable4000(d,T){
 let mount=d.querySelector('.plinth60')
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.className='turntable4000';canvas.setAttribute('aria-hidden','true')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,12,1700)
 camera.position.set(12,688,289);camera.lookAt(0,12,0)
 const resources=new Set(),keep=o=>(resources.add(o),o)
 const material=(color,metalness=.6,roughness=.29)=>keep(new T.MeshStandardMaterial({color,metalness,roughness}))
 const mesh=(parent,geo,mat,x,y,z)=>{
  const obj=new T.Mesh(keep(geo),mat)
  parent.add(obj);obj.position.set(x,y,z);return obj
 }
 const cylinder=(p,m,r,h,x,y,z,n=96)=>mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
 const box=(p,m,w,h,b,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,b),m,x,y,z)
 function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const map=keep(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 const env=texture(1024,512,(c,w,h)=>{
  c.fillStyle='#292732';c.fillRect(0,0,w,h)
  for(const [x,y,a,b,color] of [[35,120,200,80,'#fff6e0'],[340,40,22,340,'#ffffff'],[520,180,260,40,'#aecfff'],[826,50,110,310,'#ffdaa1']]){
   c.fillStyle=color;c.fillRect(x,y,a,b)
  }
 })
 env.mapping=T.EquirectangularReflectionMapping;scene.environment=env
 scene.add(new T.HemisphereLight(0xfff5e9,0x504464,1.35))
 const key=new T.DirectionalLight(0xffe1be,2.1);key.position.set(-4,7,4);scene.add(key)
 const rim=new T.DirectionalLight(0xb4d6ff,2);rim.position.set(4,4,-5);scene.add(rim)
 const chrome=material(0xdedddd,.88,.17),brass=material(0xeeb473,.8,.25),black=material(0x15151a,.38,.38)
 const deck=material(0xffffff,.35,.38)
 const brushed=deck.map=texture(1024,512,(c,w,h)=>{
  const gradient=c.createLinearGradient(0,0,w,h)
  gradient.addColorStop(0,'#fff');gradient.addColorStop(1,'#999')
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  for(let y=0;y<h;y++){c.fillStyle='rgba(25,15,15,'+Math.random()*.14+')';c.fillRect(0,y,w,1)}
 })
 function slab(m,w,b,y,h){
  const shape=new T.Shape(),x=w/2,z=b/2,r=13
  shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r)
  shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z)
  shape.lineTo(-x+r,z);shape.quadraticCurveTo(-x,z,-x,z-r)
  shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z)
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelSize:2,bevelThickness:2,bevelSegments:4})
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/w+.5,uv.getY(i)/b+.5)
  mesh(scene,geo,m,0,y,0).rotation.x=-Math.PI/2
 }
 slab(black,418,334,-22,10);slab(brass,423,339,-12,1);slab(deck,424,340,-9,10)
 const walnut=texture(1024,512,(c,w,h)=>{
  c.fillStyle='#ae7352';c.fillRect(0,0,w,h)
  for(let i=-12;i<h+12;i++){
   c.strokeStyle=i%7?'rgba(54,18,5,'+(Math.random()*.32)+')':'#ffd49433'
   c.beginPath()
   for(let x=0;x<=w;x+=8)c.lineTo(x,i+3*Math.sin(x*.019+i*.07)+7*Math.sin(x*.007+i*.025))
   c.stroke()
  }
 })
 const motor=new T.Group();scene.add(motor);motor.position.x=-37
 cylinder(scene,black,157,6,-37,5,0,160)
 cylinder(motor,chrome,155,9,0,11,0,192)
 cylinder(motor,black,153,4,0,16,0,192)
 const wax=keep(new T.MeshPhysicalMaterial({color:0xffffff,metalness:.21,roughness:.31,clearcoat:.42,clearcoatRoughness:.25,anisotropy:.63}))
 function grooves(size){
  if(wax.map?.image.width===size)return
  if(wax.map){resources.delete(wax.map);wax.map.dispose()}
  wax.map=texture(size,size,c=>{
  c.scale(size/1536,size/1536)
  c.translate(768,768);c.fillStyle='#19191d';c.fillRect(-768,-768,1536,1536)
  for(let i=236;i<762;i+=1.65){
   c.strokeStyle=i%122<7?'#0b0c0e':'rgba(165,158,174,'+(.045+Math.random()*.19)+')'
   c.lineWidth=.9;c.beginPath();c.arc(0,0,i,0,Math.PI*2);c.stroke()
  }
 })
  wax.bumpMap=wax.map;wax.bumpScale=.023
  wax.needsUpdate=true
 }
 const vinyl=new T.Group();motor.add(vinyl)
 cylinder(vinyl,wax,149,2,0,19,0,192)
 const tangent=texture(256,256,(c,w,h)=>{
  const data=c.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=Math.atan2(128-y,x-128),i=(y*w+x)*4
   data.data.set([128-126*Math.sin(a),128+126*Math.cos(a),230,255],i)
  }
  c.putImageData(data,0,0)
 })
 tangent.colorSpace=T.NoColorSpace;wax.anisotropyMap=tangent
 const rings=new T.Group();vinyl.add(rings)
 const gap=keep(new T.MeshBasicMaterial({color:0x080809,transparent:true,opacity:.68}))
 for(let i=0;i<15;i++)mesh(rings,new T.RingGeometry(.992,1,180),gap,0,20.2,0).rotation.x=-Math.PI/2
 const shade=texture(256,256,c=>{
  const g=c.createRadialGradient(128,128,72,128,128,128)
  g.addColorStop(0,'#000c');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,256,256)
 })
 const contact=keep(new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 mesh(scene,new T.PlaneGeometry(338,338),contact,-35,3.15,3).rotation.x=-Math.PI/2
 for(const x of [-194,194])for(const z of [-151,151]){
  cylinder(scene,chrome,3,1,x,3.3,z);box(scene,black,4,.5,.8,x,4,z)
 }

 const shine=texture(1024,1024,c=>{
  c.translate(512,512)
  for(let i=0;i<1440;i++){
   const a=i*Math.PI/720
   c.strokeStyle='rgba(225,229,255,'+(.36*Math.pow(Math.abs(Math.cos(a+.78)),27)+.1*Math.pow(Math.abs(Math.sin(a+.32)),11))+')'
   c.lineWidth=2;c.beginPath();c.moveTo(170*Math.cos(a),170*Math.sin(a));c.lineTo(505*Math.cos(a),505*Math.sin(a));c.stroke()
  }
 })
 const flat=(map,transparent=false)=>keep(new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent}))
 const glint=mesh(scene,new T.CircleGeometry(149,180),flat(shine,true),-37,20.5,0);glint.rotation.x=-Math.PI/2
 const label=texture(512,512,c=>{
  c.fillStyle='#ce7447';c.fillRect(0,0,512,512)
  c.fillStyle='#231711';c.font='bold 48px serif';c.textAlign='center';c.fillText('SYMPLES',256,148)
  c.font='24px sans-serif';c.fillText('STEREO    /    33',256,369)
 })
 mesh(vinyl,new T.CircleGeometry(48,96),flat(label),0,21,0).rotation.x=-Math.PI/2
 cylinder(motor,chrome,4,12,0,25,0)
 const arm=new T.Group();scene.add(arm);arm.position.set(160,44,-103)
 cylinder(scene,black,32,14,160,11,-103);cylinder(scene,chrome,25,21,160,27,-103)
 cylinder(arm,black,18,22,0,0,0);cylinder(arm,brass,14,3,0,12,0)
 cylinder(arm,chrome,4,208,0,0,69).rotation.x=Math.PI/2
 cylinder(arm,black,16,28,0,0,-27).rotation.x=Math.PI/2
 cylinder(arm,chrome,16.5,4,0,0,-32).rotation.x=Math.PI/2
 box(arm,black,18,10,37,0,-2,177);box(arm,brass,12,9,21,0,-10,181)
 box(arm,chrome,28,2,4,12,2,172);box(arm,black,2,9,2,0,-18,184)
 const armShade=mesh(scene,new T.PlaneGeometry(19,205),contact,0,21,0)
 const knobs=[74,122].map(z=>{
  cylinder(scene,black,18,6,166,7,z)
  const knob=cylinder(scene,chrome,15,10,166,14,z)
  box(knob,black,1,1,9,0,5, -7)
  return knob
 })
 const power=cylinder(scene,brass,10,5,-182,7,144)
 cylinder(scene,black,8,2,-182,10,144)
 cylinder(scene,brass,2,1,-182,12,144)
 for(const z of [74,122])for(let i=-4;i<=4;i++){
  const a=i*.56;box(scene,chrome,.75,.7,2,166+21*Math.sin(a),3.5,z-21*Math.cos(a)).rotation.y=-a
 }
 const cue=cylinder(scene,chrome,6,12,194,14,-47)
 box(cue,black,6,5,24,0,6,8)
 const led=keep(new T.MeshBasicMaterial({color:0xff6633}))
 cylinder(scene,led,3,3,193,5,122)
 const brand=texture(512,128,c=>{c.fillStyle='#fff1cf';c.font='bold 46px sans-serif';c.textAlign='center';c.fillText('S Y M P L E S',256,57);c.font='24px sans-serif';c.fillText('V I N Y L    /    5 0',256,100)})
 mesh(scene,new T.PlaneGeometry(70,18),flat(brand,true),158,4,35).rotation.x=-Math.PI/2
 const ray=new T.Raycaster(),point=new T.Vector2(),hit=new T.Vector3()
 const plane=new T.Plane(new T.Vector3(0,1,0),-20)
 const cameraPos=new T.Vector3(),center=new T.Vector3(0,12,0),focus=new T.Vector3()
 let yaw=0,pitch=0,drag=null,volume=.85,moving=false
 let frame=0,last=0,speed=0,disposed=false,dirty=true
 let start=0,frames=0,total=0,quality=1,slow=0,fast=0,mode='',fps=30
 let lift=1,angle=0,swap=0,flip=false,first=0,count=1,band=0,side='A',album='',track=null
 let labelKey='',rpm='33',ambient='',finish='',cameraMode='classic',color='',lastLight=''
 const wake=()=>{dirty=true;if(!frame&&!disposed&&!document.hidden)frame=requestAnimationFrame(draw)}
 const observer=new MutationObserver(configureDeck),resize=new ResizeObserver(wake)
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 function configureDeck(){
  rpm=d.classList.contains('still2000')?'still':d.querySelector('.choice2000 select')?.value||read700('rpm')||'33'
  if(mode!==d.dataset.quality5000){
   mode=d.dataset.quality5000||'auto';quality=({eco:0,balanced:1,ultra:2})[mode]??1;slow=fast=0
  }
  cameraMode=d.dataset.camera5000||'classic'
  ambient=getComputedStyle(d).getPropertyValue('--ambient0').trim()||'#de9067'
  if(finish!==d.dataset.finish){
   finish=d.dataset.finish
   const wood=finish==='3',glass=finish==='2'
   deck.color.set(['#29272e','#adaeb3','#71b2b8','#ffffff','#f4ede5','#122545'][+finish]||'#ffffff')
   deck.map=wood?walnut:brushed;deck.metalness=wood?.09:glass?.3:.65;deck.roughness=wood?.4:.24
   deck.transparent=glass;deck.opacity=glass?.72:1;deck.needsUpdate=true
   brass.color.set(['#dac89d','#f6faff','#b2ffff','#eeb473','#b9ad97','#81bbff'][+finish]||'#eeb473')
  }
  color=d.dataset.disc
  wax.color.set(['#ffffff','#ff5575','#6596ff','#95fffc','#ffb65a','#65dfff','#fff2dc',ambient][+color]||'#ffffff')
  wax.emissive.set(color==='6'?'#88796b':'#000000')
  wax.transparent=color==='3';wax.opacity=color==='3'?.77:1
  lastLight=d.dataset.light
  key.color.set(({amber:'#ffb369',blue:'#8dbbff',wood:'#ffc69b',black:'#ccccdd'})[lastLight]||'#ffe1be')
  volume=Number(opts.volume??.85);wake()
 }
 function attach(dialog){
  observer.disconnect();resize.disconnect();mount.removeEventListener('load',wake,true)
  mount.classList.remove('real4000');d.removeEventListener('change',configureDeck)
  d=dialog;d.addEventListener('change',configureDeck);mount=d.querySelector('.plinth60')
  const newAlbum=albumKey50(current)
  drag=null
  if(!track||album!==newAlbum||track.id!==current.id){
   const items=tracks.filter(x=>albumKey50(x)===newAlbum).sort((a,b)=>parseInt(a.disc||1)-parseInt(b.disc||1)||parseInt(a.number||0)-parseInt(b.number||0))
   const index=Math.max(0,items.indexOf(current)),mid=Math.ceil(items.length/2),newSide=index>=mid?'B':'A'
   flip=album===newAlbum&&side!==newSide
   swap=track&&(album!==newAlbum||flip)?performance.now():0
   first=performance.now();side=newSide;count=Math.max(1,side==='A'?mid:items.length-mid);band=side==='A'?index:index-mid
   track=current;album=newAlbum;labelKey=''
   rings.children.forEach((r,i)=>{r.visible=i<count-1;r.scale.setScalar(146-85*(i+1)/count)})
  }
  if(canvas.isConnected||last){mount.append(canvas);mount.classList.add('real4000')}
  observer.observe(d,{attributes:true,attributeFilter:['class','data-light','data-disc','data-finish','data-camera5000','data-quality5000']})
  resize.observe(mount);mount.addEventListener('load',wake,true)
  configureDeck()
 }
 function paintLabel(){
  const img=mount.querySelector('img'),src=img?.naturalWidth?img.src:''
  const id=[src,rpm,side,ambient].join('|')
  if(id===labelKey)return
  labelKey=id
  const ctx=label.image.getContext('2d')
  ctx.fillStyle=ambient;ctx.fillRect(0,0,512,512)
  if(src)try{ctx.drawImage(img,0,0,512,512)}catch{}
  ctx.fillStyle='#100c0eb0';ctx.fillRect(0,0,512,512)
  ctx.textAlign='center';ctx.fillStyle='#fff6dd';ctx.font='bold 46px serif'
  ctx.fillText('SYMPLES',256,126)
  ctx.font='bold 23px sans-serif';ctx.fillText(String(track.album||track.title).slice(0,36),256,174,394)
  ctx.font='22px sans-serif';ctx.fillText(String(track.artist||'').slice(0,36),256,339,370)
  ctx.fillText('LADO '+side+'   /   '+(rpm==='45'?'45':'33 ⅓')+' RPM',256,387)
  ctx.strokeStyle='#ffe4bca0';ctx.lineWidth=3
  for(const r of [57,230,237]){ctx.beginPath();ctx.arc(256,256,r,0,2*Math.PI);ctx.stroke()}
  label.needsUpdate=true
 }
 function view(now,dt,active){
  const orbit=cameraMode==='auto'&&active?Math.sin(now/9500)*.24:0
  const params=({top:[0,1.567,755],film:[.35,.65,802],macro:[.45,.47,154]})[cameraMode]||[.02,1.18,754]
  const a=params[0]+yaw+orbit,h=clamp(params[1]+pitch,.26,1.567),r=params[2]
  if(cameraMode==='macro')focus.set(160+184*Math.sin(angle),26,-103+184*Math.cos(angle))
  else focus.set(0,12,0)
  cameraPos.set(r*Math.cos(h)*Math.sin(a),r*Math.sin(h),r*Math.cos(h)*Math.cos(a)).add(focus)
  const mix=drag?1:1-Math.exp(-dt*8)
  camera.position.lerp(cameraPos,mix);center.lerp(focus,mix);camera.lookAt(center)
  moving=camera.position.distanceToSquared(cameraPos)>.01||center.distanceToSquared(focus)>.01
  glint.rotation.z=-a*.82+Math.sin(h)*.17+.035*Math.sin(motor.rotation.y*2)
 }
 function draw(now){
  frame=0
  if(disposed||!d.open||document.hidden)return
  if(d.matches('.bed2250,.car120,.frame75'))return
  fps=[24,30,60][quality]
  if(now-last<1000/fps-1&&!dirty){frame=requestAnimationFrame(draw);return}
  const begun=performance.now(),dt=clamp((now-last)/1000,.001,.1);last=now;dirty=false
  grooves([512,1024,2048][quality])
  const rect=mount.getBoundingClientRect()
  if(!rect.width||!rect.height)return
  const ratio=Math.min([1,1.45,2][quality],devicePixelRatio*1.25)
  const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio)
  if(canvas.width!==w||canvas.height!==h){
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const active=!audio.paused&&!audio.ended
  const elapsed=now-first
  const change=swap?clamp((now-swap)/1050,0,1):1
  const wave=globalThis.SymplesUI?.value("vinyl",change)??Math.sin(change*Math.PI)
  vinyl.position.y=wave*76;vinyl.position.x=flip?0:-115*wave
  vinyl.rotation.x=flip?Math.PI*(change<.5?change:change-1):0
  vinyl.scale.setScalar(1-.13*wave);glint.visible=change===1
  if(change>.48)paintLabel()
  const target=active&&rpm!=='still'?(rpm==='45'?45:100/3)*Math.PI/30:0
  speed+=(target-speed)*(1-Math.exp(-dt*4))
  motor.rotation.y-=speed*dt
  const at=clamp((drag?.preview??audio.currentTime)/audio.duration||0,0,1)
  const radius=146-85*(band+at)/count,pivot=Math.hypot(197,103)
  const rest=audio.ended&&band===count-1||change<.62
  const desired=rest?0:-Math.atan2(197,103)+Math.acos((pivot*pivot+184*184-radius*radius)/(2*pivot*184))
  const up=(!active||elapsed<360||change<.9||drag?.type==='seek'||Math.abs(angle-desired)>.035)?1:0
  lift+=(up-lift)*(1-Math.exp(-dt*10))
  if(lift>.55||Math.abs(angle-desired)<.035)angle+=(desired-angle)*(1-Math.exp(-dt*8))
  arm.rotation.y=angle;arm.position.y=43+lift*10
  armShade.position.set(163+90*Math.sin(angle),21,-100+90*Math.cos(angle))
  armShade.rotation.order='YXZ';armShade.rotation.y=angle;armShade.rotation.x=-Math.PI/2
  knobs[0].rotation.y=rpm==='45'?1:-1;knobs[1].rotation.y=2.2-volume*4.4
  cue.rotation.x=-.45*lift
  led.color.set(active?0xff6633:0x5b3830)
  view(now,dt,active)
  try{renderer.render(scene,camera)}catch{dispose();d.recover5000();return}
  if(canvas.parentNode!==mount){mount.append(canvas);mount.classList.add('real4000')}
  stats5000.mode='3D · '+['Econômica','Equilibrada','Ultra'][quality]
  if(active&&target){
   if(!start)start=now
   frames++;total+=performance.now()-begun
   if(now-start>=2200){
    const rate=frames*1000/(now-start)
    stats5000.fps=Math.round(rate);stats5000.ms=+(total/frames).toFixed(2)
    slow=rate<fps*.76?slow+1:0;fast=rate>=fps*.94&&stats5000.ms<7?fast+1:0
    if(mode==='auto'){
     if(slow>=2){quality=Math.max(0,quality-1);slow=fast=0}
     if(fast>=4){quality=Math.min(2,quality+1);slow=fast=0}
    }
    start=frames=total=0
   }
  }else start=frames=total=0
  if(target||speed>.005||moving||change<1||Math.abs(up-lift)>.004||Math.abs(angle-desired)>.001||elapsed<600||active&&cameraMode==='auto')frame=requestAnimationFrame(draw)
 }
 function locate(e){
  const r=canvas.getBoundingClientRect()
  point.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
  ray.setFromCamera(point,camera)
  return ray.ray.intersectPlane(plane,hit)
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||!locate(e))return
  e.preventDefault();e.stopPropagation()
  const target=ray.intersectObjects([power,cue,arm,...knobs],true)[0]?.object
  if(target===power||target===cue||target?.parent===cue){toggle();return}
  if(target===knobs[0]||target?.parent===knobs[0]){
   const select=d.querySelector('.choice2000 select')
   if(select){select.value=rpm==='45'?'33':'45';select.dispatchEvent(new Event('change',{bubbles:true}))}
   return
  }
  const type=target===knobs[1]||target?.parent===knobs[1]?'volume':arm.children.includes(target)?'needle':Math.hypot(hit.x+37,hit.z)<149?'seek':'camera'
  drag={type,x:e.clientX,y:e.clientY,yaw,pitch,volume,at:audio.currentTime}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!drag||!locate(e))return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(drag.type==='camera'){yaw=drag.yaw+dx*.006;pitch=drag.pitch+dy*.005}
  else if(drag.type==='volume'){volume=opts.volume=clamp(drag.volume-dy/150,0,1);configure()}
  else if(Number.isFinite(audio.duration)){
   const seconds=drag.type==='needle'?((146-Math.hypot(hit.x+37,hit.z))/85*count-band)*audio.duration:drag.at+dx*audio.duration/canvas.clientWidth
   drag.preview=clamp(seconds,0,audio.duration);canvas.title=fmt(drag.preview);d.dataset.preview5000=canvas.title
   d.querySelector('.elapsed60').textContent=fmt(drag.preview)
  }
  wake()
 }
 canvas.onpointerup=e=>{
  if(drag?.preview!=null)seekMedia(drag.preview)
  else if(drag?.type==='needle')toggle()
  drag=null;canvas.title='';delete d.dataset.preview5000;wake()
 }
 canvas.onpointercancel=()=>{drag=null;delete d.dataset.preview5000;wake()}
 canvas.ondblclick=()=>{yaw=pitch=0;wake()}
 const signals=[[document,'visibilitychange'],...decks.flatMap(deck=>['play','pause','ended','seeked','timeupdate'].map(event=>[deck,event]))]
 for(const [el,name] of signals)el.addEventListener(name,wake,true)
 function dispose(){
  if(disposed)return
  disposed=true;cancelAnimationFrame(frame);observer.disconnect();resize.disconnect()
  mount.removeEventListener('load',wake,true)
  for(const [el,name] of signals)el.removeEventListener(name,wake,true)
  d.removeEventListener('change',configureDeck);mount.classList.remove('real4000');canvas.remove()
  for(const item of resources)item.dispose()
  renderer.dispose()
  if(!renderer.getContext().isContextLost())renderer.forceContextLoss()
  if(renderer5000?.dialog===d)renderer5000=null
 }
 canvas.addEventListener('webglcontextlost',e=>{if(disposed)return;e.preventDefault();dispose();d.recover5000()},{once:true})
 attach(d)
 return {attach,dispose,get dialog(){return d}}
}
