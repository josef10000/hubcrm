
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
 const saved=entry?.legacy?data:await put25(data)
 d.close();refreshAlbum25();agenda251(saved.id)
 }catch(err){d.querySelector('[role=alert]').textContent=err.message}finally{btn.disabled=false}
 }
}
function refreshAlbum25(){if(screen==='album25')album25()}
function arrive25(){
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
 click25(actions,'Criar canal',()=>program25('channel'))
 click25(actions,'Retrospectiva',recap25)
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
function show25(e){
 const items=e.ids.map(id=>library.items.find(i=>i.id===id)).filter(Boolean)
 const d=dialog('<small>SYMPLES PLAY　 /　 '+(e.type==='festival'?'FESTIVAL':'CANAL')+'</small><h2>'+esc(e.name)+'</h2><section></section>')
 if(/^#[0-9a-f]{6}$/i.test(e.color))d.querySelector('h2').style.color=e.color
 const votes=e.votes||[]
 for(const i of items){
 const line=document.createElement('p');line.textContent=i.title+'　';d.querySelector('section').append(line)
 click25(line,'Agendar',()=>book25(i))
 if(e.type==='festival')click25(line,'★ '+votes.filter(v=>v.item===i.id).length+' · Votar',async()=>{
 const name=prompt('Nome de quem está votando')?.trim().slice(0,40)
 if(!name)return
 const changed=await put25({...e,votes:[...votes.filter(v=>v.name!==name),{name,item:i.id}]})
 d.close();album25();show25(changed)
 })
 }
 if(votes.length&&items.length){
 const score=i=>votes.filter(v=>v.item===i.id).length
 const best=Math.max(...items.map(score))
 const trophy=document.createElement('h3');trophy.textContent='🏆 Escolha do público · '+items.filter(i=>score(i)===best).map(i=>i.title).join(' / ');d.append(trophy)
 }
 if(items.length)click25(d,'Assistir em sequência',()=>{d.close();channel6=null;festival9={profile:profile.id,queue:items.map(i=>i.id)};seek6=0;play(items[0].id)}).className='hot'
 click25(d,'Arquivar',async()=>{await put25({...e,type:'archived',original:e.type});d.close();album25()})
}
function customTV25(channels){
 for(const e of entries25().filter(e=>e.type==='channel')){
 const list=e.ids.map(id=>library.items.find(i=>i.id===id)).filter(i=>i&&(i.duration>0||i.meta?.extra?.runtime>0))
 if(list.length)channels.set('▶ '+e.name+' · '+e.id.slice(-4),list)
 }
}
function recap25(){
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
 click25(d,'Salvar retrospectiva',()=>file17('retrospectiva.txt','text/plain',d.innerText))
}
function controls25(video,i){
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
 const release=()=>{lock?.release();lock=null}
 video.addEventListener('play',async()=>{try{if(!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');if(!video.isConnected||video.paused)release()}}catch{}})
 video.addEventListener('pause',release)
 video.addEventListener('ended',release)
 const observer=new MutationObserver(()=>{if(!video.isConnected){release();observer.disconnect()}})
 observer.observe(main,{childList:true})
 let retries=0
 video.addEventListener('error',()=>{
 if(video.error?.code!==2||retries++>=2)return
 const at=video.currentTime
 setTimeout(()=>{if(video.isConnected){video.load();video.currentTime=at;video.play().catch(()=>{})}},1500*retries)
 })
 click25(tools,'Segunda legenda',()=>{
 const d=dialog('<h2>Legenda adicional</h2><input type="file" accept=".srt,.vtt">')
 const remove=()=>{for(const track of video.querySelectorAll('[data-second]')){URL.revokeObjectURL(track.src);track.remove()}}
 click25(d,'Remover',()=>{remove();d.close()})
 d.querySelector('input').onchange=async event=>{
 const f=event.target.files[0];if(!f||f.size>5000000)return
 const raw=(await f.text()).replace(/^\uFEFF/,'').replace(/\r/g,'')
 const track=document.createElement('track');track.kind='subtitles';track.dataset.second='1'
 track.src=URL.createObjectURL(new Blob([raw.startsWith('WEBVTT')?raw:'WEBVTT\n\n'+raw.replace(/(\d+:\d+:\d+),(\d{3})/g,'$1.$2')],{type:'text/vtt'}))
 remove();video.append(track);track.track.mode='showing'
 track.onload=()=>{for(const cue of track.track.cues){cue.snapToLines=false;cue.line=10}}
 d.close()
 }
 })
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
 const call=(vault25,payload)=>api('personal',{profile:id,vault25,payload})
 const box=document.createElement('section')
 box.className='restore25'
 box.innerHTML='<h3>Perfil completo</h3><p>A cópia inclui nome, avatar, foto, preferências, ingressos, pedidos, diário, progresso e histórico. PIN, acesso e controles parentais atuais são preservados. Limite de 1,75 MB.</p><input type="file" accept=".json" aria-label="Cópia completa"><p role="status"></p><div class="line"></div>'
 d.append(box)
 const input=box.querySelector('input'),status=box.querySelector('p[role]'),tools=box.querySelector('div')
 const preview=async()=>{
 const f=input.files[0]
 if(!f||f.size>1750000)throw Error('Selecione uma cópia completa válida.')
 const raw=await f.text(),data=JSON.parse(raw)
 if(data.profile!==id||data.format!==251||!['notes','states','history','wishes'].every(k=>Array.isArray(data[k])))throw Error('Selecione uma cópia completa deste perfil.')
 status.textContent=data.name+' · '+data.states.length+' títulos com estado salvo · '+data.history.length+' registros no histórico · '+data.notes.length+' notas · '+data.wishes.length+' pedidos'
 return raw
 }
 input.onchange=()=>preview().catch(e=>status.textContent=e.message)
 click25(tools,'Baixar perfil completo',async()=>{
 const result=await call('export')
 file17('perfil-'+local25(new Date()).slice(0,10)+'.json','application/json',result.payload)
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
function icon251(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(marks251[name]||icons12[name]||marks251.star)+'"/></svg>'
}
function menu251(personal){
 const groups=personal?[
 ['Seu cinema',[['agenda251','Minha agenda','calendar'],['liked','Minha lista','heart'],['diary','Histórico e cenas','time'],['recap251','Retrospectiva','star'],['club17','Clube Symples','film'],['album25','Festivais e memórias','folder']]],
 ['Seu perfil',[['prefs','Preferências','tune'],['backup251','Cópias e restauração','folder'],['profiles','Trocar ou editar perfil','user'],install?['install','Instalar aplicativo','tv']:['help12','Como instalar','tv'],['exit','Sair deste aparelho','exit']]]
 ]:[
 ['Assistir',[['home','Início','home'],['movies','Filmes','film'],['series','Séries','folder'],['tv','Symples TV','tv'],['ambient','Cinema particular','star']]],
 ['Programar',[['agenda251','Minha agenda','calendar'],['studio9','Sessões e listas','film'],['album25','Festivais e memórias','star'],['blind12','Cinema às cegas','compass'],['roulette','Em família','heart'],['wish','Pedidos','folder']]],
 ['Descobrir',[['world25','Passaporte','compass'],['explore','Gêneros e coleções','film'],['club17','Clube Symples','heart'],...(profile.kids?[]:[['discover','Descobrir títulos','search']])]]
 ]
 const d=dialog('<small>SYMPLES PLAY　 /　 '+(personal?'PERFIL':'CATÁLOGO')+'</small><h2>'+esc(personal?profile.name:'Explorar')+'</h2>'+groups.map(([label,buttons])=>'<section><h3>'+label+'</h3><div class="tiles251">'+buttons.map(([key,title,icon])=>button(key,icon251(icon)+'<span>'+title+'</span>')).join('')+'</div></section>').join(''))
 d.classList.add('pop12','lounge251')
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
 const entries=agendaData251(library.items,entries25())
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
