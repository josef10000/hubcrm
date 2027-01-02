
// Symples Play • Bilheteria e programação
const route25=new URLSearchParams(location.search)
function legacy25(i){return {id:'old-'+i.id,date:noteFor(i.id,'calendar'),item:i.id,legacy:true}}
function entries25(){
 const rows=[]
 for(const n of library.notes){
 if(n.kind!=='studio25')continue
 try{const v=JSON.parse(n.value);if(v?.type)rows.push({...v,id:n.item,version:n.stamp})}catch{}
 }
 return rows
}
async function put25(entry){
 const source=library,id=entry.id||crypto.randomUUID(),value=JSON.stringify(entry)
 const {stamp}=await api('personal',{profile:profile.id,item:id,kind:'studio25',value,version:entry.version||0})
 if(source!==library)throw Error('Perfil alterado')
 library.notes=library.notes.filter(n=>n.item!==id||n.kind!=='studio25')
 library.notes.unshift({item:id,kind:'studio25',value,stamp})
 return {...entry,id,version:stamp}
}
function click25(parent,label,fn){
 const b=document.createElement('button');b.type='button';b.textContent=label;parent.append(b)
 b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){const target=b.closest('dialog');if(target){let msg=target.querySelector('[role=alert]');if(!msg){msg=document.createElement('p');msg.setAttribute('role','alert');target.append(msg)}msg.textContent=e.message}else toast(e.message)}finally{b.disabled=false}}
 return b
}
function local25(date){return new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function book25(i,entry){
 const source25=library
 const d=dialog('<small>SYMPLES PLAY　 /　 BILHETERIA</small><h2>'+title(i)+'</h2><form class="book25"><label>Data e horário local<input required type="datetime-local"></label>'+(entry?.legacy?'':'<label>Companhia ou nome da sessão<input maxlength="70" placeholder="Noite em família"></label>')+'<button class="hot">Salvar agendamento</button><p role="alert"></p></form>')
 const [date,who]=d.querySelectorAll('input')
 if(!entry)d.querySelector('.hot').insertAdjacentHTML('beforebegin','<label>Repetir<select><option value="1">Uma vez</option><option value="4">Semanal · 4 sessões</option><option value="8">Semanal · 8 sessões</option></select></label>')
 d.classList.add('lounge251');date.min=local25(new Date());date.value=local25(entry?new Date(entry.date):new Date(Date.now()+3600000))
 if(who)who.value=entry?.who||''
 d.querySelector('form').onsubmit=async e=>{
 e.preventDefault();e.stopPropagation()
 const btn=d.querySelector('.hot');btn.disabled=true
 try{
 const dt=new Date(date.value)
 if(!(dt>Date.now()))throw Error('Escolha um horário futuro.')
 if(library!==source25)throw Error('Perfil alterado.')
 const data={...entry,type:'ticket',date:dt.toISOString(),item:i.id,who:who?.value||''}
 if(entry?.legacy)await record(i.id,'calendar',data.date)
 const times=Number(d.querySelector('select')?.value||1);const saved=times>1?await weekly32(data,times):entry?.legacy?data:await put25(data)
 d.close();refreshAlbum25();agenda251(saved.id)
 }catch(err){d.querySelector('[role=alert]').textContent=err.message}finally{btn.disabled=false}
 }
}
function refreshAlbum25(){if(screen==='album25')album25()}
function arrive25(){
 if(route25.has('musicFilm')&&!library.loading){
 const name=route25.get('musicFilm');route25.delete('musicFilm');history.replaceState({},'',location.pathname)
 const target=library.items.find(i=>region25(i.title)===region25(name))
 if(target){detail(target.id);return}
 const field=$('#search');if(field){field.classList.add('open12');field.value=name;field.dispatchEvent(new Event('input'))}
 return
 }
 const id=route25.get('sessao')
 if(!id)return
 const i=library.items.find(x=>x.id===id)
 if(!i)return
 route25.delete('sessao')
 const entry=entries25().find(x=>x.id===route25.get('bilhete')&&x.item===id&&x.type==='ticket')
 if(entry)ticket17(i,entry);else if(legacy25(i).date&&route25.get('bilhete')===legacy25(i).id)ticket17(i);else detail(id)
}
function decorate25(d,i,e){
 const card=d.querySelector('section'),date=new Date(e.date),url=new URL('/',location.origin)
 url.searchParams.set('sessao',i.id);url.searchParams.set('bilhete',e.id)
 const qr=qrcode(0,'M');qr.addData(url.href);qr.make()
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=570;canvas.setAttribute('aria-label','Ingresso de '+i.title)
 const ctx=canvas.getContext('2d'),name=profile.name
 const paint=img=>{
 ctx.fillStyle='#201623';ctx.fillRect(0,0,1200,570)
 if(img){const scale=Math.max(912/img.width,570/img.height);ctx.drawImage(img,(912-img.width*scale)/2,(570-img.height*scale)/2,img.width*scale,img.height*scale)}
 const fade=ctx.createLinearGradient(0,0,430,560);fade.addColorStop(0,'#24132baa');fade.addColorStop(.45,'#19102088');fade.addColorStop(1,'#100c18f5')
 ctx.fillStyle=fade;ctx.fillRect(0,0,912,570)
 function line(t,x,y,s,c='#fff4e1',w=795){ctx.fillStyle=c;ctx.font='bold '+s+'px sans-serif';ctx.fillText(t,x,y,w)}
 line('▶   S Y M P L E S    P L A Y',55,82,28,'#ffc499')
 line(e.archive?'SESSÃO ASSISTIDA':'CINEMA PARTICULAR',55,212,22,'#ffb091')
 line(i.title,52,295,63)
 line(date.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),55,370,32)
 line((e.archive?'Álbum':date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))+(duration9(i)?'    /    '+Math.ceil(duration9(i)/60)+' min':''),55,423,31)
 line(name+(e.who?'   ·   '+e.who:''),55,518,28,'#ffd4b1')
 ctx.fillStyle='#ffe2bc';ctx.fillRect(912,0,288,570)
 for(let y=0;y<570;y+=23)ctx.clearRect(910,y,5,11)
 line('ENTRADA',954,83,25,'#4c2331',200)
 ctx.fillStyle='white';ctx.fillRect(939,159,234,234)
 const count=qr.getModuleCount(),size=Math.floor(226/(count+8)),start=Math.floor(count*size/2)
 ctx.fillStyle='#140e19'
 for(let r=0;r<count;r++)for(let k=0;k<count;k++)if(qr.isDark(r,k))ctx.fillRect(1056-start+k*size,276-start+r*size,size,size)
 line('Nº '+e.id.slice(-10).toUpperCase(),945,481,24,'#4c2331',221)
 line('SYMPLES  /  PLAY',946,522,19,'#874130',220)
 }
 paint()
 const src=artwork(i,true).match(/src="(https:\/\/image.tmdb.org[^"]+)"/)?.[1]
 if(src){const image=new Image();image.crossOrigin='anonymous';image.onload=()=>{if(d.open)paint(image)};image.src=src}
 card.prepend(canvas);d.classList.add('pass25')
 const tools=document.createElement('div');tools.className='line';card.append(tools)
 if(!e.archive)click25(tools,'Minha agenda',()=>{d.close();agenda251(e.id)})
 click25(tools,'Baixar PNG',()=>{const a=document.createElement('a');a.href=canvas.toDataURL();a.download='ingresso-'+e.id+'.png';a.click()})
 click25(tools,'Imprimir / PDF',()=>window.print())
 click25(tools,'WhatsApp',()=>window.open('https://wa.me/?text='+encodeURIComponent(i.title+' · '+date.toLocaleString('pt-BR')+' '+url.href),'_blank','noopener'))
 if(e.archive){card.querySelector('#ics17').hidden=true;card.querySelector('#clock17').hidden=true;click25(tools,'Minha memória',()=>memory25(i,e));return}
 click25(tools,'Reagendar',()=>{d.close();book25(i,e)})
 click25(tools,'Cancelar sessão',async()=>{
 if(!confirm('Cancelar esta sessão?'))return
 if(e.legacy)await record(i.id,'calendar',null);else await put25({...e,type:'cancelled'})
 d.close();refreshAlbum25();agenda251();toast('Sessão cancelada')
 })
 click25(tools,'Sala de espera',()=>{d.classList.toggle('waiting25');if(!d.querySelector('.facts25')){const p=document.createElement('p');p.className='facts25';p.textContent=[...(i.meta?.genres||[]),...(i.meta?.people||[]).slice(0,5).map(x=>x.Name)].join(' · ');card.append(p)}})
 if(i.meta?.extra?.trailer)click25(tools,'Trailer',()=>{d.close();trailer(i)})
}
function memory25(i,e){
 const d=dialog('<h2>'+title(i)+'</h2><label>Companhia, emoção ou cena favorita<textarea maxlength="1200"></textarea></label><label>Relembrar em <input type="date"></label>')
 const text=d.querySelector('textarea'),date=d.querySelector('input')
 text.value=e.memo||'';date.value=e.remind||''
 click25(d,'Guardar memória',async()=>{await put25({...e,type:'memory',memo:text.value,remind:date.value});d.close();refreshAlbum25()})
}
function album25(){
 screen='album25'
 draw('<section class="club17"><small>SYMPLES PLAY　 /　 CLUBE</small><h1>Festivais e memórias</h1><div class="line" id="acts25"></div></section><section id="events25"></section><div class="line"><h2>Sessões assistidas</h2><input type="search" placeholder="Filme, mês, gênero ou companhia" aria-label="Filtrar ingressos" id="filter25"></div><div id="passes25"></div>',links())
 const rows=entries25(),items=new Map(library.items.map(i=>[i.id,i])),actions=$('#acts25')
 click25(actions,'Minha agenda',agenda251)
 click25(actions,'Criar festival',()=>program25('festival'))
 click25(actions,'Entrar em festival',async()=>{
 const key=prompt('Código do festival')?.trim();if(!key)return
 show25({...await api('personal',{profile:profile.id,fest32:key}),guest:true})
 })
 click25(actions,'Criar canal',()=>program25('channel'))
 click25(actions,'Retrospectiva',recap25);click25(actions,'Meu tempo de cinema',mem32)
 click25(actions,'Backup',backup25)
 const data=[]
 const saved=new Map(rows.filter(x=>x.type==='memory').map(x=>[x.id,x]))
 for(const h of library.history)if(h.ends&&items.has(h.item)){
 const id='m-'+h.day+'-'+h.item
 if(!saved.has(id))saved.set(id,{id,date:h.day+'T12:00',archive:true,item:h.item})
 }
 data.push(...saved.values())
 for(const e of rows.filter(e=>['festival','channel','cancelled'].includes(e.type)))click25($('#events25'),e.type==='cancelled'?'Restaurar · '+(items.get(e.item)?.title||'Sessão'):e.name,async()=>{
 if(e.type==='cancelled'){await put25({...e,type:'ticket'});album25()}else show25(e)
 })
 const render=()=>{
 const list=$('#passes25');list.replaceChildren()
 for(const e of data.sort((a,b)=>+new Date(b.date)-new Date(a.date))){
 const i=items.get(e.item);if(!i)continue
 if(![i.title,e.date,e.who,e.memo,...(i.meta?.genres||[]),...(i.meta?.people||[]).map(p=>p.Name)].join(' ').toLowerCase().includes($('#filter25').value.toLowerCase()))continue
 const btn=click25(list,'',()=>ticket17(i,e))
 btn.innerHTML=artwork(i,true)+'<span><small>'+ (e.remind&&e.remind<=local25(new Date()).slice(0,10)?'RELEMBRAR':e.archive?'ASSISTIDO':Date.parse(e.date)>Date.now()?'AGENDADO':'SESSÃO PASSADA')+'</small><b>'+title(i)+'</b>'+new Date(e.date).toLocaleDateString('pt-BR')+(e.archive?'':' · '+new Date(e.date).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))+'</span>'
 }
 if(!list.children.length)list.textContent='Nenhum ingresso nesta seleção.'
 }
 $('#filter25').oninput=render;render()
}
function pick25(fn){
 const d=dialog('<h2>Escolher título</h2><input type="search" placeholder="Pesquisar no acervo"><section class="stack"></section>')
 const search=d.querySelector('input'),list=d.querySelector('section')
 const fill=()=>{list.replaceChildren();for(const i of library.items.filter(i=>i.title.toLowerCase().includes(search.value.toLowerCase())).slice(0,40))click25(list,i.title,()=>{d.close();fn(i)})}
 search.oninput=fill;fill()
}

