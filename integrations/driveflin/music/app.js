'use strict'
const lyricsEnabled=false
const playOrigin153=location.origin==='https://hubsymples-music.vercel.app'?'https://hubsymples-filmes.vercel.app':'https://filmes.hubsymples.com.br'
const $=q=>document.querySelector(q),main=$('main'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const names75={more:'Mais opções',like:'Favorita',up:'Subir na fila',remove:'Remover da fila'}
const btn=(a,s,v='',cls='')=>'<button '+(Object.hasOwn(names75,a)?'aria-label="'+names75[a]+'" ':'')+(a==='like'?'aria-pressed="'+cls.includes('liked')+'" ':'')+'class="'+cls+'" data-a="'+a+'" data-v="'+esc(v)+'">'+esc(s)+'</button>'
const fmt=s=>!isFinite(s)||!s?'0:00':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const hue=s=>Array.from(String(s)).reduce((h,c)=>(h*17+c.charCodeAt(0))%360,235)
const tile=(a,s,v='',hint='')=>'<button class="tile" style="--h:'+hue(s)+'" data-a="'+a+'" data-v="'+esc(v)+'">'+esc(s)+'<small>'+esc(hint)+'</small></button>'
const grid=x=>'<div class="grid">'+x.join('')+'</div>',row=x=>'<div class="row">'+x+'</div>'
let weather=null,libraryEpoch=0,panNode
let me,profile,tracks=[],byId=new Map(),state={},historyM=[],likes=[],privateM,opts={},view='home',arg='',visible=[],queue=[],pos=-1,current,repeat=0,timer,toastTimer,install,serial=0,onlineMode=true
const mobilePlayback=navigator.maxTouchPoints>1||/Android|iPhone|iPad/i.test(navigator.userAgent)
const nativePlayback=(()=>{try{const mode=localStorage.getItem('music-output');return mode?mode==='native':mobilePlayback}catch{return mobilePlayback}})()
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
const decks=[...document.querySelectorAll('audio')]
let audio=decks[0],ctx,analyser,eq=[],gains=[],fadeTimer,art=new Map(),localUrls=new Map(),sessionStart=0
function toast(t){let box=$('dialog[open] .notice')||$('aside');box.textContent=t;box.hidden=false;globalThis.SymplesUI?.play(box);clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,4500)}
function close(){document.querySelectorAll('dialog').forEach(d=>d.close())}
function modal(content,cls=''){
 const parent=document.querySelector('dialog.context900[open]')||$('dialog[open]');close();const d=document.createElement('dialog');d.className=cls
 d.innerHTML=btn('close','×','','close')+content+'<p class="notice" role="status" hidden></p>'
 d.querySelector('.close').ariaLabel='Fechar';d.onclose=()=>d.remove()
 d.onclick=e=>{if(e.target===d&&cls!=='stage'){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss75(d)}}
 document.body.append(d);if(!cls.includes('stage'))panel75(d,parent);d.showModal();if(!cls.includes('stage'))globalThis.SymplesUI?.play(d,'menu');return d
}
async function api(op,body){
 const init=body?{method:'POST',headers:{'Content-Type':'application/json','X-Cinema':'1'},body:JSON.stringify(body)}:{}
 init.cache='no-store'
 if((op==='me'||body?.action==='library')&&typeof AbortSignal.timeout==='function')init.signal=AbortSignal.timeout(12000)
 const r=await fetch('/cinema/'+op,init).catch(e=>{throw Object.assign(Error('Conexão indisponível'),{name:e.name,network:true})})
 const data=await r.json().catch(e=>{if(r.ok)throw e;return {}})
 if(!r.ok)throw Object.assign(Error(data.error||'Serviço indisponível'),{status:r.status});return data
}
const call=(action,extra={})=>api('music',{profile:profile?.id,action,...extra})
const field=(name,label,value='',type='text')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'"></label>'
function hero(over,title,text,actions){return '<section class="hero"><div><span class="eyebrow">'+esc(over)+'</span><h1>'+esc(title)+'</h1><p>'+esc(text)+'</p>'+row(actions)+'</div><div class="disc"></div></section>'}
let booting153=false
async function boot(fresh=false){
 if(window.symplesInviteOpen||new URLSearchParams(location.hash.slice(1)).has("symples-id"))return
 if(typeof bridgeArrival==='function'&&await bridgeArrival())return
 const invite=new URLSearchParams(location.hash.slice(1)).get('listen');if(invite)return guest1200(invite)
 if(booting153)return
 if(!fresh&&!profile)document.body.classList.add('opening2250')
 booting153=true
 const savedDownloads='caches'in window?caches.match('/_index',{cacheName:'downloads15'}).then(Boolean,()=>false):false
 if(!navigator.onLine&&!fresh&&!profile){
  const saved=await savedDownloads
  booting153=false
  document.body.classList.remove('opening2250')
  if(saved){
   main.innerHTML=btn('offline','Abrir downloads')+btn('retry','Reconectar')
   return vault()
  }
  main.innerHTML=hero('SYMPLES MUSIC','Sem conexão','Não há downloads neste aparelho. Reconecte para abrir sua biblioteca.',btn('retry','Tentar novamente','','hot'))
  return
 }
 let step='sessão'
 // Keep the current view mounted during a retry. The opening owns first-load feedback.
 const slow=setTimeout(async()=>{
  const marker=main.querySelector('[data-opening]')
  if(marker&&await savedDownloads&&marker.isConnected&&!current&&onlineMode){
   marker.innerHTML=btn('offline','Ouvir offline')
   window.dispatchEvent(new Event('symples-offline-available'))
  }
 },3500)
 try{
  for(let attempt=0;attempt<2;attempt++){
   try{
    step='sessão'
    me=await api('me')
    if(!Array.isArray(me?.profiles))throw Error('Sessão inválida')
    const p=me.profiles.find(p=>p.id===me.active)
    if(!onlineMode)return
    if(!p){profile=null;profiles();return}
    step='biblioteca'
    await openProfile(p,fresh||attempt>0)
    return
   }catch(e){
    if(!onlineMode)return
    if((e.network||e.name==='TimeoutError')&&!current&&await savedDownloads)throw e
    if(step==='biblioteca'&&me?.profiles?.length&&e.status===403){profile=null;profiles();return}
    if(attempt||e.status===401||e.status===403||e.status===429||!navigator.onLine)throw e
    await new Promise(r=>setTimeout(r,500))
   }
  }
 }catch(e){
  profile=null
  $('nav').hidden=true;$('#who').hidden=true
  if((e.network||e.name==='TimeoutError')&&!current&&!$('dialog[open]')&&await savedDownloads){
   main.innerHTML=btn('offline','Abrir downloads')+btn('retry','Reconectar')
   return vault()
  }
  const auth=e.status===401
  if(auth&&step==='sessão'&&!me&&!current&&typeof bridgeStart==='function'&&await bridgeStart())return
  const code=e.status?'HTTP '+e.status:e.name==='TimeoutError'?'tempo esgotado':e.network?'rede indisponível':e.name==='SyntaxError'?'resposta inválida':'falha ao abrir'
  const msg=auth?'Conecte seu perfil do Symples Play e leve sua biblioteca com você.':
   !navigator.onLine?'Você está offline. Reconecte a internet ou abra seus downloads.':
   'Não foi possível carregar a '+step+' ('+code+').'
  const access='<button data-symples="signin">Entrar com Symples ID</button>'+btn('pair','Conectar aparelho por código','','hot')+btn('login','Sou responsável')
  main.innerHTML=hero('SYMPLES MUSIC','Seu som. Seu tempo.',msg,(auth?access:btn('retry','Tentar novamente','','hot')+(me?.profiles?.length?btn('profiles153','Escolher perfil'):'')+btn('refresh153','Atualizar aplicativo'))+btn('offline','Ouvir offline'))
 }finally{clearTimeout(slow);booting153=false;document.body.classList.remove('opening2250')}
}
window.addEventListener('online',()=>{if(main.querySelector('[data-a=retry]')&&!$('dialog[open]'))void boot(true)})
async function pair(){
 const v=await api('start',{label:'Music · '+(/Mobile/.test(navigator.userAgent)?'Celular':'Navegador')})
 const script=document.createElement('script');script.src='/play-qr.js'
 if(!window.qrcode)await new Promise((ok,no)=>{script.onload=ok;script.onerror=no;document.head.append(script)})
 const code=qrcode(0,'M');code.addData(playOrigin153+'/ativar#'+v.code);code.make()
 const d=modal('<h2>Conectar esta tela</h2><div class="qr">'+code.createImgTag(5,4)+'</div><p>Use o QR ou confirme o código em Convites → Conectar aparelho no PC em até 5 minutos.</p><h3>'+esc(v.code)+'</h3>')
 const end=Date.now()+300000
 async function poll(){if(!d.open)return
 if(Date.now()>end){d.close();return toast('Código expirado. Gere outro.')}
 try{if((await api('claim',{code:v.code})).ok){d.close();return boot()}}catch{}
 setTimeout(poll,3500)}
 setTimeout(poll,3000)
}
async function catalog30(id,material){
 const key=await crypto.subtle.importKey('raw',new Uint8Array(material),'AES-GCM',false,['encrypt','decrypt'])
 function access(mode,value){
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open('symples-catalog30',1)
   open.onupgradeneeded=()=>open.result.createObjectStore('pages')
   open.onerror=open.onblocked=()=>reject(Error('Cache indisponível'))
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('pages',mode),table=tx.objectStore('pages')
    const request=value?table.put(value,id):table.get(id)
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=()=>reject(tx.error)
    db.close()
   }
  })
 }
 return {async read(){
  const row=await access('readonly')
  if(!row)return null
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv},key,row.payload)
  return JSON.parse(new TextDecoder().decode(raw))
 },async write(items){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(items)))
  return access('readwrite',{iv,payload})
 }}
}
function profiles(){main.innerHTML='<span class="eyebrow">Symples Music</span><h1>Quem vai ouvir?</h1>'+grid(me.profiles.map(p=>tile('choose',p.name,p.id,p.locked?'PIN de acesso':'Abrir perfil')))+row(btn('exit','Sair deste aparelho')+btn('offline','Ouvir offline'))}
async function openProfile(p,fresh=false){
 profile=p
 const cacheId='first60-'+p.id
 let stamp=''
 try{stamp=localStorage.getItem(cacheId)||''}catch{}
 let data=await call('library',fresh?{covers:true}:{cache60:true,stamp,covers:true})
 if(data.unlock&&data.stamp&&window.indexedDB){
  const page=await catalog30(cacheId,data.unlock).catch(()=>null)
  if(!data.rows&&page)data.rows=await page.read().catch(()=>null)
  if(page&&data.rows&&stamp!==data.stamp){
   const nextStamp=data.stamp
   page.write(data.rows).then(()=>localStorage.setItem(cacheId,nextStamp)).catch(()=>{})
  }
 }
 if(!Array.isArray(data.rows))data=await call('library')
 if(p!==profile||!onlineMode)return
 primeCovers(data.covers)
 const all=data.rows
 const epoch=++libraryEpoch
 const read=(s,fallback)=>{try{return JSON.parse(s)??fallback}catch{return fallback}}
 tracks=all.map(t=>({...t,...read(t.meta,{})}));state=Object.fromEntries((data.state||[]).map(r=>[r.k,read(r.v,null)]).filter(([,v])=>v!==null))
 privateM=data.private;historyM=data.history||[];opts=state.settings||{};likes=Array.isArray(state.likes)?state.likes:[]
 if(!tracks.length&&(!data.report||Date.now()-data.report.at>60000))setTimeout(async()=>{if(profile?.id===p.id&&!tracks.length&&onlineMode){try{const r=await call('library');if(r.rows.length)await openProfile(p)}catch{}}},5000)
 startApp()
 const cache=data.next&&data.unlock&&window.indexedDB?await catalog30(p.id,data.unlock).catch(()=>null):null
 if(cache&&data.next&&epoch===libraryEpoch){
  const tail=await cache.read().catch(()=>null)
  if(epoch!==libraryEpoch)return
  if(tail){for(const t of tail){if(!byId.has(t.id)){tracks.push(t);byId.set(t.id,t)}}data.next=null}
 }
 const downloaded=!!data.next
 while(data.next&&epoch===libraryEpoch){
  let page
  try{page=await call('library',{offset:data.next})}catch{toast('Catálogo parcial. Atualize a biblioteca para tentar novamente.');break}
  if(epoch!==libraryEpoch)return
  for(const item of page.rows){if(!byId.has(item.id)){const t={...item,...JSON.parse(item.meta||'{}')};tracks.push(t);byId.set(t.id,t)}}
  data.next=page.next
 }
 if(cache&&downloaded&&data.next===null)cache.write(tracks.slice(all.length)).catch(()=>{})
 if(data.next===null&&all.length<tracks.length&&!$('dialog[open]')){
  if(view==='records')recordShop(arg)
  else if(view==='search')$('#filter')?.oninput?.()
  else if(['home','all','lists','radio'].includes(view)){const y=scrollY;navigate(view);scrollTo(0,y)}
 }
 if(epoch===libraryEpoch)ready900()
 if(onlineMode&&me.owner&&!privateM&&!navigator.connection?.saveData){
  watch53(epoch,data.report?.at||0,true)
 }
 if(onlineMode&&!privateM)api('weather',{}).then(v=>weather=v).catch(()=>{})
}
function startApp(){
 if(read700('audio4000')){opts={...opts};for(const k of audioKeys4000)delete opts[k];Object.assign(opts,read700('audio4000'))}
 document.body.classList.toggle('local2250',!onlineMode)
 if(typeof read700('player4000')==='boolean')opts.vinyl=read700('player4000')
 applyNight3000()
 if(onlineMode){offline2250=null;disposeCovers2500?.()}
 document.body.classList.remove('opening2250')
 document.body.classList.remove("immersive60");clearCache60()
 byId=new Map(tracks.map(t=>[t.id,t]));$('#who').hidden=false;identity95()
 $('nav').hidden=false;$('nav').innerHTML=navigation50();appearance50()
 const jump=new URLSearchParams(location.hash.slice(1))
 if(jump.get('music')==='receive'){
 history.replaceState({},'',location.pathname);navigate('home')
 modal('<h2>Continuar neste aparelho?</h2><p>Receba a fila enviada nos últimos dez minutos para este perfil.</p>'+btn('receive50','Receber e ouvir','','hot'))
 }
 else if(jump.has('records')){recordShop();history.replaceState({},'',location.pathname)}
 else if(onlineMode&&jump.has('attach')){
  navigate('search')
  const movie=jump.get('attach').slice(0,180)
  history.replaceState({},'',location.pathname)
  if(me.owner){
   const input=$('#filter')
   const showTracks=()=>{const q=input.value.toLocaleLowerCase();$('#results').innerHTML='<h2>Vincular a '+esc(movie)+'</h2>'+tracks.filter(t=>[t.title,t.artist,t.album].join(' ').toLocaleLowerCase().includes(q)).slice(0,60).map(t=>btn('filmLink',t.title+' · '+t.artist,JSON.stringify([t.id,movie]))).join('')}
   input.oninput=showTracks;showTracks()
  }else toast('Vincular faixas requer acesso do responsável.')
 }
 else if(onlineMode&&jump.has('film')){navigate('search');const input=$('#filter');input.value=jump.get('film');input.oninput();history.replaceState({},'',location.pathname)}
 else if(onlineMode&&jump.has('city')){navigate('radio');const station=jump.get('station');const name=Object.hasOwn(radio,station)&&channel(station).length?station:'Mix';modal('<h2>Hub City · '+name+'</h2><p>Deixe esta guia aberta e volte ao passeio.</p>'+row(btn('channel','Ouvir '+name,channel(name).length?name:'Mix','hot')));history.replaceState({},'',location.pathname)}
 else if(['likes','search','storage95','resume'].includes(jump.get('music'))){
 const dest=jump.get('music');history.replaceState({},'',location.pathname)
 navigate(dest==='resume'?'home':dest)
 if(dest==='resume'&&!privateM&&saved75('queue'))act('resume75','',null)
 }else if(jump.has('take900')){navigate('home');receiveShare900(jump.get('take900'))}
 else restoreApp900()
}
function cover(t){
 if(t.album==='Entre Sol e Neon'&&!picture50(t)&&!t.release)return '<div class="cover sessions30" aria-hidden="true"></div>'
 if(!onlineMode&&disposeCovers2500&&t.artwork&&t.ref)return '<div class="cover" style="--h:'+hue(t.album||t.title)+'"><span>♫</span><img data-art2500="'+esc(t.id)+'" decoding="async" alt=""></div>'
 const url=displayCover(t)||(/^[a-f0-9-]{36}$/.test(t.release)?editionURL53(t,t.release):'')
 return '<div class="cover" style="--h:'+hue(t.album||t.title)+'"><span>♫</span>'+(url?'<img loading="lazy" decoding="async" alt="" src="'+esc(url)+'">':'')+'</div>'
}
function song(t,n,queued=false){
 const id=esc(t.id)
 return '<div '+(queued?'':'draggable="true" ')+'class="song '+(t.id===current?.id?'playing':'')+'" data-track="'+id+'">'+cover(t)+'<button class="text" data-a="'+(queued?'jump':'play')+'" data-v="'+n+'"><b>'+esc(t.title)+'</b><small class="artistFull">'+esc([t.artist,t.album].filter(Boolean).join(' · '))+'</small>'+(!queued&&view==='home'?'<small class="artistSolo">'+esc(t.artist||'')+'</small>':'')+'</button>'+(!queued&&view==='home'?'<span class="recentAlbum">'+esc(t.album||'')+'</span>':'')+(!queued&&view==='home'&&+t.duration?'<time class="duration503">'+fmt(+t.duration)+'</time>':'')+(queued?btn('up','↑',n)+btn('remove','×',n):btn('like',likes.includes(t.id)?'♥':'♡',t.id,'fav '+(likes.includes(t.id)?'liked':''))+btn('more','•••',t.id))+'</div>'
}
function list(items,key){visible700=key;visible=items;return '<section id="songs">'+(items.length?items.length>360?virtual1200(items,0):items.slice(0,60).map((t,n)=>song(t,n)).join('')+(items.length>60?btn('nextPage','Mostrar mais',60):''):'<p>Nenhuma faixa nesta seleção.</p>')+'</section>'}
function unique(a){return [...new Set(a)]}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const tracksFor=ids=>ids.map(id=>byId.get(id)).filter(Boolean)
function ranked(id){
 if(id==='flow')return smart6000()
 const scores=new Map(),hour=new Date().getHours()
 for(const h of historyM){const n=scores.get(h.track)||0;scores.set(h.track,n+(h.done||h.seconds>=45?1:-1)+(Math.abs(new Date(h.at).getHours()-hour)<2?.4:0))}
 const recent=new Set(historyM.slice(0,Math.min(8,Math.floor(tracks.length/2))).map(h=>h.track))
 const weekend=[0,6].includes(new Date().getDay())
 const context=t=>((weekend&&/dança|pop|samba|dance/i.test(t.genre))?1:0)+((weather?.precipitation>0&&/jazz|lo.fi|ambient|acústic/i.test(t.genre))?2:0)
 if(id==='weekly'||id==='monthly'){
 const counts=new Map(),since=Date.now()-86400000*(id==='weekly'?7:30)
 for(const h of historyM)if(h.at>=since&&(h.done||h.seconds>=30))counts.set(h.track,(counts.get(h.track)||0)+1)
 return tracks.filter(t=>counts.has(t.id)).sort((a,b)=>counts.get(b.id)-counts.get(a.id))
 }
 if(id==='never')return tracks.filter(t=>!scores.has(t.id))
 const order=shuffle(tracks).map(t=>[t,context(t)+(scores.get(t.id)||0)+(likes.includes(t.id)?3:0)-(recent.has(t.id)?5:0)+(hour>=22&&/jazz|ambient|acústic/i.test(t.genre)?2:0)])
 if(id==='forgotten')return tracks.filter(t=>!historyM.slice(0,100).some(h=>h.track===t.id))
 if(id==='top')return tracks.filter(t=>scores.has(t.id)).sort((a,b)=>scores.get(b.id)-scores.get(a.id))
 return order.sort((a,b)=>b[1]-a[1]).map(x=>x[0])
}
const radio={'Favoritas':null,'Redescobertas':null,'Academia':/dance|edm|funk|rock/i,'Madrugada':/ambient|jazz|piano/i,'Neon Drive':/house|synth|electro|neon/i,'Café Central':/jazz|bossa|piano/i,'After Hours':/ambient|lo.fi|soul|house/i,'Deep Focus':/lo.fi|ambient|piano|instrumental/i,Mix:null,Hits:null,Discovery:null,Instrumental:/instrumental|clássic|classical/i,Rock:/rock|metal/i,Brasil:/mpb|samba|sertanejo|pagode|forró|bossa/i,Focus:/instrumental|classical|ambient|lo.fi/i,Night:/jazz|soul|blues|chill/i,Nostalgia:/^(19|200)/}
const channel=name=>name==='Favoritas'?tracksFor(likes):name==='Redescobertas'?ranked('forgotten'):name==='Hits'?ranked('top'):name==='Discovery'?ranked('never'):tracks.filter(t=>!radio[name]||radio[name].test(name==='Nostalgia'?t.year:[t.genre,t.folder,t.title].join(' ')))
function navigate(a,v=''){
 if(!stats5000.ready&&profile)stats5000.ready=Math.round(performance.now())
 const previous2250=main.dataset.screen
 if(previous2250&&previous2250!==a&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  main.animate?.([{opacity:.5,transform:'translateX('+(restoring95?-10:10)+'px)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'})
 }
 releaseScreen900()
 if(!restoring95&&profile&&onlineMode&&!privateM&&tabs900.has(a))store700('lastTab',a)
 main.dataset.screen=a
 top600(a)
 render120(a,v)
 if(main.dataset.screen===a)enhance120(a,v)
 window1200()
}
function render120(a,v){
 if(a==='collection'&&!state[v])a='lists'
 rememberPage95(a,v)
 if(a==='records')return recordShop(v)
 close();view=a;arg=v;window.scrollTo(0,0)
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.a===a)))
 if(page95(a,v))return
 const recents=tracksFor(unique(historyM.map(h=>h.track))).slice(0,10)
 if(a==='home'){
 main.innerHTML=home50();layout95()
 }else if(a==='search'){
 main.innerHTML='<h1>Buscar</h1><input type="search" id="filter" placeholder="Faixa, artista, gênero ou álbum" aria-label="Buscar na biblioteca">'+grid(['artist','album','genre','year'].map((k,j)=>tile('group',['Artistas','Álbuns','Gêneros','Anos'][j],k)))+'<div id="results"></div>'
 const filter=$('#filter');filter.insertAdjacentHTML('afterend','<p id="count75" aria-live="polite"></p>');filter.placeholder='Música, playlist ou ajuste';filter.insertAdjacentHTML('afterend','<div id="links4000"></div>');filter.oninput=()=>{search4000(filter.value);const found=filter.value.trim()?find50(filter.value):[];$('#count75').textContent=filter.value.trim()?found.length+' resultados':'';$('#results').innerHTML=filter.value.trim()?list(found):'';window1200()};filter.focus();search4000('')
 filter.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&filter.value.trim())store700('search6000',unique([filter.value.trim().slice(0,80),...(read700('search6000')||[])]).slice(0,4))
 }
 filter.insertAdjacentHTML('afterend','<details class="filters501"><summary>Filtros rápidos</summary>'+row(['Favoritas','Nunca ouvi','Menos de 4 minutos','Sem capa','Acima de 120 bpm',...lyricsEnabled?['Com letra']:[],'Duplicadas','Sem artista','Sem álbum'].map(q=>btn('query50',q,q)).join(''))+'</details>')
 savedForLaterBR()
 }else if(a==='group'){
 const map=new Map();for(const t of tracks){const k=t[v]||'Sem identificação';map.set(k,(map.get(k)||0)+1)}
 main.innerHTML=(v==='artist'&&state.following50?.length?row(state.following50.map(x=>btn('artist50','♥ '+x,x)).join('')):'')+'<h1>'+({artist:'Artistas',album:'Álbuns',genre:'Gêneros',year:'Anos'}[v])+'</h1>'+grid([...map].sort((a,b)=>a[0].localeCompare(b[0],'pt')).map(([k,n])=>tile('subset',k,JSON.stringify([v,k]),n+' faixas')))
 }else if(a==='radio'){
 main.innerHTML=hero('RÁDIO / 24H','No ar','Canais da sua biblioteca. Com durações conhecidas, a grade acompanha o relógio.',btn('channel','▶ Mix','Mix','hot'));rack700(a)
 }else if(a==='lists'){
 main.innerHTML='<h1>Playlists</h1>'+row(btn('smart50','Por regras')+btn('create','＋ Criar playlist','','hot')+btn('import','Importar M3U'));rack700(a)
 }else if(a==='dna'){
 const f=new Map();for(const h of historyM){const t=byId.get(h.track);if(t)f.set(t.artist||'Sem artista',(f.get(t.artist||'Sem artista')||0)+h.seconds)}
 main.innerHTML=hero('DNA MUSICAL',Math.round(historyM.reduce((s,h)=>s+h.seconds,0)/60)+' min','Tempo registrado nas últimas 3.000 reproduções deste perfil.',btn('top','Mais ouvidas'))+grid([...f].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>tile('subset',k,JSON.stringify(['artist',k]),Math.round(n/60)+' min')))+btn('time30','Máquina do tempo')

 }else{
 let items=tracks,title='Biblioteca',extra=row(btn('likes','Favoritas')+btn('group','Artistas','artist')+btn('offline','Baixados')+btn('manage75','Organizar'))
 if(a==='subset'){const [key,val]=JSON.parse(v);if(key==='artist')return artist50(val);title=val;items=tracks.filter(t=>(t[key]||'Sem identificação')===val).sort((x,y)=>Number(x.number)-Number(y.number));extra=''}
 if(a==='collection'){const l=state[v];title=l.name;items=tracksFor(l.ids);extra=row(btn('batch900','Baixar playlist',v)+btn('follow900',(read700('follow')||[]).includes(v)?'Parar sincronização':'Manter offline',v)+btn('rename','Renomear',v)+btn('delete','Excluir lista',v)+btn('export','Exportar M3U',v)+btn('copy95','Duplicar',v))}
 if(['recent','top','likes','weekly','monthly','never','forgotten'].includes(a)){title={weekly:'Sua semana',monthly:'Seu mês',never:'Para descobrir',likes:'Favoritas',recent:'Recentes',top:'Mais ouvidas',forgotten:'Esquecidas'}[a];items=a==='likes'?tracksFor(likes):a==='recent'?tracksFor(unique(historyM.map(h=>h.track))):ranked(a);extra=''}
 main.innerHTML='<h1>'+esc(title)+'</h1>'+extra+row(btn('play','▶︎ Ouvir',0,'hot')+btn('random','Aleatório'))+list(items,a==='collection'?v:undefined)
 }
}
function emptyActions(){return me?.owner&&onlineMode?btn('sync','Sincronizar')+'<a href="https://drive.google.com/drive/folders/1GARfvWQ57skLDRI_ktC7R8AQ3sV0BdjT" target="_blank" rel="noreferrer">Pasta do Drive ↗</a>':btn('retry','Atualizar')}
// Favorites are a single server record, so flush snapshots in order across tracks.
let favoriteWriteFluid
function paintFavoritesFluid(ids){
 const count=document.querySelector('.rail95 [data-a=likes] small')
 if(count&&count.textContent!==String(ids.length)){
  count.textContent=String(ids.length)
  globalThis.SymplesUI?.play(count,'pop')
 }
 const active=new Set(ids)
 for(const el of document.querySelectorAll('[data-a=like]')){
  const liked=active.has(el.dataset.v)
  if(el.getAttribute('aria-pressed')===String(liked)&&el.classList.contains('liked')===liked)continue
  if(liked&&el.getClientRects().length)globalThis.SymplesUI?.play(el,'pop')
  el.textContent=liked?'♥':'♡'
  el.classList.toggle('liked',liked)
  el.setAttribute('aria-pressed',String(liked))
 }
}
function toggleFavoriteFluid(id,restore=false){
 const owner=profile,session=state,online=onlineMode,offline=offline2250
 if(restore&&likes.includes(id))return
 const before=likes,adding=!likes.includes(id)
 const job=favoriteWriteFluid?.session===session&&favoriteWriteFluid.owner===owner&&favoriteWriteFluid.online===online?favoriteWriteFluid:{owner,session,online,saved:before}
 likes=adding?[id,...likes]:likes.filter(x=>x!==id)
 paintFavoritesFluid(likes)
 if(navigator.userActivation?.isActive)navigator.vibrate?.(12)
 const valid=()=>profile===owner&&state===session&&onlineMode===online&&(online||offline===offline2250)
 if(!adding)undo95('Removida das favoritas.',()=>{if(valid())return toggleFavoriteFluid(id,true)})
 if(job.promise)return job.promise
 favoriteWriteFluid=job
 job.promise=(async()=>{
  try{
   while(valid()&&job.saved!==likes){
    const desired=likes
    try{
     if(online)await call('state',{key:'likes',value:desired})
     else if(offline)await offline(desired,job.saved)
     else throw Error('Downloads indisponíveis.')
    }catch(error){
     if(valid()){
      likes=job.saved;paintFavoritesFluid(likes)
      toast('Não foi possível salvar as favoritas. Tente novamente.')
     }
     return
    }
    if(!valid())return
    job.saved=session.likes=desired
   }
   if(valid()&&online&&likes.length>before.length)auto900()
  }finally{
   if(favoriteWriteFluid===job)favoriteWriteFluid=null
   if(valid()&&view==='likes'&&$('#songs')){
    const y=scrollY
    $('#songs').outerHTML=list(tracksFor(likes))
    window.scrollTo({top:y,behavior:'instant'});window1200()
   }
  }
 })()
 return job.promise
}
function refreshTransportFluid(){
 const button=$('#transport [data-a=toggle]'),svg=button?.querySelector('svg')
 if(!svg||!svg.querySelector('path'))return playerUI()
 const paused=audio.paused
 svg.querySelector('path').setAttribute('d',paused?'M7 4v16l13-8Z':'M8 5v14M16 5v14')
 svg.setAttribute('stroke-width',paused?'2':'4')
 button.ariaLabel=button.title=paused?'Reproduzir':'Pausar'
 syncMedia()
}
async function persist(key,value){
 if(!onlineMode&&key==='likes'&&offline2250)return offline2250(value)
 if(!onlineMode)throw Error('Conecte-se para editar o perfil.')
 await call('state',{key,value})
 if(value===null)delete state[key];else state[key]=value
 if(key.startsWith('list-')&&read700('follow')?.includes(key))auto900()
}
function configure(){
 const volume=Number(opts.volume??.85)
 for(const d of decks)d.volume=volume
 if(panNode)panNode.pan.value=Number(opts.balance||0)
 eq.forEach((node,n)=>node.gain.value=Number(opts['eq'+n]||0))
}
function sound(){
 if(!nativePlayback&&!ctx&&window.AudioContext){
 ctx=new AudioContext()
 ctx.onstatechange=audioState2500
 analyser=ctx.createAnalyser();analyser.fftSize=256
 const compressor=ctx.createDynamicsCompressor()
 eq=[32,64,125,250,500,1000,2000,4000,8000,16000].map((frequency,n)=>{const f=ctx.createBiquadFilter();f.type=n===0?'lowshelf':n===9?'highshelf':'peaking';f.frequency.value=frequency;return f})
 gains=decks.map(d=>{const g=ctx.createGain();ctx.createMediaElementSource(d).connect(g).connect(eq[0]);return g})
 panNode=ctx.createStereoPanner();eq.reduce((a,b)=>a.connect(b)).connect(compressor).connect(panNode).connect(analyser).connect(ctx.destination)
 }
 ctx?.resume().catch(()=>{});configure()
}
function saveListen(done=false){
 if(!current||!sessionStart||privateM||!onlineMode)return
 const seconds=Math.round(Math.min((Date.now()-sessionStart)/1000,[...Array(audio.played.length).keys()].reduce((s,n)=>s+audio.played.end(n)-audio.played.start(n),0)))
 sessionStart=0
 if(seconds<1)return
 historyM.unshift({track:current.id,at:Date.now(),seconds,done});historyM.length=Math.min(3000,historyM.length)
 const data={profile:profile.id,action:'listen',id:current.id,seconds,done}
 fetch('/cinema/music',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Cinema':'1'},body:JSON.stringify(data)}).catch(()=>{})
}
function playerUI(){
 if(current)$('#return900')?.remove()
 if(!current)return
 $('footer').hidden=false
 $('#now').innerHTML=cover(current)+'<button data-a="stage" class="text"><b>'+esc(current.title)+'</b><small>'+esc(current.artist||'Abrir player')+'</small></button>'
 refresh503()
 $('#transport').innerHTML=Object.entries({prev:'M6 5v14M19 5 9 12l10 7Z',toggle:audio.paused?'M7 4v16l13-8Z':'M8 5v14M16 5v14',next:'M18 5v14M5 5l10 7-10 7Z',queue:'M4 6h16M4 12h10M4 18h7M16 14v7l5-3.5Z',controls:'M4 7h4m4 0h8M4 17h9m4 0h3M8 4v6M16 14v6'}).map(([key,path])=>'<button data-a="'+key+'" class="'+(key==='toggle'?'hot':'')+'"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(key==='toggle'&&!audio.paused?4:2)+'" stroke-linecap="round" stroke-linejoin="round" fill="'+(['prev','next','toggle'].includes(key)?'currentColor':'none')+'"><path d="'+path+'"/></svg></button>').join('')
 $('#transport').querySelectorAll('button').forEach((b,n)=>{b.ariaLabel=['Anterior','Reproduzir ou pausar','Próxima','Fila','Ajustes'][n];b.title=b.ariaLabel})
 if(!privateM&&onlineMode){
 const like=document.createElement('button')
 like.dataset.a='like';like.dataset.v=current.id;like.ariaLabel='Favoritar faixa atual';like.className='fav mini95'
 like.setAttribute('aria-pressed',String(likes.includes(current.id)));like.classList.toggle('liked',likes.includes(current.id));like.textContent=likes.includes(current.id)?'♥':'♡';$('#transport').append(like)
 }
 $('#transport').insertAdjacentHTML('beforeend',btn('stage',opts?.vinyl?'Vinil':lyricsEnabled?'Letras e fila':'Player e fila','','expand503'))
 document.querySelectorAll('[data-track]').forEach(el=>el.classList.toggle('playing',el.dataset.track===current.id))
 document.body.style.setProperty('--tint','hsl('+hue(current.album||current.title)+' 47% 22%)')
 accent60(current)
 transport600()
 syncMedia()
}
function playQueue(items,n=0,offset=0,key){if(!items.length)return toast('Seleção vazia.');archive4000(items);mark700();active700=null;undoQueue1200=null;manual1200.clear();close();queue=items.slice();if(key)active700={profile:profile.id,key,queue};begin(n,offset)}
// Only the row that started playback may travel to the mini player.
let selectedArtUI
document.addEventListener('click',event=>{
 selectedArtUI=undefined
 const row=event.target.closest?.('[data-a=play],[data-a=jump]')?.closest('.song[data-track]')
 if(row&&globalThis.SymplesUI?.enabled()){
  selectedArtUI={id:row.dataset.track,art:globalThis.SymplesUI.snapshot(row.querySelector('.cover')),at:performance.now()}
 }
},true)
async function begin(n,offset=0,fade=0){
 if(!queue[n])return
 if(interrupted2500)return toast('Aguarde o fim da interrupção de áudio.')
 if(!onlineMode&&!localUrls.has(queue[n].id))return toast('Faixa indisponível offline.')
 const reloadStream=pocket500.recovering&&n===pos
 const startedAt=playStart5000=performance.now();start500(n,offset)
 const wasStage=$('dialog.stage[open]')?.className
 const old=audio;clearTimeout(fadeTimer)
 saveListen(old.ended||fade>0)
 document.body.style.setProperty('--blend-ui',fade?Math.min(12,fade)+'s':'920ms')
 const departing=current,backward=n<pos&&!(pos===queue.length-1&&n===0)
 const motion=globalThis.SymplesUI
 const source=!wasStage&&selectedArtUI?.id===queue[n].id&&performance.now()-selectedArtUI.at<800?selectedArtUI.art:null
 selectedArtUI=undefined
 const lastCover=wasStage&&motion?.snapshot($('dialog.stage[open] .jacket60 .cover'))
 pos=n;current=queue[n]
 const t=current,seq=++serial
 const ready=standbyTrack?.song===t&&!standbyTrack.deck?.error&&continuous()&&standbyTrack
 if(ready)standbyTrack=null
 else clearStandby()
 document.body.style.setProperty('--tone',hue(t.album||t.artist||t.title))
 
 sound()
 audio=nativePlayback?decks[0]:decks.find(d=>d!==old)
 audio.pause()
 const d=audio, gain=gains[decks.indexOf(d)]?.gain, previous=gains[decks.indexOf(old)]?.gain
 if(!fade||!gain)old.pause()
 if((!ready||ready.url)&&d.src.startsWith('blob:'))URL.revokeObjectURL(d.src)
 let local=ready?(ready.url||d.src):null
 if(!ready&&!localUrls.has(t.id)&&vault1200&&vault1200.owner===profile?.id&&vault1200.has(t.id)){
 try{local=await vault1200.url(t.id)}catch{if(seq!==serial)return;if(!navigator.onLine){cancel500();return toast('Cópia indisponível. Confira seus downloads.')}}
 if(seq!==serial||!pocket500.intent){if(local)URL.revokeObjectURL(local);return}
 }
 if(!ready&&localUrls.has(t.id)){
 try{local=await localUrls.get(t.id)()}catch{if(seq===serial){cancel500();playerUI();toast('Download indisponível.')}return}
 if(seq!==serial||!pocket500.intent){URL.revokeObjectURL(local);return}
 }
 d.preload='auto'
 const target60=local||cached60(t)||'/cinema/music?action=stream&id='+encodeURIComponent(t.id)
 keepPrevious(departing)
 if(reloadStream||d.error||d.src!==new URL(target60,location.href).href){
  d.src=target60
  if(offset>0)try{d.currentTime=offset}catch{}
 }else if(d.currentTime!==offset)d.currentTime=offset
 if(gain){
 const at=ctx.currentTime
 gain.cancelScheduledValues(at);previous.cancelScheduledValues(at)
 const target=opts.normalize&&Number.isFinite(parseFloat(t.gain))?Math.min(1.8,10**(parseFloat(t.gain)/20)):1
 gain.setValueAtTime(fade?0:target,at)
 if(fade){
 gain.linearRampToValueAtTime(target,at+fade);previous.setValueAtTime(previous.value,at);previous.linearRampToValueAtTime(0,at+fade)
 overlapTrack={old,target}
 fadeTimer=setTimeout(()=>{finishOverlap();stageNext(queue[pos+1],serial)},fade*1000)
 }
 }
 d.onloadedmetadata=()=>{
 if(seq!==serial||!isFinite(d.duration))return
 if(offset>0)d.currentTime=Math.min(offset,d.duration)
 syncMedia(true)
 if(!t.duration&&me?.owner&&onlineMode){
 t.duration=Math.round(d.duration)
 call('duration',{id:t.id,seconds:t.duration}).catch(()=>{}).then(()=>lyrics151(t))
 }else if(!document.hidden)void lyrics151(t)
 if(!document.hidden&&me?.owner&&onlineMode&&!privateM&&!navigator.connection?.saveData&&!t.manual&&!t.inspected&&['mp3','flac','m4a'].includes(t.ext)){
 t.inspected=true
 setTimeout(()=>{if(current===t&&!document.hidden)tags(t,true).catch(()=>{})},1200)
 }
 }
 d.onended=()=>{if(seq===serial&&d.ended&&!expired500())next(true)}
 d.oncanplay=()=>{if(seq===serial)clearTimeout(pocket500.stall)}
 d.onseeked=d.onratechange=()=>{if(seq===serial)updatePosition(true)}
 let warming=false,firstMs=0,waitAt=0,stalls=0,totalWait=0,reported=false
 const reportQuality=failed=>{
  if(reported||seq!==serial||privateM||!onlineMode||!profile||!navigator.onLine||localUrls.has(t.id))return
  reported=true
  call('quality',{app:'Music',build:'stable-02',metrics:[firstMs?1:0,firstMs,stalls,Math.round(totalWait),0,0,pocket500.tries||0,failed?1:0]}).catch(()=>{})
 }
 d.onwaiting=d.onstalled=()=>{
  if(seq!==serial||d.paused)return
  if(firstMs&&!d.seeking&&!waitAt&&d.readyState<3){waitAt=performance.now();stalls++}
  if(d.readyState<3)stall500(seq)
 }
 d.onplaying=()=>{if(seq===serial&&!d.paused){if(!firstMs)firstMs=Math.max(1,Math.round(performance.now()-startedAt))
 if(waitAt){totalWait+=performance.now()-waitAt;waitAt=0}
 playing500(seq);if(!warming){warming=true;warm60(queue[pos+1],seq)}syncMedia(true)}}
 d.onplay=()=>{if(seq===serial){sessionStart||=Date.now();refreshTransportFluid()}}
 d.onpause=()=>{if(seq===serial){
 if(!d.paused||d.seeking)return
 // An explicit system interruption is distinct from a lock-screen pause.
 if(!d.ended&&!d.error&&pocket500.intent&&(interrupted2500||navigator.audioSession?.state==='interrupted')){
  audioState2500()
  remember75()
  return
 }
 if(!d.ended&&!d.error&&!pocket500.recovering&&pocket500.intent)fault1200('Pausa externa ou do sistema')
 if(!d.ended&&!d.error&&!pocket500.recovering){cancel500();remember75();checkpoint(true);holdPausedSession()}
 refreshTransportFluid()
 }}
 let triedDirect=false
 d.onerror=async()=>{
  if(seq!==serial||!d.error||!pocket500.intent)return
  const code=d.error.code
  lastFault50='Código '+code+' · '+new Date().toLocaleTimeString('pt-BR')
  const live=()=>seq===serial&&pocket500.intent
  const fail=message=>{if(live()){reportQuality(true);cancel500();old.pause();toast(message);playerUI()}}
  if(!onlineMode||localUrls.has(t.id))return fail('Não foi possível abrir a cópia local desta faixa.')
  if(!navigator.onLine){retry500(seq);return}
  if(triedDirect)return fail('O navegador não conseguiu decodificar o áudio desta faixa.')
  triedDirect=true
  const at=d.currentTime||pocket500.at||0
  // A failed range or stale offline URL can also produce MEDIA_ERR_SRC_NOT_SUPPORTED.
  const small=Number(t.bytes)>0&&Number(t.bytes)<=16000000
  const url='/cinema/music?action=stream&id='+encodeURIComponent(t.id)
  const ctrl=fetch60=new AbortController()
  const deadline=setTimeout(()=>ctrl.abort(),20000)
  try{
   const r=await fetch(url,{cache:'no-store',signal:ctrl.signal,headers:small?{}:{Range:'bytes=0-0'}})
   if(!live()){await r.body?.cancel();return}
   if(!r.ok||!small||r.status!==200||Number(r.headers.get('Content-Length'))>16000000){
    await r.body?.cancel()
    lastFault50+=' · HTTP '+r.status
    if(r.status===401)return fail('Sessão expirada. Entre novamente no Music.')
    if(r.status===403)return fail('Selecione novamente seu perfil ou confira as permissões.')
    if(r.status===404)return fail('Faixa ausente do catálogo. Atualize a biblioteca.')
    if(r.status===429||r.status>=500){retry500(seq);return}
    if(!r.ok)return fail('O Drive não entregou a faixa. Confira o acesso ao arquivo.')
    if(code===2){retry500(seq);return}
    return fail('Não foi possível decodificar esta faixa neste aparelho.')
   }
   const blob=await r.blob()
   if(!live())return
   if(!blob.size||blob.size>16000000||!blob.type.startsWith('audio/'))return fail('Resposta de áudio inválida. Confira o arquivo no Drive.')
   if(d.src.startsWith('blob:'))URL.revokeObjectURL(d.src)
   offset=at
   d.src=URL.createObjectURL(blob)
   if(at)d.currentTime=at
   d.play().catch(()=>{if(live()&&!d.error)fail('Toque em reproduzir para retomar.')})
  }catch{if(live())retry500(seq)}
  finally{clearTimeout(deadline)}
 }
 d.ontimeupdate=()=>{
 if(seq!==serial||!isFinite(d.duration))return
 if(!reported&&firstMs&&performance.now()-startedAt>=30000)reportQuality(false)
 if(active700&&Date.now()-(active700.saved||0)>10000){active700.saved=Date.now();mark700()}
 if(expired500())return
 if(!document.hidden&&!d.paused&&queue[n+1]&&!privateM&&d.duration-d.currentTime<=7&&d.duration>20&&announced1200!==seq){
 announced1200=seq;island600('A seguir · '+queue[n+1].title)
 }
 if(d.currentTime>0){t.resume60=d.currentTime;pocket500.at=d.currentTime}
 updatePosition()
 if(!document.hidden){
 const bar=$('#seek')
 if(!document.hidden&&d.duration>0){
  const pct=Math.round(1000*d.currentTime/d.duration)/10+'%'
  if(bar.dataset.progress!==pct){bar.dataset.progress=pct;bar.closest('footer')?.style.setProperty('--progress6000',pct)}
 }
 if(+bar.max!==d.duration)bar.max=d.duration
 if(!bar.matches(':active'))bar.value=d.currentTime
 const et=$('footer time'),tt=$('footer time:last-child')
 if(et.textContent!==fmt(d.currentTime))et.textContent=fmt(d.currentTime)
 if(tt.textContent!==fmt(d.duration))tt.textContent=fmt(d.duration)}
 const left=d.duration-d.currentTime,seconds=Math.min(opts.vinyl?3:12,fade2(pos),d.duration/3,(+queue[n+1]?.duration||Infinity)/3)
 if(ctx&&continuous()&&!document.hidden&&standbyTrack?.song===queue[pos+1]&&standbyTrack?.deck?.readyState>=3&&!standbyTrack.deck?.error&&!d.seeking&&sleepTracks120!==1&&seconds>0&&left<=seconds&&left>0&&!d.paused&&repeat!==1&&(queue[n+1]||repeat===2)){if(sleepTracks120>1)sleepTracks120--;begin((pos+1)%queue.length,0,left)}
 }
 d.play().catch(()=>{if(seq===serial&&!d.error&&!pocket500.recovering){cancel500();toast('Toque em reproduzir para iniciar.')}})
 remember75();playerUI();if(wasStage){bedNext2250=wasStage.includes('bed2250');stage();for(const c of ['frame75','car120','cinema6000','tv6000','night6500','wide6500','tv6500'])if(wasStage.includes(c)){const opened=$('.stage[open]');opened.classList.add(c);if(c==='car120')car500(opened)}}
 // Playback has already started. Visual transitions neither gate play() nor
 // move either audio element, including the native lock-screen path.
 if(motion?.enabled()&&departing!==t){
  const stageView=$('dialog.stage[open]')
  const target=stageView?.querySelector('.jacket60 .cover')||$('#now .cover')
  const dir=backward?'prev':'slide'
  if(source)motion.land(source,target)
  else if(lastCover&&fade)motion.land(lastCover,target,{duration:Math.min(1250,fade*1000),dissolve:true})
  else if(!stageView?.classList.contains('vinyl'))motion.play(target,dir)
  motion.play(stageView?.querySelector('h2')||$('#now .text'),dir,30)
  motion.play(stageView?.querySelector('h2 + p'),'fade',60)
  if(stageView&&departing?.album!==t.album)motion.play(stageView.querySelector('.jacket60'),dir)
 }
}
function next(auto=false){
 if(auto&&sleepTracks120>0&&--sleepTracks120===0){pause500();toast('Sessão encerrada.');return}
 if(!current)return
 if(auto&&repeat===1)return begin(pos)
 if(auto&&!navigator.onLine&&onlineMode&&repeat!==1&&!privateM){
  const ready=t=>hot60.has(t.id)||vault1200?.has(t.id)||localUrls.has(t.id)
  const target=queue.findIndex((t,i)=>i>pos&&ready(t))
  if(target>pos+1){toast('Sem rede · próxima faixa disponível');return begin(target)}
 }
 if(queue[pos+1])return begin(pos+1)
 if(flowMode&&auto&&(audio.duration<1||!isFinite(audio.duration)))return
 if(flowMode){queue=radio500();if(queue.length>1&&queue[0]===current)queue.push(queue.shift());return begin(0)}
 if(repeat===2)return begin(0)
 saveListen(true);audio.pause();playerUI()
}
function pauseLocal6000(){
 if(link2&&!link2.host)unlink2()
 pause500()
}
function toggle(){
 if(pocket500.recovering||!audio.paused)return pauseLocal6000()
 resume500()
}
$('#seek').oninput=e=>audio.currentTime=Number(e.target.value)
let mediaTrack,lastPosition=0
function updatePosition(force=false){
 if(!navigator.mediaSession||!Number.isFinite(audio.duration)||audio.duration<=0)return
 if(!force&&performance.now()-lastPosition<(document.hidden?5000:1000))return
 lastPosition=performance.now()
 try{navigator.mediaSession.setPositionState?.({duration:audio.duration,playbackRate:audio.playbackRate,position:Math.min(audio.currentTime,audio.duration)})}catch{}
}
function seekMedia(at){
 if(Number.isFinite(audio.duration)&&Number.isFinite(at))audio.currentTime=Math.max(0,Math.min(audio.duration,at))
 updatePosition(true)
}
function syncMedia(force=false){
 const session=navigator.mediaSession
 if(!session||!current)return
 const hidden500=privateM||localStorage.getItem('hide500')==='1'
 const key=[current.id,current.title,current.artist,current.album,hidden500].join('|')
 if(force||mediaTrack!==key){
  mediaTrack=key
  try{
   const src=hidden500?null:picture50(current)
   const artwork=src?[{src,sizes:'any'}]:[192,512].map(n=>({src:'/music'+n+'.png',sizes:n+'x'+n,type:'image/png'}))
   session.metadata=new MediaMetadata(hidden500?{title:'Symples Music',artwork}:{title:current.title,artist:current.artist||'Symples Music',album:current.album||'',artwork})
  }catch{try{session.metadata=new MediaMetadata({title:hidden500?'Symples Music':current.title,artist:hidden500?'':current.artist||''})}catch{mediaTrack=null}}
  for(const [k,f] of Object.entries({play:resume500,pause:pauseLocal6000,stop:()=>{pauseLocal6000();seekMedia(0);remember75()},
   nexttrack:()=>next(),previoustrack:()=>audio.currentTime>5?seekMedia(0):begin(Math.max(0,pos-1)),seekto:e=>seekMedia(e.seekTime),seekforward:e=>seekMedia(audio.currentTime+(e.seekOffset||10)),seekbackward:e=>seekMedia(audio.currentTime-(e.seekOffset||10))}))try{session.setActionHandler(k,f)}catch{}
 }
 try{session.playbackState=audio.paused||audio.ended?'paused':'playing'}catch{}
 updatePosition(true)
}
function restoreOutput(){
 expired500()
 if(pocket500.recovering&&navigator.onLine&&!pocket500.retry)recover500()
 else if(current&&pocket500.intent&&!audio.paused&&!audio.ended&&audio.readyState<3&&!pocket500.stall)stall500(serial)
 if(!interrupted2500&&pocket500.intent&&!audio.paused&&ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
 syncMedia(true)
}
function holdPausedSession(){
 if(!current||!audio.paused||audio.ended||audio.error||pocket500.recovering)return
 syncMedia(!navigator.mediaSession?.metadata)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)holdPausedSession()})
document.addEventListener('freeze',holdPausedSession)
document.addEventListener('resume',()=>{audioState2500();restoreOutput()})
window.addEventListener('pagehide',holdPausedSession)
navigator.audioSession?.addEventListener?.('statechange',holdPausedSession)
window.addEventListener('pageshow',restoreOutput)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)restoreOutput()})
window.addEventListener('focus',restoreOutput)
window.addEventListener('online',()=>{if(!pocket500.retry)recover500()})

