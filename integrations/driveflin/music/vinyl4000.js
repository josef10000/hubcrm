'use strict'
// Millimetre-scale deck, top view from the listener's side.
function turntable4000(d,T){
 const mount=d.querySelector('.plinth60')
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.className='turntable4000';canvas.setAttribute('aria-hidden','true')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,100,1500)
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
 deck.map=texture(1024,512,(c,w,h)=>{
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
 const motor=new T.Group();scene.add(motor);motor.position.x=-37
 cylinder(scene,black,157,6,-37,5,0,160)
 cylinder(motor,chrome,155,9,0,11,0,192)
 cylinder(motor,black,153,4,0,16,0,192)
 const wax=material(0xffffff,.36,.32)
 wax.map=texture(1536,1536,c=>{
  c.translate(768,768);c.fillStyle='#19191d';c.fillRect(-768,-768,1536,1536)
  for(let i=236;i<762;i+=1.65){
   c.strokeStyle=i%122<7?'#0b0c0e':'rgba(165,158,174,'+(.045+Math.random()*.19)+')'
   c.lineWidth=.9;c.beginPath();c.arc(0,0,i,0,Math.PI*2);c.stroke()
  }
 })
 cylinder(motor,wax,149,2,0,19,0,192)
 const shine=texture(1024,1024,c=>{
  c.translate(512,512)
  for(let i=0;i<1440;i++){
   const a=i*Math.PI/720
   c.strokeStyle='rgba(225,229,255,'+(.36*Math.pow(Math.abs(Math.cos(a+.78)),27)+.1*Math.pow(Math.abs(Math.sin(a+.32)),11))+')'
   c.lineWidth=2;c.beginPath();c.moveTo(170*Math.cos(a),170*Math.sin(a));c.lineTo(505*Math.cos(a),505*Math.sin(a));c.stroke()
  }
 })
 const flat=(map,transparent=false)=>keep(new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent}))
 mesh(scene,new T.CircleGeometry(149,180),flat(shine,true),-37,20.5,0).rotation.x=-Math.PI/2
 const label=texture(512,512,c=>{
  c.fillStyle='#ce7447';c.fillRect(0,0,512,512)
  c.fillStyle='#231711';c.font='bold 48px serif';c.textAlign='center';c.fillText('SYMPLES',256,148)
  c.font='24px sans-serif';c.fillText('STEREO    /    33',256,369)
 })
 mesh(motor,new T.CircleGeometry(48,96),flat(label),0,21,0).rotation.x=-Math.PI/2
 cylinder(motor,chrome,4,12,0,25,0)
 const arm=new T.Group();scene.add(arm);arm.position.set(160,44,-103)
 cylinder(scene,black,32,14,160,11,-103);cylinder(scene,chrome,25,21,160,27,-103)
 cylinder(arm,black,18,22,0,0,0);cylinder(arm,brass,14,3,0,12,0)
 cylinder(arm,chrome,4,208,0,0,69).rotation.x=Math.PI/2
 cylinder(arm,black,16,28,0,0,-27).rotation.x=Math.PI/2
 cylinder(arm,chrome,16.5,4,0,0,-32).rotation.x=Math.PI/2
 box(arm,black,18,10,37,0,-2,177);box(arm,brass,12,9,21,0,-10,181)
 box(arm,chrome,28,2,4,12,2,172);box(arm,black,2,9,2,0,-18,184)
 for(const z of [74,122]){cylinder(scene,black,18,6,166,7,z);cylinder(scene,chrome,15,10,166,14,z);box(scene,black,1,1,9,166,19, z-7)}
 const led=keep(new T.MeshBasicMaterial({color:0xff6633}))
 cylinder(scene,led,3,3,193,5,122)
 const brand=texture(512,128,c=>{c.fillStyle='#fff1cf';c.font='bold 46px sans-serif';c.textAlign='center';c.fillText('S Y M P L E S',256,57);c.font='24px sans-serif';c.fillText('V I N Y L    /    4 0',256,100)})
 mesh(scene,new T.PlaneGeometry(70,18),flat(brand,true),158,4,35).rotation.x=-Math.PI/2
 let frame=0,last=0,speed=0,disposed=false,coverSrc='',dirty=true
 const wake=()=>{dirty=true;if(!frame&&!disposed&&!document.hidden)frame=requestAnimationFrame(draw)}
 function draw(now){
  frame=0
  if(disposed||!d.open||document.hidden)return
  if(!eligible4000()||d.matches('.bed2250,.car120,.frame75'))return dispose()
  if(now-last<32&&!dirty){frame=requestAnimationFrame(draw);return}
  const dt=Math.min(.08,(now-last)/1000);last=now;dirty=false
  const rect=mount.getBoundingClientRect()
  if(!rect.width||!rect.height)return
  const ratio=Math.min(1.65,devicePixelRatio)
  const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio)
  if(canvas.width!==w||canvas.height!==h){
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const img=mount.querySelector('img')
  if(img?.naturalWidth&&img.src!==coverSrc){
   coverSrc=img.src
   try{const ctx=label.image.getContext('2d');ctx.drawImage(img,0,0,512,512);label.needsUpdate=true}catch{}
  }
  deck.color.set(['#413d3e','#a8aaaf','#46567a','#92512f','#e6ddce','#18233d'][+d.dataset.finish]||'#413d3e')
  wax.color.set(['#ffffff','#ff7575','#85aaff','#9cffe8','#ffbc6c','#76d5ff','#fff2dc',getComputedStyle(d).getPropertyValue('--ambient0').trim()||'#e4a976'][+d.dataset.disc]||'#ffffff')
  wax.emissive.set(d.dataset.disc==='6'?'#aba99d':'#000000')
  key.color.set(({amber:'#ffb369',blue:'#8dbbff',wood:'#ffc69b',black:'#ccccdd'})[d.dataset.light]||'#ffe1be')
  const active=!audio.paused&&!audio.ended
  const target=active&&!d.classList.contains('still2000')?(read700('rpm')==='45'?45:100/3)*Math.PI/30:0
  speed+=(target-speed)*(1-Math.exp(-dt*4))
  motor.rotation.y-=speed*dt
  const r=146-85*Math.min(1,audio.currentTime/audio.duration||0),pivot=Math.hypot(197,103)
  arm.rotation.y=-Math.atan2(197,103)+Math.acos((pivot*pivot+184*184-r*r)/(2*pivot*184))
  arm.position.y=active?44:50;led.color.set(active?0xff6633:0x5b3830)
  try{renderer.render(scene,camera)}catch{return dispose()}
  if(!canvas.isConnected){mount.append(canvas);mount.classList.add('real4000')}
  if(target||speed>.005)frame=requestAnimationFrame(draw)
 }
 const observer=new MutationObserver(wake),resize=new ResizeObserver(wake)
 observer.observe(d,{attributes:true,attributeFilter:['class','data-light','data-disc','data-finish']});resize.observe(mount)
 const signals=[[document,'visibilitychange'],[mount,'load'],[d,'refresh2500'],...decks.flatMap(deck=>['play','pause','seeked','timeupdate'].map(event=>[deck,event]))]
 for(const [el,name] of signals)el.addEventListener(name,wake,true)
 function dispose(){
  if(disposed)return
  disposed=true;cancelAnimationFrame(frame);observer.disconnect();resize.disconnect()
  for(const [el,name] of signals)el.removeEventListener(name,wake,true)
  mount.classList.remove('real4000');canvas.remove()
  for(const item of resources)item.dispose()
  renderer.dispose();renderer.forceContextLoss()
 }
 canvas.addEventListener('webglcontextlost',dispose,{once:true})
 d.addEventListener('close',dispose,{once:true});wake()
}