function program25(type){
 const d=dialog('<h2>'+(type==='festival'?'Novo festival':'Novo canal')+'</h2><input maxlength="65" placeholder="Nome"><input type="color" value="#ff7556" aria-label="Cor"><ol></ol>')
 const ids=[],list=d.querySelector('ol')
 const render=()=>{list.replaceChildren();ids.forEach((id,n)=>{const i=library.items.find(x=>x.id===id);const li=document.createElement('li');li.textContent=i.title;list.append(li);click25(li,'Remover',()=>{ids.splice(n,1);render()})})}
 click25(d,'Adicionar título',()=>pick25(i=>{if(!ids.includes(i.id)&&ids.length<60)ids.push(i.id);render()}))
 click25(d,'Criar',async()=>{
 const name=d.querySelector('input').value.trim()
 if(!name||!ids.length)throw Error('Informe o nome e pelo menos um título.')
 const e=await put25({type,name,ids,color:d.querySelector('[type=color]').value})
 d.close();album25();show25(e)
 }).className='hot'
}
async function show25(e){
 if(e.type==='festival'&&!e.guest){
 try{const shared=await api('personal',{profile:profile.id,fest32:e.id});e.scores=shared.scores}catch{toast('Votação indisponível.')}
 }
 const items=e.ids.map(id=>library.items.find(i=>i.id===id)).filter(Boolean)
 const d=dialog('<small>SYMPLES PLAY　 /　 '+(e.type==='festival'?'FESTIVAL':'CANAL')+'</small><h2>'+esc(e.name)+'</h2><section></section>')
 if(/^#[0-9a-f]{6}$/i.test(e.color))d.querySelector('h2').style.color=e.color
 const score=i=>Number(e.scores?.[i.id]||0)
 if(e.type==='festival'&&!e.guest){
 const info=document.createElement('details');info.innerHTML='<summary>Convidar outros perfis</summary><p>Em Festivais e memórias, escolha Entrar em festival e informe o código.</p><code>'+esc(e.id)+'</code>';d.append(info)
 if(e.votes?.length){const p=document.createElement('p');p.textContent=e.votes.length+' votos antigos por nome arquivados separadamente.';info.append(p)}
 }
 for(const i of items){
 const line=document.createElement('p');line.textContent=i.title+'　';d.querySelector('section').append(line)
 click25(line,'Agendar',()=>book25(i))
 if(e.type==='festival')click25(line,'★ '+score(i)+' · Votar',async()=>{
 const result=await api('personal',{profile:profile.id,fest32:e.id,choice:i.id})
 d.close();show25({...e,scores:result.scores})
 })
 }
 if(items.some(i=>score(i)>0)){
 const best=Math.max(...items.map(score))
 const trophy=document.createElement('h3');trophy.textContent='🏆 Escolha do público · '+items.filter(i=>score(i)===best).map(i=>i.title).join(' / ');trophy.className='award32';d.append(trophy)
 }
 if(items.length)click25(d,'Assistir em sequência',()=>{d.close();channel6=null;festival9={profile:profile.id,queue:items.map(i=>i.id)};seek6=0;play(items[0].id)}).className='hot'
 if(e.type==='festival'&&items.length)click25(d,'Ver premiação',()=>{
 const winners=items.filter(i=>score(i)===Math.max(...items.map(score)))
 if(!score(winners[0]))throw Error('Registre ao menos um voto.')
 const room=dialog('<section class="awards32"><small>SYMPLES PLAY · '+esc(e.name)+'</small><h2>Escolha do público</h2>'+winners.map(i=>'<div>'+artwork(i,true)+'<b>🏆 '+title(i)+'</b></div>').join('')+'</section>')
 room.classList.add('lounge251')
 })
 if(!e.guest)click25(d,'Arquivar',async()=>{await put25({...e,type:'archived',original:e.type});d.close();album25()})
}
function customTV25(channels){
 for(const e of entries25().filter(e=>e.type==='channel')){
 const list=e.ids.map(id=>library.items.find(i=>i.id===id)).filter(i=>i&&(i.duration>0||i.meta?.extra?.runtime>0))
 if(list.length)channels.set('▶ '+e.name+' · '+e.id.slice(-4),list)
 }
}
async function recap25(){await complete32();
 const d=dialog('<small>MINHA RETROSPECTIVA</small><h2></h2><select aria-label="Período"></select><section class="club17"></section>')
 const sel=d.querySelector('select')
 const periods=new Set(library.history.flatMap(h=>[h.day.slice(0,4),h.day.slice(0,7)]))
 for(const p of ['',...[...periods].sort().reverse()])sel.add(new Option(p||'Todo o histórico disponível',p))
 sel.onchange=()=>{
 const hist=library.history.filter(h=>h.day.startsWith(sel.value)),map=new Map(library.items.map(i=>[i.id,i])),counts=new Map()
 for(const h of hist){
 const i=map.get(h.item);if(!i)continue
 for(const tag of [...(i.meta?.genres||[]),...(i.meta?.people||[]).map(p=>p.Name),...(i.meta?.extra?.country||[])])counts.set(tag,(counts.get(tag)||0)+h.seconds)
 }
 d.querySelector('h2').textContent=Math.round(hist.reduce((s,h)=>s+h.seconds,0)/60)+' minutos · '+hist.reduce((s,h)=>s+h.ends,0)+' conclusões'
 d.querySelector('section').innerHTML=recap9(hist)+'<h3>Mais presentes nas suas sessões</h3>'+[...counts].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([t,n])=>'<p>'+esc(t)+' · '+Math.round(n/60)+' min</p>').join('')
 }
 sel.onchange()
 click25(d,'Cartão em PNG',()=>{
 const c=document.createElement('canvas');c.width=1080;c.height=1350
 const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,1080,1350)
 g.addColorStop(0,'#5b2250');g.addColorStop(.46,'#241836');g.addColorStop(1,'#13131f')
 ctx.fillStyle=g;ctx.fillRect(0,0,1080,1350)
 const line=(text,y,size,color='#fff')=>{ctx.font='bold '+size+'px sans-serif';ctx.fillStyle=color;ctx.fillText(text,78,y,920)}
 line('▶   S Y M P L E S    P L A Y',115,38,'#ffb98b')
 line(profile.name,268,90)
 line(sel.selectedOptions[0].textContent,345,44,'#bbabff')
 line(d.querySelector('h2').textContent,480,55)
 ;[...d.querySelectorAll('section > p')].slice(0,8).forEach((p,n)=>line(p.textContent,625+n*77,42,n%2?'#7be2d7':'#ffe4bf'))
 const a=document.createElement('a');a.href=c.toDataURL();a.download='retrospectiva.png';a.click()
 })
 click25(d,'Salvar retrospectiva',()=>file17('retrospectiva.txt','text/plain',d.innerText))
}
function controls25(video,i){
 player32(video,i);player40(video,i)
 const tools=$('.tools')
 let a,b,lock
 click25(tools,'Repetir A–B',()=>{
 if(a==null){a=video.currentTime;toast('Início registrado. Toque novamente no ponto final.')}
 else if(!b&&video.currentTime>a){b=video.currentTime;toast('Repetição ativa. Toque para encerrar.')}
 else{a=b=null;toast('Repetição encerrada')}
 })
 video.addEventListener('timeupdate',()=>{if(b&&video.currentTime>=b)video.currentTime=a})
 click25(tools,'Diagnóstico',()=>{
 const q=video.getVideoPlaybackQuality?.()
 dialog('<h2>Reprodução</h2><p>'+video.videoWidth+' × '+video.videoHeight+' · '+video.playbackRate+'×</p><p>Quadros perdidos · '+(q?.droppedVideoFrames??'—')+'</p><p>Falha de mídia · '+(video.error?.code||'Nenhuma')+'</p>')
 })
 const release=()=>{lock?.release().catch(()=>{});lock=null}
 let pending=false
 async function stayAwake(){
  if(document.hidden||video.paused||!video.isConnected)return release()
  if(pending||!navigator.wakeLock||(lock&&!lock.released))return
  pending=true
  try{
   lock=await navigator.wakeLock.request('screen')
   if(document.hidden||video.paused||!video.isConnected)release()
  }catch{}finally{pending=false}
 }
 video.addEventListener('playing',stayAwake)
 video.addEventListener('pause',release)
 video.addEventListener('ended',release)
 document.addEventListener('visibilitychange',stayAwake)
 const ms=navigator.mediaSession,handlers=[]
 function bind(action,callback){
  try{ms.setActionHandler(action,callback);handlers.push(action)}catch{}
 }
 function position(){
  if(!ms||!Number.isFinite(video.duration)||video.duration<=0)return
  try{ms.setPositionState({duration:video.duration,position:Math.min(video.duration,Math.max(0,video.currentTime)),playbackRate:video.playbackRate})}catch{}
 }
 function update(){
  if(!ms)return
  try{ms.playbackState=video.paused&&!video.audioHold930?'paused':'playing'}catch{}
  position()
 }
 if(ms){
  try{ms.metadata=new MediaMetadata({title:opts(profile).private?'Symples Play':name900(i),artist:'Symples Play',artwork:[{src:'/play512.png',sizes:'512x512',type:'image/png'}]})}catch{}
  const seek=t=>seekFluid(video,t)
  bind('play',()=>video.play().catch(()=>{}))
  bind('pause',()=>video.pauseIntent930())
  bind('seekto',e=>seek(e.seekTime))
  bind('seekbackward',e=>skipFluid(video,-(e.seekOffset||10)))
  bind('seekforward',e=>skipFluid(video,e.seekOffset||10))
  for(const event of ['intent930','playing','pause','seeked','ratechange','loadedmetadata'])video.addEventListener(event,update)
 }
 const before=cleanup
 cleanup=()=>{
  document.removeEventListener('visibilitychange',stayAwake)
  release()
  if(ms){
   for(const event of ['playing','pause','seeked','ratechange','loadedmetadata'])video.removeEventListener(event,update)
   for(const action of handlers)try{ms.setActionHandler(action,null)}catch{}
   try{ms.metadata=null;ms.playbackState='none';ms.setPositionState()}catch{}
  }
  before()
 }

}
function backup25(){
 const d=dialog('<h2>Cópia pessoal</h2><p>Contém diário, sessões, histórico disponível, favoritos e posições. Guarde em local privado.</p>')
 if(me.owner)archive25(d)
 else d.insertAdjacentHTML('beforeend','<p>Para restauração completa, use a tela administradora com este perfil ativo.</p>')
 click25(d,'Exportar cópia parcial',()=>file17('symples-play.json','application/json',JSON.stringify({version:25,profile:profile.id,notes:library.notes,history:library.history,items:library.items.filter(i=>i.liked||i.position).map(({id,liked,position,duration})=>({id,liked,position,duration}))})))

 const input=document.createElement('input');input.type='file';input.accept='.json';input.setAttribute('aria-label','Cópia do perfil')
 d.append(input)
 click25(d,'Restaurar sessões e memórias ausentes',async()=>{
 const file=input.files[0]
 if(!file||file.size>10000000)throw Error('Selecione um arquivo JSON de até 10 MB.')
 const data=JSON.parse(await file.text())
 if(data.version!==25||data.profile!==profile.id||!Array.isArray(data.notes))throw Error('Cópia incompatível com o perfil.')
 const allowed=new Set(library.items.map(i=>i.id)),owner=profile.id
 const list=data.notes.filter(n=>n.kind==='studio25'&&!noteFor(n.item,n.kind)).map(n=>{
 const v=JSON.parse(n.value)
 if(!['memory','ticket'].includes(v.type)||!allowed.has(v.item)||!Number.isFinite(Date.parse(v.date))||!/^[a-z0-9_-]{1,100}$/i.test(n.item))return null
 return {id:n.item,type:v.type,date:v.date,item:v.item,archive:v.type==='memory',memo:String(v.memo||'').slice(0,1200),who:String(v.who||'').slice(0,70),remind:String(v.remind||'').slice(0,10)}
 }).filter(Boolean)
 if(!list.length)throw Error('Nenhuma sessão ou memória ausente neste acervo.')
 if(!confirm('Adicionar '+list.length+' registros sem substituir os existentes?'))return
 for(const v of list){if(profile?.id!==owner)throw Error('Perfil alterado');await put25(v)}
 d.close();refreshAlbum25()
 })
}

