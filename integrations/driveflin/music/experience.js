const nav50=[
 ['home','Início','M3 10 12 3l9 7v11h-6v-7H9v7H3Z'],
 ['search','Buscar','M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6'],
 ['all','Biblioteca','M4 4v16M9 4v16M14 5l6 14'],
 ['new50','Criar','M12 3v18M3 12h18']]
function navigation50(){
 return nav50.map(([a,label,path])=>'<button data-a="'+a+'"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="'+path+'"/></svg>'+label+'</button>').join('')
}
function appearance50(){document.body.dataset.theme=localStorage.getItem('appearance50')||'classic'}
function picture50(t){
 return art.get(t.id)||(onlineMode&&(t.picture||t.folderArt)?'/cinema/music?action=picture&id='+encodeURIComponent(t.id)+'&v='+encodeURIComponent(t.picture||t.folderArt):'')
}
async function saveArt50(t,file,manual){
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>8000000)throw Error('Selecione JPEG, PNG ou WebP de até 8 MB.')
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,640/Math.max(image.width,image.height))
 canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale))
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close()
 let jpeg
 for(const quality of [.9,.72,.52,.3]){
  jpeg=canvas.toDataURL('image/jpeg',quality).split(',')[1]
  if(jpeg.length<185000)break
 }
 const data=await call('art50',{id:t.id,jpeg,manual})
 t.picture=data.picture
 if(art.has(t.id)){URL.revokeObjectURL(art.get(t.id));art.delete(t.id)}
 for(const node of document.querySelectorAll('[data-track]'))if(node.dataset.track===t.id)node.querySelector('.cover').outerHTML=cover(t)
 if(current===t)syncMedia(true)
}
const clean50=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
const albumKey50=t=>JSON.stringify([t.albumArtist||t.artist||'',t.album||'Singles'])
function home50(){
 if(!tracks.length)return hero('SYMPLES MUSIC','Sua biblioteca','Adicione músicas ao Drive e sincronize para começar.',emptyActions())
 const albums=[...new Map(tracks.map(t=>[albumKey50(t),t])).values()]
 const featured=albums.find(t=>t.picture||t.folderArt||t.release)||albums[0]
 const listened=tracksFor(unique(historyM.map(h=>h.track))).slice(0,6)
 const quick=albums.slice(0,6).map(t=>'<button data-a="album30" data-v="'+esc(albumKey50(t))+'">'+cover(t)+'<span>'+esc(t.album||t.title)+'<small>'+esc(t.artist)+'</small></span></button>').join('')
 return '<div class="home50">'+row(btn('home','Tudo','','active50')+btn('records','Álbuns')+btn('lists','Playlists')+btn('radio','Rádio'))+
 '<section class="feature50"><div><small>SYMPLES  /  FLOW</small><h1>Seu som, agora</h1><p>'+esc(unique(tracks.map(t=>t.artist).filter(Boolean)).slice(0,3).join('   ·   '))+'</p>'+row(btn('flow','Ouvir mix','','hot')+btn('dj50','Personalizar'))+'</div><button class="sleeve50" data-a="album30" aria-label="Abrir disco em destaque" data-v="'+esc(albumKey50(featured))+'">'+cover(featured)+'</button></section>'+
 '<div class="quick50">'+quick+'</div><div class="heading50"><h2>'+(listened.length?'Ouvidas recentemente':'Novidades')+'</h2>'+btn(listened.length?'recent':'all','Ver tudo')+'</div>'+list(listened.length?listened:tracks.slice(0,6))+
 '<h2>Feito para você</h2>'+row(btn('likes','♡ Favoritas')+btn('never','Para descobrir')+btn('blind50','Escuta às cegas')+btn('blend50','Mix em dupla'))+'</div>'
}
function find50(value){
 let query=clean50(value)
 const tests=[]
 const token=(pattern,check)=>{query=query.replace(pattern,(full,n)=>{tests.push(t=>check(t,+n));return ' '})}
 const played=new Set(historyM.map(h=>h.track))
 token(/\bfavoritas?\b/,t=>likes.includes(t.id))
 token(/nunca ouvi(?:das?)?/,t=>!played.has(t.id))
 token(/sem capa/,t=>!picture50(t)&&!t.release&&t.album!=='Entre Sol e Neon')
 token(/menos de (\d+) min(?:utos)?/, (t,n)=>+t.duration>0&&t.duration<n*60)
 token(/acima de (\d+) bpm/,(t,n)=>Number(t.bpm)>n)
 token(/anos (\d\d)\b/,(t,n)=>t.year&&Math.floor(+t.year%100/10)===Math.floor(n/10))
 token(/baixadas?/,t=>localUrls.has(t.id))
 const words=query.replace(/\b(musicas?|que|dos|de)\b/g,' ').split(/\s+/).filter(Boolean)
 return tracks.filter(t=>{
  if(!tests.every(fn=>fn(t)))return false
  const label=clean50([t.title,t.album,t.artist,t.genre,t.year,t.composer,t.film,t.folder,t.lyrics,t.isrc,t.label].join(' '))
  return words.every(w=>label.includes(w)||w.length>=5&&label.split(' ').some(x=>Math.abs(x.length-w.length)<=1&&typo50(x,w)))
 })
}
function typo50(x,y){
 let i=0
 while(i<Math.min(x.length,y.length)&&x[i]===y[i])i++
 return x.slice(i+Number(x.length>=y.length))===y.slice(i+Number(y.length>=x.length))
}
function artist50(name){
 close();scrollTo(0,0)
 const songs=tracks.filter(t=>(t.artist||'Sem identificação')===name)
 if(!songs.length)return toast('Artista sem faixas disponíveis.')
 const ids=new Set(songs.map(t=>t.id))
 const seconds=historyM.filter(h=>ids.has(h.track)).reduce((s,h)=>s+h.seconds,0)
 const albums=[...new Map(songs.map(t=>[albumKey50(t),t])).values()]
 main.innerHTML=btn('group','← Artistas','artist')+'<section class="album50 artist50">'+cover(songs[0])+'<div><small>ARTISTA</small><h1>'+esc(name)+'</h1><p>'+songs.length+' faixas · '+Math.round(seconds/60)+' min ouvidos</p>'+row(btn('play','▶ Ouvir',0,'hot')+btn('follow50',(state.following50||[]).includes(name)?'Seguindo':'Seguir',name)+btn('station50','Rádio',songs[0].id)+(onlineMode?btn('artistBio50','Consultar MusicBrainz',name):''))+'</div></section>'+row(albums.map(t=>btn('album30',t.album||'Singles',albumKey50(t))).join(''))+list(songs)
}
function dj50(items,minutes=90){
 const pool=shuffle(items),out=[]
 let elapsed=0
 while(pool.length&&elapsed<minutes*60&&out.length<500){
  const last=out.at(-1),target=78+54*Math.sin(Math.PI*elapsed/(minutes*60))
  const cost=t=>(last?.artist===t.artist?100:0)+Math.abs((Number(t.bpm)||105)-target)+(likes.includes(t.id)?-3:0)
  const best=pool.slice(0,40).reduce((a,b)=>cost(a)<cost(b)?a:b)
  out.push(best);pool.splice(pool.indexOf(best),1);elapsed+=Number(best.duration)||210
 }
 return out
}
function rankedStats50(rows,key){
 const scores=new Map()
 for(const h of rows){
  const t=byId.get(h.track),k=t?.[key]
  if(k)scores.set(k,(scores.get(k)||0)+Number(h.seconds))
 }
 return [...scores].sort((a,b)=>b[1]-a[1])
}
async function year50(year){
 const [now,old]=await Promise.all([year,year-1].map(year=>call('summary50',{year})))
 const items=tracksFor(now.logs.map(h=>h.track))
 const total=x=>Math.round(x.logs.reduce((s,h)=>s+h.seconds,0)/60)
 const artists=rankedStats50(now.logs,'artist'),genres=rankedStats50(now.logs,'genre')
 const mood=genres.slice(0,6).map(([k,n])=>'<p>'+esc(k)+' · '+fmt(n)+'</p><meter min="0" max="'+genres[0][1]+'" value="'+n+'"></meter>').join('')
 const first=[...now.logs].sort((a,b)=>a.firstAt-b.firstAt)[0]
 const info=[year+' · '+total(now)+' minutos',artists[0]?.[0],items[0]?.title,rankedStats50(now.logs,'album')[0]?.[0]].filter(Boolean)
 close();view='year50'
 main.innerHTML='<section class="wrap50"><small>SYMPLES / RETROSPECTIVA</small><h1>'+esc(info[0])+'</h1><h2>'+esc(info.slice(1).join(' · ')||'Sem registros neste ano')+'</h2><p>'+total(old)+' min em '+(year-1)+' · '+artists.length+' artistas</p>'+row(btn('year50','← '+(year-1),year-1)+(year<new Date().getFullYear()?btn('year50',year+1+' →',year+1):'')+(items.length?btn('play','▶ Reviver',0,'hot')+btn('card50','Salvar cartão',JSON.stringify(info)):''))+'</section>'+mood+(first?'<h2>Primeira faixa do ano</h2>'+btn('memory50',byId.get(first.track)?.title||'Ouvir',first.track):'')+list(items)
}
function card50(info){
 const c=document.createElement('canvas');c.width=1080;c.height=1350
 const g=c.getContext('2d'),fill=g.createLinearGradient(0,0,1080,1350)
 fill.addColorStop(0,'#ff775e');fill.addColorStop(1,'#281338');g.fillStyle=fill;g.fillRect(0,0,1080,1350)
 g.fillStyle='#fff';g.font='bold 48px sans-serif';g.fillText('SYMPLES MUSIC',72,120)
 info.forEach((s,i)=>{g.font='bold '+(i===1?105:62)+'px sans-serif';g.fillText(s,72,490+148*i,925)})
 const a=document.createElement('a');a.href=c.toDataURL();a.download='Symples.png';a.click()
}
function health50(){
 const names=new Map()
 for(const t of tracks){const k=clean50(t.artist+' '+t.title);names.set(k,(names.get(k)||0)+1)}
 const groups={'Possíveis duplicatas':tracks.filter(t=>names.get(clean50(t.artist+' '+t.title))>1),'Sem capa':find50('sem capa'),'Sem artista ou álbum':tracks.filter(t=>!t.artist||!t.album),'Arquivos vazios':tracks.filter(t=>!+t.bytes),'Sem duração':tracks.filter(t=>!+t.duration),'FLAC e WAV':tracks.filter(t=>['wav','flac'].includes(t.ext))}
 const d=modal('<h2>Qualidade da biblioteca</h2><p>'+tracks.length+' faixas · '+(tracks.reduce((s,t)=>s+Number(t.bytes),0)/1048576).toFixed(1)+' MB</p>'+Object.entries(groups).map(([name,items])=>'<details><summary>'+esc(name)+' · '+items.length+'</summary>'+items.slice(0,80).map(t=>btn('more',t.title+' · '+t.ext,t.id)).join('')+'</details>').join('')+row(btn('storage30','Uso do aparelho')+(me.owner&&onlineMode?btn('center51','Identificação automática')+btn('lookup50','Identificar capas ausentes')+btn('sync','Sincronizar Drive'):'')))
}
function musicQuery50(title,artist){
 const text=s=>String(s||'').replace(/["\\]/g,' ').trim().slice(0,65)
 return 'recording:"'+text(title)+'"'+(text(artist)?' AND artist:"'+text(artist)+'"':'')
}
async function lookup50(){
 const items=find50('sem capa').filter(t=>t.title&&t.artist).slice(0,10)
 const d=modal('<h2>Buscar edições</h2><p>Consulta até 10 títulos e artistas no MusicBrainz. Confira a edição antes de salvar.</p><button id="start50" class="hot">Consultar</button><div id="found50"></div>')
 const target=d.querySelector('#found50')
 d.querySelector('#start50').onclick=async e=>{
  e.target.disabled=true
  for(const t of items){
   if(!d.open)return
   const section=document.createElement('section');section.textContent=t.title+' · buscando…';target.append(section)
   try{
    const rows=await call('identify',{id:t.id,query:musicQuery50(t.title,t.artist)})
    section.textContent=t.title
    const matches=rows.filter(x=>x.release&&clean50(x.artist)===clean50(t.artist)&&clean50(x.title)===clean50(t.title))
    if(!matches.length)section.append(' · sem edição exata')
    for(const x of matches){
     const b=document.createElement('button');b.textContent=[x.album,x.year].filter(Boolean).join(' · ')||'Revisar'
     b.onclick=()=>edit(t,{...t,...x});section.append(b)
    }
   }catch(err){section.textContent=err.message}
   await new Promise(r=>setTimeout(r,1300))
  }
  e.target.textContent=items.length?'Consulta concluída':'Nenhuma pendência elegível'
 }
}
function blind50(){
 const t=shuffle(tracks)[0]
 if(!t)return toast('Biblioteca vazia.')
 playQueue([t])
 const d=modal('<h2>Escuta às cegas</h2><p>Consegue reconhecer esta faixa?</p>'+row(btn('reveal50','Revelar',t.id)+btn('blind50','Outra faixa')),'blind50')
}
async function action50(a,v,b,t){
 switch(a){
 case 'new50':modal('<h2>Criar</h2>'+row(btn('create','Playlist')+btn('smart50','Playlist inteligente')+btn('dj50','Sessão DJ')+btn('blend50','Mix em dupla')+btn('import','Importar M3U')));break
 case 'preferred54':
  if(!t)throw Error('Atualize a biblioteca para abrir a faixa.')
  close();await playQueue([t],0);break
 case 'imports54':await imports54();break
 case 'quality50':health50();break
 case 'lookup50':await lookup50();break
 case 'query50':$('#filter').value=v;$('#filter').oninput();break
 case 'theme50':modal('<h2>Aparência</h2>'+row(['Clássico','OLED','Compacto','Contraste'].map((n,i)=>btn('themeSet50',n,['classic','oled','compact','contrast'][i])).join('')));break
 case 'themeSet50':localStorage.setItem('appearance50',v);appearance50();close();break
 case 'artist50':artist50(v);break
 case 'follow50':{const names=state.following50||[];await persist('following50',names.includes(v)?names.filter(x=>x!==v):[v,...names]);artist50(v);break}
 case 'station50':playQueue(dj50(tracks.filter(x=>x.artist===t.artist||t.genre&&x.genre===t.genre)));break
 case 'blind50':blind50();break
 case 'reveal50':close();stage();break
 case 'flip50':for(const child of b.children)child.hidden=!child.hidden;break
 case 'memory50':if(t)playQueue([t]);break
 case 'year50':await year50(+v||new Date().getFullYear());break
 case 'card50':card50(JSON.parse(v));break
 case 'smart50':form('Playlist inteligente',field('name','Nome')+field('query','Filtro combinado, por exemplo jazz favoritas menos de 5 minutos'),async x=>{
 if(!x.name.trim()||!x.query.trim())throw Error('Preencha os dois campos.')
 await persist('rules50',[...(state.rules50||[]),{name:x.name,query:x.query}]);navigate('lists')
 });break
 case 'rule50':{const r=state.rules50[+v];close();main.innerHTML='<h1>'+esc(r.name)+'</h1><p>'+esc(r.query)+'</p>'+row(btn('play','Ouvir',0,'hot')+btn('deleteRule50','Remover regra',v))+list(find50(r.query));break}
 case 'deleteRule50':if(confirm('Remover esta regra?')){await persist('rules50',state.rules50.filter((_,i)=>i!==+v));navigate('lists')}break
 case 'dj50':form('Sessão DJ',field('time','Minutos aproximados',60,'number')+field('query','Filtro opcional'),x=>{const items=dj50(find50(x.query),Math.min(720,Math.max(1,+x.time||60)));flowMode=false;playQueue(items)});break
 case 'blend50':{
 const {shared}=await call('blend50')
 const d=modal('<h2>Mix em dupla</h2><p>Ao compartilhar, outros perfis desta casa poderão consultar uma seleção das suas primeiras 100 favoritas. Atualize para incluir alterações.</p>'+row(btn('publish50','Compartilhar favoritas')+(state.share50?btn('stop50','Parar de compartilhar'):'')+shared.map((s,i)=>btn('duet50',s.name,i)).join('')))
 for(const el of d.querySelectorAll('[data-a=duet50]'))el.onclick=()=>{const ids=shared[+el.dataset.v].ids;playQueue(tracksFor(unique(Array.from({length:Math.max(ids.length,likes.length)},(_,i)=>[ids[i],likes[i]]).flat().filter(Boolean))))}
 break}
 case 'publish50':if(!likes.length)throw Error('Favorite uma faixa primeiro.');await persist('share50',{name:profile.name,ids:likes.slice(0,100)});close();toast('Seleção compartilhada.');break
 case 'stop50':await persist('share50',null);close();break
 case 'font50':document.body.classList.toggle('bigWords');break
 case 'connect50':{const d=modal('<h2>Continuar em outro aparelho</h2><small>'+esc([navigator.onLine?'Online':'Offline',nativePlayback?'Saída nativa':'Estúdio',lastFault50||'Sem erros de reprodução nesta sessão'].join(' · '))+'</small><p>Abra o mesmo perfil no outro aparelho e receba a fila em até 10 minutos. Até 500 faixas.</p>'+row((current?btn('send50','Enviar e pausar'):'')+btn('receive50','Receber fila')+(state.resume?btn('resume30','Retomar última posição'):'')))
 if(onlineMode){const {clients,mine}=await call('clients50',{name:localStorage.getItem('music-device')||(mobilePlayback?'Celular ou tablet':'Computador')})
 const label=clients.find(x=>x.id===mine)?.label||'Aparelho'
 d.insertAdjacentHTML('beforeend','<h3>'+esc(label)+'</h3>'+btn('renameDevice50','Renomear este aparelho',label)+row(clients.filter(x=>x.id!==mine).map(x=>current?btn('send50','Enviar para '+x.label,x.id):esc(x.label)).join('')))}
 break}
 case 'renameDevice50':form('Nome do aparelho',field('name','Nome',v),async x=>{await call('clients50',{name:x.name});localStorage.setItem('music-device',x.name.slice(0,45));close()});break
 case 'artistBio50':{
 const data=await call('artist50',{name:v})
 modal('<h2>'+esc(v)+'</h2>'+data.artists.map(x=>'<p>'+esc([x.description,x.place,x.from,x.to].filter(Boolean).join(' · '))+'</p><a target="_blank" rel="noreferrer" href="https://musicbrainz.org/artist/'+encodeURIComponent(x.id)+'">Créditos no MusicBrainz ↗</a>'+(me?.owner?btn('sources51','Outras fontes',x.id):'')).join('')+(data.artists.length?'':'Sem correspondência exata.'))
 break}
 case 'send50':await call('handoff50',{send:true,to:v,ids:queue.slice(pos,pos+500).map(x=>x.id),position:audio.currentTime});decks.forEach(d=>d.pause());close();toast('Fila enviada.');break
 case 'receive50':{const x=await call('handoff50');playQueue(tracksFor(x.ids),0,byId.has(x.ids[0])?x.position:0);break}
 default:return false
 }
 return true
}
let swipe50
document.addEventListener('touchstart',e=>{
 const root=e.target.closest('footer,dialog.stage,.song')
 swipe50=root&&!e.target.closest('input,textarea')?[e.touches[0].clientX,e.touches[0].clientY,root]:null
},{passive:true})
document.addEventListener('touchend',e=>{
 if(!swipe50)return
 const [x,y,root]=swipe50;swipe50=null
 const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y
 if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)){
  if(root.matches('.song')){const item=byId.get(root.dataset.track);if(item){queue.push(item);toast('Adicionada à fila.')}return}
  if(dx<0)next();else begin(Math.max(0,pos-1))
 }else if(Math.abs(dy)>85&&Math.abs(dy)>2*Math.abs(dx)){
  if(root.matches('footer')&&dy<0&&current)stage()
  if(root.matches('.stage')&&dy>0&&!root.scrollTop)close()
 }
},{passive:true})
let lastFault50=''
function renderWords50(line,lines,time){
 const ix=lines.findLastIndex(m=>Number(m[1])*60+Number(m[2])<=time)
 if(line.dataset.ix!==String(ix)){
  line.dataset.ix=ix
  line.innerHTML=lines.slice(Math.max(0,ix-1),ix+2).map(m=>{
   const text=esc(m[3]).replace(/&#60;(\d+):(\d+(?:\.\d+)?)&#62;/g,(_,mm,ss)=>'</span><span data-at="'+(Number(mm)*60+Number(ss))+'">')
   return '<button class="'+(m===lines[ix]?'activeVerse':'')+'" data-a="verse" data-v="'+(Number(m[1])*60+Number(m[2]))+'"><span>'+text+'</span></button>'
  }).join('')
 }
 for(const word of line.querySelectorAll('.activeVerse [data-at]'))word.classList.toggle('sung',time>=+word.dataset.at)
}
let drag50
document.addEventListener('dragstart',e=>{const el=e.target.closest('[data-a=jump]');drag50=el?Number(el.dataset.v):null})
document.addEventListener('dragover',e=>{if(drag50!=null&&e.target.closest('[data-a=jump]'))e.preventDefault()})
document.addEventListener('drop',e=>{
 const el=e.target.closest('[data-a=jump]')
 if(!el||drag50==null)return
 e.preventDefault()
 const playing=queue[pos],dest=Number(el.dataset.v)
 queue.splice(dest,0,queue.splice(drag50,1)[0]);pos=queue.indexOf(playing);drag50=null;showQueue()
})
document.addEventListener('error',e=>{
 if(e.target instanceof HTMLImageElement&&e.target.closest('.cover'))e.target.remove()
},true)

function progress54(rows){
 const groups=new Map(),pending=[],review=[],done=[],locked=[]
 for(const r of rows){
  const t={...r,...JSON.parse(r.meta)}
  if(t.manual)locked.push(t)
  else if(t.batchState==='done')done.push(t)
  else if(t.batchState==='review'||!Number(t.bytes)||t.bytes>32000000)review.push(t)
  else pending.push(t)
  if(t.audio54){
   if(!groups.has(t.audio54))groups.set(t.audio54,[])
   groups.get(t.audio54).push(t)
  }
 }
 const quality=t=>(['wav','flac'].includes(t.ext)?1e9:0)+Number(t.bytes)/Math.max(1,Number(t.duration)||1)
 const copies=[...groups.values()].filter(g=>g.length>1).map(g=>g.sort((a,b)=>quality(b)-quality(a)))
 return {pending,review,done,locked,copies}
}
async function imports54(){
 const d=modal('<h2>Importações</h2><section class="imports54" aria-live="polite">Consultando o Drive…</section>'+row(btn('center51','Identificar músicas')+btn('sync','Sincronizar')))
 const el=d.querySelector('section')
 const epoch=libraryEpoch
 let previous=''
 async function refresh(){
  if(epoch!==libraryEpoch||!d.open)return
  try{
   if(document.hidden)return
   const {rows,status,today}=await call('imports54')
   if(!d.open||epoch!==libraryEpoch)return
   const {pending,review,done,locked,copies}=progress54(rows)
   const total=rows.length,processed=total-pending.length
   const name=t=>esc([t.artist,t.title].filter(Boolean).join(' · '))
   const line=t=>'<li>'+name(t)+' <small>'+esc(t.ext.toUpperCase())+' · '+(t.bytes/1048576).toFixed(1)+' MB</small></li>'
   const list=(title,list)=>'<details><summary>'+title+' · '+list.length+'</summary><ul>'+list.slice(0,50).map(line).join('')+'</ul></details>'
   const html='<strong>'+processed+' de '+total+' faixas verificadas</strong><progress aria-label="Progresso das importações" value="'+processed+'" max="'+(total||1)+'"></progress>'+
    '<p>'+done.length+' concluídas · '+locked.length+' manuais preservadas · '+pending.length+' na fila</p>'+
    '<small>'+esc(status.at?new Date(status.at).toLocaleString('pt-BR')+' · '+status.stage:'Aguardando a primeira execução')+' · '+today+'/7 sessões hoje (UTC)</small>'+
    (pending.length&&today>=7?'<p>Limite diário do Music atingido. A fila continua amanhã.</p>':'')+
    list('A revisar',review)+list('Na fila',pending)+
    '<details><summary>Possíveis duplicatas · '+copies.length+'</summary><p>Mesmo trecho de áudio. Preferência estimada pelo formato e pela taxa de bits. Os arquivos originais são preservados.</p>'+
    copies.map(g=>'<strong>Preferida · '+name(g[0])+'</strong>'+btn('preferred54','Ouvir preferida',g[0].id)+'<ul>'+g.map(line).join('')+'</ul>').join('')+'</details>'+
    '<small>Verificação do Drive a cada 15 minutos. Até 32 MB por faixa. Até 5.000 faixas recentes no painel e 50 exemplos por grupo.</small>'
   if(html!==previous){
    const open=[...el.querySelectorAll('details')].map(x=>x.open)
    el.innerHTML=html;previous=html
    el.querySelectorAll('details').forEach((x,i)=>x.open=!!open[i])
   }
  }catch(e){previous='';el.textContent=e.message}
  finally{if(d.open)setTimeout(refresh,30000)}
 }
 await refresh()
}