window.addEventListener('pagehide',()=>saveListen(audio.ended))
function scenery(dialog,room){
 if(room==='Minimal'||room==='Vinil')return
 const surface=document.createElement('canvas')
 surface.className='scenery';surface.width=800;surface.height=450;surface.ariaHidden='true'
 dialog.prepend(surface)
 const g=surface.getContext('2d')
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function glow(x,y,r,color){
  const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,'transparent')
  rect(x-r,y-r,2*r,2*r,grad)
 }
 function draw(){
  if(!dialog.open)return
  if(dialog.matches('.bed2250,.car120')||!surface.getClientRects().length)return
  const t=performance.now()/1000
  g.clearRect(0,0,800,450)
  if(room==='Apartamento 23h'||room==='Neon'){
   glow(630,130,130,'#fd879b')
   for(let i=0;i<32;i++){
    const y=140+(i*71%150)
    rect(i*26,y,26,450-y,'#0a1024')
    for(let j=0;j<12;j++)if((i+j*7)%4)rect(i*26+4+(j%2)*11,y+7+Math.floor(j/2)*15,6,6,j%3?'#ffe0ab88':'#71d8ff99')
   }
   for(let i=0;i<9;i++)rect((900+t*42+i*113)%900-60,352+i%2*14,30,2,i%2?'#ff506f':'#8eeaff')
   if(room==='Apartamento 23h'){for(let x=100;x<800;x+=200)rect(x,0,7,450,'#080714');rect(0,345,800,8,'#080714')}
   if(weather?.precipitation>0)for(let j=0;j<130;j++)rect(j*63%800,(j*71+t*220)%450,1,9,'#ceeaff66')
  }else if(room==='Oceano'){
   glow(630,202,160,'#ffd39a')
   rect(0,230,800,220,'#0b3f54')
   for(let i=0;i<410;i++)rect((i*59+t*18)%850-30,230+i*37%220,8+i%22,1,i%3?'#81d2da66':'#fbc999aa')
  }else if(room==='Lareira'||room==='Café'){
   for(const x of [85,690]){
    if(room==='Café'){
     rect(x-35,294,80,49,'#e7bc89');rect(x-40,343,97,6,'#fff1cf')
     for(let i=0;i<14;i++)glow(x+Math.sin(i*.5+t)*10,286-(i*8+t*24)%112,15,'#fff5e63d')
    }else{
     for(let j=0;j<40;j++)glow(x+Math.sin(t+j)*56,406-(t*65+j*13)%135,40,'#ff661c91')
     rect(x-73,404,150,20,'#32180f')
    }
   }
  }else if(room==='Estúdio'){
   for(let j=0;j<40;j++)rect(j*20,450,15,-35-90*(1+Math.sin(j*3+t*3)),'#45efb385')
  }else{
   for(let i=0;i<6;i++)glow(400+385*Math.sin(t*.2+i),225+175*Math.cos(t*.4+i),225,i%2?'#34deb288':'#967dff88')
  }
 }
 render2500(dialog,draw,true)
}
function stage(lyricsOnly=false){
 const vinylMode=opts.vinyl&&lyricsOnly!==true
 const t=current
 const d=modal(deck60(t)+'<h2>'+esc(t.title)+'</h2><p>'+esc(t.artist)+'</p><canvas width="560" height="64"></canvas>'+(vinylMode?'':'<button data-a="words95" aria-pressed="false">Letras</button><p id="line"></p>')+transport60(),'stage'+(vinylMode?' vinyl':''))
 const canvas=d.querySelector('canvas'),paint=canvas.getContext('2d'),line=d.querySelector('#line')
 const tick151=lyricsEnabled&&line?mount151(d,t,line):null
 d.dataset.disc=saved75('disc')||0
 d.dataset.room=opts.room||'Aurora'
 d.style.setProperty('--tone',rooms[d.dataset.room]?.[0]??hue(t.album))
 d.insertAdjacentHTML('beforeend','<details class="extras60"><summary>Ajustes da sessão</summary>'+row(btn('tools120','Modos')+btn('timer3000','Temporizador')+btn('connect50','Dispositivos')+btn('notes75','Encarte',t.id))+'</details>')
 if(vinylMode){
 const options=document.createElement('select')
 options.setAttribute('aria-label','Acabamento do toca-discos')
 const styles=['Obsidian','Studio','Crystal','Heritage','Minimal','Midnight']
 options.innerHTML=styles.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
 options.value=String(saved75('finish400')??3)
 d.dataset.finish=options.value
 options.onchange=()=>{d.dataset.finish=options.value;if(!privateM)localStorage.setItem(journalKey75('finish400'),options.value)}
 d.querySelector('.extras60').append(options)
 }
 layout152(d,t)
 if(lyricsOnly===true){d.classList.add("words95");d.querySelector("[data-a=words95]")?.setAttribute("aria-pressed","true")}
 d.oncancel=e=>{e.preventDefault();collapseStageUI(d)}
 stage2250(d)
 rehearsal400(d,t)
 controls2000(d,t)
 organize3000(d)
 if(!vinylMode)scenery(d,d.dataset.room)
 const needle=d.querySelector('.arm60'),scrub=d.querySelector('.seek60')
 scrub.oninput=()=>seekMedia(Number(scrub.value))
 const bins=new Uint8Array(128),playButton=d.querySelector('[data-a=toggle]')
 const elapsed=d.querySelector('.elapsed60'),total=d.querySelector('.total60')
 function frame(){
 if(!d.open)return
 if(!document.hidden){
 const playing=!audio.paused&&!audio.ended
 d.classList.toggle('spinning60',playing)
 if(playButton.ariaLabel!==(playing?'Pausar':'Reproduzir'))playButton.ariaLabel=playing?'Pausar':'Reproduzir'
 const duration=Number.isFinite(audio.duration)?audio.duration:0
 if(+scrub.max!==(duration||1))scrub.max=duration||1
 if(!scrub.matches(':active'))scrub.value=audio.currentTime
 const now=d.dataset.preview5000||fmt(audio.currentTime),end=fmt(duration)
 if(elapsed.textContent!==now)elapsed.textContent=now
 if(total.textContent!==end)total.textContent=end
 if(vinylMode&&!d.querySelector('.real4000'))needle.style.transform='rotate('+(duration?12+19*audio.currentTime/duration:0)+'deg)'
 tick151?.()
 if(playing&&!vinylMode&&analyser&&!economical2500()&&canvas.getClientRects().length){
 analyser.getByteFrequencyData(bins);d.style.setProperty("--beat",String(bins[3]/255));paint.clearRect(0,0,560,64)
 for(let j=0;j<70;j++){paint.fillStyle='hsl('+(j+310)+' 90% 75%)';const h=bins[j]/4;paint.fillRect(j*8,32-h/2,5,h)}
 }
 }
 }
 render2500(d,frame,false)
}
function controls(){
 const range=(k,title,min,max,s,def)=>'<label>'+title+'<input name="'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+s+'" value="'+esc(opts[k]??def)+'"></label>'
 const d=modal('<h2>Som e reprodução</h2><p>'+ (nativePlayback?'Saída nativa · recomendada com tela bloqueada. Equalizador e transições ficam no Estúdio.':'Estúdio · equalizador e transições. Se o áudio sumir ao bloquear, use a saída nativa.')+'</p>'+btn('output30',nativePlayback?'Ativar Estúdio':'Usar saída nativa')+row(Object.keys(presets).map(k=>btn('preset',k,k)).join(''))+range('balance','Balanço L / R',-1,1,.05,0)+range('volume','Volume',0,1,.01,.85)+'<label>Compensar volume com ReplayGain<input type="checkbox" name="normalize" '+(opts.normalize?'checked':'')+'></label><details><summary>Equalizador</summary><svg class="curve60" viewBox="0 0 312 120" role="img" aria-label="Ganho por banda de frequência"></svg>'+[32,64,125,250,500,1000,2000,4000,8000,16000].map((f,i)=>range('eq'+i,f+' Hz',-12,12,1,0)).join('')+'</details>'+btn('timer3000','Temporizador')+(localStorage.getItem('music-output')?btn('auto3000','Saída automática na próxima abertura'):'')+row(btn('repeat',['Sem repetição','Repetir faixa','Repetir fila'][repeat])+btn('apply','Salvar','','hot')))
 if(nativePlayback){
  for(const el of d.querySelectorAll('details,[data-a=preset],input[name=balance],input[name=normalize],input[name=fade]'))(el.closest('label')||el).hidden=true
 }
 graph60(d);studio152(d)
 if(!nativePlayback){
  const before=presets.Neutro.map((_,i)=>opts['eq'+i]||0)
  const compare=document.createElement('button');compare.textContent='Audio Lab · comparar com o som original'
  compare.type='button'
  compare.onclick=()=>{
   const swap=before.splice(0,before.length,...before.map((_,i)=>opts['eq'+i]||0))
   swap.forEach((g,i)=>{opts['eq'+i]=g;const input=d.querySelector('[name=eq'+i+']');if(input)input.value=g})
   compare.textContent=compare.dataset.side?'Audio Lab · ouvir A':'Audio Lab · ouvir B';compare.dataset.side=compare.dataset.side?'':'B';configure();graph60(d)
  }
  d.querySelector('h2').after(compare)
 }
 d.querySelector('h2').insertAdjacentHTML('afterend',btn('pocket500','Reprodução em segundo plano'))
 transitionPanel(d)
 d.oninput=e=>{const el=e.target;if(el.name==='minutes')return;opts[el.name]=el.type==='checkbox'?el.checked:Number(el.value);configure();graph60(d);if(el.name==='fade')el.parentElement.firstChild.textContent='Transição · '+el.value+' s'}
}
function refresh503(){
 const panel=$('.home50 .next152')
 if(!panel)return
 const index=[...panel.querySelectorAll('button')].indexOf(document.activeElement)
 const template=document.createElement('template')
 const sleeveKey=$('.home50 .sleeve50')?.dataset.v
 const featured=byId.get(saved75('featured'))||tracks.find(t=>albumKey50(t)===sleeveKey)
 template.innerHTML=hero152(featured)
 const next=template.content.firstElementChild
 if(!next){panel.remove();return}
 if(next.innerHTML===panel.innerHTML)return
 panel.replaceWith(next)
 if(index>=0)(next.querySelectorAll('button')[index]||next.querySelector('button'))?.focus({preventScroll:true})
}
function showQueue(first=Math.max(0,pos-4)){
 refresh503()
 const upcoming=queue.slice(current?pos+1:0),seconds=upcoming.reduce((s,t)=>s+(Number(t.duration)||0),0)
 const info=upcoming.length?'<p>A seguir · '+upcoming.length+(seconds&&upcoming.every(t=>+t.duration>0)?' · '+Math.ceil(seconds/60)+' min':'')+'</p>':''
 const dialog=modal('<h2>Fila</h2>'+(!privateM&&read700('queues4000')?.length?btn('queues4000','Filas anteriores'):'')+info+(seconds?'<small>Fim estimado às '+new Date(Date.now()+1000*(seconds+Math.max(0,(audio.duration||0)-audio.currentTime))).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</small>':'')+row((queue.length?btn('saveQueue150','Salvar como playlist'):'')+btn('mixQueue','Misturar próximas')+btn('smart1200','Intercalar artistas')+btn('undo1200','Desfazer')+btn('room1200','Ouvir juntos')+btn('controls','Ajustes'))+(queue.length?(first?btn('queuePage1200','Anteriores',Math.max(0,first-60)):'')+queue.slice(first,first+60).map((t,n)=>song(t,n+first,true)).join('')+(first+60<queue.length?btn('queuePage1200','Próximas',first+60):''):'<p>Escolha uma música para iniciar a fila.</p>'),'queue75');for(const el of dialog.querySelectorAll('[data-a=jump]'))el.draggable=true}
function account(){navigate('profile95')}
function more(t,anchor){
 const details=[t.artist,t.album,t.genre,t.year,t.composer,t.label,t.isrc,t.bpm&&t.bpm+' BPM',t.duration&&Math.round(t.bytes*8/t.duration/1000)+' kbps',t.ext,t.bytes?Math.round(t.bytes/1e5)/10+' MB':'',fmt(t.duration)].filter(Boolean).map(esc).join(' · ')
 const mainActions=btn('append','Adicionar à fila',t.id)+btn('addList','Salvar em playlist',t.id)+btn('artist50','Ver artista',t.artist)+btn('album30','Ver disco',albumKey50(t))+btn('station50','Iniciar rádio',t.id)+(onlineMode&&me.owner?btn('download','Guardar offline',t.id):'')+(view==='collection'?btn('delSong','Remover desta playlist',t.id):'')
 const other=btn('share3000','Compartilhar nome e artista',t.id)+btn('timer3000','Temporizador')+(privateM?'':btn('memory2000','Memória musical',t.id))+(onlineMode?btn('addParty30','Sugerir na fila da casa',t.id)+btn('wave30','Analisar áudio',t.id):'')+(onlineMode&&me.owner?btn('recognize51','Reconhecer música',t.id)+btn('edit','Editar dados',t.id)+btn('tags','Ler tags do arquivo',t.id):'')+(t.film?'<a target="_blank" rel="noreferrer" href="'+playOrigin153+'/?musicFilm='+encodeURIComponent(t.film)+'">Ver filme</a>':'')
 menu900(anchor,'<strong class="caption900">'+esc(t.title)+'</strong>'+mainActions+'<details><summary>Mais ações</summary>'+other+'</details><details><summary>Informações e créditos</summary><p>'+details+'</p></details>','Opções de '+t.title,'actions75')

}
function edit(t,data=t){
 const d=modal('<h2>Editar faixa</h2>'+(data.release?cover(data):'')+row(btn('identify','Buscar no MusicBrainz',t.id))+'<div id="matches"></div><details><summary>Capa</summary><label>Trocar capa<input id="image50" type="file" accept="image/jpeg,image/png,image/webp"></label></details><form>'+Object.entries({title:'Título',artist:'Artista',album:'Álbum',year:'Ano',genre:'Gênero',number:'Faixa',total:'Faixas no álbum',disc:'Disco',composer:'Compositor',albumArtist:'Artista do álbum',label:'Gravadora',producer:'Produção',isrc:'ISRC',bpm:'BPM',film:'Título do filme relacionado'}).map(([k,l])=>(k==='number'?'<details><summary>Créditos e dados técnicos</summary>':'')+field(k,l,data[k])).join('')+'</details><label>Importar LRC ou TXT<input type="file" id="lrc151" accept=".lrc,.txt"></label><label>Letra própria ou autorizada · texto ou LRC<textarea name="lyrics" rows="6">'+esc(data.lyrics)+'</textarea></label><button class="hot">Salvar</button></form>','editor75')
 const saveCrop2=crop2(d,t)
 if(!lyricsEnabled){
  for(const x of d.querySelectorAll('#lrc151,[name=lyrics]'))x.closest('label').remove()
 }else{
 const exportLrc=document.createElement('button')
 exportLrc.type='button';exportLrc.textContent='Exportar LRC'
 exportLrc.onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([d.querySelector('[name=lyrics]').value],{type:'text/plain;charset=utf-8'}))
  a.download=t.title+'.lrc';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 d.querySelector('#lrc151').after(exportLrc)
 d.querySelector('#lrc151').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  if(f.size>96000)return toast('Arquivo muito grande')
  const text=await f.text()
  if(text.length>24000)return toast('Limite de 24 mil caracteres')
  d.querySelector('[name=lyrics]').value=text
 }

 if(t.id===current?.id){
  const area=d.querySelector('textarea'),mark=document.createElement('button')
  mark.type='button';mark.textContent='Marcar tempo da linha atual'
  mark.onclick=()=>{
   if(current?.id!==t.id)return toast('Volte à faixa em edição')
   const start=area.value.lastIndexOf('\n',area.selectionStart-1)+1
   const stamp='['+String(Math.floor(audio.currentTime/60)).padStart(2,'0')+':'+(audio.currentTime%60).toFixed(2).padStart(5,'0')+']'
   area.setRangeText(stamp,start,start+(area.value.slice(start).match(/^\[[0-9:.]+\]/)?.[0]?.length||0),'end')
   const next=area.value.indexOf('\n',area.selectionEnd)
   area.selectionStart=area.selectionEnd=next===-1?area.value.length:next+1
  }
  area.parentNode.after(mark)
 }
 }
 d.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 try{const input=Object.fromEntries(new FormData(e.target));if(!input.title.trim())return toast('Informe um título.')
 await saveCrop2()
 Object.assign(t,await call('edit',{id:t.id,data:{...data,...input}}));navigate(view,arg);playerUI()}catch(err){toast(err.message)}
 }
}
async function scanTags(epoch,only=tracks){
 for(const t of only.filter(t=>!t.manual&&!t.inspected&&!sessionStorage.getItem('tag-attempt:'+t.id)&&(!t.tagScan||!t.picture)&&['mp3','flac','m4a'].includes(t.ext)&&t.bytes<70000000).slice(0,12)){
  await new Promise(resolve=>setTimeout(resolve,1700))
  if(epoch!==libraryEpoch||document.hidden||!onlineMode||privateM)return
  if(t.manual||t.inspected||(t.tagScan&&t.picture)||!audio.paused||sessionStorage.getItem('tag-attempt:'+t.id))continue
  sessionStorage.setItem('tag-attempt:'+t.id,'1')
  try{await Promise.race([tags(t,true,true),sleep51(6500)])}catch{}
 }
}
async function tags(t,auto=false,background=false){
 if(cap&&total+(+t.bytes||0)-(files.find(x=>x.id===t.id&&x.owner500===owner)?.bytes||0)>cap)throw Error('Limite de downloads atingido.')
 if(t.bytes>70000000)throw Error('Arquivo acima de 70 MB. Edite manualmente.')
 if(!window.jsmediatags)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/tags.js';s.onload=ok;s.onerror=no;document.head.append(s)})
 const res=await fetch('/cinema/music?action=stream&id='+encodeURIComponent(t.id),auto?{headers:{Range:'bytes=0-262143'}}:{})
 if(auto&&res.status!==206&&(!Number(res.headers.get('Content-Length'))||Number(res.headers.get('Content-Length'))>262144)){await res.body?.cancel();return}
 if(!res.ok)throw Error('Não foi possível ler a faixa.')
 const blob=await res.blob()
 const info=await new Promise((ok,no)=>window.jsmediatags.read(blob,{onSuccess:r=>ok(r.tags),onError:()=>no(Error('Tags indisponíveis neste formato.'))}))
 const parts=String(info.track||'').split('/')
 const pic=info.picture
 if(pic&&!art.has(t.id)&&!t.picture&&pic.data?.length<4000000&&/^image\/(png|jpeg|webp)$/.test(pic.format))art.set(t.id,URL.createObjectURL(new Blob([new Uint8Array(pic.data)],{type:pic.format})))
 if(pic&&pic.data?.length<4000000&&!t.picture&&art.has(t.id)&&me.owner)await saveArt50(t,new Blob([new Uint8Array(pic.data)],{type:pic.format}),false).catch(()=>{})
 const found={...t,embedded:info.lyrics?.lyrics||info.USLT?.data?.lyrics||info.ULT?.data?.lyrics||t.embedded,bpm:info.TBPM?.data||t.bpm,isrc:info.TSRC?.data||t.isrc,label:info.TPUB?.data||t.label,albumArtist:info.TPE2?.data||t.albumArtist,tagScan:"1",composer:info.composer||info.TCOM?.data||t.composer,disc:info.disc||info.TPOS?.data||t.disc,title:info.title||t.title,album:info.album||t.album,artist:info.artist||t.artist,genre:info.genre||t.genre,year:info.year||t.year,number:parts[0],total:parts[1],gain:info.REPLAYGAIN_TRACK_GAIN?.data||t.gain}
 if(!auto)return edit(t,found)
 if(!info.title)delete found.title;if(!info.artist)delete found.artist;if(!info.album)delete found.album
 if((!background&&current!==t)||!onlineMode||!me.owner)return
 const data=await call('enrich',{id:t.id,data:found})
 Object.assign(t,data)
 if(current===t){playerUI();syncMedia(true)}
}
async function vault(t,batch,manage=false){
 const d=modal('<h2>'+ (t?'Guardar neste aparelho':'Biblioteca offline')+'</h2><p>Use a mesma frase de acesso para as faixas deste aparelho. A cópia é criptografada e pode ser removida pelo navegador. Guarde sua frase em segurança. Novos downloads pedem uma nova validação do perfil após 30 dias. O acesso offline não permite revogação imediata.</p>'+field('pass','Frase com pelo menos 10 caracteres','','password')+row(btn('unlock',t?'Guardar':'Abrir','','hot')+btn('clearCache','Apagar downloads')))
 const enroll=manage&&window.PublicKeyCredential&&navigator.credentials&&profile?.id&&!privateM
 let passkey=false
 if(enroll)d.querySelector('label').insertAdjacentHTML('afterend','<label><input type="checkbox" id="enroll1200"> Ativar chave de acesso neste aparelho (requer PRF)</label>')
 if(window.PublicKeyCredential&&localStorage.getItem('key1200')){
 const btn=document.createElement('button');btn.textContent='Usar chave de acesso';btn.onclick=()=>{passkey=true;d.querySelector('[data-a=unlock]').click()};d.append(btn)
 }
 if(t){
 const pause=document.createElement('button');pause.textContent='Pausar download';pause.hidden=true;pause.className='pause1200'
 pause.onclick=()=>{d.halt=true;pause.textContent='Pausando…'}
 d.append(pause)
 }
 d.querySelector('[data-a=clearCache]').onclick=async()=>{if(vaultBusy900||unlock900?.busy)return toast('Aguarde o fim do download.');if(confirm('Remover todas as músicas offline deste aparelho?')){lock1200();localStorage.removeItem('key1200');await caches.delete('downloads15');for(const k of Object.keys(localStorage))if(k.startsWith('music75:')&&k.endsWith(':vc:offline'))localStorage.removeItem(k);location.reload()}}
 d.querySelector('[data-a=unlock]').onclick=async e=>{
 const b=e.currentTarget;b.disabled=true
 try{
 if(unlock900?.busy||vaultBusy900)throw Error('Aguarde a sincronização em curso.')
 vaultBusy900=b;unlock900=null
 const pass=d.querySelector('input').value;d.querySelector('input').value='';if(!passkey&&pass.length<10)throw Error('Use ao menos 10 caracteres.')
 const cache=await caches.open('downloads15')
 const enc=new TextEncoder(),base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 const salt=await cache.match('/_salt'),bytes=salt?await salt.arrayBuffer():crypto.getRandomValues(new Uint8Array(16))
 const key=passkey?await passkey1200():await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes,iterations:600000},base,{name:'AES-GCM',length:256},!!d.querySelector('#enroll1200')?.checked,['encrypt','decrypt'])
 async function put(url,input){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,input)
 await cache.put(url,new Response(new Blob([iv,cipher])))
 }
 async function get(url){
 const raw=new Uint8Array(await (await cache.match(url)).arrayBuffer())
 return crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.slice(12))
 }
 let files=[]
 if(await cache.match('/_index'))files=JSON.parse(new TextDecoder().decode(await get('/_index')))
 index700(files)
 if(manage===true){
 if(profile.kids||(JSON.parse(profile.options||'{}').age??18)<18)throw Error('Disponível para adultos.')
 if(!files.some(f=>f.owner500===profile.id))throw Error('Baixe ao menos uma música neste perfil primeiro.')
 if(d.querySelector('#enroll1200')?.checked&&!passkey)await passkey1200(key)
 await sync2250(profile.id,get,put,cache,files)
 if(!d.open)return
 bind1200(files,get,put,cache);d.close();return library1200()
 }
 if(t){
 if(profile.kids||(JSON.parse(profile.options||'{}').age??18)<18)throw Error('Downloads restritos ao perfil adulto.')
 const owner=profile.id
 d.halt=false;d.querySelector('.pause1200').hidden=false
 const canWrite=manual=>owner===profile?.id&&onlineMode&&(manual?d.open:!privateM&&unlock900?.owner===owner&&unlock900.until>Date.now()&&read700('auto'))
 const sync=(targets,manual=false)=>{
 const run=async()=>{
 if(!canWrite(manual))throw Error('Perfil alterado.')
 if(!manual){
 if(!await cache.match('/_index'))throw Error('Abra os downloads novamente.')
 files=JSON.parse(new TextDecoder().decode(await get('/_index')))
 }
 if(manual){
 const existing=await cache.match('/_salt')
 if(existing&&!new Uint8Array(await existing.arrayBuffer()).every((v,i)=>new Uint8Array(bytes)[i]===v))throw Error('Outro download foi iniciado. Abra os downloads novamente.')
 if(await cache.match('/_index'))files=JSON.parse(new TextDecoder().decode(await get('/_index')))
 }
 const cap=(read700('cap')||0)*1048576
 let total=files.reduce((sum,f)=>sum+(+f.bytes||0),0)
 if(manual)store700('pending',targets.map(t=>t.id))
 for(const [i,t] of targets.entries()){
 if(manual&&d.halt)throw Error('Download pausado. Retome em App e downloads.')
 if(!canWrite(manual))throw Error('Download interrompido.')
 if(manage!=='repair'&&(batch||!manual)&&files.some(f=>f.owner500===owner&&f.id===t.id&&f.valid500>Date.now()&&+f.bytes===+t.bytes&&f.modified===t.modified))continue
 if(manual&&batch){b.textContent='Baixando '+(i+1)+' de '+batch.length;if(!$('footer').hidden)island600(b.textContent)}
 if(cap&&total+(+t.bytes||0)-(files.find(x=>x.id===t.id&&x.owner500===owner)?.bytes||0)>cap)throw Error('Limite de downloads atingido.')
 if(t.bytes>70000000)throw Error('O limite de download é 70 MB por faixa.')
 if(!salt)await cache.put('/_salt',new Response(bytes))
 const {data,headers,clean}=await fetch1200(t,get,put,cache,()=>canWrite(manual)&&(!manual||!d.halt),manual?b:null)
 if(data.byteLength>70000000||t.bytes&&Number(t.bytes)!==data.byteLength)throw Error('Confira o tamanho da faixa.')
 const old=files.find(x=>x.id===t.id&&(!x.owner500||x.owner500===owner))
 total+=data.byteLength-(+old?.bytes||0)
 if(cap&&total>cap)throw Error('Limite de downloads atingido. Ajuste no perfil.')
 if(!canWrite(manual))throw Error('Download interrompido.')
 const ref=crypto.randomUUID()
 try{
 await put('/_blob/'+ref,data)
 let artwork=false
 const picture=picture50(t)
 if(picture&&picture.startsWith('/cinema/')){
  try{
   const r=await fetch(picture)
   if(r.ok){const buf=await r.arrayBuffer();if(buf.byteLength<=4000000){await put('/_art/'+ref,buf);artwork=r.headers.get('Content-Type')}}
  }catch{}
 }

 const updated=[...files.filter(x=>x!==old),{...t,bytes:data.byteLength,owner500:owner,valid500:Date.now()+2592000000,lyrics:(await lyrics151(t)).words||t.lyrics,ref,artwork,type:headers.get('content-type')}]
 if(!canWrite(manual))throw Error('Download interrompido.')
 await put('/_index',enc.encode(JSON.stringify(updated)))
 files=updated
 }catch(err){await cache.delete('/_blob/'+ref);await cache.delete('/_art/'+ref);throw err}
 await clean();index700(files);bind1200(files,get,put,cache)
 if(old){await cache.delete('/_blob/'+old.ref);await cache.delete('/_art/'+old.ref)}
 }
 if(!privateM&&canWrite(manual))await snapshot2250(owner,files,put,await saved2250(owner,get,cache))
 }
 return navigator.locks?navigator.locks.request('music-downloads900',run):run()
 }
 await sync2250(owner,get,put,cache)
 await sync(batch||[t],true)
 store700('pending',[]);bind1200(files,get,put,cache)
 if(!privateM&&read700('auto')){
 const token=crypto.randomUUID()
 unlock900={owner,sync,token,until:Date.now()+1800000}
 setTimeout(()=>{if(unlock900?.token===token)unlock900=null},1800000)
 }
  d.close();toast(batch?'Seleção disponível offline.':'Faixa disponível offline.');return
 }
 if(!files.length)throw Error('Nenhuma faixa salva neste aparelho.')
 const unlocked=files.filter(f=>!f.owner500||!profile?.id||profile.id===f.owner500)
 if(unlocked.some(f=>f.valid500<=Date.now())&&profile?.id&&onlineMode&&navigator.onLine){
 const check=await api('me').catch(()=>null)
 if(check?.active===profile.id&&check.profiles?.some(p=>p.id===profile.id&&!p.kids)){
 for(const f of unlocked)if(f.owner500===profile.id&&byId.has(f.id))f.valid500=Date.now()+2592000000
 await put('/_index',enc.encode(JSON.stringify(files)));index700(files)
 }
 }
 files=unlocked.filter(f=>!f.owner500||f.valid500>Date.now())
 if(!files.length)throw Error('Entre no perfil que fez o download e abra a biblioteca offline com internet para renovar o acesso.')
 lock1200();localUrls.clear()
 saveListen();release500();current=null;queue=[];$('footer').hidden=true;tracks=files
 onlineMode=false;me={};privateM=true;state={};likes=[];historyM=[];opts={};profile={name:'Offline'}
 await open2250(files,get,put,cache)
 for(const url of art.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url)
 art.clear();primeCovers([]);covers2500(files,get)
 for(const f of files)localUrls.set(f.id,async()=>{
 if(f.valid500<=Date.now())throw Error('Renove o acesso online.')
 return URL.createObjectURL(new Blob([await get('/_blob/'+f.ref)],{type:f.type}))
 })
 d.close();startApp()
 }catch(err){toast(err.name==='OperationError'?'Frase incorreta ou cópia danificada.':err.message)}finally{passkey=false;if(vaultBusy900===b)vaultBusy900=null;b.disabled=false}
 }
}
function importList(){
 const d=modal('<h2>Importar M3U</h2><p>Somente títulos e arquivos já presentes na biblioteca serão adicionados.</p><input type="file" accept=".m3u,.m3u8">')
 d.querySelector('input').onchange=async e=>{
 try{
 const f=e.target.files[0];if(!f||f.size>2000000)return
 const names=(await f.text()).split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#')).map(x=>x.split(/[\\/]/).pop().replace(/\.[^.]+$/,''))
 const ids=names.map(n=>byId.get(n)||tracks.find(t=>t.title===n)).filter(Boolean).map(t=>t.id)
 if(!ids.length)return toast('Nenhuma faixa correspondente.')
 await persist('list-'+crypto.randomUUID(),{ids,name:f.name.slice(0,80)});navigate('lists')
 }catch(err){toast(err.message)}
 }
}
function exportList(v){
 const blob=new Blob(['#EXTM3U\n'+tracksFor(state[v].ids).map(t=>'#EXTINF:'+Number(t.duration||-1)+','+t.title.replace(/[\r\n]/g,' ')+'\n'+t.id+'.'+t.ext).join('\n')],{type:'audio/x-mpegurl'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='symples.m3u';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function form(title,fields,ok){
 const d=modal('<h2>'+esc(title)+'</h2><form>'+fields+'<button class="hot">Continuar</button></form>')
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();try{await ok(Object.fromEntries(new FormData(e.target)));d.close()}catch(err){toast(err.message)}}
}
let flowMode=false,results=[]
async function act(a,v,b){
 if(profile&&a.endsWith('6000'))return actions6000(a,v,b)
 if(profile&&a.endsWith('4000'))return actions4000(a,v,b)
 if(a==='auto3000'){localStorage.removeItem('music-output');b.remove();return toast('Saída automática na próxima abertura')}
 if(a==='timer3000')return timer3000()
 if(a==='bed3000'&&current){stage();return $('dialog.stage[open] .bedButton3000')?.click()}
 if(a==='share3000'){
  const t=byId.get(v)
  if(!t)return
  const text=[t.title,t.artist].filter(Boolean).join(' · ')
  try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Nome e artista copiados')}}catch(e){if(e.name!=='AbortError')toast('Não foi possível compartilhar')}
  return
 }
 if(profile&&a==='atlas2'&&!privateM)return atlas2()
 if(profile&&a==='memory2000')return notes2000(byId.get(v))
 if(profile&&a==='memories2000')return memories2000()
 if(profile&&a==='keys2000'&&!privateM)return keys2000()
 if(profile&&a==='backup2000'&&!privateM)return backup2000()
 if(profile&&a==='mix2000')return sessionBuilder2000()
 if(profile&&a==='report2000')return libraryReport2000()
 if(['remove','up','mixQueue','append'].includes(a))snapshot1200()
 if(profile&&a.endsWith('1200'))return act1200(a,v,b)
 if(profile&&a.endsWith('900'))return action900(a,v,b)
 if(profile&&b?.closest?.('nav,header .filters503,header .brand')&&tabs900.has(a)&&!v){
  if(view===a&&!(a==='lists'&&!$('#shelf700'))){window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return}
  const prev=pages95.get(a)
  if(prev?.music===profile.id&&!prev.v){
   navigate(a)
   applyTab900(prev);return
  }
 }
 if(profile&&a.endsWith('700'))return actions700(a,v,b)
 if(profile&&a.endsWith('600'))return actions600(a,v,b)
 const t=byId.get(v)
 if(profile&&act120(a,v,b))return
 if(profile&&act95(a,v,b,t))return
 if(profile&&action75(a,v,b,t))return
 if(profile&&await identifyAction(a,v,t))return
 if(profile&&await action50(a,v,b,t))return
 if(['home','search','group','subset','radio','all','lists','recent','dna','likes','top','weekly','monthly','never','forgotten','collection'].includes(a))return profile?navigate(a,v):undefined
 if(a==='close')return b.closest('dialog.stage')?collapseStageUI(b.closest('dialog')):dismiss75(b.closest('dialog'))
 if(a==='retry')return boot(true)
 if(a==='profiles153')return profiles()
 if(a==='refresh153'){
  try{
   const reg=await navigator.serviceWorker?.getRegistration()
   if(reg)await reg.update()
   if(reg?.waiting)return update900(reg)
   if(!audio.paused||pocket500.intent)return toast('Atualização verificada. Reprodução preservada.')
   location.reload()
  }catch{toast('Não foi possível atualizar. Confira a conexão.')}
  return
 }
 if(a==='offline'||a==='download')return vault(t)
 if(a==='pair')return pair()
 if(a==='login')return form('Acesso do responsável',field('pass','Senha do Symples Play','','password'),async x=>{await api('login',{password:x.pass,label:'Symples Music'});await boot()})
 if(a==='choose'){
 const p=me.profiles.find(x=>x.id===v)
 const enter=async({pin})=>{await api('enter',{profile:p.id,pin});await openProfile(p)}
 return p.locked?form(p.name,field('pin','PIN','','password'),enter):enter({})
 }
 if(profile&&actions30(a,v,b))return
 if(a==='account')return account()
 if(a==='switch'||a==='exit'){snapshots5000.clear();pages95.clear();clearTimeout(nightClock5000);disposeCovers2500?.();offline2250=null;document.body.classList.remove('local2250','night2250');unlink2();priorArt2.clear();lock1200();await stopRoom1200();unlock900=null;$('#return900')?.remove();pages95.clear();colors600.clear();waves600.clear();saveListen();release500();sleep60(0);libraryEpoch++;if(a==='exit')window.indexedDB?.deleteDatabase('symples-catalog30');if(onlineMode)await api(a==='switch'?'lock':'exit',{});return location.assign('/')}
 if(a==='sync'){
 const r=await call('sync');if(r.busy)return toast('Sincronização em andamento.')
 await openProfile(profile);return toast(r.count+' faixas encontradas.')
 }
 if(a==='nextPage'){const start=Number(v);b.insertAdjacentHTML('beforebegin',visible.slice(start,start+60).map((t,i)=>song(t,i+start)).join(''));if(start+60>=visible.length)b.remove();else b.dataset.v=start+60;return}
 if(['play','flow','channel','shuffle','random'].includes(a))flowMode=a==='flow'
 if(a==='play')return playQueue(visible,Number(v),0,visible700)
 if(a==='single152'&&t)return playQueue([t])
 if(a==='flow'){repeat=0;return playQueue(radio500())}
 if(a==='random'||a==='shuffle')return playQueue(mix120(a==='random'?visible:tracks),0,0,a==='random'?visible700:undefined)
 if(a==='channel'){
 const items=channel(v)
 if(!items.length)return toast('Ainda não há músicas neste canal.')
 repeat=2
 if(items.some(t=>!(+t.duration>0))){toast('Tocando em sequência até conhecer todas as durações.');return playQueue(items,0,0,'radio:'+v)}
 let offset=Math.floor(Date.now()/1000)%items.reduce((s,t)=>s+Number(t.duration),0),idx=0
 while(items[idx]&&offset>=Number(items[idx].duration))offset-=Number(items[idx++].duration)
 return playQueue(items,idx,offset,'radio:'+v)
 }
 if(a==='toggle')return toggle()
 if(a==='prev')return audio.currentTime>5?audio.currentTime=0:begin(Math.max(0,pos-1))
 if(a==='next')return next()
 if(a==='queue')return showQueue()
 if(a==='jump'){close();return begin(+v)}
 if(a==='remove'){if(+v===pos)return toast('A faixa atual está tocando.');const removed=queue.splice(+v,1)[0];if(+v<pos)pos--;changed5000();showQueue()
 const undo=document.createElement('button'),panel=$('.queue75[open]')
 undo.textContent='Desfazer remoção';undo.className='undo75'
 undo.onclick=()=>{queue.splice(+v,0,removed);if(+v<=pos)pos++;changed5000();showQueue()}
 panel.querySelector('.head75').after(undo);return}
 if(a==='up'){if(+v>pos+1)queue.splice(+v-1,0,queue.splice(+v,1)[0]);changed5000();return showQueue()}
 if(a==='saveQueue150'){
  const ids=[...new Set(queue.map(t=>t.id))]
  return form('Salvar fila',field('name','Nome','Fila de '+new Date().toLocaleDateString('pt-BR')),async x=>{
   if(!x.name.trim())throw Error('Informe um nome')
   await persist('list-'+crypto.randomUUID(),{name:x.name.trim().slice(0,80),ids});showQueue()
  })
 }
 if(a==='mixQueue')return reorder1200(false)
 if(a==='append'){close();if(!current)return playQueue([t]);snapshot1200();manual1200.add(t.id);queue.push(t);changed5000();refresh503();return island600('Adicionada à fila')}
 if(a==='output30'){
  if(confirm('Trocar a saída neste aparelho? A página será recarregada e a reprodução será interrompida.')){
   store700('audio4000',Object.fromEntries(audioKeys4000.filter(k=>opts[k]!=null).map(k=>[k,opts[k]])))
   localStorage.setItem('music-output',nativePlayback?'studio':'native');location.reload()
  }
  return
 }
 if(a==='controls')return controls()
 if(a==='apply'){
 if(onlineMode&&!privateM){await persist('settings',opts);store700('audio4000',null)}return close()
 }
 if(a==='repeat'){repeat=(repeat+1)%3;repeat600();b.textContent=['Sem repetição','Repetir faixa','Repetir fila'][repeat];return}
 if(a==='stage')return motion1200(stage)
 if(a==='stageFull')return document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 if(a==='vinyl'){opts.vinyl=!b.closest('dialog')?.classList.contains('vinyl');store700('player4000',opts.vinyl);return stage()}
 if(a==='more')return more(t,b)
 if(a==='tags')return tags(t)
 if(a==='edit')return edit(t)
 if(a==='identify'){
 const f=new FormData($('dialog[open] form'))
 results=await call('identify',{id:v,query:musicQuery50(f.get('title'),f.get('artist'))})
 $('#matches').innerHTML=results.map((x,i)=>btn('match',[x.artist,x.title,x.album].filter(Boolean).join(' · '),JSON.stringify([v,i]))).join('')||'Sem resultados.';return
 }
 if(a==='match'){const [id,i]=JSON.parse(v);return edit(byId.get(id),{...byId.get(id),...results[i]})}
 if(a==='like')return toggleFavoriteFluid(v)
 if(a==='addList')return modal('<h2>Escolha uma playlist</h2>'+row(btn('create','Nova playlist',v,'hot')+Object.keys(state).filter(k=>k.startsWith('list-')).map(k=>btn('addTo',state[k].name,JSON.stringify([k,v]))).join('')))
 if(a==='rename')return form('Nome da playlist',field('name','Nome',state[v]?.name||''),async x=>{
 if(!x.name.trim())throw Error('Informe um nome.')
 await persist(v,{...state[v],name:x.name.slice(0,80),ids:state[v].ids})
 navigate('lists')
 })
 if(a==='addTo'){const [k,id]=JSON.parse(v);await persist(k,{...state[k],ids:unique([...state[k].ids,id])});close();return toast('Faixa adicionada.')}
 if(a==='delete'&&confirm('Excluir esta playlist?')){const old=state[v];await persist(v,null);navigate('lists')
 undo95('Playlist excluída.',async()=>{await persist(v,old);if(view==='lists')navigate('lists')});return}
 if(a==='delSong'){const k=arg,i=state[k].ids.indexOf(v)
 await persist(k,{...state[k],ids:state[k].ids.filter(id=>id!==v)});navigate('collection',k)
 undo95('Faixa removida.',async()=>{if(!state[k])throw Error('Playlist indisponível.')
 const ids=state[k].ids.slice();if(!ids.includes(v))ids.splice(i,0,v)
 await persist(k,{...state[k],ids});if(view==='collection'&&arg===k)navigate('collection',k)});return}
 if(a==='import')return importList()
 if(a==='export')return exportList(v)
 if(a==='install'){if(install)return install.prompt();return toast('No menu do navegador, escolha Instalar ou Adicionar à tela inicial.')}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return
 if(b.dataset.a==='like'){try{await act('like',b.dataset.v,b)}catch(e){toast(e.message)}return}
 b.disabled=true;try{await act(b.dataset.a,b.dataset.v,b)}catch(err){toast(err.message||'Operação indisponível.')}finally{b.disabled=false}
})
document.addEventListener('keydown',e=>{
 if(profile&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('dialog[open]')&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();return navigate('search')}
 if(!profile||e.target.closest('input,textarea,select')||e.altKey||e.ctrlKey||e.metaKey)return
 const scope=$('dialog[open]')||document
 if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)||e.target.matches('video,audio'))return
 const els=[...scope.querySelectorAll('button:not(:disabled),a[href],input')].filter(el=>el.getClientRects().length)
 const start=document.activeElement
 if(!els.length)return
 if(!els.includes(start)){els[0].focus();e.preventDefault();return}
 const rect=start.getBoundingClientRect()
 const horizontal=['ArrowLeft','ArrowRight'].includes(e.key),sign=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1
 let best=Infinity,chosen
 for(const el of els){
  const r=el.getBoundingClientRect(),x=r.left+r.width/2-rect.left-rect.width/2,y=r.top+r.height/2-rect.top-rect.height/2
  const along=sign*(horizontal?x:y),dist=along+Math.abs(horizontal?y:x)*3
  if(along>4&&dist<best){chosen=el;best=dist}
 }
 if(chosen){e.preventDefault();chosen.focus()}
})
document.addEventListener('keydown',e=>{if(!current||e.target.closest('button,input,select,textarea'))return;if(e.code==='Space'){e.preventDefault();toggle()}})
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
if('serviceWorker'in navigator)navigator.serviceWorker.register('/music-sw.js',{updateViaCache:'none'}).then(reg=>watch900(reg)).catch(()=>{})