function archive25(d){
 const id=profile.id
 let signature=null;const call=(vault25,payload)=>api('personal',{profile:id,target40:id,vault25,payload,signature})
 const box=document.createElement('section')
 box.className='restore25'
 box.innerHTML='<h3>Perfil completo</h3><p>A cópia inclui nome, avatar, foto, preferências, ingressos, pedidos, diário, progresso e histórico. PIN, acesso e controles parentais atuais são preservados. Até 8 MB. Uma cópia assinada pode ser importada em outro perfil. Se o nome estiver em uso, o nome de destino será mantido. O arquivo contém dados pessoais. Guarde-o em local seguro.</p><input type="file" accept=".json" aria-label="Cópia completa"><p role="status"></p><div class="line"></div>'
 d.append(box)
 const input=box.querySelector('input'),status=box.querySelector('p[role]'),tools=box.querySelector('div')
 const preview=async()=>{
 const f=input.files[0]
 if(!f||f.size>16500000)throw Error('Selecione uma cópia completa válida.')
 const file32=await f.text(),bundle=JSON.parse(file32),raw=bundle.transfer32?bundle.payload:file32,data=JSON.parse(raw);signature=bundle.transfer32?bundle.signature:null
 if(!data.profile||data.format!==251||!['notes','states','history','wishes'].every(k=>Array.isArray(data[k])))throw Error('Selecione uma cópia completa deste perfil.')
 status.textContent=data.name+' → '+profile.name+' · '+data.states.length+' títulos com estado salvo · '+data.history.length+' registros no histórico · '+data.notes.length+' notas · '+data.wishes.length+' pedidos'
 return raw
 }
 input.onchange=()=>preview().catch(e=>status.textContent=e.message)
 click25(tools,'Baixar perfil completo',async()=>{
 const values=JSON.stringify(Object.fromEntries(prefs17.map(k=>[k,setting12(k)])))
 if(values.length>12000)throw Error('Ajustes pessoais acima do limite. Reduza os ajustes manuais de gosto.')
 await record('settings','prefs17',values)
 const result=await call('export')
 file17('perfil-'+local25(new Date()).slice(0,10)+'.json','application/json',result.signature?JSON.stringify({...result,transfer32:true}):result.payload)
 })
 const apply=async undo=>{
 const raw=undo?undefined:await preview()
 if(!confirm((undo?'Voltar à cópia anterior':'Substituir os dados atuais')+' de '+profile.name+'? Uma cópia do estado anterior ficará disponível para desfazer.'))return
 await call(undo?'undo':'restore',raw)
 for(const k of prefs17)localStorage.removeItem(pref(k))
 location.replace('/')
 }
 click25(tools,'Restaurar perfil',()=>apply(false))
 click25(tools,'Desfazer restauração',()=>apply(true))
 d.insertAdjacentHTML('beforeend','<h3>Cópias parciais e antigas</h3>')
}
function region25(x){return String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
function countries25(world,filtered){
 const names=new Map()
 for(const country of world)for(const id of country.slice(0,5))if(id&&id!=='-99')names.set(region25(id),country)
 for(const [alias,key] of Object.entries({eua:'us',usa:'us',uk:'gb','united states':'us','south korea':'kr','coreia do sul':'kr',inglaterra:'gb',england:'gb'}))if(names.has(key))names.set(alias,names.get(key))
 const groups=new Map()
 filtered.forEach(([key,items],index)=>{
 const c=names.get(region25(key.split(' · ')[1]))
 if(!c)return
 if(!groups.has(c))groups.set(c,{index,items:new Set()})
 items.forEach(i=>groups.get(c).items.add(i))
 })
 return groups
}
async function atlas25(filtered,ids,list){
 const box=document.createElement('section')
 box.id='atlas25';list.before(box)
 box.innerHTML='<div class="line"><b>Passaporte cinematográfico</b><span role="status">Carregando mapa…</span></div><div class="viewport25"><svg viewBox="0 0 1080 540" aria-label="Países de produção"></svg></div><small>Coral · assistido　 Dourado · para descobrir　 Geografia · Natural Earth</small>'
 const world=await (await fetch('/play-world.json')).json()
 if(!box.isConnected)return
 const svg=box.querySelector('svg'),tools=box.querySelector('.line'),status=box.querySelector('span'),view=box.querySelector('.viewport25')
 const groups=countries25(world,filtered)
 let visited=0,zoom=1
 const grow=n=>{zoom=Math.max(1,Math.min(5,n));svg.style.width=zoom*100+'%';svg.style.maxWidth='none'}
 click25(tools,'−',()=>grow(zoom-1))
 click25(tools,'+',()=>grow(zoom+1))
 click25(tools,'Ver mundo',()=>{grow(1);view.scrollTo(0,0)})
 for(const country of world){
 const path=document.createElementNS(svg.namespaceURI,'path')
 path.setAttribute('d',country[5]);svg.append(path)
 const g=groups.get(country)
 if(!g)continue
 const seen=[...g.items].filter(i=>ids.has(i.id)).length
 if(seen)visited++
 const name=country[1]+' · '+seen+' de '+g.items.size+' assistidos'
 path.setAttribute('aria-label',name);path.setAttribute('tabindex','0');path.setAttribute('role','button')
 path.setAttribute('class',seen?'visited25':'open25')
 path.onfocus=path.onpointerenter=()=>{status.textContent=name}
 path.onclick=()=>{
 status.textContent=name
 svg.querySelector('[aria-pressed=true]')?.removeAttribute('aria-pressed')
 path.setAttribute('aria-pressed','true')
 const films=[...g.items]
 $('#pieces17').innerHTML=row(country[1],films.slice(0,24))
 if(films.length>24)click25($('#pieces17'),'Ver todos',()=>moreGrid(country[1],films))
 list.children[g.index]?.scrollIntoView({block:'nearest'})
 }
 path.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();path.onclick()}}
 }
 status.textContent=visited+' de '+groups.size+' países mapeados visitados'
}

const marks251={
 calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h3m3 0h2',
 film:'M3 4h18v16H3zM7 4v16m10-16v16M3 9h4m10 0h4M3 15h4m10 0h4',
 star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
 heart:'M12 21L3 12C-2 4 8-1 12 7 16-1 26 4 21 12Z',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2 6-6 2 2-6Z',
 tune:'M3 6h6m4 0h8M3 18h10m4 0h4M9 4v4h4V4zM13 16v4h4v-4z',
 tv:'M2 5h20v13H2zM9 21h6M10 9l5 3-5 3z',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 folder:'M2 5h8l2 3h10v12H2zM3 12h18',
 home:'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
 exit:'M9 4H3v16h6M9 12h13m-5-5 5 5-5 5'
}
Object.assign(marks251,{
 info:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6 M12 7v.4",
 check:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M7 12l3 3 7-7",
 hide:"M2 2l20 20 M4 7l-2 5q5 8 14 6 M8 5q9-2 14 7l-3 4 M10 10a3 3 0 0 0 4 4"
})
function icon251(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(marks251[name]||icons12[name]||marks251.star)+'"/></svg>'
}
function menu251(personal){
 const groups=personal?[
 ['Seu perfil',[['visitor40','Sessão de convidado','user'],...(me.owner?[['id402','Convites','user'],['health40','Saúde da biblioteca','film']]:[]),['identity32','Visual do Play','star'],['prefs','Preferências','tune'],['backup251','Cópias e restauração','folder'],['profiles','Trocar ou editar perfil','user'],...(navigator.standalone||matchMedia('(display-mode: standalone)').matches?[]:[install?['install','Instalar aplicativo','tv']:['help12','Como instalar','tv']]),['exit','Sair deste aparelho','exit']]]
 ]:[
 ...(matchMedia('(max-width:970px)').matches?[['Navegar',[['home','Início','film'],['movies','Filmes','film'],['series','Séries','tv'],['tv','TV','tv'],['room900','Controle e sala','user']]]]:[]),
 ['Catálogo',[['explore','Gêneros e coleções','film'],['discover900','Escolher por tempo ou clima','calendar'],...(profile.kids?[]:[['discover','Buscar fora do acervo','search']])]],
 ['Biblioteca',[['liked','Minha lista','heart'],['diary','Histórico e cenas','time'],...(profile.kids?[]:[['wish2000','Quero assistir','heart']])]]
 ]
 const d=dialog('<h2>'+esc(personal?profile.name:'Explorar')+'</h2>'+groups.map(([label,buttons])=>'<section><h3>'+label+'</h3><div class="tiles251">'+buttons.map(([key,title,icon])=>button(key,icon251(icon)+'<span>'+title+'</span>')).join('')+'</div></section>').join(''))
 d.classList.add('pop12','lounge251','menu32')
 if(!personal)d.classList.add('explore500')
 if(personal){
 const v=cfg32('identity32'),i=library.items.find(i=>i.id===v.cover)
 const summary=document.createElement('div');summary.className='summary32'
 const next=agendaData251(library.items,entries25()).find(e=>e.movie&&Date.parse(e.date)>Date.now())
 summary.innerHTML=(i?artwork(i,true):'')+'<span>'+library.items.filter(x=>x.liked).length+' favoritos · '+new Set(library.history.filter(x=>x.ends).map(x=>x.item)).size+' assistidos'+(next?'<br>Próxima sessão · '+title(next.movie)+' · '+new Date(next.date).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'')+'</span>'
 d.querySelector('h2').after(summary)
 if(typeof mountPassport==='function')mountPassport(summary,false)
 }
}
function agendaData251(items,rows){
 const index=new Map(items.map(i=>[i.id,i]))
 return [...rows.filter(e=>e.type==='ticket'),...items.map(legacy25).filter(e=>e.date)]
 .filter(e=>Number.isFinite(Date.parse(e.date)))
 .map(e=>({...e,movie:index.get(e.item)}))
 .sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))
}
function agenda251(selected){
 const d=dialog('<small>SYMPLES PLAY　 /　 SESSÕES</small><h2>Minha agenda</h2><div class="line"></div><div class="schedule251"></div>')
 d.classList.add('lounge251')
 const tools=d.querySelector('.line'),list=d.querySelector('.schedule251')
 click25(tools,'+ Agendar',()=>{d.close();pick25(i=>book25(i))}).className='hot'
 click25(tools,'Dupla, festival ou surpresa',()=>{d.close();plans40()});const entries=agendaData251(library.items,entries25())
 const now=Date.now()
 const upcoming=entries.filter(e=>Date.parse(e.date)>=now),past=entries.filter(e=>Date.parse(e.date)<now).reverse()
 function render(mode){
 list.replaceChildren()
 for(const b of tools.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
 const rows=mode==='Todas'?[...upcoming,...past]:mode==='Próximas'?upcoming:past
 if(!rows.length)list.textContent='Nenhuma sessão neste período.'
 let group=''
 for(const e of rows){
 const date=new Date(e.date),name=date.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
 if(group!==name){group=name;const h=document.createElement('h3');h.textContent=name;list.append(h)}
 const i=e.movie
 const b=click25(list,'',()=>{d.close();ticket17(i,e)})
 b.disabled=!i
 b.innerHTML='<time>'+date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</time><span><b>'+(i?title(i):'Título indisponível')+'</b><small>'+esc([e.who,i&&duration9(i)?Math.ceil(duration9(i)/60)+' min':'',date<now?'Passada':''].filter(Boolean).join(' · '))+'</small></span><strong>Ingresso ›</strong>'
 if(e.id===selected){b.classList.add('chosen251');requestAnimationFrame(()=>b.scrollIntoView({block:'nearest'}))}
 }
 }
 for(const mode of ['Todas','Próximas','Passadas'])click25(tools,mode,()=>render(mode)).dataset.mode=mode
 render('Todas')
}

function tone251(i){
 const genres=(i.meta?.genres||[]).join(' ')
 if(/terror|mistério|suspense/i.test(genres))return 'ruby251'
 if(/aventura|fantasia|anima/i.test(genres))return 'gold251'
 if(/document|natureza/i.test(genres))return 'jade251'
 if(/ficção|espaço/i.test(genres))return 'ice251'
 if(/romance|comédia/i.test(genres))return 'rose251'
 return 'violet251'
}

// Interface, perfil e seleção local
function countdown32(date,now,duration){
 const seconds=Math.ceil((date-now)/1000)
 if(seconds<=0)return seconds<-(duration||7200)?'Sessão passada':'Sala aberta'
 const time=date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
 const days=Math.round((new Date(date).setHours(0,0,0,0)-new Date(now).setHours(0,0,0,0))/86400000)
 if(seconds<=600)return 'Faltam '+Math.floor(seconds/60)+' min '+String(seconds%60).padStart(2,'0')+' s'
 if(seconds<3600)return 'Começa em '+Math.ceil(seconds/60)+' minutos'
 if(days<=1)return (days?'Amanhã':'Hoje')+' às '+time
 if(days<7)return date.toLocaleDateString('pt-BR',{weekday:'long'})+' às '+time
 return date.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})+' às '+time
}
function ticketTools32(d,e){
 const box=d.querySelector('.ticket17'),tools=box.querySelector('.line')
 if(!tools)return
 const more=document.createElement('details');more.innerHTML='<summary>Mais opções</summary>'
 const primary=document.createElement('div');primary.className='line primary32'
 box.append(primary,more)
 primary.append(box.querySelector('[data-action=play]'))
 const next=[...tools.children].find(b=>b.textContent===(e.archive?'Minha memória':'Reagendar'))
 if(next)primary.append(next)
 if(!e.archive)tools.prepend(box.querySelector('#ics17'))
 click25(tools,'Abrir sessão de cinema',()=>{d.close();prelude40(e.item)})
 more.append(tools)
}
function pt32(c){
 const aliases={'united states of america':'US','united states':'US','united kingdom':'GB',france:'FR',germany:'DE',japan:'JP',brazil:'BR',spain:'ES',italy:'IT',canada:'CA',china:'CN','south korea':'KR',india:'IN',russia:'RU',mexico:'MX',belgium:'BE',sweden:'SE',netherlands:'NL',australia:'AU'}
 const id=aliases[String(c).toLowerCase()]||String(c).toUpperCase()
 try{return /^[A-Z]{2}$/.test(id)?new Intl.DisplayNames('pt-BR',{type:'region'}).of(id):c}catch{return c}
}
function cfg32(key){
 try{return JSON.parse(setting12(key)||'{}')||{}}catch{return {}}
}
function paint32(){
 if(!profile)return
 const v=cfg32('identity32')
 document.body.style.setProperty('--mine32',/^#[a-f0-9]{6}$/i.test(v.color)?v.color:'#ff8d71')
 document.body.classList.toggle('plain32',!!v.plain)
}
function identity32(){
 const v=cfg32('identity32')
 const d=dialog('<small>MEU PERFIL · SYMPLES PLAY</small><h2>'+esc(profile.name)+'</h2><div class="identity32"></div><label>Cor de destaque <input type="color"></label><p><label><input type="checkbox"> Reduzir efeitos e movimentos</label></p><div class="line"></div>')
 d.classList.add('lounge251')
 const [color,plain]=d.querySelectorAll('input'),actions=d.querySelector('.line'),preview=d.querySelector('.identity32')
 color.value=v.color||'#ff8d71';plain.checked=!!v.plain
 function render(){const movie=library.items.find(i=>i.id===v.cover);preview.innerHTML=(movie?artwork(movie,true):'')+'<b>'+esc(profile.name)+'</b>';preview.style.borderColor=color.value}
 color.oninput=render;render()
 click25(actions,'Escolher capa',()=>pick25(i=>{v.cover=i.id;render()}))
 click25(actions,'Remover capa',()=>{delete v.cover;render()})
 click25(actions,'Salvar',()=>{localStorage.setItem(pref('identity32'),JSON.stringify({...v,color:color.value,plain:plain.checked}));localStorage.setItem(pref('skin12'),'original');savePrefs17();surface12();d.close();menu251(true)}).className='hot'
}
function colors32(img){
 if(!img||document.body.classList.contains('plain32')||setting12('eco17')==='on')return
 const i=img.closest('.hero')?.querySelector('[data-action=like]')?.dataset.value
 if(i&&!opts(profile).private){
 const views=cfg32('views32'),today=Math.floor(Date.now()/86400000)
 views[i]=today
 try{localStorage.setItem(pref('views32'),JSON.stringify(Object.fromEntries(Object.entries(views).sort((a,b)=>b[1]-a[1]).slice(0,160))))}catch{}
 }
 if(economy40())return
 const url=img.src.replace(/[/]w(1280|780|500)[/]/,'/w92/');if(palette40.has(url))return wash40(img,...palette40.get(url))
 const source=new Image();source.crossOrigin='anonymous'
 source.onload=()=>{
 if(!img.isConnected)return
 const canvas=document.createElement('canvas');canvas.width=20;canvas.height=12
 const ctx=canvas.getContext('2d');ctx.drawImage(source,0,0,20,12)
 const rgb=ctx.getImageData(0,0,20,12).data,tones=[]
 for(let j=0;j<rgb.length;j+=4){
 const c=Array.from(rgb.slice(j,j+3)),max=Math.max(...c),min=Math.min(...c)
 if(max-min>32&&max>80)tones.push(c)
 }
 if(tones.length<5)return
 const average=list=>[0,1,2].map(j=>Math.round(list.reduce((t,c)=>t+c[j],0)/list.length))
 const main=average(tones),secondary=average(tones.slice(0,Math.ceil(tones.length/3)))
 if(palette40.size>80)palette40.clear();palette40.set(url,[main,secondary]);wash40(img,main,secondary)
 };source.src=url
}
function balance32(arr){
 if(!profile||opts(profile).private||arr.length<3)return
 const views=cfg32('views32')
 arr.splice(0,Math.min(10,arr.length),...arr.slice(0,10).sort((a,b)=>(views[a.id]||0)-(views[b.id]||0)))
}
function taste32(){
 const weights=new Map(),watched=new Map(),custom=cfg32('tastes32')
 for(const h of library.history)watched.set(h.item,(watched.get(h.item)||0)+Number(h.ends||0))
 const tags=i=>[...(i.meta?.genres||[]),...(i.meta?.people||[]).slice(0,6).map(p=>p.Name),...(i.meta?.extra?.country||[]),String(i.meta?.releaseDate||'').slice(0,3)+'0'].filter(x=>x&&x!=='0')
 const set=(t,n)=>weights.set(t,(weights.get(t)||0)+n)
 for(const i of library.items){
 const n=({love:6,like:3,bad:-4,never:-8}[rating(i)]||0)+(i.liked?2:0)+Math.min(4,(watched.get(i.id)||0)*2)-(i.duration&&i.position>0&&i.position/i.duration<.15&&Date.now()-i.updated>1209600000?1:0)
 if(n)for(const t of tags(i))set(t,n)
 }
 for(const t of String(opts(profile).genres||'').split(','))set(t.trim(),6)
 return i=>tags(i).map(t=>[t,(weights.get(t)||0)+Number(custom[t]||0)]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>b[1]-a[1])
}
function rank32(items){
 const score=taste32()
 return items.filter(i=>!['bad','never'].includes(rating(i))).map(i=>[i,score(i).reduce((s,x)=>s+x[1],0)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
}
function why32(i){
 const d=dialog('<small>MEU GOSTO · NESTE APARELHO</small><h2>'+title(i)+'</h2><p>Os pontos combinam avaliações, favoritos, preferências e histórico. Ajuste o que deseja encontrar com mais frequência.</p><section></section>')
 d.classList.add('lounge251')
 const target=d.querySelector('section')
 const render=()=>{
 target.replaceChildren()
 for(const [t,n] of taste32()(i)){
 const line=document.createElement('div');line.className='taste32'
 const label=document.createElement('span');label.textContent=t+' · '+n+' pts';line.append(label);target.append(line)
 for(const [key,amount] of [['−',-5],['+',5]])click25(line,key,()=>{const v=cfg32('tastes32');v[t]=Math.max(-100,Math.min(100,Number(v[t]||0)+amount));localStorage.setItem(pref('tastes32'),JSON.stringify(v));savePrefs17();render()}).setAttribute('aria-label',key+' '+t)
 }
 if(!target.children.length)target.textContent='Ainda não há metadados para esse título.'
 }
 render()
 click25(d,'Zerar ajustes manuais',()=>{localStorage.removeItem(pref('tastes32'));savePrefs17();render()})
}
function pick32(){
 const d=dialog('<small>SESSÃO SOB MEDIDA</small><h2>O que você quer sentir?</h2><div class="line moods32"></div><div class="line"><label>Terminar até <input type="time"></label><label>Intervalo (min) <input type="number" min="0" max="120" value="0"></label></div><div class="line actions32"></div><section class="picks32"></section>')
 d.classList.add('lounge251')
 const [time,gap]=d.querySelectorAll('input'),results=d.querySelector('section'),actions=d.querySelector('.actions32')
 let mood='',pool=[]
 const fill=()=>{
 const now=new Date(),limit=new Date()
 if(time.value){const [h,m]=time.value.split(':').map(Number);limit.setHours(h,m,0,0);if(limit<=now)limit.setDate(limit.getDate()+1)}
 const minutes=Math.max(0,Math.min(120,Number(gap.value)||0))
 const remaining=i=>Math.max(0,duration9(i)-(i.position&&i.position<duration9(i)*.97?i.position:0))
 const end=i=>+now+1000*(remaining(i)+60*minutes)
 pool=library.items.filter(i=>!['bad','never'].includes(rating(i))&&(!time.value||(remaining(i)>0&&end(i)<=limit))&&(!mood||mood.test([...(i.meta?.genres||[]),i.meta?.tagline].join(' '))))
 const ranked=rank32(pool);pool=[...new Set([...ranked,...pool])]
 results.replaceChildren()
 for(const i of pool.slice(0,12))click25(results,i.title+(remaining(i)?' · até '+new Date(end(i)).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''),()=>{d.close();detail(i.id)})
 if(!pool.length)results.textContent='Nada cabe nessa combinação. Experimente outro horário ou clima.'
 }
 for(const [name,pattern] of [['Todos',''],['Desligar',/comédia|aventura|família/i],['Impressionar',/fantasia|ficção|ação/i],['Rir',/comédia/i],['Pensar',/drama|document/i],['Mistério',/suspense|mistério|crime/i],['Relaxar',/romance|anima/i],['Em família',/família|anima/i],['Aventura',/aventura|ação/i],['Nostalgia',/clássico|história|musical/i]]){
 const b=click25(d.querySelector('.moods32'),name,()=>{mood=pattern;for(const x of b.parentElement.children)x.setAttribute('aria-pressed',String(x===b));fill()})
 }
 click25(actions,'Duelo',()=>{
 if(pool.length<2)throw Error('Escolha pelo menos dois títulos.')
 const queue=pool.slice(0,8)
 function round(a){
 const b=queue.shift();results.replaceChildren()
 if(!b){click25(results,'Vencedor · '+a.title,()=>{d.close();detail(a.id)});return}
 for(const i of [a,b])click25(results,i.title,()=>round(i))
 }
 round(queue.shift())
 })
 click25(actions,'Sem spoilers',()=>{
 const i=pool[Math.floor(Math.random()*pool.length)]
 if(!i)throw Error('Ajuste os filtros.')
 results.replaceChildren()
 const text=document.createElement('p');text.textContent=(i.meta?.genres||[]).join(' · ')+' · '+(duration9(i)?Math.ceil(duration9(i)/60)+' min':'Duração desconhecida');results.append(text)
 click25(results,'Assistir às cegas',()=>{d.close();play(i.id)})
 click25(results,'Revelar',()=>{d.close();detail(i.id)})
 })
 time.oninput=gap.oninput=fill;fill()
}

async function complete32(){
 const source=library
 if(source.history.length<2000||source.complete32)return
 const rows=[]
 let cursor=null
 do{
 const page=await api('personal',{profile:profile.id,history32:true,cursor})
 if(source!==library)throw Error('Perfil alterado')
 rows.push(...page.rows)
 cursor=page.next
 }while(cursor)
 source.history=rows
 source.complete32=true
}
async function weekly32(data,times,group){
 const source=library
 const rows=Array.from({length:times},(_,n)=>{
 const dt=new Date(data.date);dt.setDate(dt.getDate()+7*n)
 return {id:crypto.randomUUID(),value:JSON.stringify(group?group[n]:{...data,date:dt.toISOString()})}
 })
 const {stamp}=await api('personal',{profile:profile.id,weekly32:rows})
 if(source!==library||!stamp)throw Error('Verifique a agenda')
 for(const row of rows)library.notes.unshift({kind:'studio25',item:row.id,value:row.value,stamp})
 return {id:rows[0].id}
}
async function mem32(){
 await complete32()
 const d=dialog('<small>MEU TEMPO DE CINEMA</small><h2>Minhas lembranças</h2><div class="line"></div><section></section>')
 d.classList.add('lounge251')
 const items=new Map(library.items.map(i=>[i.id,i])),hist=library.history.filter(h=>h.ends&&items.has(h.item)).sort((a,b)=>b.day.localeCompare(a.day))
 const date=local25(new Date()).slice(0,10),list=d.querySelector('section'),memory=entries25().filter(x=>x.type==='memory')
 function render(mode){
 list.replaceChildren()
 const rows=hist.filter(h=>mode===0||(mode===1?h.day.slice(5)===date.slice(5)&&h.day<date:memory.some(x=>x.item===h.item&&x.remind&&x.remind<=date)))
 if(!rows.length)list.textContent='Nenhuma sessão nesta seleção.'
 let n=0
 function batch(){
 for(const h of rows.slice(n,n+18)){
 const id='m-'+h.day+'-'+h.item,i=items.get(h.item)
 const saved=memory.find(x=>x.id===id)||{id,item:i.id,date:h.day+'T12:00',archive:true}
 const b=click25(list,'',()=>memory25(i,saved))
 b.className='memory32'
 b.innerHTML='<time>'+h.day.split('-').reverse().join('/')+'</time><strong>'+title(i)+'</strong><span>'+esc(saved.memo||'Registrar memória')+'</span>'
 }
 n+=18
 if(n<rows.length){const more=click25(list,'Ver mais',()=>{more.remove();batch()})}
 }
 batch()
 }
 ;['Linha do tempo','Neste dia','Cápsulas'].forEach((name,n)=>click25(d.querySelector('.line'),name,()=>render(n)))
 render(0)
}
function snap32(video,item,t){
 if(opts(profile).private||video.readyState<2)return
 try{
 const c=document.createElement('canvas');c.width=160;c.height=90
 c.getContext('2d').drawImage(video,0,0,160,90)
 const data=cfg32('shots32')
 data[item.id+'@'+t]=c.toDataURL('image/jpeg',.68)
 localStorage.setItem(pref('shots32'),JSON.stringify(Object.fromEntries(Object.entries(data).slice(-50))))
 }catch{}
}
function thumb32(b,item,t){
 const src=cfg32('shots32')[item.id+'@'+t]
 if(!src?.startsWith('data:image/jpeg;base64,'))return
 const image=new Image();image.src=src;image.width=118;image.alt='';b.prepend(image)
}
function player32(video,item){
 const tools=$('.tools'),box=video.parentElement
 click25(tools,'Modo madrugada',()=>{box.classList.toggle('night32');$('#low')?.click()})
 const presets=['Original','TV','Tablet','Celular']
 const apply=n=>{
 box.dataset.preset=n
 video.style.setProperty('--size',['','34px','26px','18px'][n]||((setting12('size')||24)+'px'))
 }
 if(setting12('preset32'))apply(Number(setting12('preset32')))
 click25(tools,'Tela e legendas',()=>{
 const d=dialog('<h2>Perfil desta tela</h2><p>Tamanho da legenda e dos controles neste aparelho</p>')
 presets.forEach((label,n)=>click25(d,label,()=>{apply(n);localStorage.setItem(pref('preset32'),String(n));savePrefs17();d.close()}))
 })
 click25(tools,'Ler diálogos',()=>{
 const track=[...video.textTracks].find(t=>t.mode==='showing'&&t.cues?.length)
 if(!track)throw Error('Ative uma legenda primeiro.')
 const d=dialog('<h2>Diálogos</h2><input type="search" placeholder="Localizar fala"><section class="picks32"></section>')
 video.pause()
 const input=d.querySelector('input'),list=d.querySelector('section')
 const cues=Array.from(track.cues)
 function render(){
 list.replaceChildren()
 const selected=cues.filter(c=>!input.value||c.text.toLowerCase().includes(input.value.toLowerCase()))
 let n=0
 function batch(){
 for(const c of selected.slice(n,n+60))click25(list,clock6(c.startTime)+' · '+c.text,()=>{video.currentTime=c.startTime;d.close();video.play().catch(()=>{})})
 n+=60
 if(n<selected.length){const more=click25(list,'Mais falas',()=>{more.remove();batch()})}
 }
 batch()
 }
 input.oninput=render;render()
 })
 click25(tools,'Cenas marcadas',()=>{
 const d=dialog('<h2>Minhas cenas</h2><section class="picks32"></section>')
 for(const n of library.notes.filter(x=>x.kind==='bookmark'&&x.item.startsWith(item.id+'@'))){
 const t=Number(n.item.split('@').pop())
 const b=click25(d.querySelector('section'),clock6(t)+' · '+n.value,()=>{video.currentTime=t;d.close()});thumb32(b,item,t)
 }
 if(!d.querySelector('section').children.length)d.querySelector('section').textContent='Use Salvar cena durante o filme.'
 })
}

// Index by the current array and invalidate after writes or profile switches.
let index40, notes40, size40
const search40=new WeakMap(), palette40=new Map()
function lookup40(item,kind){
 const notes=library.notes
 if(!notes?.length)return
 if(notes!==notes40||notes.length!==size40){
  index40=new Map();notes40=notes;size40=notes.length
  for(let i=size40-1;i>=0;i--){
   const n=notes[i]
   if(!index40.has(n.item))index40.set(n.item,new Map())
   index40.get(n.item).set(n.kind,n.value)
  }
 }
 return index40.get(item)?.get(kind)
}
function query40(i){
 if(!search40.has(i))search40.set(i,region25([i.title,i.info,...(i.meta?.genres||[]),...(i.meta?.people||[]).map(p=>p.Name)].join(' ')))
 return search40.get(i)
}
function economy40(){
 return setting12('eco17')==='on'||navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2||matchMedia('(prefers-reduced-motion: reduce)').matches
}
function wash40(img,main,secondary){
 const host=img.closest('.hero')
 if(!host)return
 host.style.setProperty('--cinema251','rgb('+main.map(x=>Math.round(x*.64+92)).join(',')+')')
 host.style.setProperty('--wash32','rgb('+secondary.join(',')+')')
 if(document.body.dataset.skin==='dynamic')document.body.style.setProperty('--dynamic12','rgb('+main.map(x=>Math.min(255,x+92)).join(',')+')')
}
function scene40(name){
 const d=dialog('<small>SYMPLES PLAY　 /　 '+esc(profile.name)+'</small><h2>'+esc(name)+'</h2><div class="line"></div><section class="picks32"></section>')
 d.classList.add('lounge251','scene40')
 return d
}
function picks40(d,items){
 const list=d.querySelector('section');list.replaceChildren()
 if(!items.length)list.textContent='Ainda não há títulos para esta seleção.'
 let n=0
 function page(){
  for(const i of items.slice(n,n+16)){
   const b=click25(list,'',()=>{d.close();detail(i.id)})
   b.innerHTML=artwork(i)+'<strong>'+title(i)+'</strong><small>'+esc(i.meta?.releaseDate?.slice(0,4)||'')+' · '+clock6(duration9(i))+'</small>'
  }
  n+=16
  if(n<items.length){const more=click25(list,'Mostrar mais',()=>{more.remove();page()})}
 }
 page()
}
function eligible40(){return library.items.filter(i=>!['bad','never'].includes(rating(i)))}
function period40(){return ['madrugada','manhã','tarde','noite'][Math.floor(new Date().getHours()/6)]}
function discovery40(){
 const d=scene40('Sala de descobertas'),tools=d.querySelector('.line'),pool=eligible40()
 const seen=new Set(library.history.filter(h=>h.ends).map(h=>h.item))
 const rank=new Set(rank32(pool).slice(0,10)),habits=cfg32('hours40')[period40()]||{}
 const score=i=>Number(rank.has(i))*3-Number(seen.has(i.id))*5+Math.min(4,(i.meta?.genres||[]).reduce((a,g)=>a+(Number(habits[g])||0),0))+(new Date().getHours()>=22&&duration9(i)>0&&duration9(i)<=5400?2:0)
 const picks=pool.map(i=>[i,score(i)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
 click25(tools,'Para agora · '+period40(),()=>picks40(d,picks)).className='hot'
 click25(tools,'Esquecidos da lista',()=>picks40(d,pool.filter(i=>i.liked&&!i.position&&!seen.has(i.id))))
 click25(tools,'Sessão misteriosa',()=>{d.close();mystery40()})
 click25(tools,'Por década',()=>{
 const list=d.querySelector('section');list.replaceChildren()
 const sets=new Map()
 for(const i of pool){const y=parseInt(i.meta?.releaseDate);if(!y)continue;const k=y-y%10;if(!sets.has(k))sets.set(k,[]);sets.get(k).push(i)}
 for(const [k,a] of [...sets].sort((a,b)=>b[0]-a[0]))click25(list,k+' · '+a.length+' títulos',()=>picks40(d,a))
 if(!sets.size)list.textContent='Sem datas de lançamento.'
 })
 click25(tools,'Passaporte de cinema',()=>{
 const list=d.querySelector('section');list.replaceChildren()
 const stamps=new Map()
 for(const i of pool.filter(i=>seen.has(i.id)))for(const t of [...(i.meta?.extra?.country||[]),...(i.meta?.genres||[])]){
 if(!stamps.has(t))stamps.set(t,[]);stamps.get(t).push(i)}
 for(const [t,items] of stamps)click25(list,'✦ '+t+' · '+items.length,()=>picks40(d,items))
 if(!stamps.size)list.textContent='Conclua um filme com metadados para ganhar o primeiro carimbo.'
 })
 picks40(d,picks)
}
function mystery40(){
 const pool=eligible40().filter(i=>!i.position)
 if(!pool.length)return toast('Nenhum título disponível para surpresa.')
 const i=pool[Math.floor(Math.random()*pool.length)],d=scene40('Sessão misteriosa'),tools=d.querySelector('.line'),list=d.querySelector('section')
 const y=parseInt(i.meta?.releaseDate)
 const clues=[duration9(i)?clock6(duration9(i)):null,y?'Década de '+(y-y%10):null,i.meta?.genres?.join(' · '),i.meta?.extra?.country?.join(' · ')].filter(Boolean)
 const hint=click25(tools,'Outra pista',()=>{if(!clues.length){hint.remove();list.insertAdjacentHTML('beforeend',artwork(i)+'<strong>'+title(i)+'</strong>');return}
 const p=document.createElement('p');p.textContent=clues.shift();list.append(p);if(!clues.length)hint.textContent='Revelar'})
 hint.click()
 click25(tools,'Assistir às cegas',()=>{d.close();play(i.id)}).className='hot'
 click25(tools,'Sortear de novo',()=>{d.close();mystery40()})
}
function player40(video,item){
 const start=performance.now(),who=profile,source=library
 let at=0,stalls=0,wait=0,first=0,learned=false
 const valid=()=>profile===who&&source===library&&video.isConnected
 const end=()=>{if(at)wait+=performance.now()-at;at=0}
 let reported=false,seekAt=0,seekMs=0,seeks=0
 video.addEventListener('seeking',()=>{seekAt=performance.now();end()})
 video.addEventListener('playing',()=>{
  if(seekAt&&!video.seeking){seeks++;seekMs+=performance.now()-seekAt;seekAt=0}
 })
 function sendQuality(failed){
  if(reported||opts(who).private||who!==profile)return
  reported=true
  end()
  api('music',{action:'quality',app:'Play',build:'stable-02',profile:who.id,
    metrics:[first?1:0,first,stalls,Math.round(wait),seeks,Math.round(seekMs),video.recoveriesFluid||0,failed?1:0]}).catch(()=>{})
 }
 video.addEventListener('error',()=>{if(video.error?.code===4)sendQuality(true)})
 function report(){
 if(!valid()||!first||reported||opts(who).private)return
 sendQuality(false)
 api('fault',{sample40:[first,stalls,Math.round(wait),Math.round(source.list40||0)],profile:who.id}).catch(()=>{})
 }
 video.addEventListener('ended',report)
 video.addEventListener('timeupdate',()=>{if(!reported&&first&&performance.now()-start>=30000)report()})
 video.addEventListener('waiting',()=>{if(first&&!at&&!video.seeking&&!video.paused){at=performance.now();stalls++}})
 video.addEventListener('playing',()=>{end();if(!first)first=Math.round(performance.now()-start)})
 video.addEventListener('timeupdate',()=>{
 if(learned||!valid()||opts(who).private||video.played.length===0)return
 let played=0;for(let n=0;n<video.played.length;n++)played+=video.played.end(n)-video.played.start(n)
 if(played<60)return
 learned=true
 try{const data=cfg32('hours40'),k=period40(),counts=data[k]||{}
 for(const g of item.meta?.genres||[])counts[g]=Math.min(50,(Number(counts[g])||0)+1)
 data[k]=counts;localStorage.setItem(pref('hours40'),JSON.stringify(data))}catch{}
 })
 const pause=document.createElement('small');pause.className='pause40';pause.hidden=true
 video.parentElement.append(pause)
 video.addEventListener('pause',()=>{end();if(!valid()||video.ended||!Number.isFinite(video.duration))return
 const left=(video.duration-video.currentTime)/video.playbackRate
 pause.textContent=item.title+' · Restam '+clock6(left)+' · Termina às '+time9(Date.now()+left*1000);pause.hidden=false})
 video.addEventListener('play',()=>pause.hidden=true)
 click25($('.tools'),'Fluidez',()=>{
 const d=scene40('Nesta reprodução')
 d.querySelector('section').textContent='Até reproduzir: '+(first?first+' ms':'aguardando')+' · Pausas por carregamento: '+stalls+' · Espera: '+Math.round(wait+(at?performance.now()-at:0))+' ms · '+(economy40()?'Efeitos reduzidos':'Efeitos completos')
 })
}

function plans40(){
 const d=scene40('Programar uma sessão'),box=d.querySelector('section'),source=library
 const pool=eligible40()
 if(!pool.length){box.textContent='Nenhum título disponível.';return}
 box.className='plans40'
 box.innerHTML='<label>Formato<select><option>Sessão dupla</option><option>Surpresa · sorteio ao salvar</option><option>Festival · 4 semanas</option><option>Cápsula do tempo</option></select></label><label>Quando<input type="datetime-local"></label><label>Primeiro filme<select></select></label><label>Segundo filme<select></select></label><label>Intervalo em minutos<input type="number" min="0" max="120" value="15"></label><label>Mensagem para o futuro<input maxlength="70"></label><p></p>'
 const [mode,date,a,b,gap,msg]=box.querySelectorAll('select,input')
 date.min=local25(new Date());date.value=local25(new Date(Date.now()+3600000))
 for(const i of pool){a.add(new Option(i.title,i.id));b.add(new Option(i.title,i.id))}
 if(pool.length>1)b.selectedIndex=1
 function plan(){
 const k=mode.selectedIndex,dt=new Date(date.value),x=pool[a.selectedIndex],y=pool[b.selectedIndex]
 a.parentElement.hidden=k===1;b.parentElement.hidden=gap.parentElement.hidden=k!==0;msg.parentElement.hidden=k!==3
 const error=!(dt>Date.now())?'Escolha uma data futura.':k===0&&(x===y||!duration9(x)||!duration9(y)||!gap.checkValidity())?'Escolha dois filmes diferentes com duração conhecida e um intervalo de até 120 minutos.':k===2&&pool.length<4?'Adicione pelo menos quatro títulos.':''
 box.querySelector('p').textContent=error||(k===0?'Término previsto · '+new Date(+dt+1000*(duration9(x)+duration9(y)+60*Number(gap.value))).toLocaleString('pt-BR'):'')
 if(error)return []
 return (k===0?[x,y]:k===2?[x,...pool.filter(i=>i!==x).slice(0,3)]:[k===1?pool[Math.floor(Math.random()*pool.length)]:x]).map((i,n)=>{
 const t=new Date(dt)
 if(k===2)t.setDate(t.getDate()+7*n)
 if(k===0&&n)t.setTime(+dt+1000*(duration9(x)+60*Number(gap.value)))
 return {item:i.id,type:'ticket',date:t.toISOString(),who:k===3?msg.value:mode.value}
 })
 }
 box.oninput=plan;plan()
 click25(box,'Guardar na agenda',async()=>{
 const group=plan();if(!group.length||library!==source)return
 if(group.length===1)await put25(group[0])
 else await weekly32(group[0],group.length,group)
 if(library===source){d.close();agenda251()}
 }).className='hot'
}
function mix40(channels){
 const items=eligible40().filter(i=>duration9(i)>0)
 const sets=[['Symples Mix',items],['Symples Curta',items.filter(i=>duration9(i)<=1800)],['Symples Retro',items.filter(i=>parseInt(i.meta?.releaseDate)<1990)],['Symples Family',items.filter(i=>/família|animação/i.test(i.meta?.genres))]]
 for(const [name,arr] of sets)if(arr.length){
 const offset=Math.floor(Date.now()/86400000)%arr.length
 channels.set(name,arr.slice(offset).concat(arr.slice(0,offset)))
 }
}
function health40(){
 const d=scene40('Saúde da biblioteca'),tools=d.querySelector('.line'),items=library.items
 d.classList.add('admin502');d.querySelector('small')?.remove()
 const counts=new Map(),key=i=>region25(i.title)+'|'+i.meta?.releaseDate?.slice(0,4)
 for(const i of items)counts.set(key(i),(counts.get(key(i))||0)+1)
 for(const [label,test] of [['Sem imagem',i=>!i.poster&&!i.backdrop],['Sem sinopse',i=>!i.info],['Duração ausente',i=>!duration9(i)],['Possíveis duplicatas',i=>counts.get(key(i))>1],['Sem data',i=>!i.meta?.releaseDate]]){
 const subset=items.filter(test)
 if(subset.length)click25(tools,label+' · '+subset.length,()=>picks40(d,subset))
 }
 d.querySelector('section').textContent=items.length+' títulos · '+(tools.childElementCount?'Escolha uma verificação.':'Nenhuma pendência encontrada.')
}

let back40
function save40(){
 back40={source:library,focus:document.activeElement?.dataset?.value,left:[...main.querySelectorAll('.grid,.strip12')].map(e=>e.scrollLeft)}
}
function restore40(){
 if(back40?.source!==library)return
 const state=back40;back40=null
 main.querySelectorAll('.grid,.strip12').forEach((e,n)=>e.scrollLeft=state.left[n]||0)
 if(state.focus)[...main.querySelectorAll('[data-action=detail]')].find(b=>b.dataset.value===state.focus)?.focus({preventScroll:true})
}

function next40(){
 if(economy40()||document.hidden||slides12.length<2)return
 const host=$('#feature12'),next=slides12[(slide12+1)%slides12.length]
 if(!host||setting12('rotate12')==='off'||!next)return
 const path=next.backdrop||next.poster
 if(!/^\/[\w.-]+\.(jpg|png|webp)$/i.test(path))return
 const img=new Image();img.fetchPriority='low';img.decoding='async'
 img.src='https://image.tmdb.org/t/p/'+(innerWidth<700?'w780':'w1280')+path
}
function feature40(){
 const host=$('#feature12'),img=host?.querySelector('img.poster')
 if(!img)return
 img.fetchPriority='high';img.loading='eager'
 const i=slides12[slide12],genres=i?.meta?.genres?.join(' ')||''
 const palette=[[/terror|crime/i,'#9a2644'],[/romance/i,'#d06273'],[/anima/i,'#b157c8'],[/document/i,'#278675'],[/ficção/i,'#5145ad'],[/aventura/i,'#ac632b']]
 host.style.setProperty('--light40',palette.find(([re])=>re.test(genres))?.[1]||'#854750')
 if(i)gallery40(host.querySelector('.hero'),i,6200)
 const idle=()=>{if(img.isConnected)next40()}
 if(img.complete)setTimeout(idle,700);else img.addEventListener('load',idle,{once:true})
}

function visitor40(){
 const source=library,d=scene40('Sessão de convidado'),tools=d.querySelector('.line'),list=d.querySelector('section')
 const note=document.createElement('p')
 note.textContent='Usa o catálogo permitido neste perfil. Não grava histórico, avaliações nem progresso. Fechar encerra a sessão.'
 tools.before(note)
 const q=document.createElement('input')
 q.type='search';q.placeholder='Buscar no catálogo';q.setAttribute('aria-label','Buscar no catálogo');tools.append(q)
 let video
 function stop(){if(video){video.pause();video.removeAttribute('src');video.load();video.remove();video=null}}
 function render(){
 stop()
 if(source!==library)return d.close()
 list.replaceChildren();q.hidden=false
 const term=region25(q.value),pool=source.items.filter(i=>region25(i.title).includes(term)).sort((a,b)=>a.title.localeCompare(b.title,'pt-BR'))
 let n=0
 function batch(){
 for(const i of pool.slice(n,n+24)){
 click25(list,i.title,()=>{
 if(library!==source)return d.close()
 list.replaceChildren();q.hidden=true
 video=document.createElement('video')
 video.controls=true;video.playsInline=true;video.autoplay=true;video.disablePictureInPicture=true
 video.setAttribute('aria-label',i.title)
 video.src='/cinema/video?id='+encodeURIComponent(i.id)
 list.append(video);click25(list,'Voltar ao catálogo',render)
 })
 }
 n+=24
 if(n<pool.length){const b=click25(list,'Mostrar mais',()=>{b.remove();batch()})}
 }
 batch()
 if(!pool.length)list.textContent='Nenhum título encontrado.'
 }
 q.oninput=render;d.addEventListener('close',stop);render()
}
function trackTV40(channels,schedule){
 const cards=[...main.querySelectorAll('.channel')]
 if(!cards.length)return
 let last=''
 function tick(){
 if(!cards[0].isConnected)return clearInterval(timer40)
 if(document.hidden)return
 const stamp=Math.floor(Date.now()/10000)
 if(last===stamp)return
 last=stamp
 for(const el of cards){
 const items=channels.get(el.dataset.value)
 if(!items?.length)continue
 const {i,t,total}=schedule(items),bar=el.querySelector('progress'),h=el.querySelector('h2')
 if(!bar||!h)continue
 if(el.dataset.now40!==i.id){
 el.dataset.now40=i.id;h.textContent=i.title
 while(bar.nextSibling)bar.nextSibling.remove()
 bar.insertAdjacentHTML('afterend',' Agora · '+clock6(t)+guide9(items,i,total-t))
 }
 bar.max=total;bar.value=t
 if(bar.nextSibling?.nodeType===3)bar.nextSibling.nodeValue=' Agora · '+clock6(t)
 }
 }
 const timer40=setInterval(tick,5000);tick()
}

// Cache only catalogue metadata. A fresh authenticated response authorizes every page.
async function catalogPage40(request){
 if(!globalThis.caches||!globalThis.crypto?.subtle||opts(profile).private)return api('list',request)
 const url='/__play_catalog/'+encodeURIComponent(request.profile)+'/'+(request.offset||0)
 let cache,hit
 try{
  cache=await caches.open('catalog-40')
  hit=await cache.match(url)
 }catch{return api('list',request)}
 const data=await api('list',{...request,catalog40:hit?.headers.get('X-Play-Revision')||'new'})
 if(!data.digest40||!data.unlock40)return data
 const {unlock40,digest40}=data
 delete data.unlock40
 try{
  const bytes=new Uint8Array(unlock40.match(/../g).map(v=>parseInt(v,16)))
  const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
  if(data.same40){
   const raw=new Uint8Array(await hit.arrayBuffer())
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.slice(12))
   const items=JSON.parse(new TextDecoder().decode(plain))
   if(items.length!==data.items.length)throw Error('Página incompleta')
   data.items=items.map((i,n)=>({...i,...data.items[n]}))
  }else{
   const base=data.items.map(({liked,position,duration,updated,...item})=>item)
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const payload=new TextEncoder().encode(JSON.stringify(base))
   crypto.subtle.encrypt({name:'AES-GCM',iv},key,payload).then(raw=>cache.put(url,new Response(new Blob([iv,raw]),{headers:{'X-Play-Revision':digest40}}))).catch(()=>{})
  }
 }catch{
  if(data.same40){await cache.delete(url).catch(()=>{});return api('list',request)}
 }
 return data
}

function prelude40(id){
 const source=library,i=source.items.find(m=>m.id===id)
 if(!i)return
 const d=dialog('<section class="curtain40"><div class="art">'+artwork(i,true)+'</div><div class="credits40"><small>SYMPLES PLAY　/　APRESENTA</small><h2>'+title(i)+'</h2><p></p><div class="line"></div></div></section>')
 d.classList.add('premiere40')
 const duration=duration9(i),left=duration-Math.max(0,Number(i.position)||0)
 const end=left>0?time9(Date.now()+left*1000):''
 const slides=[
 [i.meta?.releaseDate?.slice(0,4),...(i.meta?.genres||[]).slice(0,2)].filter(Boolean).join('   ·   '),
 i.meta?.tagline,
 (i.meta?.people||[]).filter(p=>p.Type==='Director').map(p=>'Direção de '+p.Name).join(' · '),
 end?'Término previsto às '+end+' em velocidade normal':''
 ].filter(Boolean)
 const p=d.querySelector('p'),tools=d.querySelector('.line')
 let n=0
 const next=()=>{p.textContent=slides[n++%slides.length]||''}
 next()
 const timer=slides.length>1&&!reduced12()?setInterval(next,4000):0
 d.addEventListener('close',()=>clearInterval(timer))
 click25(tools,i.position?'Continuar':'Iniciar filme',async()=>{
 if(library!==source)return d.close()
 if(noteFor(id,'state12'))await record(id,'state12',null)
 if(library!==source||!d.open)return
 d.close();channel6=null;history.pushState({cinema:'player',id},'',location.pathname);play(id)
 }).className='hot'
 if(slides.length>1)click25(tools,'Próxima ficha',next)
 if(!reduced12())d.classList.add('motion40')
 gallery40(d,i,7100)
}

// One image at a time. Keep the previous frame until its replacement has decoded.
function gallery40(host,item,interval){
 if(reduced12()||item.kind==='Episode'||setting12('rotate12')==='off')return
 const frames=[...new Set([...(item.meta?.extra?.gallery||[]),item.backdrop].filter(p=>/^\/[\w.-]+\.(png|jpg|webp)$/i.test(p)))]
 let old=host?.querySelector('img.poster')
 if(!old||frames.length<2)return
 let n=0
 const advance=async()=>{
 if(!old.isConnected)return
 if(!document.hidden&&!host.querySelector('iframe')&&(!host.closest('#feature12')||(!paused12&&scrollY<100&&!$('dialog[open]')))){
 const img=old.cloneNode(false)
 img.fetchPriority='low';img.loading='eager';img.alt=''
 const url='https://image.tmdb.org/t/p/'+(innerWidth<800?'w780':'w1280')
 let path=frames[n++%frames.length]
 if(old.src.endsWith(path))path=frames[n++%frames.length]
 img.src=url+path
 try{
 await img.decode()
 if(!old.isConnected||document.hidden||reduced12())return
 if(!host.closest('#feature12')||(!paused12&&!$('dialog[open]'))){
 const prior=old
 prior.after(img);old=img
 const motion=img.animate([{opacity:0},{opacity:1}],{duration:850,easing:'ease-in-out'})
 motion.onfinish=()=>prior.remove()
 }
 }catch{}
 }
 if(old.isConnected)setTimeout(advance,interval)
 }
 setTimeout(advance,interval)
}