const rooms={'Aurora':[266,'Mix'],'Apartamento 23h':[224,'After Hours'],'Café':[32,'Café Central'],'Oceano':[185,'Deep Focus'],'Lareira':[12,'Instrumental'],'Vinil':[335,'Nostalgia'],'Neon':[305,'Neon Drive'],'Estúdio':[145,'Focus'],'Minimal':[215,'Mix']}
const dateKey=d=>new Date(d).toLocaleDateString('sv-SE')
const presets={Fones:[2,2,1,0,-1,0,1,2,1,0],Intrauricular:[-2,-1,0,1,1,0,-2,-2,0,1],Neutro:Array(10).fill(0),Voz:[-5,-4,-2,0,1,3,4,2,0,-1],Graves:[5,5,4,2,0,-1,-2,0,1,1],Acústico:[1,2,1,-1,-1,1,2,3,3,2]}
function timeRoom(day){
 const log=historyM.filter(h=>dateKey(h.at).startsWith(day)&&byId.has(h.track)).reverse()
 const songs=log.map(h=>byId.get(h.track))
 const artists=new Set(songs.map(t=>t.artist).filter(Boolean))
 const mins=Math.round(log.reduce((n,h)=>n+h.seconds,0)/60)
 modal('<span class="eyebrow">ARQUIVO SONORO</span><h2>Máquina do tempo</h2>'+field('day30','Escolher o dia',day.slice(0,10),'date')+row(btn('period30','Dia')+btn('period30','Mês','7')+btn('period30','Ano','4'))+'<p>'+esc(day)+' · '+mins+' min · '+artists.size+' artistas · '+songs.length+' reproduções</p>'+(songs.length?btn('replay30','Reviver em ordem',day,'hot'):'Sem registros neste período.')+log.slice(0,80).map(h=>'<p>'+esc(new Date(h.at).toLocaleString('pt-BR')+' · '+byId.get(h.track).title)+'</p>').join('')+'<small>Até 3.000 reproduções recentes. A lista mostra as primeiras 80 do período.</small>')
}
async function extras30(a,v){
 if(a==='addParty30'){await call('addParty',{id:v});close();toast('Adicionada à fila da casa.');return}
 if(a==='wave30')return analyze30(byId.get(v))
 if(a==='clearParty30'){
  if(!me.owner||!confirm('Esvaziar a fila compartilhada para todos os perfis?'))return
  await call('clearParty')
 }
 const items=tracksFor((await call('party')).ids)
 const d=modal('<span class="eyebrow">TODOS OS PERFIS</span><h2>Fila da casa</h2><p>Sugira faixas pelo menu de cada música. Atualize para receber novas sugestões.</p>'+row(btn('party30','Atualizar')+(items.length?btn('playParty30','Ouvir seleção','','hot'):'')+(me.owner&&items.length?btn('clearParty30','Esvaziar') :''))+items.map(t=>'<p>'+esc(t.title)+' · '+esc(t.artist)+'</p>').join(''))
 const start=d.querySelector('[data-a=playParty30]');if(start)start.onclick=()=>playQueue(items)
}
async function analyze30(t){
 if(t.bytes>16000000)throw Error('Análise local limitada a arquivos de até 16 MB.')
 const d=modal('<h2>'+esc(t.title)+'</h2><p id="estimate">Calculando a forma de onda…</p><canvas width="600" height="110" style="width:100%"></canvas>')
 const res=await fetch('/cinema/music?action=stream&id='+encodeURIComponent(t.id))
 if(!res.ok)throw Error('O Drive não entregou o áudio.')
 const data=await new OfflineAudioContext(1,1,12000).decodeAudioData(await res.arrayBuffer())
 if(!d.open)return
 const signal=data.getChannelData(0),canvas=d.querySelector('canvas'),brush=canvas.getContext('2d')
 brush.fillStyle='#73edd4'
 let previous=0
 const beats=[]
 for(let i=0;i<Math.min(signal.length,12000*90);i+=120){
  let energy=0
  for(let j=i;j<Math.min(i+120,signal.length);j++)energy+=signal[j]**2
  beats.push(Math.max(0,energy-previous));previous=energy
 }
 let score=0,tempo=0
 for(let lag=33;lag<=91;lag++){
  let n=0
  for(let i=lag;i<beats.length;i++)n+=beats[i]*beats[i-lag]
  if(n>score){score=n;tempo=Math.round(6000/lag)}
 }
 const wave600=[]
 for(let x=0;x<600;x++){
  let peak=0
  for(let i=Math.floor(x*signal.length/600);i<(x+1)*signal.length/600;i++)peak=Math.max(peak,Math.abs(signal[i]))
  wave600.push(peak);brush.fillRect(x,55-peak*54,1,peak*108)
 }
 if(!privateM){if(waves600.size>=24)waves600.delete(waves600.keys().next().value);waves600.set(t.id,wave600)}
 if(me.owner&&tempo&&!t.bpm){const save=document.createElement('button');save.textContent='Salvar BPM estimado';save.onclick=async()=>{try{Object.assign(t,await call('enrich',{id:t.id,data:{bpm:tempo}}));save.remove()}catch(err){toast(err.message)}};d.append(save)}
 d.querySelector('#estimate').textContent=fmt(data.duration)+' · '+(tempo?'Cerca de '+tempo+' BPM':'Sem pulso definido')+(current===t?' · Toque na onda para avançar':'')
 canvas.onclick=e=>{if(current===t)audio.currentTime=data.duration*e.offsetX/canvas.clientWidth}
}
function recordShop(name){
 top600('records');page95('records',name)
 close();view='records';arg=name||'';window.scrollTo(0,0)
 const albums=new Map()
 for(const t of tracks){
  const title=t.album||'Singles',key=JSON.stringify([t.albumArtist||t.artist||'',title])
  if(!albums.has(key))albums.set(key,[])
  albums.get(key).push(t)
 }
 if(name&&albums.has(name)){
  const items=albums.get(name).sort((a,b)=>parseInt(a.disc||1)-parseInt(b.disc||1)||parseInt(a.number||0)-parseInt(b.number||0))
  const t=items[0]
  main.innerHTML=btn('records','← Discos')+'<section class="album50"><button class="flip50" data-a="flip50">'+cover(t)+'<span hidden>'+esc([t.composer,t.label,t.producer,t.year].filter(Boolean).join(' · ')||'Sem créditos adicionais')+'</span></button><div><small>ÁLBUM</small><h1>'+esc(t.album||'Singles')+'</h1>'+btn('artist50',t.artist||'Artista',t.artist)+'<p>'+esc([t.year,items.length+' faixas',fmt(items.reduce((s,i)=>s+(+i.duration||0),0))].filter(Boolean).join(' · '))+'</p>'+row(btn('play','▶ Ouvir disco',0,'hot')+btn('random','Embaralhar')+btn('collection6000','Ficha do álbum',t.id))+'</div></section>'+list(items)
 }else{
  main.innerHTML='<h1>Álbuns</h1>'+row(btn('scores30','Trilhas do Symples Play')+btn('group','Artistas','artist'))+'<div class="bins30">'+[...albums].map(([k,items])=>'<button data-a="album30" data-v="'+esc(k)+'">'+cover(items[0])+'<b>'+esc(items[0].album||'Singles')+'</b><small>'+esc(items[0].artist)+' · '+items.length+' faixas</small></button>').join('')+'</div>'
 }
}
function actions30(a,v,b){
 if(a==='filmLink'){const [id,movie]=JSON.parse(v);const track=byId.get(id);if(track&&me.owner)edit(track,{...track,film:movie})}
 else if(a==='scores30'){
 const items=tracks.filter(t=>t.film)
 main.innerHTML=btn('records','← Discos')+'<h1>Trilhas do Play</h1><p>Vincule o título do filme em Editar dados.</p>'+grid(unique(items.map(t=>t.film)).map(f=>tile('score30',f,f,unique(items.filter(t=>t.film===f).map(t=>t.composer||t.artist)).join(' · '))))
 }else if(a==='score30'){
 const items=tracks.filter(t=>t.film===v)
 main.innerHTML=btn('records','← Discos')+'<h1>'+esc(v)+'</h1>'+row(btn('play','Ouvir trilha',0,'hot')+'<a target="_blank" rel="noreferrer" href="'+playOrigin153+'/?musicFilm='+encodeURIComponent(v)+'">Abrir no Play ↗</a>')+list(items)
 }else if(a==='records')recordShop()
 else if(a==='album30')recordShop(v)
 else if(a==='party30'||a==='addParty30'||a==='clearParty30'||a==='wave30'){
  extras30(a,v).catch(e=>toast(e.message))
 }else if(a==='discover30')return studio75()
 else if(a==='storage30')return navigate('storage95')
 else if(a==='resume30')continue500()
 else if(a==='mix30'){const items=mixes()[v];if(items?.length)playQueue(items);else toast('Ainda não há faixas compatíveis.')}
 else if(a==='time30')timeRoom(dateKey(Date.now()))
 else if(a==='period30'){const day=$('dialog[open] [name=day30]').value;if(day){timeRoom(day.slice(0,+v||10));$('dialog[open] [name=day30]').value=day}}
 else if(a==='replay30')playQueue(historyM.filter(h=>dateKey(h.at).startsWith(v)).reverse().map(h=>byId.get(h.track)).filter(Boolean))
 else if(a==='preset'){presets[v].forEach((g,i)=>{opts['eq'+i]=g;$('dialog[open] [name=eq'+i+']').value=g});configure();graph60($('dialog[open]'));toast('Preset · '+v)}
 else if(a==='verse')audio.currentTime=Math.max(0,+v-shift151(current))
 else if(a==='offset30'){const n=Number(prompt('Antecipar letra em segundos (negativo para atrasar)',opts.offset||0));if(isFinite(n)){opts.offset=Math.max(-15,Math.min(15,n));stage()}}
 else if(a==='controls30')controls()
 else if(a==='spaces')modal('<span class="eyebrow">ATMOSPHERE</span><h2>Escolha a sua sala</h2><p>'+(current?'A música continua enquanto o ambiente muda.':'A sala inicia a estação indicada ou o Mix da biblioteca.')+'</p>'+grid(Object.entries(rooms).map(([name,[,station]])=>tile('room30',name,name,station))))
 else if(a==='room30'){
  opts.room=v;opts.vinyl=v==='Vinil';store700('player4000',opts.vinyl)
  if(!current){const items=channel(rooms[v][1]);playQueue(items.length?items:tracks)}
  if(current)stage()
 }else return false
 return true
}
function mixes(){
 const genre=re=>tracks.filter(t=>re.test([t.genre,t.title,t.album,t.folder].join(' ')))
 return {'Symples Sessions':tracks.filter(t=>t.artist==='Symples Sessions'),'Sua manhã':genre(/bossa|jazz|soul|acústic/i),'Para trabalhar':channel('Deep Focus'),'Sextou':genre(/house|funk|pop|dance/i),'Noite de chuva':genre(/piano|ambient|lo.fi|jazz/i),'Trilhas do Play':tracks.filter(t=>t.film),'Nunca ouvidas':ranked('never'),'Favoritas esquecidas':ranked('forgotten').filter(t=>likes.includes(t.id)),'Top 50':ranked('top').slice(0,50)}
}
document.addEventListener('change',async e=>{
 if(e.target.id!=='lrc30')return
 const file=e.target.files[0],el=e.target.closest('dialog').querySelector('textarea')
 if(file&&file.size<=24000)el.value=await file.text()
 else toast('Use um arquivo de até 24 KB.')
})
function checkpoint(pausing=false){
 lastRemote1200=Date.now()
 if(onlineMode&&!privateM&&current&&(pausing||!audio.paused)&&audio.currentTime>3&&navigator.onLine)persist('resume',{client:client900,id:current.id,at:Math.floor(audio.currentTime),time:Date.now(),ids:queue.slice(pos,pos+150).map(x=>x.id),device:me?.id}).catch(()=>{})
}
let resumeTimer2500
function planCheckpoint2500(){
 clearTimeout(resumeTimer2500)
 if(!current||audio.paused||!onlineMode||privateM)return
 resumeTimer2500=setTimeout(()=>{
  if(current&&!audio.paused&&!privateM&&onlineMode)checkpoint()
  planCheckpoint2500()
 },document.hidden?100000:20000)
}
for(const deck of decks)for(const ev of ['playing','pause','ended'])deck.addEventListener(ev,planCheckpoint2500)
document.addEventListener('visibilitychange',planCheckpoint2500)


// Keep the last row above the visible controls, including safe-area padding.
function syncBottomBars(){
 const root=document.documentElement
 for(const [selector,prop] of [['nav','--nav-space'],['footer','--player-space']]){
  const el=document.querySelector(selector)
  const style=getComputedStyle(el)
  const height=style.position==='fixed'&&(selector!=='nav'||el.getBoundingClientRect().width>=document.documentElement.clientWidth-1)?el.getBoundingClientRect().height:0
  root.style.setProperty(prop,Math.ceil(height)+'px')
 }
}
const bottomBars=new ResizeObserver(syncBottomBars)
for(const el of document.querySelectorAll('nav,footer'))bottomBars.observe(el)
window.addEventListener('resize',syncBottomBars)
syncBottomBars()
