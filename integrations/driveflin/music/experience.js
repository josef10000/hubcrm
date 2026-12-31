const nav50=[
 ['home','Início','M3 10 12 3l9 7v11h-6v-7H9v7H3Z'],
 ['search','Buscar','M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6'],
 ['all','Biblioteca','M4 4v16M9 4v16M14 5l6 14'],
 ['karaoke200','Karaokê','M9 5a3 3 0 016 0v6a3 3 0 01-6 0ZM5 10v1a7 7 0 0014 0v-1M12 18v4M9 22h6'],
 ['new50','Criar','M12 3v18M3 12h18']]
function navigation50(){
 return nav50.map(([a,label,path])=>'<button data-a="'+a+'"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="'+path+'"/></svg>'+label+'</button>').join('')
}
function appearance50(){document.body.dataset.theme=saved75('theme403')||localStorage.getItem('appearance50')||'aurora';economy600()}
const firstCovers=new Map()
function primeCovers(rows){
 for(const item of firstCovers.values())URL.revokeObjectURL(item.url)
 firstCovers.clear()
 for(const [id,stamp,jpeg] of rows||[]){
  try{
   const bytes=Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0))
   if(bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)continue
   firstCovers.set(id,{stamp,url:URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))})
  }catch{}
 }
}
function displayCover(t){
 const cached=onlineMode&&firstCovers.get(t.id)
 return cached&&cached.stamp===t.picture?cached.url:picture50(t)
}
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
function filters503(){
 return '<div class="filters503">'+btn('home','Tudo','','active50')+btn('records','Álbuns')+btn('lists','Playlists')+btn('radio','Rádio')+'</div>'
}
function socialIcon6000(key){
 const paths={
  mix2000:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  together6000:'M5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M2 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 4 5v1',
  karaoke200:'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v3m-3 0h6',
  room1200:'M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',
  blend50:'M2 6h3c6 0 8 12 14 12h3m-3-3 3 3-3 3M2 18h3q2 0 4-2m6-8q2-2 4-2h3m-3-3 3 3-3 3',
  connect50:'M11 16H3V4h17v3M7 20h4M9 16v4M15 10h7v11h-7Z',
  next:'M9 6l6 6-6 6'
 }
 return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
function homeButton6000(action,label){
 return '<button data-a="'+action+'" data-v="">'+socialIcon6000(action)+label+'</button>'
}
function togetherPanel6000(){
 const items=[
  ['karaoke200','Karaokê','Crie uma sala ou entre para cantar'],
  ['room1200','Sala e convites','Convide amigos para ouvir com você'],
  ['blend50','Mix em dupla','Misture os gostos de dois perfis'],
  ['connect50','Connect','Controle a música em outro aparelho']
 ]
 return modal('<h2>Juntos</h2><div class="socialItems">'+items.map(([action,title,hint])=>
  '<button data-a="'+action+'" data-v=""><span>'+socialIcon6000(action)+'</span><span>'+title+'<small>'+hint+'</small></span>'+socialIcon6000('next')+'</button>'
 ).join('')+'</div>','socialPanel')
}
function home50(){
 if(!tracks.length)return hero('SYMPLES MUSIC','Sua biblioteca','Adicione músicas ao Drive e sincronize para começar.',emptyActions())
 const dynamic=!privateM&&!read700('fixed6000')&&(historyM.length||likes.length)
 const plan=privateM?null:ranking6000(new Date())
 const source=dynamic?plan('daily'):tracks
 const albums=[...new Map(source.map(t=>[albumKey50(t),t])).values()]
 const featured=byId.get(saved75('featured'))||(dynamic?source[0]:read700('fixed6000')?tracks[0]:editorial600(albums))
 top600('home')
 const hidden=new Set(saved75('layout')||[])
 const up=queue.slice(pos+1,pos+4)
 const featuredIds=new Set(hidden.has('feature50')?[]:[featured.id,...(up.length?up:tracks.filter(t=>t.id!==featured.id).slice(0,3)).map(t=>t.id)])
 const listened=tracksFor(unique(historyM.map(h=>h.track))).filter(t=>!featuredIds.has(t.id)).slice(0,6)
 const today400=new Date(),hour400=today400.getHours()
 const suggestions=[...new Map([...albums.slice(dynamic||read700('fixed6000')?0:today400.getDate()%albums.length),...albums].map(t=>[albumKey50(t),t])).values()]
 const priority=new Set([...featuredIds,...listened.map(t=>t.id)])
 suggestions.sort((a,b)=>Number(priority.has(a.id))-Number(priority.has(b.id)))
 for(const t of tracks){
  if(suggestions.length>=10)break
  if(!suggestions.some(x=>albumKey50(x)===albumKey50(t)))suggestions.push(t)
 }
 suggestions.length=Math.min(10,suggestions.length)
 const used=new Set(featuredIds)
 const news=listened.length?listened:tracks.filter(t=>!used.has(t.id)).slice(0,6)
 const quick=suggestions.map(t=>'<button data-a="album30" data-v="'+esc(albumKey50(t))+'">'+cover(t)+'<span>'+esc(t.album||t.title)+'<small>'+esc(t.artist)+'</small></span></button>').join('')
 return '<div class="home50"><div hidden></div>'+
 '<section class="feature50"><div><small>'+(hour400<6?'Madrugada':hour400<12?'Bom dia':hour400<18?'Boa tarde':'Boa noite')+'  /  '+esc((profile.name||'Music').slice(0,22))+'</small><h1>Seu som, agora</h1><p>'+esc(unique([featured.artist,...tracks.map(t=>t.artist)].filter(Boolean)).slice(0,2).join('   ·   '))+'</p>'+row(btn('flow','Ouvir mix','','hot')+homeButton6000('mix2000','Personalizar')+(onlineMode?homeButton6000('together6000','Juntos'):''))+'</div>'+hero152(featured)+'<button class="sleeve50"  data-a="album30" aria-label="Abrir disco em destaque" data-v="'+esc(albumKey50(featured))+'">'+cover(featured)+'</button></section>'+
 (quick?'<div class="quick50"><div class="heading50"><h2>Para ouvir agora</h2>'+btn('records','Ver tudo')+'</div>'+quick+'</div>':'')+(news.length?'<div class="heading50"><h2>'+(listened.length?'Tocadas recentemente':'Novidades')+'</h2>'+btn(listened.length?'recent':'all','Ver tudo')+'</div>'+list(news):'')+
 '<h2>Feito para você</h2>'+mixes6000(plan)+row(btn('likes','♡ Favoritas')+(privateM?btn('never','Para descobrir'):'')+btn('blind50','Escuta às cegas'))+shelf60()+'</div>'
}
function find50(value){
 let query=clean50(value)
 const tests=[]
 const token=(pattern,check)=>{query=query.replace(pattern,(full,n)=>{tests.push(t=>check(t,+n));return ' '})}
 const played=new Set(historyM.map(h=>h.track))
 if(/^mais ouvidas (este|neste) mes$/.test(query.trim())){
  const counts=new Map(),now=new Date()
  for(const h of historyM)if(h.at>=+new Date(now.getFullYear(),now.getMonth(),1)&&(h.done||h.seconds>=30))counts.set(h.track,(counts.get(h.track)||0)+1)
  return tracksFor([...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a)))
 }
 if(lyricsEnabled)token(/sem letras?/,t=>!t.lyrics)
 token(/do ano (\d{4})/,(t,n)=>+t.year===n)
 token(/sem artista/,t=>!t.artist)
 token(/sem album/,t=>!t.album)
 if(lyricsEnabled)token(/com letra/,t=>!!t.lyrics)
 token(/mais de (\d+) min(?:utos)?/,(t,n)=>+t.duration>n*60)
 if(query.includes('duplicadas')){
 const key=t=>clean50([t.artist,t.title].join(' ')),counts=new Map()
 for(const t of tracks)counts.set(key(t),(counts.get(key(t))||0)+1)
 token(/duplicadas/,t=>counts.get(key(t))>1)
 }
 const favorites=new Set(likes)
 token(/\bfavoritas?\b/,t=>favorites.has(t.id))
 token(/nunca ouvi(?:das?)?/,t=>!played.has(t.id))
 token(/sem capa/,t=>!picture50(t)&&!t.release&&t.album!=='Entre Sol e Neon')
 token(/menos de (\d+) min(?:utos)?/, (t,n)=>+t.duration>0&&t.duration<n*60)
 token(/acima de (\d+) bpm/,(t,n)=>Number(t.bpm)>n)
 token(/anos (\d\d)\b/,(t,n)=>t.year&&Math.floor(+t.year%100/10)===Math.floor(n/10))
 token(/baixadas?/,t=>localUrls.has(t.id)||offline700.has(t.id))
 if(query.includes('nao ouco')){
 const last=new Map()
 for(const h of historyM)last.set(h.track,Math.max(last.get(h.track)||0,h.at))
 token(/nao ouco (?:ha )?(\d+) meses?/, (t,n)=>last.has(t.id)&&last.get(t.id)<Date.now()-n*2592000000)
 }
 const words=query.replace(/\b(musicas?|que|dos|de)\b/g,' ').split(/\s+/).filter(Boolean)
 return tracks.filter(t=>{
  if(!tests.every(fn=>fn(t)))return false
  const label=index1200(t)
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
 const albums=[...new Map(songs.slice().sort((a,b)=>(+a.year||9999)-(+b.year||9999)).map(t=>[albumKey50(t),t])).values()]
 main.innerHTML=btn('group','← Artistas','artist')+'<section class="album50 artist50">'+cover(songs[0])+'<div><small>ARTISTA</small><h1>'+esc(name)+'</h1><p>'+songs.length+' faixas · '+Math.round(seconds/60)+' min ouvidos</p>'+row(btn('play','▶ Ouvir',0,'hot')+btn('follow50',(state.following50||[]).includes(name)?'Seguindo':'Seguir',name)+btn('station50','Rádio',songs[0].id)+(onlineMode?btn('artistBio50','Consultar MusicBrainz',name):''))+'</div></section>'+'<h2>Discografia</h2><div class="quick50">'+albums.map(t=>'<button data-a="album30" data-v="'+esc(albumKey50(t))+'">'+cover(t)+'<span>'+esc(t.album||'Singles')+'<small>'+esc(t.year||'')+'</small></span></button>').join('')+'</div>'+list(songs)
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
function highlightsUI(data){
 const result=[]
 if(Number.isInteger(data.peak))result.push(['Horário favorito · Brasília',String(data.peak).padStart(2,'0')+'h'])
 if(Number.isInteger(data.discoveries))result.push(['Novas faixas no histórico',data.discoveries])
 return result
}
async function year50(year){
 if(privateM||!onlineMode)return
 const owner=profile
 const [now,old]=await Promise.all([call('summary50',{year,insights:true}),call('summary50',{year:year-1})])
 if(owner!==profile||privateM||!onlineMode)return
 const items=tracksFor(now.logs.map(h=>h.track))
 const total=x=>Math.round(x.logs.reduce((s,h)=>s+h.seconds,0)/60)
 const artists=rankedStats50(now.logs,'artist'),genres=rankedStats50(now.logs,'genre')
 const mood=genres.slice(0,6).map(([k,n])=>'<p>'+esc(k)+' · '+fmt(n)+'</p><meter min="0" max="'+genres[0][1]+'" value="'+n+'"></meter>').join('')
 const first=[...now.logs].sort((a,b)=>a.firstAt-b.firstAt)[0]
 const info=[year+' · '+total(now)+' minutos',artists[0]?.[0],items[0]?.title,rankedStats50(now.logs,'album')[0]?.[0]].filter(Boolean)
 close();view='year50'
 main.innerHTML='<section class="wrap50"><small>SYMPLES / RETROSPECTIVA</small><h1>'+esc(info[0])+'</h1><h2>'+esc(info.slice(1).join(' · ')||'Sem registros neste ano')+'</h2><p>'+total(old)+' min em '+(year-1)+' · '+artists.length+' artistas</p>'+row(btn('year50','← '+(year-1),year-1)+(year<new Date().getFullYear()?btn('year50',year+1+' →',year+1):'')+(items.length?btn('play','▶ Reviver',0,'hot')+btn('card50','Salvar cartão',JSON.stringify(info)):''))+'</section>'+mood+(first?'<h2>Primeira faixa do ano</h2>'+btn('memory50',byId.get(first.track)?.title||'Ouvir',first.track):'')+list(items)
 const wrap=main.querySelector('.wrap50')
 if(items.length){
  const album=rankedStats50(now.logs,'album')[0]?.[0]
  wrap.insertAdjacentHTML('afterbegin','<div class="replayCovers">'+Array.from(new Map(items.map(t=>[t.album||t.id,t])).values()).slice(0,3).map(cover).join('')+'</div>')
  wrap.insertAdjacentHTML('beforeend','<dl class="replayStats">'+[...(album?[['Álbum mais ouvido',album]]:[]),...highlightsUI(now)].map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>')
  globalThis.SymplesUI?.cascade(wrap.querySelectorAll('.cover,.replayStats>div'))
 }
}
function card50(info){
 const c=document.createElement('canvas');c.width=1080;c.height=1350
 const g=c.getContext('2d'),fill=g.createLinearGradient(0,0,1080,1350)
 fill.addColorStop(0,'#ff775e');fill.addColorStop(1,'#281338');g.fillStyle=fill;g.fillRect(0,0,1080,1350)
 g.fillStyle='#fff';g.font='bold 48px sans-serif';g.fillText('SYMPLES MUSIC',72,120)
 info.forEach((s,i)=>{g.font='bold '+(i===1?105:62)+'px sans-serif';g.fillText(s,72,490+148*i,925)})
 const a=document.createElement('a');a.href=c.toDataURL();a.download='Symples.png';a.click()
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
 case 'preferred54':
  if(!t)throw Error('Atualize a biblioteca para abrir a faixa.')
  close();await playQueue([t],0);break
 case 'disc60':return show60(v)
 case 'story60':await story60(v);break
 case 'set60':flowMode=false;playQueue(tracksFor(JSON.parse(v)));break
 case 'imports54':await imports54();break
 case 'quality50':libraryReport2000();break
 case 'lookup50':await lookup50();break
 case 'query50':$('.filters501').open=false;$('#filter').value=v;$('#filter').oninput();break
 case 'theme50':themes600();break
 case 'themeSet50':localStorage.setItem(journalKey75('theme403'),JSON.stringify(v));appearance50();close();if(view==='profile95')navigate('profile95');toast('Aparência atualizada');break
 case 'artist50':artist50(v);break
 case 'follow50':{const names=state.following50||[];await persist('following50',names.includes(v)?names.filter(x=>x!==v):[v,...names]);artist50(v);break}
 case 'station50':playQueue(dj50(tracks.filter(x=>x.artist===t.artist||t.genre&&x.genre===t.genre)));break
 case 'blind50':blind50();break
 case 'reveal50':close();stage();break
 case 'flip50':for(const child of b.children)child.hidden=!child.hidden;break
 case 'memory50':if(t)playQueue([t]);break
 case 'year50':await year50(+v||new Date().getFullYear());break
 case 'card50':card50(JSON.parse(v));break
 case 'rule50':{const r=state.rules50[+v];close();main.innerHTML='<h1>'+esc(r.name)+'</h1><p>'+esc(r.query)+'</p>'+row(btn('play','Ouvir',0,'hot')+btn('deleteRule50','Remover regra',v))+list(find50(r.query));break}
 case 'deleteRule50':if(confirm('Remover esta regra?')){await persist('rules50',state.rules50.filter((_,i)=>i!==+v));navigate('lists')}break
 case 'karaoke200':go300();break
 case 'dj50':auto2();break
 case 'blend50':{
 const {shared}=await call('blend50')
 const d=modal('<h2>Mix em dupla</h2><p>Ao compartilhar, outros perfis desta casa poderão consultar uma seleção das suas primeiras 100 favoritas. Atualize para incluir alterações.</p>'+row(btn('publish50','Compartilhar favoritas')+(state.share50?btn('stop50','Parar de compartilhar'):'')+shared.map((s,i)=>btn('duet50',s.name+' · '+s.ids.filter(id=>likes.includes(id)).length+' em comum',i)).join('')))
 for(const el of d.querySelectorAll('[data-a=duet50]'))el.onclick=()=>{const ids=shared[+el.dataset.v].ids;playQueue(tracksFor(unique(Array.from({length:Math.max(ids.length,likes.length)},(_,i)=>[ids[i],likes[i]]).flat().filter(Boolean))))}
 break}
 case 'publish50':if(!likes.length)throw Error('Favorite uma faixa primeiro.');await persist('share50',{name:profile.name,ids:likes.slice(0,100)});close();toast('Seleção compartilhada.');break
 case 'stop50':await persist('share50',null);close();break
 case 'font50':document.body.classList.toggle('bigWords');break
 case 'connect50':{if(privateM||!onlineMode||profile.kids)return toast('Use um perfil adulto conectado e fora do modo privado.');const d=modal('<h2>Symples Connect 2.0</h2><small>'+esc([navigator.onLine?'Online':'Offline',nativePlayback?'Saída nativa':'Estúdio',lastFault50||'Sem erros de reprodução nesta sessão'].join(' · '))+'</small><p>Abra o mesmo perfil no outro aparelho e receba a fila em até 10 minutos. Até 500 faixas.</p>'+row((current?btn('send50','Enviar e pausar'):'')+btn('receive50','Receber fila')+(state.resume?btn('resume30','Continuar última sessão'):'')))
 panel2(d)
 if(onlineMode){const {clients,mine}=await call('clients50',{name:localStorage.getItem('music-device')||(mobilePlayback?'Celular ou tablet':'Computador')})
 const label=clients.find(x=>x.id===mine)?.label||'Aparelho'
 d.insertAdjacentHTML('beforeend','<h3>'+esc(label)+'</h3>'+btn('renameDevice50','Renomear este aparelho',label)+(current?btn('handoff1200','Transferir por QR'):'')+btn('room1200','Sala de convidados')+row(clients.filter(x=>x.id!==mine).map(x=>current?btn('send50','Enviar para '+x.label,x.id):esc(x.label)).join('')))}
 break}
 case 'renameDevice50':form('Nome do aparelho',field('name','Nome',v),async x=>{await call('clients50',{name:x.name});localStorage.setItem('music-device',x.name.slice(0,45));close()});break
 case 'artistBio50':{
 const data=await call('artist50',{name:v})
 modal('<h2>'+esc(v)+'</h2>'+data.artists.map(x=>'<p>'+esc([x.description,x.place,x.from,x.to].filter(Boolean).join(' · '))+'</p><a target="_blank" rel="noreferrer" href="https://musicbrainz.org/artist/'+encodeURIComponent(x.id)+'">Créditos no MusicBrainz ↗</a>'+(me?.owner?btn('sources51','Outras fontes',x.id):'')).join('')+(data.artists.length?'':'Sem correspondência exata.'))
 break}
 case 'send50':await call('handoff50',{send:true,to:v,ids:queue.slice(pos,pos+500).map(x=>x.id),position:audio.currentTime,repeat,source:active700?.key});pause500();close();toast('Fila enviada.');break
 case 'receive50':{const x=await call('handoff50');repeat=Number(x.repeat)||0;playQueue(tracksFor(x.ids),0,byId.has(x.ids[0])?x.position:0,x.source);break}
 default:return false
 }
 return true
}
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
 queue.splice(dest,0,queue.splice(drag50,1)[0]);pos=queue.indexOf(playing);drag50=null;changed5000();showQueue()
})
document.addEventListener('error',e=>{
 const img=e.target
 if(!(img instanceof HTMLImageElement)||!img.closest('.cover,.art700'))return
 const url=new URL(img.src,location.href)
 if(url.origin!==location.origin||url.pathname!=='/cinema/music'||!['picture','edition53'].includes(url.searchParams.get('action')))return
 img.style.visibility='hidden'
 const attempt=Number(img.dataset.retry||0)
 if(attempt>=2)return
 img.dataset.retry=String(attempt+1)
 setTimeout(()=>{
  if(!img.isConnected||img.src!==url.href)return
  url.searchParams.set('retry',String(attempt+1))
  img.onload=()=>{img.style.visibility='';img.onload=null}
  img.src=url.href
 },attempt?2400:450)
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
 const d=modal('<h2>Importações</h2><section class="imports54" aria-live="polite">Consultando o Drive…</section>'+row(btn('sync','Sincronizar Drive','','hot')),'admin502')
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
   const list=(title,list)=>!list.length?'':'<details><summary>'+title+' · '+list.length+'</summary><ul>'+list.slice(0,50).map(line).join('')+'</ul></details>'
   const html=(total?'<strong>'+processed+' de '+total+' faixas verificadas</strong><progress aria-label="Progresso das importações" value="'+processed+'" max="'+(total||1)+'"></progress>'+
    '<p>'+done.length+' concluídas · '+locked.length+' manuais preservadas · '+pending.length+' na fila</p>':'<p>Nenhuma faixa importada.</p>')+
    '<small>'+esc(status.at?new Date(status.at).toLocaleString('pt-BR')+' · '+status.stage:'Aguardando a primeira execução')+' · '+today+'/7 sessões hoje (UTC)</small>'+
    (pending.length&&today>=7?'<p>Limite diário do Music atingido. A fila continua amanhã.</p>':'')+
    list('A revisar',review)+list('Na fila',pending)+
    (copies.length?'<details><summary>Possíveis duplicatas · '+copies.length+'</summary><p>Mesmo trecho de áudio. Preferência estimada pelo formato e pela taxa de bits. Os arquivos originais são preservados.</p>'+
    copies.map(g=>'<strong>Preferida · '+name(g[0])+'</strong>'+btn('preferred54','Ouvir preferida',g[0].id)+'<ul>'+g.map(line).join('')+'</ul>').join('')+'</details>':'')+
    '<details><summary>Frequência e limites</summary><small>Verificação do Drive a cada 15 minutos. Até 32 MB por faixa. Até 5.000 faixas recentes no painel e 50 exemplos por grupo.</small></details>'
   if(html!==previous){
    const key=x=>x.querySelector('summary').textContent.split(' · ')[0]
    const open=new Set([...el.querySelectorAll('details[open]')].map(key))
    el.innerHTML=html;previous=html
    el.querySelectorAll('details').forEach(x=>x.open=open.has(key(x)))
   }
  }catch(e){previous='';el.textContent=e.message}
  finally{if(d.open)setTimeout(refresh,30000)}
 }
 await refresh()
}

// Symples Music 60
function deck60(t){
 return '<div class="deck60"><div class="jacket60">'+cover(t)+'</div><div class="plinth60"><div class="record60">'+cover(t)+'<i></i></div><div class="arm60"><i></i></div><small>SYMPLES VINYL</small></div></div><div class="time60"><span class="elapsed60">0:00</span><input class="seek60" aria-label="Posição no disco" type="range" min="0" step=".1" value="0"><span class="total60">0:00</span></div>'
}
function accent60(t){
 const img=$('#now img')
 const token=img?.src
 if(!img||document.hidden||document.body.classList.contains('eco600'))return
 if(colors600.has(token)){palette600(colors600.get(token));return}
 const paint=()=>{
  if(current!==t||!img.naturalWidth)return
  try{
   const c=document.createElement('canvas');c.width=c.height=12
   const g=c.getContext('2d');g.drawImage(img,0,0,12,12)
   const data=g.getImageData(0,0,12,12).data
   let rgb=[0,0,0],sum=0
   for(let i=0;i<data.length;i+=4){
    const [r,b,y]=data.slice(i,i+3),w=Math.max(r,b,y)-Math.min(r,b,y)
    if(w<22)continue
    for(let k=0;k<3;k++)rgb[k]+=data[i+k]*w
    sum+=w
   }
   const tones=[0,1,2].map(zone=>{
    const avg=[0,0,0]
    for(let j=zone*48;j<(zone+1)*48;j++)for(let k=0;k<3;k++)avg[k]+=data[j*4+k]/48
    return 'rgb('+avg.map(n=>Math.round(6+n*.44)).join(' ')+')'
   })
   if(sum)tones[0]='rgb('+rgb.map(n=>Math.round(12+n/sum*.36)).join(' ')+')'
   if(colors600.size>=48)colors600.delete(colors600.keys().next().value)
   colors600.set(token,tones);palette600(tones)
  }catch{}
 }
 if(img){if(img.complete)paint();else img.addEventListener('load',paint,{once:true})}
}
let sleepEnd60=0
function sleep60(minutes){
 sleepTracks120=0
 clearTimeout(timer);sleepEnd60=0;configure()
 if(!(minutes>0))return
 sleepEnd60=Date.now()+Math.min(minutes,1440)*60000
 function fade2500(){
  const left=sleepEnd60-Date.now()
  if(left<=0){expired500();return}
  if(left<=20000)for(const d of decks)d.volume=Number(opts.volume??.85)*left/20000
  timer=setTimeout(fade2500,left>20000?left-20000:Math.min(500,left))
 }
 fade2500()
}
const hot60=new Map()
let previousBlob
function keepPrevious(t){
 const blob=t&&!privateM&&hot60.get(t.id)
 if(blob)previousBlob={id:t.id,blob}
 else if(t?.id!==previousBlob?.id)previousBlob=null
}
// Keep one media element on native output. Studio can decode ahead on its idle deck.
let standbyTrack, overlapTrack
const continuous=()=>localStorage.getItem('continuousMusic')!=='off'
const prefetchMode=()=>localStorage.getItem('preloadMusic')||'auto'
function clearStandby(){
 if(standbyTrack?.url)URL.revokeObjectURL(standbyTrack.url)
 const d=standbyTrack?.deck
 standbyTrack=null
 if(!d||d===audio)return
 if(d.src.startsWith('blob:'))URL.revokeObjectURL(d.src)
 d.removeAttribute('src');d.load()
}
function finishOverlap(){
 if(!overlapTrack)return
 clearTimeout(fadeTimer)
 overlapTrack.old.pause()
 const gain=gains[decks.indexOf(audio)]?.gain
 if(gain){gain.cancelScheduledValues(ctx.currentTime);gain.setValueAtTime(overlapTrack.target,ctx.currentTime)}
 overlapTrack=null
}
function stageNext(song,seq,local){
 const d=decks.find(el=>el!==audio)
 if((!nativePlayback&&document.hidden)||!continuous()||seq!==serial||!d?.paused||!pocket500.intent||song!==queue[pos+1]||!song||standbyTrack?.song===song){
 if(local)URL.revokeObjectURL(local)
 return
 }
 if(lyricsEnabled&&!document.hidden&&!navigator.connection?.saveData&&!privateM)void lyrics151(song)
 const url=local||cached60(song)
 if(!url)return
 clearStandby()
 if(nativePlayback){standbyTrack={song,url};return}
 if(d.src.startsWith('blob:'))URL.revokeObjectURL(d.src)
 d.onerror=null;d.preload='auto';d.src=url
 standbyTrack={song,deck:d}
}
function updateAhead(){
 fetch60?.abort();clearStandby()
 if(current&&!audio.paused)warm60(queue[pos+1],serial)
}
navigator.connection?.addEventListener?.('change',updateAhead)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)finishOverlap()
 else if(current&&!audio.paused)stageNext(queue[pos+1],serial)
})
function transitionPanel(d){
 const panel=document.createElement('section')
 panel.className='transitionsMusic'
 panel.innerHTML='<h3>Entre faixas</h3><label>Pré-carregamento<select aria-label="Pré-carregamento"><option value="auto">Automático</option><option value="wifi">Somente Wi-Fi</option><option value="off">Desligado</option></select></label><label>Economia de dados<input type="checkbox" id="saveMusic"></label><label>Reprodução sem pausas<input type="checkbox" id="continuousMusic"></label><label>Crossfade<input type="checkbox" id="mixMusic"></label><label><span></span><input aria-label="Duração do crossfade" type="range" min="1" max="12" step="1"></label><p></p>'
 const [mode,save,gap,mix,seconds]=panel.querySelectorAll('select,input')
 mode.value=localStorage.getItem('reserve500')==='0'?'off':prefetchMode()
 save.checked=localStorage.getItem('saveMusic')==='1'
 gap.checked=continuous();mix.checked=!!opts.fade
 seconds.value=opts.fade||localStorage.getItem('mixSeconds')||5
 function draw(){
 seconds.disabled=!mix.checked
 panel.querySelector('span').textContent='Duração · '+seconds.value+' s'
 panel.querySelector('p').textContent=[nativePlayback?'Saída nativa para tela bloqueada. Ative o Estúdio para ouvir o crossfade.':'O crossfade usa a próxima faixa pronta com a tela ativa.',mode.value==='wifi'&&!navigator.connection?.type?'Este navegador não identifica Wi-Fi. A reserva pela rede ficará suspensa.':save.checked?'Economia ativa. Apenas arquivos locais serão preparados.':''].join(' ')
 }
 panel.oninput=e=>{
 e.stopPropagation()
 if(e.target===mode){
 localStorage.setItem('preloadMusic',mode.value)
 if(mode.value!=='off'&&localStorage.getItem('reserve500')==='0')localStorage.removeItem('reserve500')
 }
 if(e.target===save)localStorage.setItem('saveMusic',save.checked?'1':'0')
 if(e.target===mix&&mix.checked)gap.checked=true
 if(!gap.checked)mix.checked=false
 localStorage.setItem('continuousMusic',gap.checked?'on':'off')
 localStorage.setItem('mixSeconds',seconds.value)
 opts.fade=mix.checked?Number(seconds.value):0
 if(!opts.fade)finishOverlap()
 if(e.target!==seconds)updateAhead()
 draw()
 }
 draw();d.querySelector('h2').after(panel)
}
let fetch60
function clearCache60(){previousBlob=null;clearStandby();hot60.clear();fetch60?.abort()}
function frequent60(t){
 return !!t&&onlineMode&&!privateM&&!navigator.connection?.saveData&&t.bytes>0&&t.bytes<=16000000&&!localUrls.has(t.id)&&depth500()>0
}
function cached60(t){
 const blob=hot60.get(t.id)||(previousBlob?.id===t.id&&previousBlob.blob)
 return !privateM&&blob?URL.createObjectURL(blob):null
}
function warm60(t,seq){
 fetch60?.abort()
 if(!t||low2500||prefetchMode()==='off'||localStorage.getItem("reserve500")==="0")return
 if(continuous()&&(nativePlayback||!document.hidden)){
 const file=localUrls.get(t.id)||(vault1200?.owner===profile?.id&&vault1200?.has(t.id)?()=>vault1200.url(t.id):null)
 if(file){if(+t.bytes>16000000)return;Promise.resolve().then(()=>file()).then(url=>stageNext(t,seq,url)).catch(()=>{});return}
 stageNext(t,seq)
 }
 if(!depth500()||!onlineMode||privateM||!navigator.onLine)return
 const ctrl=fetch60=new AbortController()
 setTimeout(async()=>{
 const next=queue.slice(pos+1,pos+1+depth500())
 for(const song of next){
 if(ctrl.signal.aborted||seq!==serial||audio.paused||privateM||navigator.connection?.saveData)return
 if(!frequent60(song)||hot60.has(song.id)||vault1200?.has(song.id))continue
 if(document.hidden&&localStorage.getItem("reserve500")===null&&song!==next[0])break
 if(song!==next[0]&&localStorage.getItem("reserve500")===null&&!likes.includes(song.id)&&!historyM.some(h=>h.track===song.id&&h.seconds>=30))continue
 const size=()=>[...hot60.values()].reduce((n,b)=>n+b.size,previousBlob&&!hot60.has(previousBlob.id)?previousBlob.blob.size:0)
 while(hot60.size&&(hot60.size>=depth500()||size()+Number(song.bytes)>48000000)){
 const id=[...hot60.keys()].find(k=>!next.some(x=>x.id===k))
 if(!id)break
 hot60.delete(id)
 }
 if(size()+Number(song.bytes)>48000000||hot60.size>=depth500())break
 try{
 const res=await fetch('/cinema/music?action=stream&id='+encodeURIComponent(song.id),{signal:ctrl.signal,priority:'low'})
 if(res.status!==200||+res.headers.get("Content-Length")>16000000){await res.body?.cancel();break}
 const blob=await res.blob()
 if(seq!==serial||ctrl.signal.aborted||blob.size!==+song.bytes||privateM)return
 hot60.set(song.id,blob);stageNext(song,seq)
 }catch{return}
 }
 },450)
}
function shelf60(){
 return '<section class="picks60"><h2>Seu momento</h2><div>'+btn('studio75','Experiências')+btn('disc60','Redescobrir','back')+btn('disc60','Recém-chegadas','fresh')+(onlineMode&&!privateM?btn('story60','Resumo mensal',''):'')+'</div></section>'
}
function show60(key){
 const fresh=key==='fresh',last=new Map()
 for(const h of historyM)last.set(h.track,Math.max(h.at,last.get(h.track)||0))
 const items=fresh?tracks.slice().sort((a,b)=>b.added-a.added).slice(0,24):tracks.filter(t=>last.has(t.id)&&Date.now()-last.get(t.id)>30*86400000).sort((a,b)=>Number(likes.includes(b.id))-Number(likes.includes(a.id))||last.get(a.id)-last.get(b.id))
 view='picks60';scrollTo(0,0)
 main.innerHTML=btn('home','← Início')+'<h1>'+(fresh?'Recém-chegadas':'Redescobrir')+'</h1>'+(items.length?row(btn('play','Ouvir',0,'hot'))+list(items):'<p>Aqui aparecem músicas que você não ouve há pelo menos 30 dias, com as favoritas primeiro.</p>')
 return true
}
async function story60(value){
 if(privateM||!onlineMode)return
 const now=new Date(Date.now()-10800000).toISOString().slice(0,7)
 const [month,index='0']=(value||now).split('/')
 const [year,m]=month.split('-').map(Number)
 const owner=profile
 const d=modal('<div class="story60">Preparando seu mês…</div>')
 const data=await call('summary50',{year,month:m,insights:true})
 if(!d.open||profile!==owner||privateM)return
 const items=data.logs.filter(h=>byId.has(h.track)),top=byId.get(items[0]?.track)
 const artist=rankedStats50(items,'artist')[0]?.[0],album=rankedStats50(items,'album')[0]?.[0]
 const cards=[['Tempo ouvindo',Math.round(items.reduce((n,h)=>n+Number(h.seconds),0)/60)+' min'],
  ['Artista mais ouvido',artist,'artist'],['Faixa do mês',top?.title],['Álbum mais ouvido',album,'album'],...highlightsUI(data)].filter(x=>x[1]!=null)
 const step=n=>new Date(Date.UTC(year,m-1+n,1)).toISOString().slice(0,7)
 const el=d.querySelector('.story60')
 el.innerHTML='<small>SYMPLES / SEU MÊS</small>'+row(btn('story60','‹',step(-1))+'<input type="month" aria-label="Mês da retrospectiva" min="1900-01" max="'+now+'" value="'+month+'">'+(month<now?btn('story60','›',step(1)):''))+
 (top?'<progress aria-label="Retrospectiva"></progress><section aria-live="polite"></section>'+row('<button type="button" data-replay></button>'+btn('set60','Ouvir mês',JSON.stringify(items.slice(0,100).map(h=>h.track)),'hot')):'<p>Nenhuma reprodução registrada nesse mês.</p>')
 el.querySelector('input').onchange=e=>{if(e.target.value&&e.target.validity.valid)story60(e.target.value).catch(err=>toast(err.message))}
 if(!top)return
 // Reuse one response and the same focused button for every page.
 const screen=el.querySelector('section'),button=el.querySelector('[data-replay]'),progress=el.querySelector('progress')
 let i=Number(index)||0
 function show(){
  const [title,text,key]=cards[i]||cards[0]
  const t=key?items.map(h=>byId.get(h.track)).find(t=>t[key]===text):top
  screen.innerHTML=cover(t||top)+'<p>'+esc(title)+'</p><h2>'+esc(text)+'</h2>'
  progress.max=cards.length;progress.value=i+1
  button.textContent=i===cards.length-1?'Rever':'Próxima'
  globalThis.SymplesUI?.cascade(screen.children)
 }
 button.onclick=()=>{i=(i+1)%cards.length;show()}
 show()
}
let start60,scroll60=0
document.addEventListener('touchstart',e=>{
 const p=e.touches[0]
 const el=e.target.closest('.song,footer,dialog.stage')
 start60=e.touches.length===1&&el&&!e.target.closest('input,textarea,select,.bar')?{x:p.clientX,y:p.clientY,el}:null
},{passive:true})
document.addEventListener('touchcancel',()=>start60=null)
document.addEventListener('touchend',e=>{
 const start=start60;start60=null
 if(!start||!start.el.isConnected||e.touches.length)return
 const el=start.el,dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y
 if(Math.abs(dy)>48&&Math.abs(dy)>Math.abs(dx)*1.6){
  if(el.matches('footer')&&dy<0&&current)motion1200(stage)
  else if(el.matches('dialog.stage')&&dy<0&&e.target.closest('.deck60'))showQueue()
  else if(el.matches('dialog.stage')&&el.scrollTop<=0&&dy>0)collapseStageUI(el)
  else return
 }else if(current&&el.matches('footer,dialog.stage')&&Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)){
  if(read700('swipe4000')==='off')return
  buzz2250(9);if((dx<0)!==(read700('swipe4000')==='reverse'))next();else begin(Math.max(0,pos-1))
 }else if(el.matches('.song')&&Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(dy)){
  const b=el.querySelector('[data-a=like]')
  if(!b)return
  if(dx>135&&current&&queue.length){snapshot1200();manual1200.add(el.dataset.track);queue.splice(pos+1,0,byId.get(el.dataset.track));changed5000();refresh503();island600('Próxima na fila')}
  else if(dx>0)act('append',el.dataset.track,b).catch(err=>toast(err.message))
  else b.click()
 }else return
 if(e.cancelable)e.preventDefault()
},{passive:false})
addEventListener('scroll',()=>{
 if(Math.abs(scrollY-scroll60)<18&&scrollY>0)return
 document.body.classList.toggle('immersive60',!['profile95','edit95','build95'].includes(view)&&scrollY>scroll60&&scrollY>105&&scrollY+innerHeight<document.documentElement.scrollHeight-30)
 scroll60=scrollY
},{passive:true})
function transport60(){
 const glyph=(a,label,path)=>'<button data-a="'+a+'" aria-label="'+label+'" title="'+label+'"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">'+path+'</svg></button>'
 return '<div class="transport60">'+glyph('queue','Fila','<path d="M3 5h18v2H3zm0 5h18v2H3zm0 5h9v2H3zm12-1 7 4-7 4z"/>')+
 glyph('prev','Anterior','<path d="M5 4h2v16H5zm14 0L8 12l11 8z"/>')+
 glyph('toggle','Reproduzir','<path class="play60" d="M6 3v18l15-9z"/><path class="pause60" d="M5 4h5v16H5zm9 0h5v16h-5z"/>')+
 glyph('next','Próxima','<path d="M17 4h2v16h-2zM5 4v16l11-8z"/>')+
 glyph('stageFull','Tela cheia','<path d="M3 3h7v2H5v5H3zm11 0h7v7h-2V5h-5zM3 14h2v5h5v2H3zm16 0h2v7h-7v-2h5z"/>')+'</div>'+btn('vinyl',opts.vinyl?'Exibir capa':'Symples Vinyl','','mode60')
}

function graph60(d){
 const svg=d.querySelector('.curve60')
 if(!svg)return
 const points=Array.from({length:10},(_,i)=>[12+i*32,60-Number(opts['eq'+i]||0)*4])
 svg.innerHTML='<path d="M12 60H300" stroke="#ffffff33" stroke-dasharray="4 4"/><polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#ff806d" stroke-width="3"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#ffe7c5"/>').join('')
}

// Shared panel primitives. Keep the original DOM nodes and their form handlers.
function dismiss75(d){
 if(!d||d.dirty75&&!confirm('Descartar as alterações desta faixa?'))return
 d.close()
}
function panel75(d,parent){
 const title=d.querySelector(':scope > h2'),head=document.createElement('div')
 head.className='head75'
 if(parent?.matches('.stage')&&current){
  const back=document.createElement('button')
  back.textContent='‹';back.ariaLabel='Voltar ao player';back.onclick=()=>stage()
  head.append(back)
 }
 if(parent?.matches('.actions75,.hub75,.queue75')&&!d.matches('.queue75')&&parent.className!==d.className){
  const back=document.createElement('button')
  back.textContent='‹';back.ariaLabel='Voltar'
  back.onclick=()=>{
   dismiss75(d)
   if(!d.open&&parent.reopen900)return parent.reopen900();if(!d.open){document.body.append(parent);parent.showModal();parent.scrollTop=parent.last75||0;parent.resize75?.()}
  }
  head.append(back)
 }
 if(title){title.tabIndex=-1;head.append(title);d.ariaLabel=title.textContent}
 else d.ariaLabel='Symples Music'
 head.append(d.querySelector('.close'));d.prepend(head)
 d.addEventListener('scroll',()=>d.last75=d.scrollTop,{passive:true})
 if(d.matches('.editor75'))d.addEventListener('input',()=>d.dirty75=true)
 d.oncancel=e=>{e.preventDefault();dismiss75(d)}
 let y
 head.ontouchstart=e=>y=e.touches[0].clientY
 head.ontouchend=e=>{if(e.changedTouches[0].clientY-y>65)dismiss75(d)}
 const vs=window.visualViewport
 const size=()=>d.style.setProperty('--available',Math.floor(vs?.height||innerHeight)+'px')
 d.resize75=()=>{
  size();vs?.addEventListener('resize',size)
  d.addEventListener('close',()=>vs?.removeEventListener('resize',size),{once:true})
 }
 d.resize75()
 if(d.matches('.actions75,.hub75')){
  const r=d.querySelector('.row')
  if(!r)return
  const advanced=document.createElement('details')
  advanced.innerHTML='<summary>Gerenciar faixa</summary>'
  for(const el of [...r.children]){
   el.insertAdjacentHTML('afterbegin',icon75(el.dataset.a))
   if(['recognize51','edit','tags','wave30','delSong'].includes(el.dataset.a))advanced.append(el)
  }
  if(advanced.children.length>1)r.after(advanced)
  if(d.matches('.actions75')){
   const discover=document.createElement('details')
   discover.innerHTML='<summary>Explorar e compartilhar</summary>'
   for(const el of r.querySelectorAll('[data-a=station50],[data-a=k300],[data-a=addParty30],a'))discover.append(el)
   if(discover.children.length>1)r.after(discover)
   title.textContent='Faixa'
  }
 }
}
function journalKey75(k){return 'music75:'+profile.id+':'+k}
function saved75(k){try{
 if(k==='identity'&&typeof sharedIdentity==='function'&&onlineMode)return sharedIdentity(profile)
 return JSON.parse(localStorage.getItem(journalKey75(k))||'null')}catch{return null}}
function studio75(){
 const mixesList=Object.entries(mixes()).filter(([,items])=>items.length)
 modal('<h2>Experiências</h2>'+block95([
  ['sleeves75','record','Vinyl Collection','Estante de discos'],
  ['colors75','record','Explorar por cor'],
  ['lab95','clock','Viagens e décadas'],
  ['room1200','room','Ouvir juntos','Sala e controle remoto'],
  ...(onlineMode?[['k300','record','Meu palco','Karaokê','stats']]:[]),
  ['local75','mix','Mix da casa'],
  ...(onlineMode?[['party30','room','Fila da casa']]:[]),
  ['tools120','device','Modos de reprodução'],
  ['guide75','file','Guia visual']
 ],'settings95')+(mixesList.length?'<details><summary>Mixes disponíveis</summary>'+grid(mixesList.map(([k,items])=>tile('mix30',k,k,items.length+' faixas')))+'</details>':''),'hub75')
}
async function palette75(d){
 const nodes=[...d.querySelectorAll('.wall75 button')]
 for(let i=0;i<nodes.length&&d.open;i+=6){
  await Promise.all(nodes.slice(i,i+6).map(async el=>{
   const img=el.querySelector('img')
   if(!img)return
   try{
    img.loading='eager';await img.decode()
    const c=document.createElement('canvas');c.width=c.height=1
    const g=c.getContext('2d');g.drawImage(img,0,0,1,1)
    const [r,b,v]=g.getImageData(0,0,1,1).data
    el.style.order=String(Math.round(180+Math.atan2(Math.sqrt(3)*(b-v),2*r-b-v)*180/Math.PI))
    el.style.borderColor='rgb('+[r,b,v].join(',')+')'
   }catch{}
  }))
 }
}
function action75(a,v,b,t){
 switch(a){
 case 'studio75':studio75();break
 case 'manage75':modal('<h2>Organizar biblioteca</h2>'+row(btn('quality50','Saúde da biblioteca')+btn('storage95','Armazenamento')+(me.owner&&onlineMode&&!privateM?btn('imports54','Importações')+btn('center51','Identificar músicas')+btn('lookup50','Buscar capas'):'')),'hub75 admin502');break
 case 'night75':themes600();break
 case 'notes75':if(t)modal('<h2>Encarte</h2>'+cover(t)+'<h3>'+esc(t.title)+'</h3><p>'+[t.artist,t.album,t.year,t.genre,t.composer,t.producer,t.label,t.isrc].filter(Boolean).map(esc).join(' · ')+'</p>'+(lyricsEnabled?'<p style="white-space:pre-wrap">'+esc(t.lyrics)+'</p>':''));break
 case 'frame75':stage();$('.stage[open]').classList.add('frame75');break
 case 'local75':{
  const ids=new Set(historyM.slice(0,30).map(h=>h.track))
  const genres=new Set(tracksFor([...ids,...likes]).map(t=>t.genre).filter(Boolean))
  playQueue(tracks.map(t=>[t,Math.random()+Number(genres.has(t.genre))*.6+Number(likes.includes(t.id))*.4-Number(ids.has(t.id))*.7]).sort((a,b)=>b[1]-a[1]).slice(0,30).map(x=>x[0]));break
 }
 case 'colors75':case 'sleeves75':{
  const albums=[...new Map(tracks.map(t=>[albumKey50(t),t])).values()]
  const d=modal('<h2>'+(a==='colors75'?'Por cor':'Estante de discos')+'</h2><div class="wall75'+(a==='colors75'?'':' shelf5000')+'"></div>'+btn('wall75','Mais discos'),'wallPanel75')
  let i=0
  const next=()=>{const wall=d.querySelector('.wall75')
   wall.insertAdjacentHTML('beforeend',albums.slice(i,i+30).map(t=>'<button data-a="album30" data-v="'+esc(albumKey50(t))+'">'+cover(t)+'<strong>'+esc(t.album||t.title)+'</strong><small>'+esc(t.artist)+'</small></button>').join(''))
   i+=30;d.querySelector('[data-a=wall75]').hidden=i>=albums.length
   if(a==='colors75')palette75(d)
  }
  if(a==='sleeves75')d.querySelector('.wall75').addEventListener('click',e=>{
   const b=e.target.closest('[data-a=album30]')
   if(!b)return
   e.stopPropagation()
   const album=tracks.filter(t=>albumKey50(t)===b.dataset.v)
   if(!album.length)return
   const key=b.dataset.v
   const detail=modal('<section class="sleeve5000">'+cover(album[0])+'<h2>'+esc(album[0].album||album[0].title)+'</h2><p>'+esc(album[0].artist)+'</p>'+row('<button class="hot">Tocar no Vinyl</button>'+btn('album30','Ver faixas',key))+'</section>')
   detail.querySelector('.hot').onclick=()=>{opts.vinyl=true;store700('player4000',true);playQueue(album);stage()}
  })
  d.querySelector('[data-a=wall75]').onclick=next;next();break
 }
 case 'resume75':void resumeQueue5000();break
 case 'guide75':modal('<h2>Guia visual</h2><p>Symples Music · 95.0</p><div class="swatches75"><i></i><i></i><i></i></div><h3>Hierarquia</h3><p>Texto de leitura</p><small>Informação complementar</small><h3>Ações</h3>'+row(btn('close','Principal','','hot')+btn('close','Secundária'))+'<details><summary>Espaçamento e movimento</summary><p>4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 px</p><p>Toque mínimo de 44 px. Entrada de 180 ms com redução de movimento opcional.</p></details>');break
 default:return false
 }
 return true
}
document.body.classList.toggle('night75',localStorage.getItem('night75')==='true')
let lastSave75=0
// Checkpoints stay small. Write a new order only when membership or order changes.
let orderDB5000,orderRevision5000=0
const snapshots5000=new Map(),orderTokens5000=new WeakMap()
function queueToken5000(items){
 if(!orderTokens5000.has(items))orderTokens5000.set(items,crypto.randomUUID())
 return orderTokens5000.get(items)
}
function orderStore5000(){
 if(!orderDB5000)orderDB5000=new Promise((resolve,reject)=>{
  const req=indexedDB.open('symples-orders-5000',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('orders')
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();orderDB5000=null};resolve(db)}
  req.onerror=req.onblocked=()=>reject(Error('Armazenamento indisponível'))
 }).catch(e=>{orderDB5000=null;throw e})
 return orderDB5000
}
function checkpoint5000(key,fields){
 const path=journalKey75(key)
 let entry=snapshots5000.get(path)
 if(!entry||entry.list!==queueToken5000(queue)||entry.size!==queue.length||entry.rev!==orderRevision5000){
  const ids=queue.map(t=>t.id),rev=crypto.randomUUID()
  entry={list:queueToken5000(queue),size:queue.length,rev:orderRevision5000,ref:rev,fields}
  snapshots5000.set(path,entry)
  if(snapshots5000.size>12)snapshots5000.delete(snapshots5000.keys().next().value)
  const local=()=>{try{localStorage.setItem(path+':ids',JSON.stringify({rev,ids}));entry.local=true}catch{entry.partial=true}}
  if(ids.length<256||!('indexedDB' in window))local()
  else{
   entry.pending=true
   orderStore5000().then(db=>new Promise((resolve,reject)=>{
    const tx=db.transaction('orders','readwrite')
    tx.oncomplete=resolve;tx.onabort=tx.onerror=reject
    tx.objectStore('orders').put({rev,ids},path)
   })).catch(()=>{if(snapshots5000.get(path)===entry)local()}).finally(()=>{
    entry.pending=false
    if(snapshots5000.get(path)===entry&&entry.list===queueToken5000(queue)&&profile&&!privateM&&journalKey75(key)===path)saveCheckpoint5000(path,entry)
   })
  }
 }
 entry.fields=fields
 if(!entry.pending)saveCheckpoint5000(path,entry)
}
function saveCheckpoint5000(path,e){
 try{localStorage.setItem(path,JSON.stringify({...e.fields,ref:e.ref,local:e.local,partial:e.partial}))}catch{}
}
async function loadOrder5000(key,q){
 if(q.ids||q.order)return q.ids||q.order
 if(q.partial)return [q.id]
 const path=journalKey75(key)
 try{
  const data=q.local?saved75(key+':ids'):await new Promise((resolve,reject)=>{
   orderStore5000().then(db=>{
    const request=db.transaction('orders').objectStore('orders').get(path)
    request.onsuccess=()=>resolve(request.result);request.onerror=reject
   }).catch(reject)
  })
  if(data?.rev===q.ref)return data.ids
 }catch{}
 return [q.id]
}
async function resumeQueue5000(){
 const q=saved75('queue'),owner=profile,token=serial
 if(!q||privateM)return
 const ids=await loadOrder5000('queue',q)
 if(owner!==profile||token!==serial||privateM)return
 const items=tracksFor(ids),i=items[q.pos]?.id===q.id?q.pos:items.findIndex(t=>t.id===q.id)
 playQueue(items,Math.max(0,i),i<0?0:q.at)
}
function remember75(){
 if(!profile||privateM||!current||!queue.length||!Number.isFinite(audio.currentTime)||queue[pos]?.id!==current.id)return
 checkpoint5000('queue',{time:Date.now(),id:current.id,at:audio.currentTime,pos})
}
function changed5000(){orderRevision5000++;updateAhead();remember75()}
for(const el of decks)el.addEventListener('timeupdate',()=>{
 if(el===audio&&Date.now()-lastSave75>7000){lastSave75=Date.now();remember75()}
})
addEventListener('pagehide',remember75)
document.addEventListener('visibilitychange',()=>{
 document.body.classList.toggle('paused75',document.hidden)
 if(document.hidden)remember75()
})

let hold75
function release75(){clearTimeout(hold75)}
document.addEventListener('pointerdown',e=>{
 release75()
 const item=e.target.closest('.song[data-track]')
 if(e.pointerType!=='touch'||!item||!item.querySelector('[data-a=more]')||e.target.closest('.fav'))return
 const track=byId.get(item.dataset.track)
 if(!track)return
 hold75=setTimeout(()=>{
  if(!item.isConnected)return
  start60=null
  more(track,item.querySelector('[data-a=more]'))
  const stop=event=>{event.preventDefault();event.stopImmediatePropagation()}
  item.addEventListener('click',stop,{capture:true,once:true})
  setTimeout(()=>item.removeEventListener('click',stop,true),500)
 },520)
})
for(const evt of ['pointermove','pointerup','pointercancel','scroll'])document.addEventListener(evt,release75,{passive:true,capture:true})

function icon75(action){
 const paths={
  artist50:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  album30:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  station50:'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 8q-4 4 0 8M16 8q4 4 0 8M5 5q-7 7 0 14M19 5q7 7 0 14',
  addParty30:'M16 19v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M16 4q6 3 0 6M18 13q4 1 4 6',
  append:'M3 5h18M3 11h10M3 17h7M17 13v8M13 17h8',
  addList:'M6 3h12v18l-6-4-6 4zM9 10h6M12 7v6',
  download:'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4'
 }
 return paths[action]?'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="'+paths[action]+'"/></svg>':''
}

// Music 95 · profile, routes and creation
const paths95={
 playlist:'M4 5h13M4 10h9M4 15h6M18 12v9M13.5 16.5h9',
 smart:'M11 3l2.4 6.6L20 12l-6.6 2.4L11 21l-2.4-6.6L2 12l6.6-2.4zM20 2v5M17.5 4.5h5',
 record:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 12a6 6 0 0 1 6-6',
 mix:'M3 4h3c6 0 5 16 12 16h3m-4-4 4 4-4 3M3 20h3c6 0 5-16 12-16h3m-4-3 4 3-4 4',
 file:'M6 2h8l5 5v15H6zM14 2v6h5M9 13h7M9 17h5',
 wave:'M3 10v4M7 5v14M12 2v20M17 7v10M21 9v6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 room:'M3 20v-10l9-7 9 7v10h-6v-7H9v7z',
 moon:'M21 14A9 9 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z',
 device:'M2 4h14v12H2zM6 20h6M19 9h3v11h-3z',
 down:'M12 3v12M7 10l5 5 5-5M4 17v4h16v-4',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0'
}
function icon95(k){return '<i><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths95[k]+'"/></svg></i>'}
function option95([a,k,name,hint='',v='']){
 return '<button data-a="'+a+'" data-v="'+esc(v)+'">'+icon95(k)+'<span><b>'+esc(name)+'</b>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</span><em aria-hidden="true">›</em></button>'
}
const block95=(items,cls='')=>'<div class="choices95 '+cls+'">'+items.map(option95).join('')+'</div>'
function create95(){
 modal('<h2>Criar</h2><p>Escolha como começar sua próxima seleção.</p>'+block95([
 ['create','playlist','Playlist','Escolha as músicas e crie uma capa.'],
 ['smart50','smart','Playlist inteligente','Use regras para atualizar a seleção.']
 ],'pair95')+block95([
 ['karaoke200','record','Karaokê','Crie uma sala ou entre com um código.'],
 ['dj50','record','Sessão DJ','Combine faixas com transições.'],
 ['blend50','mix','Mix em dupla','Misture dois gostos musicais.'],
 ['import','file','Importar M3U','Traga uma lista de outro player.']
 ]),'create95')
}
let restoring95=false
const pages95=new Map()
function rememberPage95(a,v){
 if(!profile||restoring95||!profile.id)return
 const prev=history.state
 if(prev?.music===profile.id){
  const old={...prev,...anchor1200(),q:$('#filter')?.value||''}
  pages95.set(prev.a,old);history.replaceState(old,'')
  if(prev.a===a&&prev.v===v)return
  history.pushState({music:profile.id,a,v,back:true},'')
 }else history.replaceState({music:profile.id,a,v},'')
}
function restore95(r){
 if(!r||r.music!==profile?.id)return
 restoring95=true
 try{navigate(r.a,r.v)
 if(r.q&&$('#filter')){$('#filter').value=r.q;$('#filter').oninput()}
 restore1200(r)}finally{restoring95=false}
}
history.scrollRestoration='manual'
addEventListener('popstate',e=>{if(profile)restore95(e.state)})
function identity95(){
 if(onlineMode&&profile?.id&&typeof fetchPassport==='function')fetchPassport(profile).catch(()=>{})
 if(!profile.id){$('#who').textContent=profile.name;return}
 const p=saved75('identity')||{}
 $('#who').textContent=p.name||profile.name
 $('#who').dataset.initial=(p.name||profile.name||'♪').trim().slice(0,1).toUpperCase()
 document.body.classList.toggle('reach95',!!p.reach)
}
function avatar95(p){return '<div class="avatar95">'+(p.photo?.startsWith('data:image/jpeg;base64,')?'<img alt="" src="'+esc(p.photo)+'">':esc(p.symbol||(p.name||profile.name||'♪')[0]))+'</div>'}
function profile95(){
 const p=saved75('identity')||{},hours=Math.floor(historyM.reduce((n,h)=>n+(+h.seconds||0),0)/3600)
 const playlists=Object.keys(state).filter(k=>k.startsWith('list-'))
 const theme=themes600Names[document.body.dataset.theme]||({aurora:'Aurora',studio:'Studio',oled:'OLED',contrast:'Contraste',compact:'Compacto'})[document.body.dataset.theme]||'Clássico'
 return '<section class="profile95"><div class="bio95">'+avatar95(p)+'<div><small>PERFIL PESSOAL</small><h1>'+esc(p.name||profile.name)+'</h1><p>'+tracks.length+' faixas · '+playlists.length+' playlists · '+hours+' h ouvidas</p></div>'+(onlineMode&&typeof openPassport==='function'?'<button data-passport>Symples ID</button>':btn('edit95','Editar perfil'))+'</div>'+
 (byId.has(p.favorite)?row(btn('signature95','♫ '+byId.get(p.favorite).title,p.favorite)):'')+
 '<h2>Sua música</h2>'+block95([
 ['stories4000','clock','Retrospectivas','Ano e memórias'],['dna','wave','DNA musical','Gêneros e artistas'],
 ['studio75','record','Experiências','Vinyl e encontros'],['recent','clock','Histórico','Últimas reproduções']
 ],'tiles95')+
 '<div class="columns95"><section><h2>Preferências</h2>'+block95([
 ['theme50','moon','Aparência',theme],['controls','wave','Som e reprodução']
 ],'settings95')+'</section><section><h2>Biblioteca e aparelhos</h2>'+block95([
 ['device900','down','Downloads e armazenamento'],['connect50','device','Dispositivos','Symples Connect']
 ],'settings95')+'</section></div>'+(me.owner&&onlineMode?row('<button data-symples="admin">Convites</button>'):'')+
 '<details class="account502"><summary>Conta e sistema</summary>'+row(btn('switch','Trocar perfil')+btn('exit','Sair')+(!privateM?btn('keys2000','Atalhos do player'):'')+btn('health1200','Diagnóstico e desempenho')+(!privateM?btn('prefs4000','Preferências e backup'):'')+(!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone?btn('install','Instalar aplicativo'):'')+btn('refresh153','Verificar atualização'))+'<small>Symples Music Studio · 5000.0</small></details></section>'
}
function download95(url,name){
 const a=document.createElement('a');a.download=name;a.href=url;a.click()
}
async function photo95(file,size){
 if(!file?.size)return
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>8000000)throw Error('Use JPEG, PNG ou WebP de até 8 MB.')
 const img=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(img.width,img.height)
 c.width=c.height=size;c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,size,size)
 img.close();return c.toDataURL('image/jpeg',.87)
}
function edit95(){
 const common=typeof passportData==='function'&&passportData(profile)?.revision
 const p=common?localPassport(profile):saved75('identity')||{}
 main.innerHTML+='<h1>Editar perfil</h1><form class="form95">'+avatar95(p)+field('alias','Nome de exibição',p.name||profile.name)+'<label>Foto<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label><label>Avatar<select name="symbol">'+['','♪','✦','☀','◉'].map(s=>'<option value="'+s+'" '+(p.symbol===s?'selected':'')+'>'+(s||'Inicial')+'</option>').join('')+'</select></label><label><input type="checkbox" name="remove"> Remover foto</label>'+field('color','Cor de destaque',p.color||'#ff806f','color')+'<label>Música do perfil<select name="favorite"><option value="">Nenhuma</option>'+tracks.map(t=>'<option value="'+esc(t.id)+'" '+(t.id===p.favorite?'selected':'')+'>'+esc(t.title+' · '+t.artist)+'</option>').join('')+'</select></label><label><input type="checkbox" name="reach" '+(p.reach?'checked':'')+'> Controles maiores</label><p>Personalização salva neste aparelho.</p><button class="hot">Salvar</button></form>'
 const editor=main.querySelector('.form95'),fields=editor.elements
 fields.remove.closest('label').hidden=!!common||!p.photo
 if(common){
  for(const k of ['alias','photo','color'])fields[k].closest('label').hidden=true
  main.querySelector('h1').textContent='Preferências do Music'
 }
 const preview=editor.querySelector('.avatar95')
 let photoUrl
 editor.addEventListener('input',()=>{
  preview.style.border='2px solid '+fields.color.value
  const file=fields.photo.files[0]
  if(photoUrl)URL.revokeObjectURL(photoUrl)
  const src=file?photoUrl=URL.createObjectURL(file):!fields.remove.checked&&p.photo?.startsWith('data:image/jpeg;base64,')?p.photo:null
  if(src){
   const image=new Image();image.alt=''
   if(file)image.onload=image.onerror=()=>URL.revokeObjectURL(src)
   image.src=src;preview.replaceChildren(image)
  }else preview.textContent=fields.symbol.value||(fields.alias.value.trim()||profile.name||'♪')[0]
 })
 main.querySelector('form').onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.target)
  try{
   const photo=await photo95(f.get('photo'),320)
   localStorage.setItem(journalKey75('identity'),JSON.stringify({name:f.get('alias').trim().slice(0,50),symbol:f.get('symbol'),photo:photo||(f.has('remove')?'':p.photo),favorite:f.get('favorite'),color:f.get('color'),reach:f.has('reach')}))
   identity95();navigate('profile95')
  }catch(err){toast(err.message)}
 }
}
function playlist95(k){
 const l=state[k],art=l.art?.startsWith('data:image/jpeg;base64,')?'<img width="96" height="96" alt="" src="'+esc(l.art)+'">':''
 return tile('collection',l.name,k,l.ids.length+' faixas').replace('>'+esc(l.name), '>'+art+esc(l.name))
}
function builder95(v){
 const edit=v?.startsWith('edit:list-')
 if(edit)v=v.slice(5)
 const smart=v==='rules',copy=state[v],key='draft-'+(smart?'smart':'list')
 const draft=(!privateM&&!v?.startsWith('list-')&&!byId.has(v)&&saved75(key))||{}
 let ids=copy?.ids?.slice()||(byId.has(v)?[v]:draft.ids||[]),image
 const name=copy?copy.name+(edit?'':' · cópia'):draft.name
 main.innerHTML+='<h1>'+(smart?'Playlist inteligente':edit?'Estúdio de capas':'Criar playlist')+'</h1><form class="form95">'+field('name','Nome',name||'')+(smart?
 field('query','Gênero ou filtro',draft.query||'')+field('minutes','Duração máxima em minutos','','number')+field('bpm','Acima de quantos BPM?','','number')+'<label><input type="checkbox" name="likes"> Só favoritas</label><label><input type="checkbox" name="never"> Nunca ouvi</label>':
 '<section class="cover95"><canvas width="1024" height="1024"></canvas><div>'+field('tint','Cor',draft.tint||'#b44963','color')+'<label>Estilo<select name="style"><option>Automática</option><option>Gradiente</option><option>Vinil</option><option>Mosaico</option><option>Órbita</option><option>Ondas</option><option>Prisma</option><option>Eclipse</option><option>Estúdio</option></select></label><label>Fotografia<input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label></div></section>'+btn('png95','Exportar capa')+field('description','Descrição',copy?.description||draft.description||'')+field('find','Selecionar músicas','','search'))+
 '<output aria-live="polite"></output><div id="pick95"></div><button class="hot">'+(smart?'Salvar regra':'Salvar playlist')+'</button></form>'
 const f=main.querySelector('form'),x=f.elements,canvas=f.querySelector('canvas')
 f.classList.add('composer120')
 if(canvas){
 if(edit&&copy?.art?.startsWith('data:image/jpeg;base64,')){
  x.style.add(new Option('Manter capa atual','keep',true,true),0)
  x.style.value='keep'
 }
 canvas.parentElement.querySelector('div').insertAdjacentHTML('beforeend','<label>Tipografia<select name="font"><option>system-ui</option><option>Georgia</option><option>monospace</option></select></label><label>Posição do título<input type="range" name="heightText" min="135" max="925" value="925"></label>')
 }
 let version=0,query
 async function paint(){
  if(!canvas)return
  const n=++version,g=canvas.getContext('2d'),grad=g.createLinearGradient(0,0,900,1024)
  grad.addColorStop(0,x.tint.value);grad.addColorStop(1,'#141020');g.fillStyle=grad;g.fillRect(0,0,1024,1024)
  if(image)g.drawImage(image,0,0,1024,1024)
  const style=x.style.value
  if((style==='keep'||style==='Automática')&&!image){
   canvas.hidden=true
   let live=f.querySelector('.auto700')
   if(!live){live=document.createElement('div');live.className='auto700';canvas.after(live)}
   live.hidden=false;live.innerHTML=jacket700({name:x.name.value,items:tracksFor(ids),pic:style==='keep'?copy.art:''})
   return
  }
  canvas.hidden=false
  if(f.querySelector('.auto700'))f.querySelector('.auto700').hidden=true
  g.save()
  g.lineWidth=6;g.strokeStyle='#ffffff66';g.fillStyle='#16102599'
  if(style==='Órbita'||style==='Eclipse'){
   for(let r=90;r<610;r+=28){g.beginPath();g.ellipse(530,440,r,style==='Órbita'?r*.46:r,-.65,0,Math.PI*2);g.stroke()}
   if(style==='Eclipse'){g.beginPath();g.arc(630,390,370,0,7);g.fill()}
  }else if(style==='Ondas'){
   for(let i=0;i<24;i++){g.beginPath();for(let j=0;j<=1024;j+=4)g.lineTo(j,190+i*21+108*Math.sin(j/142+i/9));g.stroke()}
  }else if(style==='Prisma'){
   g.translate(530,410);for(let i=0;i<25;i++){g.rotate(.08);g.strokeRect(-320+i*7,-320+i*7,640-i*14,640-i*14)}
  }else if(style==='Estúdio'){
   for(let i=0;i<39;i++){const h=50+310*Math.abs(Math.sin(i*.73)*Math.cos(i*.16));g.fillRect(50+i*24,440-h,16,h*2)}
  }
  g.restore()
  if(x.style.value==='Vinil'){
   for(let i=470;i>100;i-=7){g.beginPath();g.arc(690,400,i,0,7);g.lineWidth=7;g.strokeStyle=i%2?'#201c28':'#101019';g.stroke()}
  }else if(x.style.value==='Mosaico'){
   await Promise.all(tracksFor(ids.slice(0,4)).map(async(t,i)=>{
    const img=new Image();img.crossOrigin='anonymous';img.src=picture50(t)||''
    try{await img.decode();if(n===version)g.drawImage(img,i%2*512,Math.floor(i/2)*512,512,512)}catch{}
   }))
  }
  if(n!==version)return
  g.fillStyle='#11092099';g.fillRect(0,+x.heightText.value-135,1024,236);g.fillStyle='white';g.font='bold 76px '+x.font.value;g.fillText(x.name.value||'Minha playlist',50,+x.heightText.value,930)
 }
 function update(){
  query=smart?[x.query.value,x.likes.checked?'favoritas':'',x.never.checked?'nunca ouvi':'',x.minutes.value?'menos de '+x.minutes.value+' minutos':'',x.bpm.value?'acima de '+x.bpm.value+' bpm':''].filter(Boolean).join(' ').trim():''
  const selected=smart?(query?find50(query):[]):tracksFor(ids),set=new Set(ids)
  const choices=smart?selected.slice(0,30):selected.concat(tracks.filter(t=>!set.has(t.id)&&clean50(t.title+' '+t.artist).includes(clean50(x.find.value))).slice(0,25))
  f.querySelector('output').textContent=selected.length+(selected.length===1?' faixa · ':' faixas · ')+fmt(selected.reduce((s,t)=>s+(+t.duration||0),0))
  $('#pick95').innerHTML=choices.map(t=>'<div class="'+(set.has(t.id)?'selected120':'')+'"><span>'+esc(t.title)+'<small>'+esc(t.artist)+'</small></span>'+(smart?'':(set.has(t.id)?btn('raise95','↑',t.id)+btn('pick95','Remover',t.id):btn('pick95','Adicionar',t.id)))+'</div>').join('')
  if(!smart){
   const pick=$('#pick95'),group=document.createElement('section')
   group.innerHTML='<h3>Na playlist</h3>'
   group.append(...pick.querySelectorAll('.selected120'))
   const more=document.createElement('section');more.innerHTML='<h3>Biblioteca</h3>';more.append(...pick.children)
   pick.replaceChildren(more,group)
   for(const [i,el] of [...pick.querySelectorAll('section>div')].entries()){
    const id=el.querySelector('button').dataset.v
    el.draggable=true;el.ondragstart=e=>e.dataTransfer.setData('application/x-playlist',id)
   }
   group.ondragover=e=>e.preventDefault()
   group.ondrop=e=>{
    e.preventDefault()
    const id=e.dataTransfer.getData('application/x-playlist')
    if(!byId.has(id))return
    const before=e.target.closest('.selected120')?.querySelector('button')?.dataset.v
    if(id===before)return
    ids=ids.filter(x=>x!==id);ids.splice(before?ids.indexOf(before):ids.length,0,id);f.oninput()
   }
  }
  paint()
 }
 f.oninput=()=>{update();if(!privateM&&!copy)localStorage.setItem(journalKey75(key),JSON.stringify({name:x.name.value,ids,query:x.query?.value,description:x.description?.value,tint:x.tint?.value}))}
 if(canvas)x.image.onchange=async()=>{try{const src=await photo95(x.image.files[0],1024);if(src){image=new Image();image.src=src;await image.decode();x.style.value='Gradiente';paint()}}catch(e){toast(e.message)}}
 f.onclick=e=>{
  const b=e.target.closest('[data-a]');if(!b)return
  e.preventDefault();e.stopPropagation()
  const id=b.dataset.v,i=ids.indexOf(id)
  if(b.dataset.a==='png95'&&canvas.hidden)return toast('Escolha um modelo fixo para exportar.')
  if(b.dataset.a==='png95')return download95(canvas.toDataURL(),'Symples.png')
  if(b.dataset.a==='pick95')i<0?ids.push(id):ids.splice(i,1)
  if(b.dataset.a==='raise95'&&i>0)ids.splice(i-1,0,ids.splice(i,1)[0])
  f.oninput()
 }
 f.onsubmit=async e=>{
  e.preventDefault();const name=x.name.value.trim().slice(0,80)
  if(!name||smart&&!query)return toast('Preencha o nome e as condições da seleção.')
  const submit=f.querySelector('.hot');submit.disabled=true
  try{
   if(smart)await persist('rules50',[...(state.rules50||[]),{name,query}])
   else{
    await paint()
    const thumb=document.createElement('canvas');thumb.width=thumb.height=320;thumb.getContext('2d').drawImage(canvas,0,0,320,320)
    await persist(edit?v:'list-'+crypto.randomUUID(),{...(edit?copy:{}),name,ids,description:x.description.value.slice(0,300),art:x.style.value==='keep'&&!image?copy.art:x.style.value==='Automática'&&!image?'':thumb.toDataURL('image/jpeg',.78)})
   }
   if(!privateM&&!copy)localStorage.removeItem(journalKey75(key))
   navigate('lists')
  }catch(err){toast(err.message)}finally{submit.disabled=false}
 }
 update()
}
function layout95(){
 const config=saved75('layout')||[]
 const home=main.querySelector('.home50')
 if(!home)return
 for(const cls of ['feature50','quick50','picks60']){
  const el=home.querySelector('.'+cls);if(el)el.hidden=config.includes(cls)
 }
}
function rail95(){
 const nav=$('nav')
 if(!nav||!nav.querySelector('[data-a=home]'))return
 const width=Math.min(300,Math.max(188,+localStorage.getItem('width95')||220))
 document.body.style.setProperty('--side95',width+'px')
 nav.querySelector('.rail95')?.insertAdjacentHTML('beforeend','<details><summary>Ajustar largura</summary><label>Largura<input type="range" min="188" max="300" value="'+width+'" aria-label="Largura do menu"></label></details>')
 const range=nav.querySelector('.rail95 input')
 if(range)range.oninput=()=>{localStorage.setItem('width95',range.value);document.body.style.setProperty('--side95',range.value+'px')}
 if(!nav.querySelector('.fold95')){
  nav.insertAdjacentHTML('afterbegin',btn('fold95','☰','','fold95'))
  nav.querySelector('.fold95').ariaLabel='Recolher ou expandir menu'
  for(const [k,s] of nav50)nav.querySelector('[data-a="'+k+'"]').ariaLabel=s
 }
 document.body.classList.toggle('compact95',localStorage.getItem('fold95')!=='0')
 sidebar600(nav)
 nav.querySelector('.fold95').setAttribute('aria-expanded',String(!document.body.classList.contains('compact95')))
 for(const b of nav.querySelectorAll('[data-a=collection]')){
  b.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-symples-track'))e.preventDefault()}
  b.ondrop=async e=>{
   e.preventDefault()
   const k=b.dataset.v,id=e.dataTransfer.getData('application/x-symples-track')
   if(!byId.has(id)||!state[k])return
   try{await persist(k,{...state[k],ids:unique([...state[k].ids,id])});toast('Salva em '+state[k].name)}catch(err){toast(err.message)}
  }
 }
}
function page95(a,v){
 const color=saved75('identity')?.color
 document.body.style.setProperty('--personal',/^#[a-f0-9]{6}$/i.test(color)?color:'#ff846c')
 for(const [key,label] of nav50){
  const tab=document.querySelector('header nav [data-a="'+key+'"]')
  if(tab){tab.ariaLabel=label;tab.title=label}
 }
 const nav=$('nav')
 nav.querySelector('.rail95')?.remove()
 const railButton=(action,label,d,info)=>'<button data-a="'+action+'" aria-current="'+(a===action)+'"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg><span>'+label+'</span><small>'+info+'</small></button>'
 const lists=Object.keys(state).filter(k=>k.startsWith('list-')&&state[k]?.name).map(k=>{
 const item=state[k],track=(item.ids||[]).map(id=>byId.get(id)).find(Boolean)
 return '<button class="mix251" aria-current="'+(a==='collection'&&k===v)+'" data-a="collection" data-v="'+esc(k)+'" title="'+esc(item.name)+'">'+(track?cover(track):'<i aria-hidden="true">♫</i>')+'<span>'+esc(item.name)+'</span></button>'
 }).join('')
 nav.insertAdjacentHTML('beforeend','<div class="rail95"><hr><strong>Sua coleção</strong>'+
 railButton('likes','Favoritas','M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z',likes.length)+
 railButton('offline','Downloads','M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5','')+
 railButton('studio75','Sua sala','M4 10a8 8 0 0 1 16 0v9h-4v-8h4M4 11h4v8H4Z',current?'Ativa':'')+
 '<hr><button class="lists251" data-a="lists" aria-current="'+(a==='lists')+'">Playlists</button>'+lists+'</div>')
 if(matchMedia('(min-width:1100px)').matches&&window.caches)caches.open('downloads15').then(c=>c.keys()).then(keys=>{
 const count=nav.querySelector('[data-a="offline"] small')
 if(count)count.textContent=keys.filter(k=>new URL(k.url).pathname.startsWith('/_blob/')).length
 }).catch(()=>{})
 rail95()
 if(a==='karaoke200'){render300(v);return true}
 if(!['profile95','edit95','build95','custom95','storage95','lab95'].includes(a))return false
 document.body.classList.remove('immersive60')
 main.innerHTML=btn('back95','‹  Voltar','','back95')
 if(a==='profile95'){
  main.innerHTML+=profile95()
  if(onlineMode&&typeof mountPassport==='function')mountPassport(main.querySelector('.bio95'),true)
 }
 if(a==='edit95')edit95()
 if(a==='build95')builder95(v)
 if(a==='custom95'){
  const keys=['feature50','quick50','picks60']
  main.innerHTML+='<h1>Personalizar início</h1><div class="form95">'+keys.map((k,i)=>'<label><input type="checkbox" value="'+k+'" '+((saved75('layout')||[]).includes(k)?'':'checked')+'> '+['Destaque','Acessos rápidos','Seu momento'][i]+'</label>').join('')+btn('home','Ver início','','hot')+'</div>'
  main.querySelector('.form95').onchange=()=>localStorage.setItem(journalKey75('layout'),JSON.stringify([...main.querySelectorAll('input:not(:checked)')].map(i=>i.value)))
 }
 if(a==='storage95'){
  main.innerHTML+='<h1>Downloads e armazenamento</h1>'
 }
 if(a==='lab95')lab95()
 return true
}
function act95(a,v,b,t){
 if(b?.closest('nav')&&pages95.has(a)&&['search','home','all'].includes(a)&&a!==view){
  const r=pages95.get(a)
  if(r.music===profile.id){rememberPage95(a,'');restore95(r);return true}
 }
 switch(a){
 case 'disc95':{
  const n=(Number(saved75('disc'))+1)%8
  localStorage.setItem(journalKey75('disc'),String(n));b.closest('dialog').dataset.disc=n;toast(['Preto','Rubi','Azul','Cristal','Âmbar','Oceano','Pérola','Cor do álbum'][n]);break
 }
 case 'new50':create95();break
 case 'capsule75':capsules95();break
 case 'decade95':{
 const songs=tracks.filter(t=>Math.floor(Number(t.year)/10)*10===+v)
 if(!songs.length)return toast('Sem músicas para esta década.')
 flowMode=false;playQueue(songs);era2={queue,year:Number(v)}
 opts.vinyl=true;store700('player4000',true);stage();break
 }
 case 'fold95':{
  $('nav').classList.remove('peek600');const compact=document.body.classList.toggle('compact95')
  localStorage.setItem('fold95',compact?'1':'0')
  b.setAttribute('aria-expanded',String(!compact))
  break
 }
 case 'edit95':case 'custom95':case 'storage95':case 'lab95':navigate(a);break
 case 'create':case 'smart50':case 'copy95':navigate('build95',a==='smart50'?'rules':v);break
 case 'signature95':if(t)playQueue([t]);break
 case 'back95':history.state?.back?history.back():navigate('home');break
 case 'words95':b.setAttribute('aria-pressed',String(b.closest('.stage').classList.toggle('words95')));break
 case 'backup95':case 'reset95':preferences4000();break
 default:return false
 }
 return true
}

function lab95(){
 const year=t=>Math.floor(Number(t.year)/10)*10
 const years=unique(tracks.map(year).filter(y=>y>=1900&&y<=new Date().getFullYear())).sort()
 const now=new Date(),anniversary=unique(historyM.filter(h=>{
  const d=new Date(h.at)
  return d.getDate()===now.getDate()&&d.getMonth()===now.getMonth()&&d.getFullYear()<now.getFullYear()
 }).map(h=>h.track))
 main.innerHTML+='<h1>Explorar a coleção</h1><h2>Preparar viagem</h2><form class="form95">'+field('limit','Tempo disponível em minutos','45','number')+field('genre6000','Gênero (opcional)','','text')+field('budget','Máximo em MB (opcional)','','number')+'<label><input type="checkbox" name="prefer" checked> Priorizar favoritas</label><label><input type="checkbox" name="downloaded"> Apenas baixadas</label>'+'<button class="hot">Montar seleção</button></form><div id="session95"></div><h2>Museu da música</h2>'+row(years.map(y=>btn('decade95',y+'–'+(y+9),y)).join('')||'Adicione o ano às faixas para explorar por década.')+
 '<h2>Memórias de hoje</h2>'+row(anniversary.length?btn('anniversary95','Ouvir lembranças'):'Ainda não há reproduções desta data em anos anteriores.')+
 '<h2>Conexões entre artistas</h2><p>Artistas que compartilham gêneros na biblioteca.</p><div id="artists95"></div>'
 const artists=unique(tracks.map(t=>t.artist).filter(Boolean))
 const chart=$('#artists95')
 function map(name){
  const genres=new Set(tracks.filter(t=>t.artist===name&&t.genre).map(t=>t.genre))
  const matches=unique(tracks.filter(t=>t.artist!==name&&t.artist&&genres.has(t.genre)).map(t=>t.artist))
  chart.innerHTML=btn('artist50',name,name,'hot')+row(matches.slice(0,10).map(s=>btn('rel95',s,s)).join('')||'Sem conexões cadastradas.')+row(btn('rel95','Outro artista',artists[(artists.indexOf(name)+1)%artists.length]))
 }
 if(artists.length)map(artists[0])
 chart.onclick=e=>{const b=e.target.closest('[data-a=rel95]');if(b)map(b.dataset.v)}
 let items=[]

 const results=$('#session95')
 main.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const target=Math.floor(+e.target.elements.limit.value*60)
  if(!Number.isFinite(target)||target<1||target>43200)return toast('Escolha até 720 minutos.')
  let left=target;items=[]
  const controls=e.target.elements,favorites=new Set(likes)
  let budget=controls.budget.value?Math.max(0,+controls.budget.value)*1048576:Infinity
  const genre=clean50(controls.genre6000.value.trim())
  const pool=mix120(tracks.filter(t=>!genre||clean50(t.genre||'').includes(genre)))
  if(controls.prefer.checked)pool.sort((a,b)=>+favorites.has(b.id)-+favorites.has(a.id))
  for(const t of pool){
   if(controls.downloaded.checked&&!offline700.has(t.id)&&!localUrls.has(t.id)&&!vault1200?.has(t.id))continue
   if(Number.isFinite(budget)&&(!+t.bytes||+t.bytes>budget))continue
   if(+t.duration>0&&Math.ceil(+t.duration)<=left){items.push(t);left-=Math.ceil(+t.duration);budget-=(+t.bytes||0)}
  }
  const bytes=items.reduce((n,t)=>n+(+t.bytes||0),0)
  results.innerHTML=items.length?'<p>'+items.length+' faixas · '+fmt(target-left)+' · cerca de '+Math.ceil(bytes/1048576)+' MB</p>'+row(btn('run95','Ouvir agora')+(onlineMode?btn('trip95','Baixar para viagem')+btn('library1200','Verificar downloads'):''))+'<details><summary>Ver seleção</summary>'+items.map(t=>'<p>'+esc(t.title)+'</p>').join('')+'</details>':'<p>Nenhuma faixa com duração conhecida cabe nesse intervalo.</p>'
 }
 results.onclick=e=>{
  const a=e.target.closest('button')?.dataset.a
  if(a==='run95')playQueue(items)
  if(a==='trip95'&&items.length)vault(items[0],items)
 }
 main.querySelector('[data-a=anniversary95]')?.addEventListener('click',()=>playQueue(tracksFor(anniversary)))
}
function capsules95(){
 if(privateM)return
 const old=saved75('capsule'),caps=saved75('capsules95')||(old?[old]:[])
 const store=()=>localStorage.setItem(journalKey75('capsules95'),JSON.stringify(caps))
 const d=modal('<h2>Cápsulas musicais</h2><p>Neste aparelho · '+queue.length+' faixas na fila</p>'+
 caps.map((c,i)=>'<section><strong>'+esc(c.title||'Minha cápsula')+'</strong><p>'+esc(new Date(c.at).toLocaleString())+' · '+c.ids.length+' faixas</p>'+row((Date.now()>=c.at?btn('listenCap95','Ouvir',i):'')+btn('dropCap95','Excluir',i))+'</section>').join('')+
 (queue.length?'<form>'+field('title','Mensagem')+field('date','Abrir em','','datetime-local')+'<button class="hot">Guardar fila</button></form>':'Adicione faixas à fila para criar outra cápsula.'))
 d.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  const i=Number(b.dataset.v)
  if(b.dataset.a==='listenCap95'&&Date.now()>=caps[i].at)playQueue(tracksFor(caps[i].ids))
  if(b.dataset.a==='dropCap95'&&confirm('Excluir cápsula?')){caps.splice(i,1);store();capsules95()}
 })
 d.onsubmit=e=>{
  e.preventDefault();const f=new FormData(e.target),at=Date.parse(f.get('date'))
  if(!(at>Date.now()))return toast('Escolha uma data futura.')
  caps.push({title:f.get('title').slice(0,80),at,ids:queue.map(t=>t.id)});store();capsules95()
 }
}

document.addEventListener('dragstart',e=>{
 const id=e.target.closest('main .song')?.dataset.track
 if(id)e.dataTransfer.setData('application/x-symples-track',id)
})
document.addEventListener('touchmove',e=>{
 if(!start60||e.touches.length!==1||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const {x,y,el}=start60,dx=e.touches[0].clientX-x,dy=e.touches[0].clientY-y
 if(el.matches('.song')&&Math.abs(dx)>Math.abs(dy)*2){
  el.style.translate=Math.max(-54,Math.min(54,dx))+'px 0'
  el.style.background=dx>0?'#179d7944':'#e9507844'
 }else if(el.matches('footer')&&dy<0){
  el.style.translate='0 '+Math.max(-130,dy*.6)+'px'
  el.style.setProperty('--expand',String(Math.min(1.7,1-dy/310)))
 }
},{passive:true})
for(const type of ['touchend','touchcancel'])document.addEventListener(type,()=>{
 const el=start60?.el
 if(el?.style.translate){el.style.translate='';el.style.background='';el.style.removeProperty('--expand')}
},{capture:true,passive:true})
function undo95(message,restore){
 const id=profile.id
 toast(message)
 const action=document.createElement('button')
 action.textContent='Desfazer'
 action.onclick=async()=>{
  if(profile?.id!==id)return
  action.disabled=true
  try{await restore();toast('Alteração desfeita.')}catch(e){toast(e.message)}
 }
 $('aside').append(action)
}

// Desktop compositions and listening insights
let sleepTracks120=0
const day120=at=>new Date(at).toLocaleDateString('sv-SE')
const label120=(s,n)=>'<div class="metric120"><b>'+esc(n)+'</b><small>'+esc(s)+'</small></div>'
function counts120(items,key){
 const counts=new Map()
 for(const t of items)if(t[key])counts.set(t[key],(counts.get(t[key])||0)+1)
 return [...counts].sort((a,b)=>b[1]-a[1])
}
function mix120(items){
 const pool=shuffle(items),out=[]
 while(pool.length){
  let j=pool.length-1
  for(let k=j;k>=Math.max(0,j-15);k--)if(pool[k].artist!==out.at(-1)?.artist&&pool[k].album!==out.at(-1)?.album){j=k;break}
  out.push(pool[j]);pool[j]=pool.at(-1);pool.pop()
 }
 return out
}
function shelf120(items,title){
 if(!items.length)return ''
 return '<section class="shelf120"><h2>'+esc(title)+'</h2><div>'+items.slice(0,8).map(t=>'<button data-a="album30" data-v="'+esc(albumKey50(t))+'">'+cover(t)+'<b>'+esc(t.album||t.title)+'</b><small>'+esc(t.artist)+'</small></button>').join('')+'</div></section>'
}
function history2000(){
 const played=new Set(historyM.map(h=>h.track)),days=new Set(historyM.map(h=>day120(h.at)))
 const explored=tracks.filter(t=>played.has(t.id)).length
 const streak=new Date()
 if(!days.has(day120(streak)))streak.setDate(streak.getDate()-1)
 let count=0
 while(days.has(day120(streak))){count++;streak.setDate(streak.getDate()-1)}
 const hours=Array(24).fill(0)
 for(const h of historyM)hours[new Date(h.at).getHours()]+=+h.seconds||0
 const peak=hours.indexOf(Math.max(...hours))
 return '<section class="dna2000"><h2>Seu ritmo</h2><p>'+explored+' de '+tracks.length+' faixas exploradas · '+count+(count===1?' dia seguido':' dias seguidos')+(historyM.length?' · Pico às '+peak+'h':'')+'</p><progress style="width:100%;accent-color:var(--personal)" max="'+Math.max(tracks.length,1)+'" value="'+explored+'"></progress><small>Com base no histórico carregado</small></section>'
}
function chart120(){
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return day120(d)})
 const values=days.map(d=>historyM.filter(h=>day120(h.at)===d).reduce((s,h)=>s+(+h.seconds||0),0))
 return '<section class="panel120"><h2>Últimos 7 dias</h2><p>'+Math.round(values.reduce((s,v)=>s+v,0)/60)+' min de música</p><div class="bars120">'+days.map((d,i)=>'<button title="'+d+' · '+fmt(values[i])+'" data-a="replay120" data-v="'+d+'" '+(!values[i]?'disabled':'')+'><i style="height:'+Math.max(2,Math.round(90*values[i]/Math.max(1,...values)))+'px"></i>'+d.slice(-2)+'</button>').join('')+'</div></section>'
}
function enhance120(a,v){
 const append=html=>main.insertAdjacentHTML('beforeend',html)
 const catalogue=()=>{
  const albums=new Map()
  for(const t of tracks){albums.set(albumKey50(t),t);if(albums.size>=8)break}
  return [...albums.values()]
 }
 if(a==='search'){
  const input=$('#filter')
  const genres=counts120(tracks,'genre').slice(0,10)
  append('<section id="explore120">'+row(btn('colors75','Explorar por cor')+btn('flip120','Descobrir uma faixa')+btn('lab95','Décadas e artistas'))+'<div class="genres120">'+genres.map(([g])=>'<button style="--tone:'+hue(g)+'" data-a="subset" data-v="'+esc(JSON.stringify(['genre',g]))+'">'+esc(g)+'</button>').join('')+'</div>'+shelf120(catalogue(),'Álbuns para explorar')+row(counts120(tracks,'artist').slice(0,8).map(([n])=>btn('artist50',n,n)).join(''))+'</section>')
  const run=input.oninput
  const artists=unique(tracks.map(t=>t.artist).filter(Boolean)).map(name=>[name,clean50(name)])
  let timer
  function render(){
   if(!input.isConnected)return
   run()
   const term=clean50(input.value.trim())
   $('#explore120').hidden=!!term
   const categories=main.querySelector('[data-a=group]')?.parentElement
   if(categories)categories.hidden=!!term
   if(!term)return
   const matches=[]
   for(const [name,key] of artists)if(key.includes(term)){
    matches.push(btn('artist50',name,name))
    if(matches.length===5)break
   }
   if(matches.length)$('#results').insertAdjacentHTML('afterbegin',row(matches.join('')))
  }
  input.oninput=e=>{
   clearTimeout(timer)
   if(e?.isComposing)return
   if(e&&input.value&&tracks.length>360)timer=setTimeout(render,85)
   else render()
  }
  input.addEventListener('change',()=>{
   const value=input.value.trim().slice(0,80)
   if(value)store700('search6000',unique([value,...(read700('search6000')||[])]).slice(0,4))
  })
 }
 if(a==='storage95'){
  const bytes=tracks.reduce((n,t)=>n+(+t.bytes||0),0)
  append('<section id="quota120" class="panel120"><h2>Espaço no navegador</h2><p id="size95">Estimativa indisponível</p></section><div class="metrics120">'+label120('Arquivos da biblioteca',tracks.length)+label120('Tamanho catalogado',(bytes/1073741824).toFixed(2)+' GB')+label120('Arquivos offline','…')+'</div>'+row(btn('offline','Ouvir offline')+btn('library1200','Gerenciar downloads'))+'<section class="device3000"></section>')
  void device900(main.querySelector('.device3000'))
  const q=$('#quota120')
  navigator.storage?.estimate?.().then(({usage,quota})=>{
   if(!quota)return
   q.querySelector('#size95').textContent=(usage/1048576).toFixed(1)+' MB usados neste aparelho'
   const free=Math.max(0,quota-usage)
   q.insertAdjacentHTML('beforeend','<progress max="'+quota+'" value="'+usage+'"></progress><p>'+(free/1073741824).toFixed(1)+' GB livres na cota deste site'+(bytes?' · cerca de '+Math.floor(free*tracks.length/bytes)+' faixas de tamanho médio':'')+'</p>')
  }).catch(()=>{})
  const count=q.nextElementSibling.lastElementChild.firstElementChild
  caches.open('downloads15').then(c=>c.keys()).then(keys=>count.textContent=keys.filter(k=>new URL(k.url).pathname.startsWith('/_blob/')).length).catch(()=>count.textContent='—')
 }
 if(a==='dna'){
  const days=unique(historyM.map(h=>day120(h.at))).slice(0,60)
  append(history2000()+(privateM?'':btn('atlas2','Mapa musical')+btn('memories2000','Memórias musicais'))+chart120()+'<h2>Dias com música</h2>'+row(days.map(d=>btn('replay120',d.split('-').reverse().join('/'),d)).join('')||'Ouça uma faixa para começar seu histórico.')+row(btn('poster120','Criar pôster')+btn('lab95','Memórias e décadas')))
 }
 if(a==='storage95'){
  const size=[...hot60.values()].reduce((n,b)=>n+(b.size||0),0)
  $('#quota120').insertAdjacentHTML('beforeend','<p>Cache temporário de áudio · '+(size/1048576).toFixed(1)+' MB</p>')
 }
 if(a==='custom95'){homeEditor120();shortcuts4000()}
 if(a==='home'){arrange120();home600();quick4000()}
 if(['radio','group','lists','likes','recent','all','collection'].includes(a)&&!main.querySelector('.song:nth-child(6)')){
  append('<div class="wide120">'+shelf120(catalogue(),a==='lists'?'Inspire-se em um álbum':'Explore também')+row(btn('flip120','Descobrir uma faixa')+btn('lab95','Montar uma sessão'))+'</div>')
 }
 if(a==='all')main.insertAdjacentHTML('afterbegin',row(btn('versions120','Versões e coleções')+btn('countries120','Países')+btn('flip120','Descobrir')))
}
const parts120={feature50:'Destaque',quick50:'Acessos rápidos',picks60:'Seu momento',pinned120:'Fixados'}
function order120(){return unique([...(saved75('order')||[]),...Object.keys(parts120)]).filter(k=>Object.hasOwn(parts120,k))}
function arrange120(){
 const home=main.querySelector('.home50')
 if(!home)return
 const pins=(saved75('pins')||[]).filter(k=>state[k])
 if(pins.length)home.insertAdjacentHTML('beforeend','<section class="pinned120"><h2>Fixados</h2>'+row(pins.map(k=>btn('collection',state[k].name,k)).join(''))+'</section>')
 const order=saved75('order')
 if(order||pins.length){
  const anchor=home.firstElementChild
  for(const k of order120().reverse()){const el=home.querySelector('.'+k);if(el)anchor.after(el)}
 }
 home.classList.toggle('dense120',!!saved75('dense'))
}
function homeEditor120(){
 const f=main.querySelector('form,.form95'),keys=order120()
 const lists=Object.keys(state).filter(k=>k.startsWith('list-'))
 const box=document.createElement('section');box.className='panel120'
 const pick=document.createElement('label')
 pick.textContent='Disco em destaque'
 const select=document.createElement('select')
 select.innerHTML='<option value="">Automático</option>'+[...new Map(tracks.map(t=>[albumKey50(t),t])).values()].map(t=>'<option value="'+esc(t.id)+'">'+esc((t.album||t.title)+' · '+t.artist)+'</option>').join('')
 select.value=saved75('featured')||''
 select.onchange=e=>{e.stopPropagation();save('featured',select.value)}
 pick.append(select);f.prepend(pick)
 f.after(box)
 function draw(){
  box.innerHTML='<h2>Ordem no início</h2>'+keys.map((k,i)=>'<div draggable="true" data-key="'+k+'" class="order120">'+esc(parts120[k])+btn('up120','↑',i)+btn('down120','↓',i)+'</div>').join('')+
   '<h2>Playlists fixadas</h2>'+row(lists.map(k=>btn('pin120',((saved75('pins')||[]).includes(k)?'✓ ':'')+state[k].name,k)).join('')||btn('create','Criar playlist'))+row(btn('density120',saved75('dense')?'Capas maiores':'Capas compactas')+btn('restore120','Restaurar padrão'))+btn('home','Ver início','','hot')
  for(const el of box.querySelectorAll('[data-key]')){
   el.ondragstart=e=>e.dataTransfer.setData('application/x-home',el.dataset.key)
   el.ondragover=e=>e.preventDefault()
   el.ondrop=e=>{e.preventDefault();move(keys.indexOf(e.dataTransfer.getData('application/x-home')),keys.indexOf(el.dataset.key))}
  }
 }
 function save(k,v){localStorage.setItem(journalKey75(k),JSON.stringify(v));draw()}
 function move(i,j){if(i>=0&&j>=0&&j<keys.length){keys.splice(j,0,keys.splice(i,1)[0]);save('order',keys)}}
 box.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  const {a,v}=b.dataset
  if(a==='up120'||a==='down120')move(+v,+v+(a==='up120'?-1:1))
  if(a==='density120')save('dense',!saved75('dense'))
  if(a==='pin120'){const pins=saved75('pins')||[];save('pins',pins.includes(v)?pins.filter(k=>k!==v):[...pins,v])}
  if(a==='restore120'){for(const k of ['layout','order','pins','dense','featured'])localStorage.removeItem(journalKey75(k));navigate('custom95')}
 }
 draw()
}
let display120,displayTimer120
function closeDisplay120(){clearInterval(displayTimer120);display120?.close();display120=null}
async function openDisplay120(pip){
 closeDisplay120()
 const w=pip&&window.documentPictureInPicture?await documentPictureInPicture.requestWindow({width:400,height:320}):window.open('','_blank',pip?'popup,width=400,height=320':'popup,width=960,height=680')
 if(!w)return toast('Autorize janelas para abrir o Music Display.')
 display120=w
 const d=w.document
 d.title='Symples Music · Display'
 d.head.insertAdjacentHTML('beforeend','<style>body{background:radial-gradient(ellipse at top,var(--c,#483045),#0f0e13 85%);color:white;margin:0;font:16px system-ui;text-align:center;min-height:100dvh;display:grid;place-content:center;overflow-wrap:anywhere}section{max-width:90vw}img{width:min(47vh,65vw);border-radius:5%;box-shadow:0 16px 42px #0006}h1{font-size:clamp(17px,4vh,54px);margin:1vh}p{margin:1vh;color:#ddd}button{background:#ffffff15;border:none;color:white;padding:10px 14px;border-radius:40px;margin:3px;cursor:pointer}time{display:block;margin-bottom:2vh;font-size:3vh;letter-spacing:.14em}body.v img{border-radius:50%;animation:r 8s linear infinite;outline:6px solid #111}body.paused img{animation-play-state:paused}pre{font:inherit;white-space:pre-wrap;max-height:25vh;overflow:auto}body:not(.words) pre{display:none}@keyframes r{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){body.v img{animation:none}}@media(max-height:340px){time,img,pre{display:none}}</style>')
 d.body.innerHTML='<section><time></time><img alt=""><h1></h1><p></p><pre></pre><div><button>Anterior</button><button>Pausar</button><button>Próxima</button><button>Visual</button></div></section>'
 const buttons=d.querySelectorAll('button');let mode=0
 setupWindow600(d,pip)
 buttons[0].onclick=()=>act('prev','',buttons[0])
 buttons[1].onclick=()=>toggle()
 buttons[2].onclick=()=>next()
 buttons[3].onclick=()=>{mode=(mode+1)%(lyricsEnabled?3:2);d.body.className=['','v','words'][mode]}
 let last
 function update(){
  if(w.closed||!current){closeDisplay120();return}
  if(last!==current){
   last=current;d.querySelector('img').src=$('#now img')?.src||new URL('/icon.svg',location.href).href
   d.querySelector('h1').textContent=current.title
   d.querySelector('p').textContent=current.artist||''
   d.body.style.setProperty('--c',document.body.style.getPropertyValue('--tint'))
  }
  d.querySelector('time').textContent=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
  d.body.classList.toggle('paused',audio.paused);updateWindow600(d)
  buttons[1].textContent=audio.paused?'Ouvir':'Pausar'
  if(mode===2)d.querySelector('pre').textContent=lyricAt600(audio.currentTime)||'Letra indisponível'
 }
 displayTimer120=setInterval(update,1000);update();close()
}
addEventListener('pagehide',closeDisplay120)
function poster120(){
 const c=document.createElement('canvas');c.width=1080;c.height=1350
 const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,1080,1350)
 grad.addColorStop(0,'#702d46');grad.addColorStop(1,'#171223');g.fillStyle=grad;g.fillRect(0,0,1080,1350)
 for(let r=30;r<820;r+=12){g.strokeStyle='#ffffff0c';g.beginPath();g.arc(870,30,r,0,7);g.stroke()}
 g.fillStyle='#ffa189';g.font='bold 40px system-ui';g.fillText('SYMPLES  /  MUSIC',80,145)
 g.fillStyle='#fff';g.font='bold 94px system-ui';g.fillText(saved75('identity')?.name||profile.name,80,310,920)
 const artists=counts120(historyM.length?tracksFor(historyM.map(h=>h.track)):tracks,'artist').slice(0,6)
 g.font='44px system-ui';g.fillText(historyM.length?'Mais ouvidos':'Minha coleção',80,415)
 artists.forEach(([name],i)=>{g.fillStyle='#ffab93';g.font='40px system-ui';g.fillText('0'+(i+1),80,565+i*114);g.fillStyle='#fff';g.font='bold 58px system-ui';g.fillText(name,190,565+i*114,790)})
 g.font='36px system-ui';g.fillText(new Date().toLocaleDateString('pt-BR'),80,1270)
 download95(c.toDataURL(),'Meu-som.png')
}
function act120(a,v,b){
 switch(a){
 case 'switch':case 'exit':closeDisplay120();sleepTracks120=0;return false
 case 'pocket500':panel500(modal('<h2>Reprodução em segundo plano</h2>'));break
 case 'tools120':return modes3000()
 case 'display120':case 'pip120':openDisplay120(a==='pip120').catch(()=>toast('Não foi possível abrir a janela.'));break
 case 'focus120':sleepTracks120=0;sleep60(25);if(!current&&tracks.length)playQueue(mix120(tracks));if(current)stage();toast('Pausa programada em 25 minutos.');break
 case 'end120':{
  sleep60(0);let n=Number(v)
  if(v==='album'){n=1;while(queue[pos+n]&&current&&albumKey50(queue[pos+n])===albumKey50(current))n++}
  sleepTracks120=n;close();toast(n?'Pausa em '+n+' faixa(s).':'Temporizador cancelado.');break
 }
 case 'car120':if(current){stage();const car=$('.stage[open]');car.classList.add('car120');car500(car)}break
 case 'clean120':clearCache60();navigate('storage95');toast('Cache de reprodução liberado. Downloads preservados.');break
 case 'poster120':poster120();break
 case 'replay120':{const items=tracksFor(historyM.filter(h=>day120(h.at)===v).map(h=>h.track).reverse());if(items.length)playQueue(items);else toast('Faixas indisponíveis.');break}
 case 'flip120':{
  if(!tracks.length){toast('Adicione faixas para começar.');break}
  const pool=mix120(tracks),d=modal('<h2>Descobrir</h2><section class="flip120"></section>')
  const area=d.querySelector('.flip120')
  let x
  function flip(){
   const t=pool.pop()
   if(!t){d.close();return}
   area.innerHTML=cover(t)+'<h3>'+esc(t.title)+'</h3><p>'+esc(t.artist)+'</p>'+row(btn('pass120','Pular')+btn('choose120','Ouvir','','hot'))
   area.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a==='pass120')flip();if(a==='choose120')playQueue([t])}
   area.ontouchstart=e=>x=e.touches[0].clientX
   area.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(dx>70)playQueue([t]);if(dx< -70)flip()}
  }
  flip();break
 }
 case 'versions120':case 'countries120':{
  const groups=new Map(),countries=a==='countries120'
  for(const t of tracks){
   const key=countries?t.country:clean50(t.title).replace(/\s*(live|ao vivo|remaster.*|acustico|radio edit).*$/,'').trim()
   if(!key)continue
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(t)
  }
  const groupsHTML=[...groups].filter(([,items])=>countries||items.length>1).map(([key,items])=>'<details><summary>'+esc(key)+' · '+items.length+'</summary>'+items.map(t=>btn('signature95',t.title+' · '+t.artist,t.id)).join('')+'</details>').join('')
  modal('<h2>'+(countries?'Países das faixas':'Possíveis versões')+'</h2>'+(groupsHTML||'<p>'+(countries?'O catálogo ainda não informa países.':'Nenhum título repetido encontrado.')+'</p>'));break
 }
 default:return false
 }
 return true
}
matchMedia('(min-width:1000px)').addEventListener('change',()=>{
 if(profile&&view==='profile95'&&main.querySelector('.profile95')&&!$('dialog[open]'))navigate('profile95')
})

const lyricJobs151=new WeakMap()
function lyrics151(t){
 if(!lyricsEnabled)return Promise.resolve({words:''})
 if(t.lyrics?.trim())return Promise.resolve({kind:'manual',words:t.lyrics})
 if(t.sideLyrics?.trim())return Promise.resolve({kind:'drive',words:t.sideLyrics})
 const fallback=t.embedded?.trim()?{kind:'embedded',words:t.embedded}:null
 if(fallback&&/\[\d+:\d+/.test(t.embedded))return Promise.resolve(fallback)
 if(!onlineMode||privateM)return Promise.resolve(fallback||{kind:'offline'})
 const prev=lyricJobs151.get(t)
 if(prev?.until>Date.now())return prev.job
 const job=(async()=>{
  for(let i=0;i<5;i++){
   const data=await call('lyrics151',{id:t.id,duration:t.duration||((t===current)&&audio.duration)||0})
   if(!data.busy)return data.words?data:fallback||data
   await new Promise(resolve=>setTimeout(resolve,1600))
  }
  return {kind:'pending'}
 })().catch(()=>fallback||{kind:'pending'})
 lyricJobs151.set(t,{job,until:Date.now()+60000})
 return job
}
function parse151(text){
 const rows=[]
 const delta=Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000
 for(const line of text.split(/\r?\n/)){
  const tags=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]
  const words=line.slice((tags.at(-1)?.index||0)+(tags.at(-1)?.[0]?.length||0)).trim()
  if(words)for(const [,m,s] of tags)rows.push(Object.assign(['',0,Number(m)*60+Number(s)-delta,words],{delta}))
 }
 return rows.sort((a,b)=>a[2]-b[2])
}
function shift151(t){return Number(saved75('shift:'+t.id)??opts.offset??0)}
function scale6500(t){return Number(saved75('speedLyrics:'+t.id))||1}
function delay6500(){return Number(saved75('outputDelay'))||0}
function time6500(t,seconds){return (seconds-delay6500())*scale6500(t)+shift151(t)}
function index6500(rows,time){
 let lo=0,hi=rows.length
 while(lo<hi){const mid=(lo+hi)>>>1;if(rows[mid][2]<=time)lo=mid+1;else hi=mid}
 return lo-1
}
function plain6500(s){return s.replace(/<\d+:\d+(?:\.\d+)?>/g,'').trim()}
function words6500(button,row){
 const text=row[3],pat=/<(\d+):(\d+(?:\.\d+)?)>/g
 if(/^(?:v2|f|b|voz 2|2)\s*:/i.test(text))button.classList.add('answer6500')
 let start=0,at=row[2]
 const parts=[]
 function add(end){
  if(end===start)return
  const node=document.createElement('span')
  node.dataset.at=String(at)
  node.textContent=text.slice(start,end)
  button.append(node)
  parts.push({node,at})
 }
 for(const match of text.matchAll(pat)){
  add(match.index)
  at=Number(match[1])*60+Number(match[2])-row.delta
  start=match.index+match[0].length
 }
 add(text.length)
 return parts.length>1?parts:[]
}
function mount151(d,t,line){
 const deck=audio
 const full=document.createElement('section')
 full.className='libretto151'
 full.innerHTML='<div class="rail6500"><details class="sync600"><summary>Ajustar sincronização</summary><div class="timing151"><button aria-label="Atrasar letra">−</button><output></output><button aria-label="Adiantar letra">+</button></div></details><div class="modes6500"></div></div><div class="verses151" tabindex="0" aria-label="Letra"></div><div class="foot6500"><small></small><span class="dots6500" aria-hidden="true">•••</span></div>'
 line.after(full)
 const img=d.querySelector('.deck60 img')
 if(img)img.decode().then(()=>{
  const c=document.createElement('canvas');c.width=c.height=1
  const g=c.getContext('2d');g.drawImage(img,0,0,1,1)
  const [r,b,v]=g.getImageData(0,0,1,1).data
  d.style.setProperty('--cover151','rgb('+r+' '+b+' '+v+' / .47)')
 }).catch(()=>{})
 const el=q=>full.querySelector(q),area=el('.verses151'),sync=el('details'),timing=el('.timing151'),stamp=el('output'),modes=el('.modes6500'),dots=el('.dots6500')
 const button=(target,title,fn)=>{
  const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;target.append(b);return b
 }
 const menu=document.createElement('details')
 menu.className='options6500'
 menu.innerHTML='<summary>Opções da letra</summary><div></div>'
 const strip=el('.rail6500')
 menu.lastChild.append(modes,sync)
 menu.addEventListener('toggle',()=>{if(!menu.open)sync.open=false})
 strip.append(el('.foot6500'),menu)
 menu.addEventListener('click',e=>{
  if(e.target.closest('.modes6500 button'))menu.open=false
 })
 d.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false})
 d.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.open){e.preventDefault();e.stopPropagation();menu.open=false}
 },true)
 let rows=[],parts=[],ix=-2,hold=0,shift=shift151(t),rate=scale6500(t),delay=delay6500()
 let anchor,calibrating=false,loop=-1,timer,resumeTimer,stopped=false,force=false,word=-1
 const valid=()=>!stopped&&d.open&&t===current&&deck===audio
 const mediaTime=at=>(at-shift)/rate+delay
 const now=()=> (deck.currentTime-delay)*rate+shift
 const store=(key,value)=>{if(!privateM)try{localStorage.setItem(journalKey75(key),JSON.stringify(value))}catch{}}
 const present=()=>{
  stamp.textContent=(shift>0?'+':'')+shift.toFixed(2)+' s'+(rate===1?'':' · '+(100*rate).toFixed(2)+'%')
  ix=-2;wake()
 }
 function save(){
  store('shift:'+t.id,shift);store('speedLyrics:'+t.id,rate);present()
 }
 function adjust(n){shift=Math.max(-15,Math.min(15,Math.round((shift+n)*100)/100));save()}
 const [minus,plus]=timing.querySelectorAll('button')
 minus.onclick=()=>adjust(-.01);plus.onclick=()=>adjust(.01)
 button(timing,'−0,1 s',()=>adjust(-.1))
 button(timing,'+0,1 s',()=>adjust(.1))
 button(timing,'Zerar',()=>{shift=0;rate=1;save()})
 const output=document.createElement('label')
 output.innerHTML='Atraso da saída / Bluetooth (ms) <input type="number" min="0" max="1500" step="10">'
 timing.append(output)
 const field=output.querySelector('input')
 field.value=Math.round(delay*1000)
 field.onchange=()=>{delay=Math.min(1500,Math.max(0,Number(field.value)||0))/1000;field.value=String(Math.round(delay*1000));store('outputDelay',delay);present()}
 const follow=button(strip,'Seguir',()=>{hold=0;ix=-2;wake()})
 follow.hidden=true
 const hint=document.createElement('small')
 hint.setAttribute('role','status');el('.rail6500').after(hint)
 function calibrate(on){
  calibrating=on;anchor=null;hold=0;loop=-1;repeat.textContent='Repetir'
  modes.append(repeat)
  if(on)strip.append(tune);else modes.prepend(tune)
  tune.textContent=on?'Cancelar':'Sincronizar comigo'
  hint.textContent=on?'Toque no verso ao ouvi-lo. Depois, repita em outro verso pelo menos 10 s adiante.':''
  ix=-2;wake()
 }
 const tune=button(modes,'Sincronizar comigo',()=>calibrate(!calibrating))
 const repeat=button(modes,'Repetir',()=>{
  if(calibrating)return
  if(loop>=0){loop=-1;modes.append(repeat);repeat.textContent='Repetir';wake();return}
  if(ix<0)return toast('Aguarde o primeiro verso.')
  loop=ix
  while(loop>0&&ix-loop<3&&rows[loop][2]-rows[loop-1][2]<7)loop--
  strip.append(repeat);repeat.textContent='Parar repetição'
  seekMedia(Math.max(0,mediaTime(rows[loop][2])));wake()
 })
 function click(i){
  if(calibrating){
   if(deck.paused)return toast('Reproduza a faixa para marcar o verso.')
   const x=deck.currentTime-delay,y=rows[i][2]
   if(!anchor){anchor={x,y};hint.textContent='Primeiro ponto marcado. Toque em um verso mais adiante quando ele começar.';return}
   if(x-anchor.x<10||y<=anchor.y)return toast('Escolha um verso mais adiante.')
   const k=(y-anchor.y)/(x-anchor.x),s=anchor.y-k*anchor.x
   if(Math.abs(k-1)>.06||Math.abs(s)>15)return toast('Precisamos de dois pontos mais próximos da gravação. Cancele e tente novamente.')
   rate=k;shift=s;calibrate(false);save();toast(privateM?'Ajuste temporário aplicado.':'Sincronização salva neste aparelho.');return
  }
  if(loop>=0){loop=-1;modes.append(repeat);repeat.textContent='Repetir'}
  hold=0;ix=-2;seekMedia(Math.max(0,mediaTime(rows[i][2])));wake()
 }
 const mode=(name,cls)=>{
  const b=button(modes,name,()=>{
   d.classList.toggle(cls)
   b.setAttribute('aria-pressed',String(d.classList.contains(cls)))
   ix=-2;wake()
  })
  b.setAttribute('aria-pressed',String(d.classList.contains(cls)))
 }
 mode('Imersão','wide6500');mode('TV','tv6500');mode('Noite','night6500')
 const share=button(modes,'Cartão',async()=>{
  if(!rows[ix]||!confirm('Use apenas um trecho que você tem autorização para compartilhar. Criar cartão?'))return
  const c=document.createElement('canvas');c.width=1080;c.height=1080
  const g=c.getContext('2d'),bg=g.createLinearGradient(0,0,1080,1080)
  bg.addColorStop(0,'#442439');bg.addColorStop(1,'#100f1c');g.fillStyle=bg;g.fillRect(0,0,1080,1080)
  if(img?.naturalWidth)try{g.drawImage(img,76,76,210,210)}catch{}
  g.fillStyle='white';g.font='bold 42px system-ui';g.fillText(t.title,318,176,675);g.font='36px system-ui';g.fillText(t.artist||'',318,231,675)
  g.font='bold 66px system-ui'
  const words=plain6500(rows[ix][3]).slice(0,150).split(/\s+/)
  let text='',y=437
  for(const w of words){if(text&&g.measureText(text+' '+w).width>920){g.fillText(text,76,y,920);text='';y+=84}text+=(text?' ':'')+w}
  if(y<960)g.fillText(text,76,y,920)
  g.font='bold 30px system-ui';g.fillText('SYMPLES MUSIC',76,1006)
  try{const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='Symples-Music.png';a.click()}catch{toast('Não foi possível exportar a capa.')}
 })
 if(me?.owner&&onlineMode&&!privateM)button(timing,'Aplicar à biblioteca',async()=>{
  if(!valid()||!confirm('Salvar os tempos ajustados como letra da biblioteca para todos os perfis? A compensação Bluetooth fica neste aparelho.'))return
  const tag=n=>{const ms=Math.max(0,Math.round((n-shift)/rate*1000));return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
  const words=rows.map(r=>'['+tag(r[2])+']'+r[3].replace(/<(\d+):([\d.]+)>/g,(_,m,s)=>'<'+tag(+m*60+Number(s)-r.delta)+'>')).join('\n')
  try{
   await call('import151',{id:t.id,words})
   t.lyrics=words;lyricJobs151.delete(t);timelines600.delete(t)
   if(valid()){shift=0;rate=1;save();stage(true);toast('Sincronização aplicada à biblioteca.')}
  }catch{toast('Não foi possível aplicar o ajuste.')}
 })
 function pauseScroll(){
  if(!rows.length)return
  hold=Date.now()+4500;follow.hidden=false;clearTimeout(resumeTimer)
  resumeTimer=setTimeout(()=>{if(valid()&&!calibrating){hold=0;ix=-2;wake()}},4510)
 }
 for(const ev of ['wheel','touchmove','keydown'])area.addEventListener(ev,pauseScroll,{passive:true})
 function compact(message){
  d.classList.add('missing6500')
  d.classList.toggle('finding6500',message==='Buscando letra…')
  area.tabIndex=-1;area.textContent=message
 }
 compact('Buscando letra…')
 lyrics151(t).then(({words='',kind,options=[]})=>{
  if(!valid())return
  rows=parse151(words)
  if(!words.trim()){
   compact(({instrumental:'Faixa instrumental.',review:'Aguardando confirmação da versão.',offline:'Letra indisponível offline.',pending:'Letra indisponível no momento.'}[kind]||'Letra indisponível para esta música.'))
   for(const x of ['wide6500','tv6500','night6500'])d.classList.remove(x)
   if(kind==='review'&&me.owner&&!privateM&&options.length){
    const review=document.createElement('details')
    review.innerHTML='<summary>Revisar versões da letra</summary>'
    d.querySelector('.extras60').append(review)
    for(const o of options)button(review,[o.title,o.album,fmt(o.seconds),o.sync?'Sincronizada':'Texto'].filter(Boolean).join(' · '),async()=>{
     if(!confirm('Usar esta versão para toda a biblioteca?'))return
     try{
      const result=await call('lyrics151',{id:t.id,choice:o.id,duration:t.duration})
      if(!result.words)throw Error()
      lyricJobs151.delete(t);timelines600.delete(t);if(valid())stage(true)
     }catch{toast('Versão indisponível.')}
    })
   }
   return
  }
  d.classList.remove('missing6500','finding6500')
  area.tabIndex=0
  el('.foot6500 small').textContent=({manual:'Biblioteca',drive:'Drive',embedded:'Arquivo'}[kind]||'LRCLIB')+' · '+(rows.length?'Sincronizada':'Texto')
  if(!rows.length){
   follow.hidden=true
   sync.hidden=tune.hidden=repeat.hidden=share.hidden=true
   area.textContent=line.textContent=words;return
  }
  timelines600.set(t,rows)
  area.replaceChildren(...rows.map((r,i)=>{
   const b=document.createElement('button');parts.push(words6500(b,r));b.onclick=()=>click(i);return b
  }))
  present()
 })
 function draw(){
  if(!valid()||document.hidden||!rows.length)return
  const at=now(),next=index6500(rows,at)
  let limit=rows[next+1]?.[2]??Infinity
  if(loop>=0&&!deck.paused&&!deck.seeking){
   const end=rows[loop+4]?.[2]??nowEnd()
   if(at>=end-.025&&end-rows[loop][2]>.15){seekMedia(Math.max(0,mediaTime(rows[loop][2])));return}
   limit=Math.min(limit,end-.02)
  }
  function nowEnd(){return (deck.duration-delay)*rate+shift}
  if(!hold)follow.hidden=true
  if(next!==ix||force){
   const old=area.querySelector('[aria-current]')
   old?.removeAttribute('aria-current')
   old?.querySelector('.sing6500')?.classList.remove('sing6500')
   ix=next;word=-1
   const b=area.children[ix]
   if(b){
    b.setAttribute('aria-current','true')
    if(!hold&&!calibrating&&!d.classList.contains('nextOpen152')){
     const top=b.offsetTop+(b.clientHeight-area.clientHeight)/2
     area.scrollTo({top,behavior:force||economical2500()||Math.abs(top-area.scrollTop)>area.clientHeight?'instant':'smooth'})
    }
   }else if(!hold)area.scrollTop=0
   force=false
  }
  const upcoming=rows[ix+1]?.[2]
  const gap=upcoming-(rows[ix]?.[2]??0)
  if(gap>=5&&upcoming-at>3)limit=Math.min(limit,upcoming-3)
  const cue=gap>=5&&upcoming-at<=3
  if(dots.classList.contains('ready')!==cue)dots.classList.toggle('ready',cue)
  const list=parts[ix]
  if(list?.length){
   let i=0
   while(i+1<list.length&&list[i+1].at<=at)i++
   if(list[i].at>at)i=-1
   if(word!==i){list[word]?.node.classList.remove('sing6500');word=i;list[i]?.node.classList.add('sing6500')}
   limit=Math.min(limit,list[i+1]?.at??Infinity)
  }
  return limit
 }
 function wake(){
  clearTimeout(timer)
  const next=draw()
  if(!Number.isFinite(next)||deck.paused||deck.seeking||deck.ended||deck.readyState<2||deck.playbackRate<=0)return
  timer=setTimeout(wake,Math.max(5,(mediaTime(next)-deck.currentTime)*1000/deck.playbackRate))
 }
 function align(){force=true;wake()}
 const events=['playing','pause','ended','seeked','seeking','ratechange','loadedmetadata','canplay']
 for(const e of events)deck.addEventListener(e,align)
 document.addEventListener('visibilitychange',align)
 d.addEventListener('align6500',align)
 window.addEventListener('pageshow',align);window.addEventListener('resize',align)
 d.addEventListener('close',()=>{
  stopped=true;clearTimeout(timer);clearTimeout(resumeTimer)
  for(const e of events)deck.removeEventListener(e,align)
  document.removeEventListener('visibilitychange',align)
  window.removeEventListener('pageshow',align);window.removeEventListener('resize',align)
 },{once:true})
 return draw
}

function hero152(featured){
 const up=queue.slice(pos+1,pos+4),items=up.length?up:tracks.filter(t=>t.id!==featured?.id).slice(0,3)
 if(!items.length)return ''
 const action=up.length?'queue':'all'
 return '<section class="next152"><div><small>'+(up.length?'A seguir':'Na sua biblioteca')+'</small>'+btn(action,up.length?'Ver fila':'Ver tudo')+'</div>'+
 items.map((t,i)=>'<button data-a="'+(up.length?'jump':'single152')+'" data-v="'+esc(up.length?pos+i+1:t.id)+'"><i aria-hidden="true">'+String(i+1).padStart(2,'0')+'</i><span>'+esc(t.title)+'</span><time>'+esc(+t.duration?fmt(+t.duration):'—')+'</time></button>').join('')+'</section>'
}
function studio152(d){
 d.classList.add('studio152')
 const title=d.querySelector('h2')
 title.parentElement.insertAdjacentHTML('afterend','<small>Estúdio · Equalizador e transições</small>')
 const presetsRow=d.querySelector('[data-a=preset]').parentElement
 presetsRow.insertAdjacentHTML('beforebegin','<h3>Equalizador</h3>')
 const refresh=()=>{
  for(const b of presetsRow.querySelectorAll('[data-a=preset]'))b.setAttribute('aria-pressed',String(presets[b.dataset.v].every((v,i)=>v===Number(opts['eq'+i]||0))))
  for(const input of d.querySelectorAll('input[type=range]')){
   const out=input.parentElement.querySelector('output')||input.parentElement.appendChild(document.createElement('output'))
   const v=+input.value
   out.textContent=input.name==='balance'?v===0?'Centro':Math.round(Math.abs(v)*100)+'% '+(v<0?'E':'D'):input.name==='volume'?Math.round(v*100)+'%':input.name==='fade'?v+' s':v+' dB'
  }
 }
 d.addEventListener('input',()=>requestAnimationFrame(refresh))
 d.addEventListener('click',()=>requestAnimationFrame(refresh))
 refresh()
}
function layout152(d,t){
 if(d.classList.contains('vinyl'))return
 d.classList.add('room152','words95')
 const get=s=>d.querySelector(s),left=document.createElement('div'),right=document.createElement('div')
 left.className='left152';right.className='right152'
 const tabs=document.createElement('div');tabs.className='tabs152'
 const lyrics=get('[data-a=words95]')
 lyrics.removeAttribute('data-a')
 const upcoming=document.createElement('button')
 upcoming.textContent='A seguir'
 const artwork=document.createElement('button')
 artwork.textContent='Capa'
 const vinyl=get('.mode60')
 vinyl.textContent='Vinil'
 const gallery=document.createElement('button')
 gallery.textContent='Ambiente';gallery.onclick=()=>openDisplay120(false).catch(()=>toast('Autorize a janela de exibição.'))
 if(lyricsEnabled)tabs.append(lyrics)
 else {lyrics.remove();get('#line')?.remove()}
 tabs.append(upcoming,artwork,vinyl,gallery)
 const list=document.createElement('div');list.className='queue152'
 let limit=20
 function paint400(){
 list.innerHTML=queue.slice(pos+1,pos+1+limit).map((x,i)=>'<div class="track400"><button data-a="jump" data-v="'+(pos+1+i)+'">'+cover(x)+'<span>'+esc(x.title)+'<small>'+esc(x.artist)+'</small></span></button><button aria-label="Subir '+esc(x.title)+'" data-step="-1" data-index="'+(pos+1+i)+'" '+(!i?'disabled':'')+'>↑</button><button aria-label="Descer '+esc(x.title)+'" data-step="1" data-index="'+(pos+1+i)+'" '+(pos+i+2===queue.length?'disabled':'')+'>↓</button></div>').join('')||'<p>Fim da fila</p>'
 if(pos+1+limit<queue.length)list.insertAdjacentHTML('beforeend','<button data-more>Mostrar mais</button>')
 }
 list.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.hasAttribute('data-more')){limit+=20;paint400();return}
 if(!b.dataset.step)return
 const i=Number(b.dataset.index),j=i+Number(b.dataset.step)
 if(j<=pos||j>=queue.length||current!==t)return
 queue=queue.slice();queue.splice(j,0,queue.splice(i,1)[0]);limit=Math.max(limit,j-pos);paint400()
 list.querySelector('[data-index="'+j+'"]:not(:disabled)')?.focus()
 }
 paint400()
 const text=get('.libretto151')
 const switchTab=choice=>{
  d.classList.toggle('nextOpen152',choice!==lyrics)
  if(choice===lyrics)d.dispatchEvent(new Event('align6500'))
  d.classList.toggle('art400',choice===artwork)
  list.hidden=choice!==upcoming
  for(const b of [lyrics,upcoming,artwork])b.setAttribute('aria-pressed',String(choice===b))
 }
 for(const b of [lyrics,upcoming,artwork])b.onclick=()=>switchTab(b)
 switchTab(lyricsEnabled?lyrics:artwork)
 let tap=0
 hold600(get('.deck60'),t)
 get('.deck60').addEventListener('pointerup',()=>{
 const now=Date.now()
 if(now-tap<340&&!likes.includes(t.id)){get('.identity152 .fav')?.click();tap=0}else tap=now
 })
 const identity=document.createElement('div');identity.className='identity152'
 identity.innerHTML=cover(t)+'<div><strong>'+esc(t.title)+'</strong><small>'+esc(t.artist)+'</small></div>'+btn('like',likes.includes(t.id)?'♥':'♡',t.id,'fav '+(likes.includes(t.id)?'liked':''))
 get('h2').hidden=true;get('h2').nextElementSibling.hidden=true
 left.append(get('.deck60'),identity,get('.time60'),get('.transport60'))
 right.append(tabs,...(text?[text]:[]),list,get('.extras60'))
 d.append(left,right)
 d.insertAdjacentHTML('afterbegin','<div class="top152"><b>Symples Music</b><small>Tocando agora</small>'+btn('controls','Som')+'</div>')
}

function rehearsal400(d,t){
 const panel=document.createElement("section")
 panel.className="loop400"
 panel.innerHTML='<strong>Ensaiar trecho</strong><div><button>Início A</button><button>Fim B</button><button>Limpar</button><select aria-label="Velocidade do ensaio"><option value=".75">0,75×</option><option value=".9">0,9×</option><option value="1" selected>1×</option><option value="1.1">1,1×</option><option value="1.25">1,25×</option></select></div><small role="status">Marque o início e o fim durante a reprodução.</small>'
 d.querySelector('.extras60').append(panel)
 const [start,end,reset]=panel.querySelectorAll('button'),speed=panel.querySelector('select'),status=panel.querySelector('small')
 const media=audio,original=media.playbackRate
 let a=null,b=null
 start.onclick=()=>{a=media.currentTime;b=null;status.textContent='Início em '+fmt(a)+' · marque o fim'}
 end.onclick=()=>{
 if(a===null||media.currentTime<a+1){status.textContent='Marque A pelo menos um segundo antes de B.';return}
 b=media.currentTime;status.textContent='Repetindo '+fmt(a)+' – '+fmt(b);seekMedia(a)
 }
 reset.onclick=()=>{a=b=null;status.textContent='Repetição desativada'}
 speed.onchange=()=>{media.playbackRate=Number(speed.value)}
 function loop(){if(d.open&&current===t&&b!==null&&media.currentTime>=b)seekMedia(a)}
 media.addEventListener('timeupdate',loop)
 d.addEventListener('close',()=>{media.removeEventListener('timeupdate',loop);media.playbackRate=original},{once:true})
}

// One playback owner per browser origin. Only a random tab ID crosses tabs.
const pocket500={intent:false,recovering:false,at:0,tries:0,stalls:0,restarts:0,token:crypto.randomUUID()}
try{
 const bus=new BroadcastChannel("symples-playback-500")
 pocket500.bus=bus
 bus.onmessage=e=>{
 if(e.data?.type==="playing"&&e.data.id!==pocket500.token&&current&&(pocket500.intent||!audio.paused)){
  pause500();toast("Reprodução transferida para outra aba.")
 }
 }
}catch{}
function depth500(){
 if(prefetchMode()==='off'||localStorage.getItem('saveMusic')==='1'||navigator.connection?.saveData||(prefetchMode()==='wifi'&&navigator.connection?.type!=='wifi'))return 0
 const n=localStorage.getItem("reserve500")
 if(n!==null)return [0,1,3,10].includes(+n)?+n:0
 const net=navigator.connection
 if(low2500||net?.saveData||/2g/.test(net?.effectiveType))return 0
 if((navigator.deviceMemory||4)<4||net?.type==='cellular'||net?.effectiveType==='3g')return 1
 return net?.type==='wifi'&&net.downlink>5?3:1
}
function cancel500(){
 finishOverlap()
 const p=pocket500
 p.intent=p.recovering=false
 clearTimeout(p.retry);p.retry=null;clearTimeout(p.stall);clearTimeout(p.stable)
 fetch60?.abort()
}
function start500(n,at){
 const p=pocket500
 const recovering=p.recovering&&n===pos
 cancel500()
 if(!recovering)p.tries=0
 p.at=Number(at)||0;p.intent=true
}
function pause500(){
 cancel500()
 decks.forEach(d=>d.pause())
 remember75()
 if(current)syncMedia()
}
function resume500(){
 if(!current||expired500())return
 if(interrupted2500&&ctx?.state==='interrupted'&&navigator.audioSession?.state!=='interrupted'){ctx.resume().catch(()=>{});audioState2500()}
 if(interrupted2500)return toast('Aguarde o fim da interrupção de áudio.')
 if(audio.error||pocket500.recovering){
  cancel500();return begin(pos,pocket500.at)
 }
 pocket500.intent=true
 ctx?.resume().catch(()=>{})
 const seq=serial
 audio.play().catch(()=>{if(seq===serial&&!audio.error){cancel500();toast('Toque em reproduzir para continuar.')}})
 if(queue[pos+1]&&fetch60&&!fetch60.signal.aborted)return
 warm60(queue[pos+1],serial)
}
function expired500(){
 if(!sleepEnd60||Date.now()<sleepEnd60)return false
 pause500();sleep60(0);toast("Temporizador concluído.")
 return true
}
function playing500(seq){
 const p=pocket500
 clearTimeout(p.stall);clearTimeout(p.retry);p.retry=null;clearTimeout(p.stable)
 p.recovering=false
 if(expired500())return
 p.intent=true
 p.bus?.postMessage({type:"playing",id:p.token})
 p.stable=setTimeout(()=>{if(seq===serial&&!audio.paused)p.tries=0},15000)
 remember75()
}
function stall500(seq){
 const p=pocket500,start=audio.currentTime
 if(interrupted2500||!p.intent||p.recovering||!onlineMode)return
 p.stalls++;fault1200('Espera de áudio');clearTimeout(p.stall)
 p.stall=setTimeout(()=>{
 if(seq===serial&&p.intent&&!audio.paused&&!audio.ended&&audio.currentTime===start&&audio.readyState<3)retry500(seq)
 },12000)
}
function retry500(seq){
 const p=pocket500
 if(!p.intent||seq!==serial||expired500())return false
 if(interrupted2500){p.recovering=true;return true}
 if(p.recovering)return true
 if(p.tries>=5){
 cancel500();decks.forEach(d=>d.pause());toast("Conexão instável. Toque para tentar novamente.");return false
 }
 p.at=audio.currentTime||p.at;p.recovering=true
 clearTimeout(p.stable);clearTimeout(p.stall)
 if(navigator.onLine||hot60.has(current.id)||vault1200?.has(current.id))p.retry=setTimeout(()=>{if(seq===serial){p.retry=null;recover500()}},[1200,3200,8000,16000,30000][p.tries])
 return true
}
function recover500(){
 const p=pocket500
 if(interrupted2500||!p.intent||!p.recovering||!current||expired500())return
 clearTimeout(p.retry)
 if(!navigator.onLine&&!hot60.has(current.id)&&!vault1200?.has(current.id))return
 p.tries++;p.restarts++
 begin(pos,p.at)
}
function release500(){
 pause500();clearCache60();serial++;mediaTrack=null
 for(const d of decks){
 d.onseeked=d.onratechange=d.onplaying=d.onpause=d.onended=d.onerror=d.onwaiting=d.onstalled=d.ontimeupdate=d.onloadedmetadata=null
 if(d.src.startsWith('blob:'))URL.revokeObjectURL(d.src)
 d.removeAttribute('src');d.load()
 }
 const m=navigator.mediaSession
 if(m){
 m.metadata=null;m.playbackState='none'
 try{m.setPositionState?.()}catch{}
 for(const action of ['play','pause','stop','nexttrack','previoustrack','seekto','seekforward','seekbackward'])try{m.setActionHandler(action,null)}catch{}
 }
}
function radio500(){
 const pool=ranked('flow').slice(0,500),out=[]
 let artist=current?.artist
 while(pool.length){
 let i=pool.findIndex(x=>x.artist!==artist&&x.id!==current?.id)
 if(i<0)i=pool.findIndex(x=>x.id!==current?.id)
 const t=pool.splice(Math.max(0,i),1)[0]
 out.push(t);artist=t.artist
 }
 return out
}
function continue500(){
 const last=state.resume
 if(privateM||!last||!byId.has(last.id))return toast("Sessão indisponível.")
 const items=Array.isArray(last.ids)&&last.ids[0]===last.id?tracksFor(last.ids):[byId.get(last.id)]
 playQueue(items,0,Math.max(0,Number(last.at)||0))
}
function car500(car){
 if(!car.querySelector('.drive1200'))car.insertAdjacentHTML('beforeend','<div class="drive1200">'+btn('carLikes1200','Favoritas')+btn('queue','Fila')+btn('end120','Parar ao final','1')+'</div>')
 if(!car.querySelector('.identity152')){
 const heading=car.querySelector("h2");if(heading)heading.hidden=false
 }
 car.classList.toggle('day500',new Date().getHours()>=7&&new Date().getHours()<18)
}
function panel500(d){
 const box=document.createElement("section")
 box.className="pocket500"
 const canResume=onlineMode&&!privateM&&state.resume&&byId.has(state.resume.id)&&state.resume.device!==me?.id
 box.innerHTML='<h3>Ouvir com a tela bloqueada</h3><p></p><label>Reserva temporária<select aria-label="Reserva temporária"><option value="auto">Automática · próxima e recentes</option><option value="0">Desativada</option><option value="1">Econômica · 1 faixa</option><option value="3">Equilibrada · 3 faixas</option><option value="10">Viagem · até 10 faixas</option></select></label><small>Até 48 MB em memória. A reserva usa dados e fica desativada no modo privado ou com economia de dados sinalizada.</small><label><input type="checkbox"> Ocultar capa e título nos controles do sistema</label><div role="status"></div><button type="button">Verificar reprodução</button>'+row((canResume?btn("resume30","Continuar · "+byId.get(state.resume.id).title):"")+btn('tools120','Modos de reprodução')+btn("lab95","Preparar viagem")+btn("flow","Rádio pessoal")+(onlineMode&&!privateM?btn("connect50","Aparelhos"):""))
 d.append(box)
 const select=box.querySelector("select"),hide=box.querySelector("input")
 select.value=localStorage.getItem("reserve500")||"auto"
 hide.checked=privateM||localStorage.getItem("hide500")==="1";hide.disabled=!!privateM
 box.oninput=e=>e.stopPropagation()
 box.onchange=e=>{
 e.stopPropagation()
 if(e.target===select){
 if(select.value!=="0"&&prefetchMode()==="off")localStorage.removeItem("preloadMusic")
 if(select.value==="auto")localStorage.removeItem("reserve500");else localStorage.setItem("reserve500",select.value)
 clearCache60();if(current&&!audio.paused)warm60(queue[pos+1],serial)
 }else if(e.target===hide){localStorage.setItem("hide500",hide.checked?"1":"0");syncMedia(true)}
 draw()
 }
 function draw(){
 const waiting=pocket500.recovering
 const text=[nativePlayback?"Saída nativa":"Estúdio",navigator.mediaSession?"Controles disponíveis":"Sem Media Session",navigator.onLine?"Online":"Sem rede",waiting?"Reconectando":audio.paused?"Pausado":"Tocando"]
 box.querySelector('p').textContent=text.join(' · ')
 const count=queue.slice(pos+1,pos+1+depth500()).filter(t=>hot60.has(t.id)).length
 box.querySelector('[role=status]').textContent=count+" na reserva · "+pocket500.stalls+" esperas · "+pocket500.restarts+" reconexões iniciadas"
 }
 box.querySelector("button").onclick=()=>{draw();syncMedia(true)}
 draw()
}

// Ambient experience. The playback decks remain the only source of audio.
const colors600=new Map(),waves600=new Map(),timelines600=new WeakMap()
const themes600Names={obsidian:'Obsidian',midnight:'Midnight',crystal:'Crystal',vinyl:'Vinyl',aurora:'Aurora',classic:'Original',studio:'Studio',oled:'OLED',compact:'Compacto',contrast:'Contraste'}
function economy600(){
 const low=low2500||navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2
 document.body.classList.toggle('eco600',!!(low||saved75('economy600')))
}
function themes600(){
 const d=modal('<h2>Aparência</h2><section class="themes600">'+Object.entries(themes600Names).filter(([k])=>k!=='oled').map(([k,v])=>btn('themeSet50',v,k)).join('')+'</section><p>Escolha um visual para este perfil.</p><label><input type="checkbox"> Reduzir efeitos e consumo de energia</label>','appearance600')
 const original=document.body.dataset.theme||'aurora'
 for(const b of d.querySelectorAll('[data-a=themeSet50]')){
  b.setAttribute('aria-pressed',String(b.dataset.v===original))
  b.onpointerenter=b.onfocus=()=>{document.body.dataset.theme=b.dataset.v}
  b.onpointerleave=b.onblur=()=>{document.body.dataset.theme=saved75('theme403')||original}
 }
 const eco=d.querySelector('input');eco.checked=!!saved75('economy600')
 eco.onchange=()=>{localStorage.setItem(journalKey75('economy600'),JSON.stringify(eco.checked));economy600()}
 appearance3000(d)
 d.addEventListener('close',appearance50,{once:true})
}
function palette600(colors){
 colors.forEach((color,i)=>document.body.style.setProperty('--ambient'+i,color))
 document.body.style.setProperty('--tint',colors[0])
}
function editorial600(albums){
 const now=new Date(),h=now.getHours(),day=now.getDay()
 const pool=albums.filter(t=>t.picture||t.release||t.folderArt)
 const shelf=pool.length?pool:albums
 const recent=new Set(historyM.slice(0,60).map(x=>byId.get(x.track)?.artist))
 const picks=shelf.filter(t=>day===0?!recent.has(t.artist):day===5&&h>=17?likes.includes(t.id):h>=18||h<6?/ambient|jazz|classical|clássic|lo.fi|acoustic|chill/i.test(t.genre||''):h<12?/pop|dance|rock|funk|samba/i.test(t.genre||''):recent.has(t.artist))
 const options=picks.length?picks:shelf
 return options[(now.getDate()+Math.floor(h/6))%options.length]
}
function sidebar600(nav){
 if(!nav.querySelector('.fold95'))return
 const collapse=()=>{clearTimeout(nav.peekTimer);nav.classList.remove('peek600')}
 nav.onmouseenter=()=>{
  if(!matchMedia('(min-width:1100px) and (hover:hover)').matches)return
  nav.peekTimer=setTimeout(()=>{if(document.body.classList.contains('compact95')&&nav.matches(':hover'))nav.classList.add('peek600')},420)
 }
 nav.onmouseleave=collapse
 nav.onkeydown=e=>{if(e.key==='Escape')collapse()}
 nav.onfocusout=e=>{if(!nav.contains(e.relatedTarget))collapse()}
 const rail=nav.querySelector('.rail95')
 if(!rail)return
 const list=[...nav.querySelectorAll(':scope > button:not(.fold95)')]
 const order=saved75('nav600')||[]
 for(const key of order){const b=list.find(b=>b.dataset.a===key);if(b)nav.insertBefore(b,rail)}
 const detail=rail.querySelector('details')
 if(detail){
  detail.querySelector('summary').textContent='Personalizar menu'
  const sort=document.createElement('div');detail.append(sort)
  const draw=()=>{
   sort.replaceChildren()
   const all=[...nav.querySelectorAll(':scope > button:not(.fold95)')]
   all.forEach((b,i)=>{
    const move=document.createElement('button')
    move.textContent='↑  '+b.ariaLabel;move.disabled=!i
    move.onclick=()=>{nav.insertBefore(b,all[i-1]);localStorage.setItem(journalKey75('nav600'),JSON.stringify([...nav.querySelectorAll(':scope > button:not(.fold95)')].map(x=>x.dataset.a)));draw()}
    sort.append(move)
   })
  }
  draw()
 }
 const links=document.createElement('div');links.className='links600'
 links.innerHTML=btn('controls','Som')+btn('account','Perfil')
 rail.append(links)
}
function backup2000(){
 const playlists=Object.entries(state).filter(([key,x])=>key.startsWith('list-')&&Array.isArray(x?.ids)).map(([,x])=>({name:x.name,ids:x.ids.filter(id=>byId.has(id))}))
 const data={version:1,created:new Date().toISOString(),playlists,likes:likes.filter(id=>byId.has(id)),catalog:tracks.map(({id,title,artist,album,year,genre,duration,ext})=>({id,title,artist,album,year,genre,duration,ext}))}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.download='symples-'+day120(Date.now())+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function notes2000(t){
 if(!t||privateM)return toast('Memórias indisponíveis nesta sessão.')
 const key=journalKey75('memory:'+t.id)
 const old=saved75('memory:'+t.id)||{}
 const d=modal('<h2>Memória musical</h2><p>'+esc(t.title)+'</p><form><label>Data<input type="date" name="date"></label><label>Lugar<input name="place" maxlength="100"></label><label>Lembrança<textarea name="note" rows="5" maxlength="1500"></textarea></label><p>Somente neste navegador e perfil.</p>'+row('<button class="hot" type="submit">Salvar</button>'+(old.date?'<button type="button" data-delete>Excluir memória</button>':''))+'</form>')
 const form=d.querySelector('form')
 const photo=document.createElement('input')
 photo.type='file';photo.accept='image/png,image/jpeg,image/webp';photo.ariaLabel='Foto da memória'
 const label=document.createElement('label');label.textContent='Foto opcional';label.append(photo)
 form.querySelector('p').before(label)
 for(const k of ['date','place','note'])form.elements[k].value=old[k]||(k==='date'?day120(Date.now()):'')
 form.onsubmit=async e=>{
  e.preventDefault()
  try{
   const entry=Object.fromEntries(new FormData(form))
   entry.photo=photo.files[0]?await photo95(photo.files[0],320):old.photo
   if(!d.open)return
   if(!entry.photo&&!entry.note.trim()&&!entry.place.trim())return toast('Adicione um lugar ou uma lembrança.')
   entry.date=entry.date||day120(Date.now())
   localStorage.setItem(key,JSON.stringify(entry));d.close();toast('Memória salva.')
  }catch{toast('Não foi possível salvar neste navegador.')}
 }
 const remove=d.querySelector('[data-delete]')
 if(remove)remove.onclick=()=>{if(confirm('Excluir esta memória deste aparelho?')){localStorage.removeItem(key);d.close()}}
}
function memories2000(){
 if(privateM)return
 const prefix=journalKey75('memory:')
 const entries=Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length)).filter(id=>byId.has(id)).map(id=>[byId.get(id),saved75('memory:'+id)]).filter(([,m])=>m?.date).sort((a,b)=>b[1].date.localeCompare(a[1].date))
 const d=modal('<h2>Memórias musicais</h2><p>Para registrar uma lembrança, abra Mais ações em uma faixa.</p><div></div>')
 const root=d.querySelector('p + div')
 let start=0
 const more=()=>{
  root.querySelector('[data-next]')?.remove()
  for(const [t,m] of entries.slice(start,start+12)){
   const el=document.createElement('section')
   el.innerHTML='<small>'+esc([m.date.split('-').reverse().join('/'),m.place].filter(Boolean).join(' · '))+'</small><h3>'+esc(t.title)+'</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(m.note)+'</p>'+row('<button>Ouvir</button>'+btn('memory2000','Editar',t.id))
   if(m.photo?.startsWith('data:image/jpeg;base64,')){
    const image=new Image();image.src=m.photo;image.alt='Foto da memória'
    image.style.cssText='width:96px;border-radius:14px;display:block;margin:12px 0';el.prepend(image)
   }
   el.querySelector('button').onclick=()=>{flowMode=false;playQueue([t])}
   root.append(el)
  }
  start+=12
  if(start<entries.length){const b=document.createElement('button');b.dataset.next='';b.textContent='Mais memórias';b.onclick=more;root.append(b)}
 }
 more()
}
function keys2000(){
 const keys=read700('keys')||{prev:'j',toggle:'k',next:'l',stage:'p'}
 const actions={prev:'Anterior',toggle:'Reproduzir ou pausar',next:'Próxima',stage:'Player'}
 const d=modal('<h2>Atalhos do player</h2><p>Use uma letra diferente em cada ação ou deixe em branco para desativar.</p><form>'+Object.entries(actions).map(([a,text])=>'<label>'+text+'<input name="'+a+'" maxlength="1" pattern="[A-Za-z]"></label>').join('')+'<button class="hot">Salvar</button></form>')
 const f=d.querySelector('form')
 for(const [k,v] of Object.entries(keys))if(Object.hasOwn(actions,k))f.elements[k].value=v
 f.onsubmit=e=>{
  e.preventDefault()
  const next={},seen=new Set()
  for(const [a,v] of new FormData(f)){
   const key=v.toLowerCase()
   if(key&&seen.has(key))return toast('Escolha uma letra diferente para cada ação.')
   if(key)seen.add(key)
   next[a]=key
  }
  store700('keys',next);d.close()
 }
}
document.addEventListener('keydown',e=>{
 if(!current||!profile||privateM||e.repeat||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.isContentEditable||e.target.closest('input,select,textarea,button,a,[role="button"],.k300')||$('dialog[open]')||!/^Key[A-Z]$/.test(e.code))return
 const keys=read700('keys')
 if(!keys)return
 const action=Object.keys(keys).find(k=>keys[k]===e.key.toLowerCase())
 if(['prev','next','toggle','stage'].includes(action)){e.preventDefault();act(action,'',null).catch(e=>toast(e.message))}
})
let link2=null
function unlink2(message){
 const s=link2
 if(!s)return
 link2=null;clearTimeout(s.timer)
 document.getElementById('link2')?.remove()
 if(s.host&&s.token)api('music',{action:'connect2',op:'stop',token:s.token,profile:s.profile}).catch(()=>{})
 if(!s.host&&s.item===current&&current)pause500()
 if(message)toast(message)
}
function schedule2(s,delay){
 if(link2!==s)return
 clearTimeout(s.timer)
 s.timer=setTimeout(()=>tick2(s),delay)
}
async function tick2(s){
 if(s!==link2||s.pending)return
 if(!onlineMode||privateM||profile?.id!==s.profile||Date.now()>s.deadline)return unlink2('Connect encerrado.')
 if(document.hidden)return schedule2(s,6000)
 s.pending=true
 const start=performance.now()
 try{
  if(s.host&&!current)return unlink2('Escolha uma música.')
  const data=await call('connect2',s.host?{op:s.token?'pulse':'start',remote:s.remote,ids:s.remote?queue.slice(pos,pos+100).map(t=>t.id):undefined,volume:opts.volume??.85,track:current.id,paused:audio.paused,seconds:audio.currentTime||0,label:localStorage.getItem('music-device')||(mobilePlayback?'Celular':'Computador'),token:s.token}:{op:'read'})
  if(link2!==s||privateM||profile?.id!==s.profile){
   if(s.host&&data.token)api('music',{profile:s.profile,action:'connect2',op:'stop',token:data.token}).catch(()=>{})
   if(link2===s)unlink2()
   return
  }
  s.errors=0
  if(s.host){
   s.token=data.token
   if(data.retry)s.fast=true
   if(data.cmd&&s.remote){
    const {kind,track,target,value}=data.cmd
    if(kind==='end')return unlink2('Controle encerrado.')
    if(kind==='pause'||kind==='take')pause500()
    if(kind==='play'&&track===current.id)resume500()
    if(kind==='skip'&&track===current.id&&queue[pos+value]?.id===target)begin(pos+value)
    if(kind==='volume'){opts.volume=value;configure()}
    s.fast=true
   }
  }
  else{
   const item=byId.get(data.track)
   if(!item||data.own)return unlink2(data.own?'Use outro aparelho deste perfil.':'Faixa indisponível neste perfil.')
   const position=data.seconds+(data.paused?0:(data.age+(performance.now()-start)/2)/1000)
   if(data.paused){
    if(current&&!audio.paused)pause500()
    if(current===item)seekMedia(position)
   }else if(current!==item||s.item!==item){
    s.item=item;flowMode=false;playQueue([item],0,position)
   }else if(audio.readyState>=1){
    if(Math.abs(audio.currentTime-position)>.8)seekMedia(position)
    if(audio.paused&&!audio.ended)resume500()
   }
   s.label=data.label
  }
  const button=document.getElementById('link2')
  if(button)button.textContent=s.host?'Transmitindo · Parar':(data.paused?'Em pausa':'Ouvindo')+' · Sair'
 }catch(err){
  if(link2!==s)return
  if(++s.errors>=5||[403,404,409].includes(err.status))return unlink2(err.message)
  const status=document.getElementById('link2')
  if(status)status.textContent='Reconectando · Cancelar'
  return schedule2(s,Math.min(7000,1000*2**s.errors))
 }finally{s.pending=false}
 s.connected=true
 schedule2(s,s.fast?450:s.host?(s.remote?3500:9000):4500);s.fast=false
}
function start2(host,remote=false){
 if(link2||privateM||!onlineMode)return
 if(host&&!current)return toast('Escolha uma faixa antes de transmitir.')
 const s=link2={host,remote,profile:profile.id,errors:0,deadline:Date.now()+3600000}
 close()
 const b=document.createElement('button')
 b.id='link2';b.textContent='Conectando · Cancelar'
 b.onclick=()=>unlink2('Connect encerrado.')
 document.body.append(b)
 tick2(s)
}
for(const el of decks)for(const ev of ['playing','pause','seeked'])el.addEventListener(ev,()=>{
 if(link2?.host&&el===audio&&!link2.pending)schedule2(link2,500)
})
document.addEventListener('visibilitychange',()=>{if(link2&&!document.hidden)schedule2(link2,50)})
window.addEventListener('pagehide',()=>unlink2())
function panel2(d){
 if(privateM||!onlineMode||profile.kids)return
 const actions=document.createElement('section')
 actions.className='remote6000'
 actions.innerHTML='<h3>Controle entre aparelhos</h3><p>Ao liberar, outros aparelhos deste perfil podem controlar a reprodução e ver até 100 faixas. Mantenha as telas abertas. Expira em uma hora.</p>'+row((!link2&&current?'<button class="hot" data-allow>Liberar controle aqui</button>':'')+'<button data-other>Controlar outro aparelho</button>')
 actions.querySelector('[data-other]').onclick=remote6000
 const allow=actions.querySelector('[data-allow]')
 if(allow)allow.onclick=()=>start2(true,true)
 d.querySelector('h2').after(actions)
 const el=document.createElement('section');el.className='connect2'
 el.innerHTML='<small>SYMPLES CONNECT</small><h3>Ouvir em dois aparelhos</h3><p>Abra o mesmo perfil nas duas telas. Deixe ambas visíveis por até uma hora. A sincronização é aproximada.</p>'
 if(link2)el.insertAdjacentHTML('beforeend','<p>'+esc(link2.label||'Sessão ativa')+'</p><button>Desconectar</button>')
 else el.insertAdjacentHTML('beforeend',row('<button class="hot" data-host>Transmitir daqui</button><button>Acompanhar</button>'))
 el.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(link2){unlink2();close()}else start2(b.hasAttribute('data-host'))
 }
 actions.after(el)
}
let era2
function vinyl2(d,t){
 const album=tracks.filter(x=>albumKey50(x)===albumKey50(t)).sort((a,b)=>(+a.disc||1)-(+b.disc||1)||(+a.number||0)-(+b.number||0))
 if(era2?.queue===queue){
  d.dataset.era=era2.year
  d.style.setProperty('--era-light',era2.year<1980?'#62321e':era2.year<1990?'#653272':era2.year<2000?'#24463f':'#233a60')
  d.querySelector('.plinth60 small').textContent='SYMPLES / '+era2.year
 }
 const mount=d.querySelector('.extras60')
 if(album.length>1){
  const a=album.slice(0,Math.ceil(album.length/2)),b=album.slice(a.length)
  const sides=document.createElement('section')
  sides.className='sides2'
  for(const [name,items] of [['A',a],['B',b]]){
   const button=document.createElement('button')
   button.textContent='Lado '+name+' · '+items.length+(items.length===1?' faixa':' faixas')
   button.setAttribute('aria-pressed',String(items.includes(t)))
   button.title=items.map(x=>x.title).join(' · ')
   button.onclick=()=>{flowMode=false;repeat=0;playQueue(items);stage()}
   sides.append(button)
  }
  mount.prepend(sides)
 }
 const vinyl=d.querySelector('.record60')
 if(!vinyl)return
 const rings=document.createElement('i')
 rings.className='grooves2'
 rings.style.background='repeating-radial-gradient(circle closest-side,transparent 0 calc('+100/Math.min(32,album.length)+'% - 1px),#ffffff26 calc('+100/Math.min(32,album.length)+'% - 1px) '+100/Math.min(32,album.length)+'%)'
 vinyl.append(rings)
 const jacket=d.querySelector('.jacket60')
 const progress=document.createElement('small')
 progress.className='sideLabel2'
 progress.textContent=(album.length>1?'LADO '+(album.indexOf(t)<Math.ceil(album.length/2)?'A':'B')+'   /   ':'')+String(Math.max(1,album.indexOf(t)+1)).padStart(2,'0')+'   ·   '+(t.year||'SYMPLES')
 if(jacket)jacket.after(progress)
}
function auto2(){
 const d=modal('<h2>Auto DJ</h2><p>Organize a sessão pelo andamento das músicas. Faixas sem BPM usam a média da seleção.</p><form class="auto2"><label>Duração em minutos<input name="minutes" type="number" min="1" max="720" value="60" required></label><label>Gênero ou filtro<input name="query"></label><label>Energia<select name="curve"><option value="wave">Subir e desacelerar</option><option value="up">Crescente</option><option value="calm">Desacelerar</option><option value="steady">Constante</option></select></label><label>Transição<select name="mix"><option value="0">Configuração atual</option><option value="4">Curta · até 4 s</option><option value="8">Longa · até 8 s</option></select></label><small></small><button class="hot">Começar sessão</button></form>')
 const f=d.querySelector('form')
 const update=()=>{
  const items=find50(f.elements.query.value)
  f.querySelector('small').textContent=items.filter(t=>Number(t.bpm)>0).length+' de '+items.length+' faixas com BPM'+(nativePlayback?' · Para sobrepor áudio, use a saída Estúdio.':'')
  f.querySelector('button').disabled=!items.length
 }
 f.elements.mix.disabled=!!nativePlayback
 f.oninput=update;update()
 f.onsubmit=ev=>{
  ev.preventDefault()
  const data=new FormData(f),mins=Number(data.get('minutes')),curve=data.get('curve')
  const pool=shuffle(find50(data.get('query'))),known=pool.map(x=>+x.bpm).filter(x=>x>0&&x<400)
  const avg=known.length?known.reduce((a,b)=>a+b,0)/known.length:105
  const out=[],mix=Number(data.get('mix'))
  let elapsed=0
  while(pool.length&&out.length<500&&elapsed<mins*60){
   const p=elapsed/(mins*60),target=avg+({up:p*48-24,calm:24-p*48,steady:0,wave:40*Math.sin(Math.PI*p)-20})[curve]
   const prev=Number(out.at(-1)?.bpm)||target,recent=out.slice(-3).map(x=>x.artist)
   const score=t=>Math.abs((+t.bpm||avg)-target)+.65*Math.abs((+t.bpm||avg)-prev)+(t.artist&&recent.includes(t.artist)?75:0)
   const next=pool.slice(0,80).reduce((a,b)=>score(a)<=score(b)?a:b)
   pool.splice(pool.indexOf(next),1);out.push(next);elapsed+=+next.duration||180
  }
  if(out.length){flowMode=false;playQueue(out);djSession2={queue,mix}}
 }
}
let djSession2
function fade2(n){
 if(!djSession2?.mix||djSession2.queue!==queue)return Number(opts.fade||0)
 const a=+queue[n]?.bpm,b=+queue[n+1]?.bpm,max=djSession2.mix
 if(!(a>0&&b>0))return Math.min(3,max)
 const beat=60/a
 return Math.floor((Math.abs(a-b)>16?max/2:max)/beat)*beat
}
const priorArt2=new Map()
function crop2(d,t){
 const input=d.querySelector('#image50')
 const id=JSON.stringify([profile.id,t.id])
 const backup=priorArt2.get(id)
 if(backup&&!privateM){
  const undo=document.createElement('button')
  undo.type='button';undo.textContent='Rever capa anterior'
  undo.onclick=()=>{
   const file=new File([backup],'anterior.jpg',{type:backup.type})
   const transfer=new DataTransfer();transfer.items.add(file)
   input.files=transfer.files;input.dispatchEvent(new Event('change'))
  }
  input.closest('label').after(undo)
 }
 let rendered
 input.onchange=async()=>{
  rendered=null
  d.querySelector('.crop2')?.remove()
  const file=input.files[0]
  if(!file)return
  try{
   if(file.size>8000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use PNG, JPEG ou WebP de até 8 MB.')
   const img=await createImageBitmap(file)
   if(!d.open||input.files[0]!==file){img.close();return}
   const box=document.createElement('div');box.className='crop2'
   box.innerHTML='<div>'+cover(t)+'<canvas width="640" height="640"></canvas></div><small>Atual e nova capa</small>'+['Zoom','Horizontal','Vertical'].map((x,i)=>'<label>'+x+'<input type="range" min="0" max="100" value="'+(i?50:0)+'"></label>').join('')+'<button type="button">Cancelar troca</button>'
   input.closest('label').after(box)
   const [zoom,x,y]=box.querySelectorAll('input'),canvas=box.querySelector('canvas')
   const paint=()=>{
    const s=Math.min(img.width,img.height)/(1+2*zoom.value/100)
    canvas.getContext('2d').drawImage(img,(img.width-s)*x.value/100,(img.height-s)*y.value/100,s,s,0,0,640,640)
   }
   paint();box.oninput=paint
   rendered=canvas
   box.querySelector('button').onclick=()=>{input.value='';rendered=null;img.close();box.remove()}
   d.addEventListener('close',()=>img.close(),{once:true})
  }catch(err){input.value='';toast(err.message)}
 }
 return async()=>{
  if(!input.files.length)return
  if(!rendered)throw Error('Aguarde a prévia da capa.')
  const file=await new Promise(resolve=>rendered.toBlob(resolve,'image/jpeg',.96))
  if(!file)throw Error('Tente outra imagem.')
  let previous
  if(!privateM&&t.picture){
   try{
    const response=await fetch(picture50(t),{signal:AbortSignal.timeout(4500)})
    if(response.ok&&response.headers.get('content-type')?.startsWith('image/'))previous=await response.blob()
   }catch{}
  }
  if(!d.open||id!==JSON.stringify([profile?.id,t.id]))throw Error('Reabra o editor.')
  await saveArt50(t,file,true)
  if(previous?.size&&previous.size<=200000){
   priorArt2.set(id,previous)
   if(priorArt2.size>8)priorArt2.delete(priorArt2.keys().next().value)
  }
 }
}
// Natural Earth 1:110m, public domain. Equirectangular grid.
const dots2='0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000afbffff0000000001000000000008007ffff300600000000000000000089d30eff300000810ef30c70000008eacf0cff100000487fff783000cfff913938ff000cf10affffffffffeffffff0f8f0c00efcfffffffffff0cfffff3060300087fffffffffffff0c7efff18100000c7dffffffffffc00000fff78f0000c82fffffffff70600000ffffdf100028ffffffffff30300000cfffff30008fffffffffff700000000ffff760008fffffffffff700000008ffffb00000ff3ecffffff300000008ffff10000ebb3cdffffff800000008fff700000e08efdfffff4800000000fff7000000e00effffff9400000000eff300000cf00fffffff10000000008f7000000effffffffff10000000004f0200000fffffdfffff10000000000e0000008ffffef8ffff00000000000ec400008ffffdf0ebf000000000000c7040008ffffd70e0f0000000000000c100008ffffb1060e10000000000000110008ffff72040a10000000000000cf0000fffff10c0a040000000000008f1000edfff10004800000000000008ff00000fff00006c0000000000000cff00000ff700004e1000000000000cff70000ff30000c69c00000000000efff1000ef10000000870000000000cfff1000ef300000848200000000008fff0000ef300000000000000000008fff0000ef3100000c3100000000000ef70000ff9100000ef100000000000ef70000ef8100008ff380000000000ef10000ef800000cff700000000000ef00000c7000000cfff00000000000ef00000c70000008fff00000000000e7000008300000083e700000000000f10000000000000008704000000000f00000000000000000008000000000700000000000000000204000000000700000000000000000003000000008700000000000000000000000000008100000000000000000000000000000300000000000000000000000000000000000000000000000000000000000000000000000000000000',places2={"FJ":[119,36],"TZ":[72,32],"EH":[56,22],"CA":[26,10],"US":[28,17],"KZ":[83,14],"UZ":[81,16],"PG":[108,32],"ID":[94,30],"AR":[39,41],"CL":[36,43],"CD":[68,31],"SO":[75,29],"KE":[73,30],"SD":[70,25],"TD":[66,25],"HT":[36,24],"DO":[36,24],"RU":[75,11],"BS":[34,21],"FK":[40,47],"NO":[63,10],"GL":[47,5],"TF":[83,46],"TL":[102,33],"ZA":[68,40],"LS":[69,40],"MX":[26,22],"UY":[41,41],"BR":[43,34],"BO":[38,36],"PE":[36,34],"CO":[36,29],"PA":[33,27],"CR":[32,27],"NI":[32,26],"HN":[31,25],"SV":[30,25],"GT":[30,25],"BZ":[30,24],"VE":[38,28],"GY":[40,28],"SR":[41,29],"FR":[61,14],"EC":[34,30],"PR":[38,24],"JM":[34,24],"CU":[34,23],"ZW":[70,36],"BW":[68,37],"NA":[66,37],"SN":[55,25],"ML":[59,24],"MR":[57,23],"BJ":[61,27],"NE":[63,24],"NG":[63,27],"CM":[64,28],"TG":[60,27],"GH":[60,27],"CI":[58,28],"GN":[57,26],"GW":[55,26],"LR":[57,28],"SL":[56,27],"BF":[60,26],"CF":[67,28],"CG":[65,30],"GA":[64,30],"GQ":[63,29],"ZM":[69,35],"MW":[71,34],"MZ":[73,35],"SZ":[70,39],"AO":[66,34],"BI":[70,31],"IL":[72,20],"LB":[72,19],"MG":[76,36],"PS":[72,19],"GM":[55,25],"TN":[63,19],"DZ":[61,21],"JO":[72,20],"AE":[78,22],"QA":[77,22],"KW":[76,20],"IQ":[74,19],"OM":[79,23],"VU":[116,35],"KH":[95,26],"TH":[94,25],"LA":[94,24],"MM":[92,23],"VN":[95,23],"KP":[102,17],"KR":[103,18],"MN":[95,15],"IN":[86,22],"BD":[90,22],"BT":[90,21],"NP":[88,21],"PK":[83,20],"AF":[82,19],"TJ":[84,17],"KG":[85,16],"TM":[80,17],"IR":[78,19],"SY":[73,18],"AM":[75,17],"SE":[66,8],"BY":[69,12],"UA":[71,13],"PL":[66,13],"AT":[65,14],"HU":[66,14],"MD":[69,14],"RO":[68,15],"LT":[68,12],"LV":[68,11],"EE":[69,10],"DE":[63,13],"BG":[68,16],"GR":[67,17],"TR":[72,17],"AL":[67,16],"HR":[65,15],"CH":[62,14],"LU":[62,13],"BE":[62,13],"NL":[62,13],"PT":[57,17],"ES":[59,17],"IE":[57,12],"NC":[115,37],"SB":[113,33],"NZ":[118,43],"AU":[105,38],"LK":[87,27],"CN":[95,19],"TW":[100,22],"IT":[64,15],"DK":[63,11],"GB":[59,12],"IS":[54,8],"AZ":[76,17],"GE":[75,16],"PH":[101,26],"MY":[98,29],"BN":[98,29],"SI":[65,15],"FI":[69,9],"SK":[66,14],"CZ":[65,13],"ER":[73,25],"JP":[106,18],"PY":[40,37],"YE":[75,25],"SA":[75,22],"CY":[71,18],"MA":[58,19],"EG":[70,21],"LY":[66,21],"ET":[73,27],"DJ":[74,26],"UG":[71,29],"RW":[70,31],"BA":[66,15],"MK":[67,16],"RS":[67,15],"ME":[66,16],"XK":[67,16],"TT":[40,26],"SS":[70,28]}
function atlas2(){
 const names=new Intl.DisplayNames(['pt-BR'],{type:'region'})
 const codes=Object.keys(places2).sort((a,b)=>names.of(a).localeCompare(names.of(b),'pt-BR'))
 const artists=unique(tracks.map(t=>t.artist).filter(Boolean)).sort()
 const regions=new Map(read700('regions')||[])
 const d=modal('<h2>Mapa musical</h2><canvas width="960" height="408" style="width:100%"></canvas><div class="countries2"></div><details open><summary>Associar artista e país</summary><form class="auto2"><select aria-label="Artista" name="artist"></select><select name="country" aria-label="País"></select><button class="hot">Salvar neste aparelho</button></form></details><small>Origem definida por você · Natural Earth</small>','atlas2')
 const f=d.querySelector('form'),a=f.elements.artist,c=f.elements.country
 for(const x of artists)a.add(new Option(x,x))
 c.add(new Option('Sem país',''))
 for(const code of codes)c.add(new Option(names.of(code),code))
 a.onchange=()=>{c.value=regions.get(a.value)||''}
 a.onchange()
 function draw(){
  const ctx=d.querySelector('canvas').getContext('2d')
  ctx.clearRect(0,0,960,408)
  ctx.fillStyle='#ffffff32'
  for(let i=0;i<dots2.length;i++)for(let j=0;j<4;j++)if(parseInt(dots2[i],16)&(1<<j))ctx.fillRect(((i*4+j)%120)*8,Math.floor(i/30)*8,5,5)
  const box=d.querySelector('.countries2');box.replaceChildren()
  const groups=new Map()
  for(const t of tracks){
   const code=regions.get(t.artist)
   if(!places2[code])continue
   if(!groups.has(code))groups.set(code,[])
   groups.get(code).push(t)
  }
  for(const [code,items] of groups){
   const [x,y]=places2[code];ctx.fillStyle='#ff876d';ctx.beginPath();ctx.arc(x*8,y*8,10,0,7);ctx.fill()
   const b=document.createElement('button')
   b.textContent=names.of(code)+' · '+items.length
   b.onclick=()=>{flowMode=false;playQueue(items)}
   box.append(b)
  }
 }
 f.onsubmit=e=>{
  e.preventDefault()
  if(!a.value)return
  if(c.value)regions.set(a.value,c.value);else regions.delete(a.value)
  store700('regions',[...regions]);draw()
 }
 draw()
}
function sessionBuilder2000(){
 const years=unique(tracks.map(t=>Math.floor(parseInt(t.year)/10)*10).filter(y=>y>=1900&&y<=new Date().getFullYear())).sort()
 const genres=unique(tracks.map(t=>t.genre).filter(Boolean)).sort()
 const select=(id,label,items)=>'<label>'+label+'<select name="'+id+'">'+items.map(([v,n])=>'<option value="'+esc(String(v))+'">'+esc(n)+'</option>').join('')+'</select></label>'
 const d=modal('<h2>Sessão sob medida</h2><div class="builder2000">'+
 select('minutes','Tempo',[[30,'30 min'],[15,'15 min'],[60,'1 hora'],[90,'1 h 30'],[120,'2 horas'],[0,'Sem limite']])+
 select('source','Seleção',[['all','Toda a biblioteca'],['likes','Favoritas'],['new','Nunca ouvidas'],['again','Até o fim'],['morning','Manhã'],['night','Madrugada'],['film','Trilhas do Play']])+
 (years.length?select('era','Década',[['','Todas'],...years.map(y=>[y,'Anos '+y])]):'')+
 (genres.length?select('genre','Gênero',[['','Todos'],...genres.map(g=>[g,g])]):'')+
 '<label><input type="checkbox" name="recent"> Pular últimas 24 horas</label><label><input type="checkbox" name="fav"> Priorizar favoritas</label></div><output aria-live="polite"></output><div class="preview2000"></div>'+row('<button class="hot" data-run>Ouvir</button><button data-roll>Sortear de novo</button>'+btn('dj50','Auto DJ por ritmo')+(onlineMode&&!privateM?'<button data-save>Salvar playlist</button>':'')),'mix2000')
 const get=k=>d.querySelector('[name="'+k+'"]')
 const fav=new Set(likes),recent=new Set(),seen=new Set(),done=new Set(),morning=new Set(),night=new Set()
 for(const h of historyM){
  seen.add(h.track)
  if(h.done)done.add(h.track)
  if(Date.now()-h.at<86400000)recent.add(h.track)
  const hr=new Date(h.at).getHours()
  if(hr>=6&&hr<12)morning.add(h.track)
  if(hr>=22||hr<6)night.add(h.track)
 }
 let result=[]
 function draw(){
  const source=get('source').value,limit=Number(get('minutes').value)*60
  const era=get('era')?.value,genre=get('genre')?.value
  const pool=shuffle(tracks.filter(t=>(!era||Math.floor(parseInt(t.year)/10)*10===+era)&&(!genre||genre===t.genre)&&(!get('recent').checked||!recent.has(t.id))&&
   ({all:true,likes:fav.has(t.id),new:!seen.has(t.id),again:done.has(t.id),morning:morning.has(t.id),night:night.has(t.id),film:!!t.film})[source]))
  if(get('fav').checked)pool.sort((a,b)=>Number(fav.has(b.id))-Number(fav.has(a.id)))
  let time=0,unknown=false
  result=[]
  const deferred=[]
  for(const t of pool){
   if(t.artist&&result.slice(-4).some(x=>x.artist===t.artist)){deferred.push(t);continue}
   append(t)
   if(limit&&time>=limit)break
  }
  for(const t of deferred)append(t)
  function append(t){
   const length=+t.duration>0?+t.duration:180
   if(limit&&time+length>limit)return
   if(!+t.duration)unknown=true
   time+=length;result.push(t)
  }
  d.querySelector('output').textContent=result.length?result.length+(result.length===1?' faixa':' faixas')+' · '+(unknown?'aprox. ':'')+fmt(time):'Sem faixas. Experimente ampliar os filtros.'
  d.querySelector('.preview2000').innerHTML=result.slice(0,6).map(t=>'<div>'+cover(t)+'<span>'+esc(t.title)+'<small>'+esc(t.artist||'')+'</small></span></div>').join('')
  for(const b of d.querySelectorAll('[data-run],[data-save]'))b.disabled=!result.length
 }
 d.onchange=draw
 d.querySelector('[data-roll]').onclick=draw
 d.querySelector('[data-run]').onclick=()=>{flowMode=false;playQueue(result)}
 const save=d.querySelector('[data-save]')
 if(save)save.onclick=async()=>{
  const name=prompt('Nome da playlist','Sessão · '+get('source').selectedOptions[0].textContent)?.trim()
  if(!name)return
  save.disabled=true
  try{await persist('list-'+crypto.randomUUID(),{name:name.slice(0,80),ids:result.map(t=>t.id)});close();navigate('lists')}
  catch(e){toast(e.message);save.disabled=false}
 }
 draw()
}
function duplicates3000(items){
 const groups=new Map(),strong=[],review=[]
 const normalize=x=>clean50(x).replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 for(const t of items){
  const title=normalize(t.title),artist=normalize(t.artist)
  if(!title)continue
  const k=JSON.stringify([artist,title])
  if(!groups.has(k))groups.set(k,[])
  groups.get(k).push(t)
 }
 for(const group of groups.values()){
  if(group.length<2)continue
  group.sort((a,b)=>(+a.duration||0)-(+b.duration||0))
  group.forEach((t,i)=>{
   const near=normalize(t.artist)&&+t.duration>0&&[group[i-1],group[i+1]].some(x=>x&&+x.duration>0&&Math.abs(x.duration-t.duration)<=2)
   ;(near?strong:review).push(t)
  })
 }
 return [strong,review]
}
function libraryReport2000(){
 const played=new Set(historyM.map(h=>h.track))
 const [strong,review]=duplicates3000(tracks)
 const sets=[
 ['Duplicatas prováveis',strong],['Versões para conferir',review],
 ['Arquivos vazios',tracks.filter(t=>!+t.bytes)],['FLAC e WAV',tracks.filter(t=>['wav','flac'].includes(t.ext))],
 ['Sem capa vinculada',tracks.filter(t=>!picture50(t)&&!t.release&&t.album!=='Entre Sol e Neon')],
 ['Sem artista',tracks.filter(t=>!t.artist)],['Sem álbum',tracks.filter(t=>!t.album)],
 ['Sem duração',tracks.filter(t=>!Number(t.duration))],['Não ouvidas no histórico',tracks.filter(t=>!played.has(t.id))]]
 const d=modal('<h2>Saúde da biblioteca</h2><p>'+tracks.length+' faixas · '+unique(tracks.map(t=>t.album).filter(Boolean)).length+' álbuns</p>'+sets.map(([name,items])=>'<details><summary>'+name+' · '+items.length+'</summary><div></div></details>').join('')+'<p>Faixas com título e artista equivalentes e duração próxima (até 2 s) são prováveis duplicatas. Confira outras versões separadamente. Nenhum arquivo é removido.</p><button data-export>Exportar relatório CSV</button>'+(privateM?'':btn('backup2000','Catálogo e playlists · JSON'))+'','report2000')
 d.querySelectorAll('details').forEach((el,i)=>{
  let offset=0
  const more=()=>{
   const items=sets[i][1],node=el.querySelector('div')
   node.querySelector('button.next3000')?.remove()
   node.insertAdjacentHTML('beforeend',items.slice(offset,offset+20).map(t=>btn('more',[t.title,t.artist,t.album,fmt(t.duration)].filter(Boolean).join(' · '),t.id)).join(''))
   offset+=20
   if(items.length>offset){const b=document.createElement('button');b.className='next3000';b.textContent='Mais faixas';b.onclick=more;node.append(b)}
  }
  el.ontoggle=()=>{if(!offset&&el.open)more()}
 })
 d.querySelector('[data-export]').onclick=()=>{
  const csv=s=>'"'+String(s||'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"'
  const rows=sets.flatMap(([label,items])=>items.map(t=>[label,t.title,t.artist,t.album].map(csv).join(';')))
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['\ufeffGrupo;Faixa;Artista;Álbum\n'+rows.join('\n')],{type:'text/csv;charset=utf-8'}))
  link.download='symples-biblioteca.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
}
function controls2000(d,t){
 const extras=d.querySelector('.extras60'),range=d.querySelector('.seek60')
 const quality=[t.ext?.toUpperCase(),+t.duration&&+t.bytes?Math.round(t.bytes*8/t.duration/1000)+' kbps médios':''].filter(Boolean)
 if(quality.length){const info=document.createElement('p');info.textContent=quality.join(' · ');extras.append(info)}
 range.setAttribute('aria-label','Posição da faixa')
 range.onpointermove=e=>{
  const rect=range.getBoundingClientRect()
  range.title=fmt(Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width))*Number(range.max))
 }
 const setting=(label,key,items,apply)=>{
  const el=document.createElement('label')
  el.className='choice2000'
  el.innerHTML=label+'<select>'+items.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select>'
  const select=el.querySelector('select')
  select.value=read700(key)||items[0][0]
  select.onchange=()=>{store700(key,select.value);apply(select.value)}
  apply(select.value);extras.append(el)
 }
 if(d.classList.contains('vinyl')){
  vinyl2(d,t)
  setting('Rotação visual','rpm',[['33','33⅓ RPM'],['45','45 RPM'],['still','Sem rotação']],v=>{
   d.style.setProperty('--rpm2000',v==='45'?'1.333333s':'1.8s')
   d.classList.toggle('still2000',v==='still')
  })
  setting('Luz do estúdio','light',[['auto','Ambiente'],['amber','Jazz Club'],['blue','Neon Night'],['wood','Madeira'],['black','Black Edition']],v=>d.dataset.light=v)
  const face=d.querySelector('.jacket60')
  if(face){
   face.tabIndex=0;face.setAttribute('role','button');face.ariaLabel='Virar capa do álbum'
   const back=document.createElement('div');back.className='back2000'
   const album=tracks.filter(x=>albumKey50(x)===albumKey50(t))
   back.innerHTML='<strong>'+esc(t.album||t.title)+'</strong><small>'+esc([t.artist,t.year].filter(Boolean).join(' · '))+'</small>'+album.map((x,i)=>'<div>'+String(i+1).padStart(2,'0')+'　'+esc(x.title)+'</div>').join('')
   face.append(back)
   const show=document.createElement('button')
   show.textContent='Contracapa'
   show.onclick=()=>{
    const panel=modal('<h2>'+esc(t.album||t.title)+'</h2>'+row(btn('stage','Voltar ao disco'))+'<section class="notes2000"></section>')
    panel.querySelector('.notes2000').innerHTML=back.innerHTML
   }
   extras.append(show)
   face.onclick=()=>face.setAttribute('aria-pressed',String(face.classList.toggle('flip2000')))
   face.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();face.click()}}
  }
 }else{
  if(lyricsEnabled)setting('Tamanho da letra','size',[['1','Padrão'],['1.2','Grande'],['1.45','Extra grande']],v=>d.style.setProperty('--text2000',v))
  setting('Contraste','contrast',[['default','Normal'],['high','Alto']],v=>d.classList.toggle('contrast2000',v==='high'))
 }
}
function rail2000(rail=main.querySelector('.picks60>div')){
 if(!rail)return
 rail.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
  const edge=rail.scrollWidth-rail.clientWidth
  if(edge<=1||(e.deltaY>0?rail.scrollLeft>=edge-1:rail.scrollLeft<=1))return
  e.preventDefault()
  rail.scrollBy({left:Math.sign(e.deltaY)*Math.max(160,rail.clientWidth*.5),behavior:'instant'})
 },{passive:false})
}
function home600(){
 rail2000()
 rail2000(main.querySelector('.quick50'))
 const sleeve=main.querySelector('.sleeve50')
 if(!sleeve)return
 sleeve.onpointermove=e=>{
  if(e.pointerType!=='mouse'||document.body.classList.contains('eco600'))return
  const r=sleeve.getBoundingClientRect()
  sleeve.style.setProperty('--glint',(e.clientX-r.left)*100/r.width+'%')
 }
 const spin=document.createElement('button')
 spin.className='spin600';spin.ariaLabel='Abrir no Symples Vinyl'
 spin.onclick=()=>{
  const album=tracks.filter(t=>albumKey50(t)===sleeve.dataset.v)
  if(!album.length)return
  opts.vinyl=true;store700('player4000',true)
  if(!current||albumKey50(current)!==sleeve.dataset.v)playQueue(album)
  if(current)stage()
 }
 sleeve.after(spin)
 for(const card of main.querySelectorAll('.quick50>button')){
  const wrap=document.createElement('div');wrap.className='album600'
  card.before(wrap);wrap.append(card)
  const play=document.createElement('button');play.className='listen600';play.textContent='▶︎'
  play.ariaLabel='Ouvir '+card.querySelector(':scope>span').textContent
  play.onclick=()=>playQueue(tracks.filter(t=>albumKey50(t)===card.dataset.v))
  wrap.append(play)
 }
 activity600()
}
function activity600(){
 const playing=!!current&&!audio.paused&&!document.hidden
 document.body.classList.toggle('playing600',playing)
 for(const b of document.querySelectorAll('nav .mix251'))b.classList.toggle('live600',!!(playing&&state[b.dataset.v]?.ids?.includes(current.id)))
}
document.addEventListener('visibilitychange',()=>{
 document.body.classList.toggle('hidden600',document.hidden);activity600()
 if(!document.hidden&&current)accent60(current)
})
for(const d of decks)for(const ev of ['playing','pause','ended'])d.addEventListener(ev,activity600)
function island600(message){
 const footer=$('footer')
 if(footer.hidden)return toast(message)
 let note=footer.querySelector('.island600')
 if(!note){note=document.createElement('output');note.className='island600';footer.append(note)}
 note.textContent=message;globalThis.SymplesUI?.play(note,'rise');clearTimeout(note.timer);note.timer=setTimeout(()=>note.remove(),1900)
}
function hold600(el,t){
 if(!el)return
 let timer,x,y
 const reset=()=>clearTimeout(timer)
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse')return
  x=e.clientX;y=e.clientY;reset()
  timer=setTimeout(()=>{if(el.isConnected&&current===t){el.dataset.held='yes';more(t,el)}},580)
 })
 el.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)reset()})
 for(const ev of ['pointerup','pointercancel','pointerleave'])el.addEventListener(ev,reset)
}
function repeat600(){
 const b=$('[data-a=cycle600]')
 if(!b)return
 b.setAttribute('aria-pressed',String(!!repeat));b.textContent=repeat===1?'↻¹':'↻'
 b.title=b.ariaLabel=['Sem repetição','Repetir faixa','Repetir fila'][repeat]
}
function transport600(){
 const controls=$('#transport'),t=current
 const addPlayerTool=(label,path,action)=>{
  const b=document.createElement('button')
  b.className='musicLink13';b.title=label;b.setAttribute('aria-label',label)
  b.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+path+'"/></svg>'
  if(action)b.dataset.a=action
  else b.onclick=()=>stage(true)
  controls.append(b)
 }
 if(lyricsEnabled)addPlayerTool('Letras','M4 4h16v13H9l-5 4z M8 9h8M8 13h5')
 if(onlineMode&&!privateM&&!profile?.kids)addPlayerTool('Symples Connect','M11 16H3V4h18v3M2 20h9M15 10h7v11h-7z M18 18h1','connect50')
 controls.insertAdjacentHTML('beforeend','<button class="shuffle600" data-a="mix600" title="Misturar próximas" aria-label="Misturar próximas"><svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6h3c6 0 7 12 13 12h4m-4-4 4 4-4 4M2 18h3c6 0 7-12 13-12h4m-4-4 4 4-4 4"/></svg></button><button data-a="cycle600"></button><input type="range" min="0" max="1" step=".01" aria-label="Volume" class="volume600">')
 repeat600()
 const volume=controls.querySelector('.volume600')
 volume.value=opts.volume??.85
 volume.oninput=()=>{opts.volume=Number(volume.value);configure()}
 volume.onchange=()=>{if(onlineMode&&!privateM)persist('settings',opts).catch(()=>toast('Volume ajustado apenas nesta sessão.'))}
 const now=$('#now'),art=now.querySelector('.cover'),text=now.querySelector('.text')
 const artist=text.querySelector('small')
 if(t.artist&&matchMedia('(min-width:960px)').matches){artist.dataset.a='artist50';artist.dataset.v=t.artist;artist.title='Ver artista'}
 art.tabIndex=0;art.setAttribute('role','button');art.ariaLabel='Abrir player'
 hold600(art,t)
 art.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();stage()}}
 art.onclick=()=>{
  if(art.dataset.held){delete art.dataset.held;return}
  if(art.tap){clearTimeout(art.tap);art.tap=null;if(!likes.includes(t.id))controls.querySelector('.fav')?.click();return}
  art.tap=setTimeout(()=>{art.tap=null;if(current===t&&!$('dialog[open]'))stage()},260)
 }
 text.title=[t.ext?.toUpperCase(),t.duration&&t.bytes?Math.round(t.bytes*8/t.duration/1000)+' kbps':''].filter(Boolean).join(' · ')
 activity600()
}
function lyricAt600(time){
 if(!current)return ''
 const rows=timelines600.get(current)||[]
 return plain6500(rows[index6500(rows,time6500(current,time))]?.[3]||'')
}
function loadTimeline600(t){
 if(!lyricsEnabled)return
 if(!t||document.hidden||timelines600.has(t))return
 timelines600.set(t,[])
 lyrics151(t).then(({words})=>{if(words)timelines600.set(t,parse151(words));else timelines600.delete(t)}).catch(()=>timelines600.delete(t))
}
const seek600=$('#seek')
seek600.addEventListener('pointermove',e=>{
 if(!current||!Number.isFinite(audio.duration)||!audio.duration)return
 loadTimeline600(current)
 const rect=seek600.getBoundingClientRect(),ratio=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),at=ratio*audio.duration
 let pop=$('.seekTip600')
 if(!pop){pop=document.createElement('output');pop.className='seekTip600';document.body.append(pop)}
 pop.style.left=Math.max(142,Math.min(innerWidth-142,e.clientX))+'px';pop.style.bottom=innerHeight-rect.top+9+'px'
 pop.textContent=[fmt(at),lyricAt600(at)].filter(Boolean).join(' · ')
 const wave=waves600.get(current.id)
 if(!wave)return
 const c=document.createElement('canvas');c.width=240;c.height=36;pop.append(c)
 const g=c.getContext('2d')
 for(let i=0;i<240;i+=2){const h=wave[Math.floor(i*2.5)]*34;g.fillStyle=i<240*ratio?'#ff987b':'#aaa';g.fillRect(i,18-h/2,1,h)}
})
for(const ev of ['pointerleave','pointerup','pointercancel'])seek600.addEventListener(ev,()=>$('.seekTip600')?.remove())
function top600(a){
 if(!profile||!$('nav')||$('nav').hidden)return
 if(!$('header .filters503'))$('header .brand').insertAdjacentHTML('afterend',filters503())
 const section=({collection:'lists',likes:'lists',weekly:'lists',monthly:'lists',recent:'lists',top:'lists',forgotten:'lists',never:'lists',album30:'records'})[a]||a
 for(const b of document.querySelectorAll('header .filters503 button')){
  const on=b.dataset.a===section
  b.classList.toggle('active50',on);b.setAttribute('aria-current',on?'page':'false')
 }
}
function setupWindow600(d,pip){
 const style=d.createElement('style')
 style.textContent='section{max-width:94vw}button:focus-visible{outline:2px solid white}div{transition:opacity .25s}body.dim600 div:not(:focus-within){opacity:0}small{display:block;color:#ddd;margin:8px}body.words img{display:none}pre{max-width:90vw;white-space:pre-wrap;font:600 1.15rem system-ui}'+(pip?'img{width:min(26vh,80px)}button{font-size:12px;padding:8px;margin:2px}p,small,h1{margin:3px}h1,p{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:92vw}':'')
 d.head.append(style)
 const favorite=d.createElement('button')
 favorite.textContent='Favoritar'
 favorite.onclick=()=>$('#transport .fav')?.click()
 d.querySelector('div').append(favorite)
 const next=d.createElement('small');d.querySelector('p').after(next)
 if(!pip){
  let timer
  const wake=()=>{clearTimeout(timer);d.body.classList.remove('dim600');timer=setTimeout(()=>d.body.classList.add('dim600'),4000)}
  for(const e of ['pointermove','pointerdown','keydown'])d.addEventListener(e,wake)
  d.defaultView.addEventListener('pagehide',()=>clearTimeout(timer))
  wake()
 }
}
function updateWindow600(d){
 const b=d.querySelector('button:last-child')
 b.hidden=privateM||!onlineMode
 b.textContent=likes.includes(current.id)?'♥ Favorita':'♡ Favoritar'
 d.querySelector('small').textContent=queue[pos+1]&&audio.duration-audio.currentTime<20?'A seguir · '+queue[pos+1].title:''
 if(d.body.classList.contains('words')&&!timelines600.has(current))loadTimeline600(current)
}
function moments600(){
 const saved=privateM?[]:(saved75('moments600')||[]).filter(m=>byId.has(m.id))
 const now=new Date()
 const memories=tracksFor(unique(historyM.filter(h=>{
  const date=new Date(h.at)
  return date.getFullYear()<now.getFullYear()&&date.getMonth()===now.getMonth()
 }).map(h=>h.track)))
 const d=modal('<h2>Momentos e Replay</h2>'+row(btn('weekly','Semana')+btn('monthly','Mês')+btn('year50','Ano')+btn('forgotten','Redescobrir'))+
 (memories.length?btn('memory600','Neste mês em outros anos · '+memories.length):'')+
 (current&&!privateM?row(btn('save600','Guardar este instante · '+fmt(audio.currentTime),'','hot')):'')+
 saved.map((m,i)=>row(btn('start600',fmt(m.at)+' · '+byId.get(m.id).title,i)+btn('delete600','Excluir',i))).join(''),'moments600')
 d.memories=memories;d.saved=saved
}
function actions600(a,v,b){
 const dialog=b.closest('dialog')
 switch(a){
 case 'mix600':
  if(queue.length-pos<3)return island600('Adicione mais faixas à fila')
  queue=queue.slice(0,pos+1).concat(shuffle(queue.slice(pos+1)));refresh503();remember75();return island600('Próximas faixas misturadas')
 case 'cycle600':
  repeat=(repeat+1)%3;repeat600();return island600(b.title)
 case 'moments600':return moments600()
 case 'memory600':return playQueue(dialog.memories)
 case 'start600':{
  const m=dialog.saved[+v];return playQueue([byId.get(m.id)],0,m.at)
 }
 case 'save600':case 'delete600':{
  if(privateM)return
  const list=dialog.saved
  if(a==='save600'&&current)list.unshift({id:current.id,at:Math.floor(audio.currentTime)})
  else list.splice(+v,1)
  localStorage.setItem(journalKey75('moments600'),JSON.stringify(list.slice(0,80)))
  return moments600()
 }
 }
}
let previousScroll600=0
window.addEventListener('scroll',()=>{
 const scrolled=scrollY>36
 if(previousScroll600!==scrolled){document.body.classList.toggle('scrolled600',scrolled);previousScroll600=scrolled}
},{passive:true})

// Vinyl Collection. Only identifiers and listening positions are stored locally.
let privateView700,visible700,shelf700=[], active700=null, filter700='all', scope700='', offline700=new Set()
function store700(k,value){
 if(privateM||!profile)return
 try{localStorage.setItem(journalKey75('vc:'+k),JSON.stringify(value))}catch{toast('Sem espaço para salvar as preferências.')}
}
function read700(k){return privateM?null:saved75('vc:'+k)}
function mark700(){
 const a=active700
 if(!a||privateM||a.profile!==profile?.id||a.queue!==queue||current!==queue[pos])return
 checkpoint5000('vc:pos:'+a.key,{id:current.id,time:audio.ended?0:Math.floor(audio.currentTime||0),at:Date.now()})
}
async function run700(c,resume=false){
 if(!c.items.length)return toast('Ainda não há faixas nesta seleção.')
 const p=resume&&read700('pos:'+c.key)
 const ids=new Set(c.items.map(t=>t.id))
 const owner=profile,token=serial,order=p?await loadOrder5000('vc:pos:'+c.key,p):[]
 if(owner!==profile||serial!==token)return
 const items=p?tracksFor([...order.filter(k=>ids.delete(k)),...ids]):c.items
 const i=p?items.findIndex(t=>t.id===p.id):-1
 flowMode=false
 playQueue(items,Math.max(i,0),i<0?0:p.time,c.key)
}
function spinning700(){
 for(const el of document.querySelectorAll('.vc700')){
 const c=shelf700[el.dataset.index]
 el.classList.toggle('live700',!!c&&active700?.key===c.key&&active700.queue===queue&&!audio.paused&&!document.hidden)
 }
}
for(const event of ['playing','pause','ended','play'])document.addEventListener(event,spinning700,true)
document.addEventListener('visibilitychange',()=>{spinning700();if(document.hidden)mark700()})
window.addEventListener('pagehide',mark700)
function boxes700(isRadio){
 const out=[],add=(key,name,items,type='smart',pic='')=>out.push({key,name,items,type,pic})
 if(isRadio){
 for(const name of Object.keys(radio)){const items=channel(name);if(items.length)add('radio:'+name,name,items,'radio')}
 return out
 }
 for(const [k,l] of Object.entries(state))if(k.startsWith('list-')&&l?.ids)add(k,l.name,tracksFor(l.ids),'mine',l.art)
 for(const [i,r] of (state.rules50||[]).entries())add('rule:'+r.name+':'+r.query,r.name,find50(r.query),'rule')
 const now=Date.now(),day=86400000,last=new Map(),night=new Set(),counts=new Map()
 for(const h of historyM){
 const hr=new Date(h.at).getHours()
 if(hr>=22||hr<6)night.add(h.track)
 last.set(h.track,Math.max(last.get(h.track)||0,h.at))
 const s=counts.get(h.track)||[0,0,0]
 s[0]++;if(h.done)s[1]++;else if(h.seconds<30)s[2]++
 counts.set(h.track,s)
 }
 add('likes','Favoritas',tracksFor(likes))
 add('recent','Recentes',tracksFor([...last.keys()]))
 for(const [k,n] of Object.entries({top:'Mais ouvidas',weekly:'Sua semana',monthly:'Seu mês',never:'Para descobrir'}))add(k,n,ranked(k))
 add('fresh','Novas em 30 dias',tracks.filter(t=>t.added>=now-day*30))
 add('forgotten','Esquecidas há 60 dias',tracks.filter(t=>last.has(t.id)&&last.get(t.id)<now-day*60))
 add('night','Madrugada',tracksFor([...night]))
 add('missing','Favoritas para baixar',tracksFor(likes).filter(t=>!offline700.has(t.id)&&!localUrls.has(t.id)))
 for(const [i,k,n] of [[1,'finish','Até o fim'],[2,'skip','Você costuma pular']])add(k,n,tracksFor([...counts].filter(([,s])=>s[0]>=3&&s[i]/s[0]>=.7).map(([id])=>id)))
 return out
}
function jacket700(c){
 const urls=new Set()
 if(c.pic?.startsWith('data:image/jpeg;base64,'))urls.add(c.pic)
 else for(const t of c.items){
 const src=displayCover(t)||(/^[a-f0-9-]{36}$/.test(t.release)?editionURL53(t,t.release):'')
 if(src)urls.add(src)
 if(urls.size===4)break
 }
 const name=c.name,h=({'Café Central':25,Madrugada:227,Academia:6,'Neon Drive':307,'Deep Focus':187,Brasil:150,Redescobertas:37,Discovery:265})[name]??hue(name)
 const imgs=[...urls].map(url=>'<img loading="lazy" decoding="async" alt="" src="'+esc(url)+'">').join('')
 const design=urls.size?'':print700(name,h)||Array.from({length:19},(_,i)=>'<ellipse cx="80" cy="80" rx="'+(36+i*2)+'" ry="'+(12+i*1.7)+'" transform="rotate('+(h+i*(3+h%9))+' 80 80)"/>').join('')
 return '<span class="case700" style="--tone:'+h+'"><span class="lp700"></span><span class="art700 n'+urls.size+'"><svg aria-hidden="true" viewBox="0 0 160 160" fill="none" stroke="#fff9" stroke-width=".8">'+design+'</svg>'+imgs+'</span></span>'
}
function draw700(){
 const root=$('#shelf700')
 if(!root)return
 const mode=(privateM?privateView700:read700('mode'))||'grid',pins=read700('pins')||[],order=read700('order:'+scope700)||[]
 const rank=k=>order.includes(k)?order.indexOf(k):Infinity
 const shown=shelf700.filter(c=>filter700==='all'||(filter700==='mine'?c.type==='mine':c.type!=='mine')).sort((a,b)=>Number(pins.includes(b.key))-Number(pins.includes(a.key))||rank(a.key)-rank(b.key))
 const options=(a,pairs,current)=>'<div class="switch700" role="group" aria-label="'+(a==='mode700'?'Visualização':'Filtrar playlists')+'">'+pairs.map(([id,n])=>btn(a,n,id).replace('<button','<button aria-pressed="'+(id===current)+'"')).join('')+'</div>'
 root.innerHTML='<div class="tools700">'+(scope700==='lists'?options('filter700',[['all','Todas'],['mine','Minhas'],['smart','Inteligentes']],filter700):'')+options('mode700',[['grid','Grade'],['list','Lista'],['vinyl','Vinil']],mode)+'</div>'+
 (mode==='vinyl'?'<h2>Symples Vinyl Collection</h2>':'')+(!shown.length?'<p role="status">Nenhum item neste filtro.</p>':'')+'<div class="rack700 '+mode+'700">'+shown.map(c=>{
 const n=shelf700.indexOf(c),len=c.items.length,sec=c.items.reduce((s,t)=>s+(+t.duration||0),0)
 const old=read700('pos:'+c.key),resume=old&&c.items.some(t=>t.id===old.id)&&c.type!=='radio'
 const offline=len&&c.items.every(t=>offline700.has(t.id)||localUrls.has(t.id))
 const info=len+(len===1?' faixa':' faixas')+(sec?' · '+(sec>=3600?Math.floor(sec/3600)+'h '+Math.floor(sec%3600/60)+'min':fmt(sec)):'')+(offline?' · Offline':'')
 const label=resume?'Continuar':'Ouvir'
 return '<article class="vc700" draggable="true" data-index="'+n+'"><button class="open700" data-a="open700" data-v="'+n+'">'+jacket700(c)+'<span class="meta700"><b>'+(pins.includes(c.key)?'★ ':'')+esc(c.name)+'</b><small>'+info+'</small></span></button><div class="bar700">'+btn('listen700',label,n).replace('>'+label,'><svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1L15 8L3 15Z"/></svg>'+label).replace('<button','<button aria-label="'+label+' '+esc(c.name)+'" '+(!len?'disabled':''))+btn('opts700','•••',n).replace('<button','<button aria-label="Opções de '+esc(c.name)+'"')+'</div></article>'
 }).join('')+'</div>'+(!shown.length?'<p>Crie uma playlist para começar a coleção.</p>':'')
 root.querySelectorAll('.vc700').forEach(el=>{
 const i=+el.dataset.index
 el.ondragstart=e=>e.dataTransfer.setData('application/x-symples',String(i))
 el.ondragover=e=>e.preventDefault()
 el.ondrop=e=>{e.preventDefault();const from=e.dataTransfer.getData('application/x-symples');if(from)move700(+from,i)}
 let timer
 let start
 el.onpointerdown=e=>{
 start=[e.clientX,e.clientY]
 if(e.pointerType==='touch')timer=setTimeout(()=>{actions700('opts700',i,el.querySelector('[data-a=opts700]')||el)},550)}
 el.onpointerup=el.onpointercancel=()=>clearTimeout(timer)
 el.onpointermove=e=>{if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>8)clearTimeout(timer)}
 el.oncontextmenu=e=>{e.preventDefault();actions700('opts700',i,el.querySelector('[data-a=opts700]')||el)}
 })
 spinning700()
}
function move700(from,to){
 if(privateM)return toast('Ordenação desativada no modo privado.')
 const arr=[...document.querySelectorAll('.vc700')].map(el=>shelf700[el.dataset.index].key)
 const x=arr.indexOf(shelf700[from]?.key),y=arr.indexOf(shelf700[to]?.key)
 if(x<0||y<0)return
 const pins=read700('pins')||[]
 if(pins.includes(arr[x])!==pins.includes(arr[y]))return toast('Mova entre itens do mesmo grupo de fixação.')
 arr.splice(y,0,...arr.splice(x,1));store700('order:'+scope700,arr);draw700()
}
function rack700(a){
 if(scope700!==a||shelf700.owner!==profile.id)filter700='all'
 if(offline700.owner!==profile.id)offline700=new Set((read700('offline')||[]).filter(([,until])=>until>Date.now()).map(([id])=>id))
 scope700=a;shelf700=boxes700(a==='radio');shelf700.owner=profile.id
 main.insertAdjacentHTML('beforeend','<section id="shelf700"></section>')
 draw700()
}
function actions700(a,v,anchor){
 if(a==='mode700'){if(privateM){privateView700=v}else store700('mode',v);return draw700()}
 if(a==='filter700'){filter700=v;return draw700()}
 const c=shelf700[v];if(!c)return
 const pins=read700('pins')||[],pinned=pins.includes(c.key),p=read700('pos:'+c.key)
 if(a==='opts700'){
 const ids=[...document.querySelectorAll('.vc700')].map(el=>+el.dataset.index),i=ids.indexOf(+v)
 menu900(anchor,'<strong class="caption900">'+esc(c.name)+'</strong>'+(p?'<p>Última reprodução · '+new Date(p.at).toLocaleDateString('pt-BR')+'</p>':'')+'<div class="opts700">'+btn('pin700',pinned?'Desafixar':'Fixar no topo',v)+(i>0?btn('prev700','Mover antes',v):'')+(i<ids.length-1?btn('next700','Mover depois',v):'')+(c.type==='mine'?btn('edit700','Estúdio de capas',v)+btn('rename','Renomear',c.key):'')+(c.type==='rule'?btn('rule50','Ver regra',(state.rules50||[]).findIndex(r=>'rule:'+r.name+':'+r.query===c.key)):'')+'</div>','Opções de '+c.name)
 return
 }
 close()
 if(a==='pin700'){if(privateM)return toast('Fixação desativada no modo privado.');store700('pins',pinned?pins.filter(k=>k!==c.key):[...pins,c.key]);return draw700()}
 if(a==='prev700'||a==='next700'){
 const el=$('.vc700[data-index="'+v+'"]')
 return move700(+v,+(a==='prev700'?el.previousElementSibling:el.nextElementSibling)?.dataset.index)
 }
 if(a==='edit700')return navigate('build95','edit:'+c.key)
 if(c.type==='radio')return act('channel',c.name)
 if(a==='listen700')return run700(c,true)
 if(c.type==='mine')return navigate('collection',c.key)
 if(a==='open700'){
 main.innerHTML=btn('lists','‹ Playlists')+'<h1>'+esc(c.name)+'</h1>'+row(btn('start700','▶︎ Ouvir',v,'hot')+btn('random','Aleatório'))+list(c.items,c.key)
 window.scrollTo(0,0);return
 }
 if(a==='start700')return run700(c)
}
function index700(files){
 if(!profile)return
 offline700=new Set(files.filter(t=>(!t.owner500||t.owner500===profile.id)&&t.valid500>Date.now()).map(t=>t.id))
 offline700.owner=profile.id
 store700('offline',files.filter(t=>offline700.has(t.id)).map(t=>[t.id,t.valid500]))
}
for(const deck of decks)deck.addEventListener('pause',()=>{if(deck===audio)mark700()})
function print700(name,h){
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const scene=({Madrugada:1,'Neon Drive':2,Academia:3,'Café Central':4,'Deep Focus':5,Favoritas:6,Redescobertas:0,Brasil:4,Discovery:5})[name]??h%7
 switch(scene){
 case 1:return '<circle cx="105" cy="51" r="28" fill="#fef6db"/>'+repeat(20,i=>'<rect x="'+(i*9-4)+'" y="'+(76+Math.sin(i*12)*26+i%4*10)+'" width="10" height="120" fill="#14152d" stroke="none"/>')+repeat(38,i=>'<path d="M'+(i*31%158)+' '+(114+i*19%46)+'h3"/>')
 case 2:return '<circle cx="80" cy="72" r="43" fill="#ff996e"/><path d="M0 90L40 70L68 99L120 64L160 85V160H0Z" fill="#23132e"/>'+repeat(14,i=>'<path d="M80 99L'+(i*20-50)+' 160M0 '+(99+i*i*.4)+'h160"/>')
 case 3:return repeat(24,i=>'<path stroke-width="3" d="M'+(10+i*6)+' 80v'+(56*Math.sin(i*1.7))+'"/>')
 case 4:return '<circle cx="62" cy="65" r="39" fill="#ffe3a3"/>'+repeat(8,i=>'<path d="M0 '+(94+i*10)+'q48 -49 88 -18t76 -18v120H0Z" fill="#15121c" fill-opacity=".38"/>')
 case 5:return repeat(26,i=>'<path d="M-5 '+(i*5+10)+'Q45 '+(i*2-10)+' 80 80T165 '+(i*4+35)+'"/>')
 case 6:return repeat(14,i=>'<path transform="translate(80 81) scale('+(1-i/15)+')" d="M0 53C-112 -22 -35 -81 0 -34C35 -81 112 -22 0 53Z"/>')
 }
}
document.addEventListener('load',e=>{
 const img=e.target
 if(!img.matches?.('.art700 img:first-of-type')||document.body.classList.contains('eco600'))return
 try{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1
 const g=canvas.getContext('2d');g.drawImage(img,0,0,1,1)
 const [r,b,c]=g.getImageData(0,0,1,1).data
 img.closest('.case700')?.style.setProperty('--glow','rgb('+r+' '+b+' '+c+' / .58)')
 }catch{}
},true)

// Installed app lifecycle. Never start audible playback on launch.
const tabs900=new Set(['home','search','all','lists','radio','records','likes','profile95'])
const client900=(()=>{try{
 const key='pwa-instance900'
 if(!localStorage.getItem(key))localStorage.setItem(key,crypto.randomUUID())
 return localStorage.getItem(key)
}catch{return crypto.randomUUID()}})()
let unlock900,screen900,vaultBusy900,previous900=Date.now()
function applyTab900(r){
 if(!r||r.music!==profile?.id)return
 const filter=$('#filter')
 if(filter&&r.q){filter.value=r.q;filter.oninput?.()}
 restore1200(r)
}
function restoreApp900(){
 const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone
 const tab=installed&&onlineMode&&!privateM&&read700('lastTab')
 navigate(tabs900.has(tab)?tab:'home')
 if(installed&&onlineMode&&!privateM&&view===tab&&read700('scroll')?.a===tab)applyTab900(read700('scroll'))
}
function rememberTab900(){
 if(!onlineMode||!profile?.id||privateM||!tabs900.has(view)||arg)return
 store700('scroll',{music:profile.id,a:view,q:view==='search'?($('#filter')?.value||'').slice(0,180):'',...anchor1200()})
}
window.addEventListener('pagehide',rememberTab900)
function resumeCard900(){
 if(privateM||current||!profile||!onlineMode||$('#return900'))return
 const last=state.resume,q=saved75('queue')
 const other=!!last&&(!q||last.client!==client900&&last.time>q.time&&Date.now()-last.time<86400000)&&byId.has(last.id)
 const data=other?last:byId.has(q?.id)?q:last
 const t=byId.get(data?.id)
 if(!t||!data||t.duration&&data.at>=t.duration-2)return

 const el=document.createElement('div')
 el.id='return900'
 el.innerHTML=cover(t)+'<button data-a="'+(other?'resume30':'resume75')+'"><small>'+(other?'Continuar de outro aparelho':'Continuar ouvindo')+' · '+fmt(data.at||0)+'</small><b>'+esc(t.title)+'</b></button>'+btn('dismiss900','×').replace('<button','<button aria-label="Dispensar"')
 $('footer').before(el)
}
function watch900(reg){
 const notify=()=>{if(reg.waiting&&navigator.serviceWorker.controller&&profile&&!document.hidden)island600('Atualização pronta para a próxima abertura.')}
 reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',notify))
 notify()
 document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&navigator.onLine&&Date.now()-previous900>3600000){
 previous900=Date.now();reg.update().catch(()=>{})
 }
 })
}
function update900(reg){
 if(!audio.paused||pocket500.intent||view==='karaoke200'||document.querySelector('dialog.stage[open]'))return toast('Atualização pronta. Feche o app após a sessão para aplicar.')
 rememberTab900();remember75()
 const next=reg.waiting
 if(!next)return
 const timer=setTimeout(()=>toast('Feche as outras janelas do Music para atualizar.'),4000)
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
 clearTimeout(timer)
 if(audio.paused&&!pocket500.intent&&view!=='karaoke200')location.reload()
 },{once:true})
 next.postMessage('activate153')
}
async function device900(d){
 if(!d)return navigate('storage95')
 d.innerHTML='<div class="prefs900"><label>Limite de downloads<select id="cap900">'+[0,256,512,1024,2048,4096,8192].map(n=>'<option value="'+n+'">'+(n?n+' MB':'Espaço disponível')+'</option>').join('')+'</select></label><label><input type="checkbox" id="auto900"> Atualizar favoritas e playlists marcadas</label><small>Enquanto o app estiver aberto, por 30 minutos após desbloquear a sincronização. Usa dados móveis se disponíveis.</small><label><input type="checkbox" id="notice900"> Avisar sobre novos títulos ao abrir</label></div>'+row((read700('pending')?.length?btn('pending1200','Retomar downloads'):'')+btn('sync900','Sincronizar downloads','','hot')+btn('lab95','Preparar viagem'))+'<details><summary>Liberar espaço</summary><p>O cache é temporário. Para apagar músicas salvas, use Gerenciar downloads.</p>'+row(btn('clean120','Limpar cache de áudio')+btn('clean900','Limpar capas temporárias'))+'</details><details><summary>Opções avançadas</summary><p id="report900"></p>'+row(btn('persist900','Proteger armazenamento'))+'</details>'
 prefs2250(d)
 if(navigator.connection?.type){
 const label=document.createElement('label');label.innerHTML='<input type="checkbox"> Baixar apenas em Wi-Fi'
 const input=label.querySelector('input');input.checked=!!read700('wifi');input.onchange=()=>store700('wifi',input.checked)
 d.querySelector('.prefs900').append(label)
 }
 const auto=d.querySelector('#auto900'),cap=d.querySelector('#cap900'),notice=d.querySelector('#notice900')
 auto.checked=!!read700('auto');cap.value=String(read700('cap')||0);notice.checked=!!read700('notice')
 for(const el of [auto,cap,notice])el.disabled=!!privateM
 auto.onchange=()=>{store700('auto',auto.checked);if(!auto.checked)unlock900=null}
 cap.onchange=()=>store700('cap',Number(cap.value))
 notice.onchange=async()=>{
 if(notice.checked&&(!('Notification'in window)||await Notification.requestPermission()!=='granted')){notice.checked=false;toast('Notificações indisponíveis neste aparelho.')}
 store700('notice',notice.checked)
 }
 const safe=await navigator.storage?.persisted?.().catch(()=>false)
 d.querySelector('#report900').textContent=safe?'Armazenamento persistente':'O sistema pode liberar espaço'

}
function wanted900(){
 return tracksFor([...new Set([...likes,...(read700('follow')||[]).flatMap(k=>state[k]?.ids||[])])])
}
async function auto900(){
 const u=unlock900
 if(read700('wifi')&&navigator.connection?.type&&navigator.connection.type!=='wifi')return
 if(low2500||!u||u.owner!==profile?.id||privateM||!read700('auto')||!navigator.onLine||!onlineMode||document.hidden||navigator.connection?.saveData)return
 if(Date.now()>=u.until){unlock900=null;return}
 if(u.busy){u.again=true;return}
 u.busy=true
 try{await u.sync(wanted900())}catch(e){island600(e.message)}
 finally{u.busy=false;if(u.again){u.again=false;auto900()}}
}
async function action900(a,v,b){
 switch(a){
 case 'device900':return device900()
 case 'dismiss900':$('#return900')?.remove();break
 case 'persist900':{const ok=await navigator.storage?.persist?.();if(ok&&$('#report900'))$('#report900').textContent='Armazenamento persistente';toast(ok?'Armazenamento persistente ativo.':'O navegador não concedeu persistência.');break}
 case 'clean900':await caches.delete('music-covers30');toast('Capas temporárias removidas.');return
 case 'follow900':{
 if(privateM)return toast('Indisponível no modo privado.')
 const all=read700('follow')||[],remove=all.includes(v)
 store700('follow',remove?all.filter(k=>k!==v):all.concat(v))
 b.textContent=remove?'Manter offline':'Parar sincronização'
 if(!remove)return device900()
 break}
 case 'batch900':case 'sync900':{
 const items=a==='batch900'?tracksFor(state[v].ids):wanted900()
 if(!items.length)return toast('Escolha favoritas ou marque uma playlist para manter offline.')
 return vault(items[0],items)}
 case 'wake900':return wake900()
 case 'send900':{
 const url=new URL('/',location.origin);url.hash='karaoke=home'
 if(navigator.share)await navigator.share({url:url.href,title:'Symples Karaokê'}).catch(()=>{})
 else{await navigator.clipboard.writeText(url.href);toast('Link copiado.')}
 break}
 }
}
function releaseScreen900(){
 screen900?.release().catch(()=>{});screen900=null
 document.body.classList.remove('awake900')
}
async function wake900(restore=false){
 if(screen900&&!restore){releaseScreen900();return toast('Bloqueio automático restaurado.')}
 try{
 const lock=await navigator.wakeLock.request('screen')
 if(view!=='karaoke200'){await lock.release();return}
 screen900=lock;document.body.classList.add('awake900')
 lock.addEventListener('release',()=>{if(screen900===lock)screen900=null})
 if(!restore)toast('Tela ativa enquanto o Karaokê estiver visível.')
 }catch{releaseScreen900();toast('Este aparelho não permitiu manter a tela ativa.')}
}
function receiveShare900(token){
 history.replaceState({},'',location.pathname)
 const owner=profile?.id
 const ch=new MessageChannel()
 const timer=setTimeout(()=>toast('Compartilhamento expirado. Compartilhe novamente.'),4000)
 ch.port1.onmessage=e=>{
 clearTimeout(timer);ch.port1.close()
 if(owner!==profile?.id)return
 const data=e.data
 if(!data)return toast('Arquivo ou link inválido ou expirado.')
 if(data.file){
 const src=URL.createObjectURL(data.file)
 const d=modal('<h2>Ouvir neste aparelho</h2><p>'+esc(data.file.name)+'</p><audio controls preload="metadata" style="width:100%"></audio><small>Arquivo temporário. Não será enviado ao servidor.</small>')
 const player=d.querySelector('audio');player.src=src;player.onplay=pause500
 d.addEventListener('close',()=>{player.pause();URL.revokeObjectURL(src)},{once:true})
 return
 }
 let url
 try{url=new URL(data.link)}catch{}
 if(!url||url.protocol!=='https:'||!['youtu.be','youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(url.hostname))return toast('Compartilhe um vídeo do YouTube.')
 const d=modal('<h2>Salvar no Karaokê</h2><p>'+esc(url.href)+'</p>'+field('title','Nome da música',data.title||'')+'<button class="hot">Salvar no repertório</button>')
 d.querySelector('.hot').onclick=async ev=>{
 const title=d.querySelector('input').value.trim().slice(0,100)
 if(!title)return toast('Digite o nome da música.')
 const b=ev.currentTarget;b.disabled=true
 try{const k=await init300();await book300(k,'mySave',{link:url.href,title});go300('songs')}catch(err){toast(err.message)}finally{b.disabled=false}
 }
 }
 navigator.serviceWorker?.controller?.postMessage({take900:token},[ch.port2])
}
function ready900(){
 if(!profile||privateM||!onlineMode)return
 if(view==='home'||view==='all')resumeCard900()
 const id=profile.id,last=read700('added')||0
 const added=tracks.filter(t=>+t.added>last)
 if(added.length)store700('added',added.reduce((a,t)=>Math.max(a,+t.added),last))
 if(last&&added.length&&read700('notice')&&window.Notification?.permission==='granted'){
 navigator.serviceWorker?.getRegistration().then(reg=>{
 if(profile?.id===id&&!privateM)reg?.showNotification('Symples Music',{body:added.length===1?'Uma nova faixa na biblioteca':added.length+' novas faixas na biblioteca',tag:'new900',icon:'/music192.png?v=60'}).catch(()=>{})
 }).catch(()=>{})
 }
 auto900()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){rememberTab900();if(current&&!audio.paused)checkpoint();return}
 if(view==='karaoke200'&&!screen900&&document.body.classList.contains('awake900'))wake900(true)
 if(current&&Number.isFinite(audio.duration))audio.ontimeupdate?.()
})
window.addEventListener('online',()=>{if(profile&&onlineMode){island600('Conexão recuperada');auto900()}})
window.addEventListener('offline',()=>{if(profile&&onlineMode)island600('Sem rede · downloads disponíveis no perfil')})
window.addEventListener('storage',e=>{
 if(e.key==='active900'&&e.newValue&&current&&!audio.paused&&!pocket500.bus)pause500()
})
for(const d of decks)d.addEventListener('playing',()=>{
 if(d!==audio||pocket500.bus)return
 try{localStorage.setItem('active900',crypto.randomUUID())}catch{}
})
if('launchQueue'in window)window.launchQueue.setConsumer(({targetURL})=>{
 if(!profile||!targetURL)return
 const url=new URL(targetURL)
 if(url.origin!==location.origin||!url.hash||url.hash===location.hash)return
 const route=new URLSearchParams(url.hash.slice(1)),dest=route.get('music')
 if(route.has('listen')){location.hash=url.hash;location.reload();return}
 if(route.has('take900'))receiveShare900(route.get('take900'))
 else if(route.has('karaoke')&&typeof go300==='function')go300('home')
 else if(dest==='receive')act('connect50','',null)
 else if(dest==='resume'){if(current)stage();else act('resume75','',null)}
 else if(['storage95','likes','search'].includes(dest))navigate(dest)
})
// Follow the finger only after a deliberate vertical drag.
document.addEventListener('touchmove',e=>{
 if(!start60||e.touches.length!==1||motion2500.matches)return
 const {el,x,y}=start60,p=e.touches[0],dy=p.clientY-y
 if(!el.matches('footer,dialog.stage')||el.scrollTop>0||Math.abs(p.clientX-x)>=Math.abs(dy))return
 const move=el.matches('footer')?Math.min(0,dy):Math.max(0,dy)
 if(Math.abs(move)>8){el.style.translate='0 '+Math.round(150*Math.tanh(move/290))+'px';el.classList.add('drag900')}
},{passive:true})
for(const ev of ['touchend','touchcancel'])document.addEventListener(ev,()=>{
 for(const el of document.querySelectorAll('.drag900')){el.style.translate='';el.classList.remove('drag900')}
},true)
window.visualViewport?.addEventListener('resize',()=>{
 document.body.classList.toggle('typing900',visualViewport.height<innerHeight*.77&&document.activeElement.matches('input,textarea'))
})
document.addEventListener('focusout',()=>document.body.classList.remove('typing900'))

// Large libraries are windowed around a stable track anchor.
const row1200=72,manual1200=new Set(),indexCache1200=new WeakMap()
let undoQueue1200,lastRemote1200=0,vault1200=null,scrollFrame1200=0
function virtual1200(items,first){
 const end=Math.min(first+84,items.length)
 return '<div class="window1200" data-first="'+first+'" style="padding-top:'+first*row1200+'px;padding-bottom:'+(items.length-end)*row1200+'px">'+items.slice(first,end).map((t,i)=>song(t,i+first)).join('')+'</div>'
}
function window1200(){
 const el=$('#songs .window1200')
 if(!el||!visible.length)return
 const start=Math.max(0,Math.min(visible.length-84,Math.floor(-el.getBoundingClientRect().top/row1200)-24))
 if(Math.abs(start-Number(el.dataset.first))<12&&start!==0&&start!==visible.length-84||start===+el.dataset.first)return
 const focus=el.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')?document.activeElement:null
 const idx=focus?.closest('.song')?.querySelector('[data-a=play]')?.dataset.v
 if(focus&&idx!==undefined&&(+idx<start||+idx>=start+84))return
 el.outerHTML=virtual1200(visible,start)
 if(focus&&idx!==undefined)document.querySelector('#songs [data-a=play][data-v="'+idx+'"]')?.closest('.song')?.querySelector('[data-a="'+focus.dataset.a+'"]')?.focus({preventScroll:true})
}
addEventListener('scroll',()=>{
 if(!scrollFrame1200)scrollFrame1200=requestAnimationFrame(()=>{scrollFrame1200=0;window1200()})
},{passive:true})
function anchor1200(){
 const rows=[...document.querySelectorAll('#songs .song')]
 const row=rows.find(x=>{const y=x.getBoundingClientRect().top;return y>=72&&y<innerHeight-64})
 return {y:scrollY,anchor:row?.dataset.track,offset:row?.getBoundingClientRect().top,count:rows.length}
}
function restore1200(r){
 const section=$('#songs'),i=r.anchor?visible.findIndex(t=>t.id===r.anchor):-1
 let y=r.y||0
 if(section){
 if(section.querySelector('.window1200')){
 if(i>=0)y=scrollY+section.getBoundingClientRect().top+i*row1200-r.offset
 }else{
 const count=Math.min(visible.length,Math.max(r.count||0,Math.ceil((i+1)/60)*60))
 if(count>60)section.innerHTML=visible.slice(0,count).map((t,n)=>song(t,n)).join('')+(count<visible.length?btn('nextPage','Mostrar mais',count):'')
 const row=section.querySelectorAll('.song')[i]
 if(row)y=scrollY+row.getBoundingClientRect().top-r.offset
 }
 }
 scrollTo({top:y,behavior:'instant'});window1200()
}
function index1200(t){
 const fields=[t.title,t.album,t.artist,t.genre,t.year,t.composer,t.film,t.folder,lyricsEnabled?t.lyrics:'',t.isrc,t.label]
 const prev=indexCache1200.get(t)
 if(prev&&fields.every((v,i)=>v===prev.fields[i]))return prev.value
 const value=clean50(fields.join(' '))
 indexCache1200.set(t,{fields,value});return value
}
function snapshot1200(){undoQueue1200={items:queue.slice(),id:current?.id,pos,manual:[...manual1200]}}
function reorder1200(smart){
 const fixed=t=>manual1200.has(t.id)
 const list=queue.slice(pos+1).filter(t=>!fixed(t))
 const pool=smart?mix120(list):shuffle(list)
 let i=0
 for(let n=pos+1;n<queue.length;n++)if(!fixed(queue[n]))queue[n]=pool[i++]
 changed5000();warm60(queue[pos+1],serial);showQueue()
}
function fault1200(label){
 if(privateM||!profile?.id)return
 store700('faults',[{label,at:Date.now()},...(read700('faults')||[])].slice(0,12))
}

function lock1200(){vault1200=null;unlock900=null}
async function passkey1200(key){
 const create=!!key,entry=create?{}:JSON.parse(localStorage.getItem('key1200'))
 const bytes=n=>crypto.getRandomValues(new Uint8Array(n))
 const salt=create?bytes(32):new Uint8Array(entry.salt)
 const common={challenge:bytes(32),timeout:60000,extensions:{prf:{eval:{first:salt}}}}
 if(create){
 const cred=await navigator.credentials.create({publicKey:{...common,rp:{name:'Symples Music'},user:{id:bytes(32),name:'Downloads locais',displayName:'Symples Music'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{userVerification:'required'}}})
 if(!cred.getClientExtensionResults().prf?.enabled)throw Error('Chave sem suporte PRF. Continue com sua frase.')
 entry.id=[...new Uint8Array(cred.rawId)]
 }
 const proof=await navigator.credentials.get({publicKey:{...common,challenge:bytes(32),userVerification:'required',allowCredentials:[{type:'public-key',id:new Uint8Array(entry.id)}]}})
 const secret=proof.getClientExtensionResults().prf?.results?.first
 if(!secret)throw Error('Use a frase neste aparelho.')
 const k=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['wrapKey','unwrapKey'])
 const iv=create?bytes(12):new Uint8Array(entry.iv)
 if(!create)return crypto.subtle.unwrapKey('raw',new Uint8Array(entry.data),k,{name:'AES-GCM',iv},'AES-GCM',false,['encrypt','decrypt'])
 const wrapped=await crypto.subtle.wrapKey('raw',key,k,{name:'AES-GCM',iv})
 localStorage.setItem('key1200',JSON.stringify({...entry,iv:[...iv],salt:[...salt],data:[...new Uint8Array(wrapped)]}))
}
async function fetch1200(t,get,put,cache,active,button){
 const url='/cinema/music?action=stream&id='+encodeURIComponent(t.id)
 const step=4194304,len=Number(t.bytes),partial=len>step&&!!(t.modified||t.added)
 const signature=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([profile.id,t.id,t.modified||t.added,len])))
 const prefix='/_part1200/'+Array.from(new Uint8Array(signature),n=>n.toString(16).padStart(2,'0')).join('')+'/'
 const pieces=[],keys=[]
 let headers
 for(let start=0;start<Math.max(1,len||0);start+=step){
 if(!active())throw Error('Download pausado. Retome em Downloads e armazenamento.')
 if(read700('wifi')&&navigator.connection?.type&&navigator.connection.type!=='wifi')throw Error('Aguardando Wi-Fi.')
 const end=Math.min(len,start+step)-1,k=prefix+start
 if(partial)keys.push(k)
 if(partial&&await cache.match(k)){
 try{const data=await get(k);if(data.byteLength===end-start+1){pieces.push(data);continue}}catch{}
 }
 const res=await fetch(url,{headers:partial?{Range:'bytes='+start+'-'+end}:{}})
 headers=res.headers
 if(res.status===200){pieces.splice(0,pieces.length,await res.arrayBuffer());break}
 if(!partial||res.status!==206||headers.get('content-range')!=='bytes '+start+'-'+end+'/'+len)throw Error('Download incompleto. Retome em Downloads e armazenamento.')
 const part=await res.arrayBuffer()
 if(part.byteLength!==end-start+1)throw Error('Trecho incompleto.')
 await put(k,part);pieces.push(part)
 if(button)button.textContent='Baixando · '+Math.round(100*(end+1)/len)+'%'
 }
 return {headers:headers||new Headers({'Content-Type':'audio/'+(t.ext==='mp3'?'mpeg':t.ext)}),data:pieces.length===1?pieces[0]:await new Blob(pieces).arrayBuffer(),clean:()=>Promise.all(keys.map(k=>cache.delete(k)))}
}
function bind1200(files,get,put,cache){
 if(privateM||!onlineMode||!profile?.id)return
 const owner=profile.id,until=Date.now()+1800000
 const entries=files.filter(f=>f.owner500===owner&&byId.has(f.id))
 const session={entries,owner,until,has:id=>owner===profile?.id&&Date.now()<until&&entries.some(f=>f.id===id&&f.valid500>Date.now()),
 async url(id){
 const f=entries.find(x=>x.id===id)
 if(session!==vault1200||profile.id!==owner||!session.has(id))throw Error('Desbloqueie novamente.')
 const bytes=await get('/_blob/'+f.ref)
 if(session!==vault1200||profile.id!==owner)throw Error('Sessão encerrada.')
 return URL.createObjectURL(new Blob([bytes],{type:f.type}))
 },
 async remove(id){
 const run=async()=>{
 if(session!==vault1200||owner!==profile.id||Date.now()>=until)throw Error('Desbloqueie novamente.')
 const current=JSON.parse(new TextDecoder().decode(await get('/_index')))
 const f=current.find(x=>x.id===id&&x.owner500===owner)
 if(!f)return
 const next=current.filter(x=>x!==f)
 await put('/_index',new TextEncoder().encode(JSON.stringify(next)))
 await Promise.all(['/_blob/','/_art/'].map(p=>cache.delete(p+f.ref)))
 index700(next);bind1200(next,get,put,cache)
 }
 return navigator.locks?navigator.locks.request('music-downloads900',run):run()
 }}
 vault1200=session
 setTimeout(()=>{if(vault1200?.until===until)lock1200()},1800000)
}
function library1200(){
 if(!vault1200||vault1200.owner!==profile.id||Date.now()>=vault1200.until)return vault(null,null,true)
 const files=vault1200.entries
 const d=modal('<h2>Downloads</h2><p>'+files.length+' faixas · '+Math.ceil(files.reduce((s,t)=>s+(+t.bytes||0),0)/1048576)+' MB · liberadas no player por até 30 min</p>'+row(btn('check1200','Verificar arquivos')+btn('lock1200','Bloquear')+(localStorage.getItem('key1200')?btn('forget1200','Desativar chave local'):''))+'<output role="status"></output>'+field('filterDownloads','Buscar nos downloads','','search')+'<section class="files1200"></section>')
 const draw=()=>{
 const q=clean50(d.querySelector('input').value)
 d.querySelector('section.files1200').innerHTML=files.filter(t=>!q||index1200(t).includes(q)).slice(0,100).map(t=>{
 const lists=Object.entries(state).filter(([k,l])=>k.startsWith('list-')&&l.ids?.includes(t.id)).map(([,l])=>l.name)
 return '<div>'+btn('local1200',t.title,t.id)+btn('remove1200','Remover',t.id)+'<small>'+esc([t.artist,...lists].filter(Boolean).join(' · '))+'</small></div>'
 }).join('')
 }
 d.querySelector('input').oninput=draw;draw()
}

let live1200=null
function stopRoom1200(){
 const room=live1200
 if(!room)return
 if($('#requests1200'))close()
 live1200=null;clearTimeout(room.timer)
 $('#live1200')?.remove()
 return call('live1200',{id:room.id,stop:true}).catch(()=>toast('Sala sem conexão. O convite expira em até uma hora.'))
}
function roomPanel1200(){
 const room=live1200
 if(!room){
 const d=modal('<h2>Ouvir juntos</h2><p>Compartilhe apenas os títulos e artistas de até 100 músicas. Os convidados podem pedir e votar. Você aprova o que entra na fila. A sala dura uma hora e precisa desta tela ativa.</p><label>Repertório<select id="pool1200"><option value="queue">Fila atual</option><option value="likes">Favoritas</option><option value="recent">Adicionadas recentemente</option></select></label>'+row(btn('open1200','Abrir sala','','hot')+btn('connect50','Symples Connect')))
 if(!queue.length)d.querySelector('select').value=likes.length?'likes':'recent'
 return
 }
 modal('<h2>Ouvir juntos</h2><small>Até '+new Date(room.expiry).toLocaleTimeString('pt-BR')+' · '+room.items.length+' músicas</small>'+row(btn('invite1200','Convite da festa','guest','hot')+btn('invite1200','Controle remoto','remote')+btn('endRoom1200','Encerrar sala'))+'<section id="requests1200"></section>')
 requests1200()
}
function requests1200(){
 const target=$('#requests1200'),room=live1200
 if(!target||!room)return
 target.innerHTML='<h3>Pedidos</h3>'+(Array.from(room.votes).sort((a,b)=>b[1].users.size-a[1].users.size).map(([id,v])=>'<article><b>'+esc(room.items[id].title)+'</b><small>'+esc(v.name)+' · '+v.users.size+' voto(s)</small>'+row(btn('accept1200','Adicionar',id)+btn('decline1200','Recusar',id)+btn('mute1200','Silenciar participante',id))+'</article>').join('')||'<p>Os pedidos aparecerão aqui.</p>')
}
async function poll1200(room){
 if(live1200!==room)return
 if(Date.now()>=room.expiry||profile?.id!==room.profile||privateM)return stopRoom1200()
 try{
 if(!document.hidden&&navigator.onLine){
 const playing=(audio.paused?'Pausa · ':'')+(room.items.includes(current)?current.title:'Sessão ao vivo')
 const {events}=await call('live1200',{id:room.id,playing})
 if(live1200!==room)return
 for(const {event,name,n,client} of events){
 if(room.block.has(client))continue
 if(event==='request'||event==='vote'){
 if(!room.items[n])continue
 if(!room.votes.has(n)&&[...room.votes.values()].filter(v=>v.client===client).length>=3)continue
 if(!room.votes.has(n))room.votes.set(n,{name,client,users:new Set()})
 room.votes.get(n).users.add(client);requests1200()
 $('#live1200').textContent='Sala · '+room.votes.size+' pedidos'
 }else if(event==='clap')island600(name+' aplaudiu')
 else if(current){
 if(event==='next')next()
 if(event==='back')begin(Math.max(0,pos-1))
 if(event==='play'&&audio.paused)resume500()
 if(event==='pause')pause500()
 if(event==='volume'){opts.volume=n;configure()}
 }
 }
 room.errors=0
 }
 }catch(e){
 if([401,403,404].includes(e.status))return stopRoom1200()
 room.errors++;if(room.errors===2)toast('Tentando reconectar a sala…')
 }
 if(live1200===room)room.timer=setTimeout(()=>poll1200(room),room.errors?15000:4000)
}
async function invite1200(role){
 const room=live1200
 if(!room)return
 const link=location.origin+'/#listen='+room[role]
 const d=modal('<h2>'+(role==='remote'?'Controle remoto':'Convite da festa')+'</h2><p>'+(role==='remote'?'Quem receber este link poderá controlar o player e o volume. Compartilhe apenas com pessoas de confiança.':'Os convidados verão a seleção da sala e poderão enviar pedidos.')+'</p><div class="qr"></div><input readonly aria-label="Link de acesso" value="'+esc(link)+'"><button class="copy1200">Copiar link</button><button class="share1200">Compartilhar</button>'+btn('room1200','Voltar à sala'))
 d.querySelector('.copy1200').onclick=()=>navigator.clipboard.writeText(link).then(()=>toast('Link copiado.')).catch(()=>d.querySelector('input').select())
 d.querySelector('.share1200').hidden=!navigator.share
 d.querySelector('.share1200').onclick=()=>navigator.share({title:'Symples Music',url:link}).catch(()=>{})
 return qr1200(d,link)
}
async function qr1200(d,link){
 if(!window.qrcode)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/play-qr.js';s.onload=resolve;s.onerror=()=>reject(Error('QR indisponível. Use o link.'));document.head.append(s)})
 const code=qrcode(0,'M');code.addData(link);code.make();d.querySelector('.qr').innerHTML=code.createImgTag(4,4)
}
async function guest1200(token){
 const client=crypto.randomUUID()
 main.innerHTML='<p>Entrando na sala…</p>'
 const send=(event,n)=>api('music',{action:'guest1200',token,event,n,client,name:$('#guest1200')?.value})
 try{
 const data=await send()
 main.innerHTML='<section class="guest1200"><small>SYMPLES MUSIC</small><h1>'+(data.remote?'Controle remoto':'Ouvir juntos')+'</h1><output aria-live="polite"></output>'+field('guest','Seu nome','','text').replace('<input','<input id="guest1200" maxlength="28"')+(data.remote?'<div><button data-op="back">Anterior</button><button data-op="play">Ouvir</button><button data-op="pause">Pausar</button><button data-op="next">Próxima</button><label>Volume<input type="range" min="0" max="1" step=".05"></label></div>':'')+'<button data-op="clap">Aplaudir</button><button data-op="refresh">Atualizar</button>'+data.labels.map((label,i)=>'<article><b>'+esc(label)+'</b><button data-op="request" data-n="'+i+'">Pedir</button><button data-op="vote" data-n="'+i+'">Votar</button></article>').join('')+'</section>'
 const status=main.querySelector('output')
 status.textContent=data.playing
 const submit=async(op,n)=>{try{const r=await send(op==='refresh'?undefined:op,n);status.textContent=op==='refresh'?r.playing:'Enviado · '+r.playing}catch(e){status.textContent=e.message}}
 main.onclick=e=>{if(e.target.dataset.op)submit(e.target.dataset.op,+e.target.dataset.n)}
 const volume=main.querySelector('[type=range]');if(volume)volume.onchange=()=>submit('volume',+volume.value)
 }catch(e){main.innerHTML='<h2>Sala indisponível</h2><p>'+esc(e.message)+'</p><a href="/">Abrir o Music</a>'}
}
async function act1200(a,v,b){
 switch(a){
 case 'carLikes1200':{
 const pool=tracksFor(likes);if(!pool.length)return toast('Ainda não há favoritas.')
 playQueue(pool);if(current){stage();const d=$('dialog.stage[open]');d.classList.add('car120');car500(d)}break}
 case 'queuePage1200':return showQueue(+v)
 case 'handoff1200':{
 if(!current||privateM||!onlineMode)return toast('Use um perfil online fora do modo privado.')
 await call('handoff50',{send:true,ids:queue.slice(pos,pos+500).map(t=>t.id),position:audio.currentTime,repeat,source:active700?.key})
 pause500()
 const d=modal('<h2>Transferir reprodução</h2><p>Leia no outro aparelho e confirme no mesmo perfil em até 10 minutos. Até 500 faixas.</p><div class="qr"></div>'+btn('close','Concluir'))
 await qr1200(d,location.origin+'/#music=receive');break}
 case 'room1200':return roomPanel1200()
 case 'open1200':{
 if(!onlineMode||privateM||profile.kids)return toast('Entre em um perfil adulto online.')
 const pool=$('#pool1200').value
 const items=[...new Set(pool==='queue'?queue.slice(pos):pool==='likes'?tracksFor(likes):tracks)].slice(0,100)
 if(!items.length)return toast('Escolha uma seleção com músicas.')
 const data=await call('live1200',{start:true,labels:items.map(t=>[t.title,t.artist].filter(Boolean).join(' · ').slice(0,120))})
 live1200={...data,items,errors:0,profile:profile.id,block:new Set(),votes:new Map()}
 document.body.insertAdjacentHTML('beforeend',btn('room1200','Sala ativa').replace('<button','<button id="live1200"'))
 poll1200(live1200);return roomPanel1200()}
 case 'invite1200':return invite1200(v)
 case 'endRoom1200':await stopRoom1200();return close()
 case 'accept1200':case 'decline1200':case 'mute1200':{
 const room=live1200;if(!room?.votes.has(+v))return
 if(a==='mute1200')room.block.add(room.votes.get(+v).client)
 if(a==='accept1200'){
 const t=room.items[+v]
 if(!current)playQueue([t]);else{snapshot1200();manual1200.add(t.id);queue.push(t);changed5000();refresh503()}
 }
 room.votes.delete(+v);requests1200();$('#live1200').textContent='Sala · '+room.votes.size+' pedidos';break}
 case 'library1200':return library1200()
 case 'local1200':return playQueue(tracksFor([v]))
 case 'remove1200':if(confirm('Remover a cópia local? A música continuará no catálogo.')){await vault1200.remove(v);return library1200()}break
 case 'lock1200':lock1200();return close()
 case 'forget1200':localStorage.removeItem('key1200');return toast('Chave removida deste app. Use a frase.')
 case 'pending1200':{const items=tracksFor(read700('pending')||[]);if(items.length)return vault(items[0],items);return toast('Nenhum download pendente.')}
 case 'check1200':{
 const output=b.closest('dialog').querySelector('output'),bad=[]
 const session=vault1200
 for(const [i,t] of session.entries.entries()){
 if(!b.isConnected||session!==vault1200)return
 output.textContent='Verificando '+(i+1)+' de '+session.entries.length
 try{URL.revokeObjectURL(await session.url(t.id))}catch{bad.push(t.id)}
 }
 output.textContent=bad.length?bad.length+' cópia(s) indisponíveis.':'Todas as cópias foram lidas.'
 if(bad.length){b.textContent='Reparar cópias';b.dataset.a='repairFiles1200';b.dataset.v=JSON.stringify(bad)}
 break}
 case 'repairFiles1200':{const items=tracksFor(JSON.parse(v));if(!items.length)return;return vault(items[0],items,'repair')}
 case 'smart1200':snapshot1200();return reorder1200(true)
 case 'undo1200':{
 const saved=undoQueue1200
 if(!saved||saved.id!==current?.id)return read700('queues4000')?.length?actions4000('queues4000'):toast('Nenhuma alteração recente para desfazer.')
 queue=saved.items;pos=saved.pos;manual1200.clear();saved.manual.forEach(id=>manual1200.add(id));undoQueue1200=null;remember75();return showQueue()}
 case 'health1200':return health1200()
 case 'repair1200':{
 await caches.delete('music-covers30');clearCache60()
 localStorage.removeItem('first60-'+profile.id)
 await navigator.serviceWorker?.getRegistration().then(reg=>reg?.update()).catch(()=>{})
 toast('Capas e índice temporários serão renovados. Downloads preservados.');break}
 }
}
async function health1200(){
 const reg=await navigator.serviceWorker?.getRegistration()
 const list=[['Versão','6500.0'],['Vinyl',stats5000.mode],['Renderização',stats5000.fps?stats5000.fps+' FPS · '+stats5000.ms+' ms por quadro':'Sem medição'],['Primeira tela',stats5000.ready+' ms'],['Início do áudio',stats5000.audio?stats5000.audio+' ms':'Sem medição'],['Energia',low2500?'Bateria baixa':economical2500()?'Efeitos reduzidos':'Normal'],['Sessão de áudio',interrupted2500?'Interrompida':navigator.audioSession?.state==='active'?'Ativa':audio.paused?'Pausada':'Reproduzindo'],['Atualização',reg?.waiting?'Pendente':reg?.active?'Ativa':'Sem registro'],['Saída',nativePlayback?'Direta':'Estúdio'],['Controles de mídia',navigator.mediaSession?'Disponíveis':'Indisponíveis'],['Rede',navigator.onLine?'Online':'Offline'],['Reserva',hot60.size+' / '+depth500()],['Recuperações',pocket500.restarts],['Esperas',pocket500.stalls],['Downloads',vault1200?.entries.length||'Bloqueados']]
 const d=modal('<h2>Diagnóstico e desempenho</h2><dl class="stats1200">'+list.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><details><summary>Eventos recentes</summary>'+(read700('faults')||[]).map(x=>'<p>'+new Date(x.at).toLocaleTimeString('pt-BR')+' · '+esc(x.label)+'</p>').join('')+'</details>'+row(btn('pocket500','Reprodução em segundo plano')+btn('repair1200','Reparar cache')+btn('device900','Downloads e armazenamento')))
}
let announced1200=0
function motion1200(open){
 const motion=globalThis.SymplesUI
 const cover=motion?.snapshot($('#now .cover'))
 open()
 const stage=$('dialog.stage[open]')
 if(!motion?.land(cover,stage?.querySelector('.jacket60 .cover')))motion?.play(stage?.querySelector('.deck60'),'rise')
 motion?.play(stage?.querySelector('h2'),'enter',45)
}
function collapseStageUI(d){
 const motion=globalThis.SymplesUI
 const cover=motion?.snapshot(d.querySelector('.jacket60 .cover'))
 dismiss75(d)
 if(!d.open)motion?.land(cover,$('#now .cover'))
}

// Music 2250. Offline preferences stay inside the encrypted download vault.
let offline2250=null
const key2250=owner=>'/_library2250/'+encodeURIComponent(owner)
const bytes2250=value=>new TextEncoder().encode(JSON.stringify(value))
async function saved2250(owner,get,cache){
 const k=key2250(owner)
 return (await cache.match(k))?JSON.parse(new TextDecoder().decode(await get(k))):{}
}
async function snapshot2250(owner,files,put,previous={}){
 if(owner!==profile?.id||previous.pending?.length)return
 const ids=new Set(files.filter(f=>f.owner500===owner).map(f=>f.id))
 const lists={}
 for(const [k,v] of Object.entries(state)){
  if(!k.startsWith('list-')||!Array.isArray(v?.ids))continue
  const kept=v.ids.filter(id=>ids.has(id))
  if(kept.length)lists[k]={name:v.name,ids:kept}
 }
 await put(key2250(owner),bytes2250({lists,likes:likes.filter(id=>ids.has(id))}))
}
async function open2250(files,get,put,cache){
 offline2250=null
 const owner=files[0]?.owner500
 if(!owner||!files.every(f=>f.owner500===owner))return
 const saved=await saved2250(owner,get,cache)
 const valid=new Set(files.map(f=>f.id))
 for(const [k,v] of Object.entries(saved.lists||{})){
  const ids=v.ids.filter(id=>valid.has(id))
  if(ids.length)state[k]={name:v.name,ids}
 }
 likes=(saved.likes||[]).filter(id=>valid.has(id))
 const update=async (value,baseline=likes)=>{
  const old=new Set(baseline),next=new Set(value)
  const changed=[...valid].filter(id=>old.has(id)!==next.has(id))
  const run=async()=>{
   if(offline2250!==update||onlineMode||!await cache.match('/_index'))throw Error('Abra os downloads novamente.')
   const latest=await saved2250(owner,get,cache)
   const pending=new Map(latest.pending||[])
   for(const id of changed)pending.set(id,next.has(id))
   await put(key2250(owner),bytes2250({...latest,likes:value,pending:[...pending]}))
  }
  await (navigator.locks?navigator.locks.request('music-downloads900',run):run())
  toast('Favoritas salvas. Para sincronizar, desbloqueie os downloads no perfil online.')
 }
 offline2250=update
}
async function sync2250(owner,get,put,cache,files){
 if(!owner||privateM||!onlineMode)return
 const run=async()=>{
  const data=await saved2250(owner,get,cache)
  if(owner!==profile?.id||privateM)return
  if(!data.pending?.length)return files?snapshot2250(owner,files,put,data):undefined
  const merged=new Set(likes)
  for(const [id,add] of data.pending)if(!add||byId.has(id))add?merged.add(id):merged.delete(id)
  const value=[...merged]
  await call('state',{key:'likes',value})
  if(owner!==profile?.id||privateM)return
  likes=state.likes=value
  paintFavoritesFluid(likes)
  const remaining=data.pending.filter(([id,add])=>add&&!byId.has(id))
  if(files&&!remaining.length)await snapshot2250(owner,files,put)
  else await put(key2250(owner),bytes2250({...data,pending:remaining}))
  toast('Favoritas sincronizadas')
 }
 return navigator.locks?navigator.locks.request('music-downloads900',run):run()
}
function buzz2250(n){
 if(navigator.userActivation?.isActive&&!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate?.(n)
}
function prefs2250(d){
 const box=d.querySelector('.prefs900')
 if(!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches){
  const tip=document.createElement('small')
  tip.textContent=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?'No Safari, abra Compartilhar e escolha Adicionar à Tela de Início.':'Para instalar, abra o menu do navegador e escolha Instalar aplicativo ou Adicionar à tela inicial.'
  box.append(tip)
 }
 const note=document.createElement('small')
 note.textContent='As favoritas offline sincronizam ao desbloquear a biblioteca com internet.'
 box.append(note)
}
function stage2250(d){
 const box=d.querySelector('.extras60')
 const clock=document.createElement('time')
 clock.className='clock2250'
 const tick=()=>{clock.textContent=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
 const bed=document.createElement('button')
 bed.textContent='Cabeceira'
 const show=on=>{
  d.classList.toggle('bed2250',on)
  bed.setAttribute('aria-pressed',String(on))
  if(on){box.open=false;tick();d.scrollTop=0}
 }
 bed.onclick=()=>show(true)
 clock.onclick=()=>show(false)
 clock.title='Voltar ao player';clock.setAttribute('aria-label','Voltar ao player')
 clock.tabIndex=0;clock.setAttribute('role','button')
 clock.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')show(false)}
 bed.className='bedButton3000';box.querySelector('summary').after(bed);d.append(clock)
 const tools=document.createElement('div')
 tools.className='bedTools3000'
 tools.innerHTML=(opts.vinyl?cover(current):'')+'<progress aria-label="Progresso da faixa" max="1"></progress>'+btn('wake900','Tela ativa')
 d.append(tools)
 const progress=()=>{if(d.classList.contains('bed2250'))tools.firstChild.value=audio.currentTime/audio.duration||0}
 audio.addEventListener('timeupdate',progress)
 d.addEventListener('close',()=>audio.removeEventListener('timeupdate',progress),{once:true})
 let interval
 const align=()=>{
  clearTimeout(interval)
  if(!document.hidden&&d.open&&d.classList.contains('bed2250')){
   tick();interval=setTimeout(align,60050-Date.now()%60000)
  }
 }
 bed.addEventListener('click',align)
 document.addEventListener('visibilitychange',align)
 d.addEventListener('close',()=>{clearTimeout(interval);document.removeEventListener('visibilitychange',align)},{once:true})
 if(bedNext2250){show(true);bedNext2250=false;align()}
 if(!economical2500()){
  d.querySelector('.deck60').animate?.([{opacity:.25,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:320,easing:'ease-out'})
 }
}
let bedNext2250=false
const wide2250=matchMedia('(orientation: landscape) and (pointer: coarse)')
wide2250.addEventListener?.('change',e=>{
 const d=$('dialog.stage[open]')
 if(!d||!current||!e.matches||!read700('live2250')||opts.vinyl||d.matches('.car120,.bed2250,.frame75'))return
 opts.vinyl=true;stage();buzz2250(10)
})
// Fine scrubbing uses a moving anchor so changing speed never jumps the track.
let fine2250
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('#seek,.seek60')
 if(!el||!current||!Number.isFinite(audio.duration)||read700('fine2250')===false||!e.isPrimary)return
 fine2250={el,id:e.pointerId,y:e.clientY,x:e.clientX,seq:serial}
},{capture:true})
document.addEventListener('pointermove',e=>{
 const f=fine2250
 if(!f||e.pointerId!==f.id||f.seq!==serial||!f.el.isConnected)return
 const delta=Math.abs(f.y-e.clientY)
 if(delta>=36||f.active){
  if(!f.active){f.at=audio.currentTime;f.active=true;buzz2250(6)}
  const speed=delta>95?.05:delta>36?.2:1
  f.at=Math.max(0,Math.min(audio.duration,f.at+(e.clientX-f.x)*audio.duration*speed/Math.max(1,f.el.clientWidth)))
  seekMedia(f.at);f.el.value=f.at
  f.el.setAttribute('aria-valuetext',fmt(f.at))
 }
 f.x=e.clientX
},true)
document.addEventListener('input',e=>{
 const f=fine2250
 if(f?.active&&e.target===f.el&&f.seq===serial){e.stopImmediatePropagation();f.el.value=f.at}
},true)
for(const ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,e=>{
 if(e.pointerId===fine2250?.id){fine2250.el.removeAttribute('aria-valuetext');fine2250=null}
},true)
let swipe2250
document.addEventListener('touchstart',e=>{
 swipe2250=null
 if(e.touches.length!==1||!current||read700('swipe4000')==='off'||!e.target.closest('.deck60,#now')||e.target.closest('input,select'))return
 swipe2250={el:e.target.closest('.deck60,#now'),x:e.touches[0].clientX,y:e.touches[0].clientY}
},{passive:true})
document.addEventListener('touchmove',e=>{
 const s=swipe2250
 if(!s||e.touches.length!==1||motion2500.matches||economical2500())return
 const dx=e.touches[0].clientX-s.x,dy=e.touches[0].clientY-s.y
 if(Math.abs(dx)>Math.abs(dy)*2){
  s.el.classList.add('tracking2500')
  s.el.style.translate=72*Math.tanh(dx/120)+'px'
 }
},{passive:true})
for(const ev of ['touchend','touchcancel'])document.addEventListener(ev,()=>{
 if(swipe2250){swipe2250.el.classList.remove('tracking2500');swipe2250.el.style.translate=''}
 swipe2250=null
},true)
navigator.connection?.addEventListener?.('change',()=>{if(profile&&onlineMode)auto900()})
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&profile&&onlineMode){
  if(current)updatePosition(true)
  if(unlock900&&!unlock900.busy)auto900()
 }
})
let edge2250
document.addEventListener('touchstart',e=>{
 edge2250=null
 const p=e.touches[0]
 if(!p||p.clientX<20||p.clientX>42||e.touches.length!==1||!matchMedia('(display-mode: standalone)').matches||navigator.standalone||!history.state?.back||!profile?.id||history.state.music!==profile.id||$('dialog[open]'))return
 if(e.target.closest('button,a,input,select,textarea,.song,nav,footer,[contenteditable]')||!main.contains(e.target))return
 for(let el=e.target;el&&el!==main;el=el.parentElement)if(el.scrollWidth>el.clientWidth+2&&/auto|scroll/.test(getComputedStyle(el).overflowX))return
 edge2250={x:p.clientX,y:p.clientY,view}
},{passive:true})
document.addEventListener('touchcancel',()=>edge2250=null)
document.addEventListener('touchend',e=>{
 const p=e.changedTouches[0],s=edge2250
 edge2250=null
 if(s&&view===s.view&&p.clientX-s.x>90&&Math.abs(p.clientY-s.y)<36&&history.state?.back&&!$('dialog[open]')){
  buzz2250(8);history.back()
 }
},{passive:true})

// Run animations only while their player is active. A paused player repaints on input.
const motion2500=matchMedia('(prefers-reduced-motion: reduce)')
let low2500=false
function economical2500(){
 return motion2500.matches||low2500||document.body.classList.contains('eco600')
}
function refresh2500(){
 if(profile)economy600()
 document.querySelector('dialog.stage[open]')?.dispatchEvent(new Event('refresh2500'))
}
motion2500.addEventListener?.('change',refresh2500)
navigator.connection?.addEventListener?.('change',refresh2500)
if(navigator.getBattery)navigator.getBattery().then(battery=>{
 const change=()=>{
  const saving=!battery.charging&&battery.level<=(low2500 ? .25 : .2)
  if(low2500===saving)return
  low2500=saving
  if(saving&&navigator.onLine)fetch60?.abort()
  refresh2500()
 }
 battery.addEventListener('chargingchange',change)
 battery.addEventListener('levelchange',change)
 change()
}).catch(()=>{})
function render2500(dialog,paint,scene){
 let timeout,raf,ended=false,painted=false
 const listeners=[]
 function cancel(){clearTimeout(timeout);cancelAnimationFrame(raf)}
 function finish(){
  if(ended)return
  ended=true;cancel()
  for(const [target,type] of listeners)target.removeEventListener(type,wake)
 }
 function watch(target,type){target.addEventListener(type,wake);listeners.push([target,type])}
 function draw(){
  if(ended||!dialog.open)return finish()
  if(document.hidden)return
  const reduced=economical2500()
  const simple=dialog.matches('.bed2250,.car120')
  if(scene&&(simple||painted&&(audio.paused||reduced)))return
  paint();painted=true
  if(audio.paused||audio.ended||simple||scene&&reduced)return
  timeout=setTimeout(()=>{raf=requestAnimationFrame(draw)},scene?65:reduced?185:70)
 }
 function wake(){
  cancel()
  if(!document.hidden&&!ended)raf=requestAnimationFrame(draw)
 }
 for(const type of ['input','click','refresh2500','toggle'])watch(dialog,type)
 for(const deck of decks)for(const type of ['playing','pause','ended','seeked','loadedmetadata','durationchange','ratechange'])watch(deck,type)
 watch(document,'visibilitychange');watch(window,'pageshow');watch(window,'resize')
 dialog.addEventListener('close',finish,{once:true})
 draw()
}

// Decode only visible offline artwork. Limit simultaneous decryptions, and
// release blob URLs once the last image using them has left the viewport.
let disposeCovers2500
function covers2500(files,get){
 disposeCovers2500?.()
 const byFile=new Map(files.map(file=>[String(file.id),file]))
 const active=new Map(),pool=new Map(),pending=new Set()
 let busy=0,closed=false
 const selector='img[data-art2500]'
 function release(img){
  const item=active.get(img)
  if(!item)return
  active.delete(img);item.images.delete(img);img.removeAttribute('src')
  if(!item.images.size){
   pending.delete(item)
   if(item.src)URL.revokeObjectURL(item.src)
   pool.delete(item.file.id)
  }
 }
 function pump(){
  while(!closed&&busy<3&&pending.size){
   const item=pending.values().next().value
   pending.delete(item);busy++
   const f=item.file
   Promise.resolve().then(()=>get('/_art/'+f.ref)).then(bytes=>{
    if(closed||!item.images.size||onlineMode)return
    item.src=URL.createObjectURL(new Blob([bytes],{type:f.artwork}))
    for(const img of item.images)img.src=item.src
   }).catch(()=>{}).finally(()=>{busy--;pump()})
  }
 }
 function show(img){
  if(closed||!img.isConnected||active.has(img))return
  const file=byFile.get(img.dataset.art2500)
  if(!file?.artwork||file.valid500<=Date.now())return
  let item=pool.get(file.id)
  if(!item){
   item={file,images:new Set()}
   pool.set(file.id,item);pending.add(item)
  }
  item.images.add(img);active.set(img,item)
  if(item.src)img.src=item.src
  pump()
 }
 const io=window.IntersectionObserver?new IntersectionObserver(entries=>{
  for(const e of entries)e.isIntersecting?show(e.target):release(e.target)
 },{rootMargin:'180px'}):null
 function visit(node,add){
  if(node.nodeType!==1)return
  function handle(img){
   if(add){if(io)io.observe(img);else show(img)}
   else{io?.unobserve(img);release(img)}
  }
  if(node.matches(selector))handle(node)
  node.querySelectorAll(selector).forEach(handle)
 }
 const observer=new MutationObserver(rows=>{
  for(const row of rows){
   for(const n of row.removedNodes)visit(n,false)
   for(const n of row.addedNodes)visit(n,true)
  }
 })
 observer.observe(document.body,{childList:true,subtree:true})
 visit(document.body,true)
 disposeCovers2500=()=>{
  closed=true;observer.disconnect();io?.disconnect()
  for(const img of active.keys())release(img)
  pending.clear();byFile.clear();disposeCovers2500=null
 }
}

// The system owns audio focus. Never issue play() after a route change or
// interruption. Recover the graph only if the media element is still playing.
let routeTimer2500,interrupted2500=false
function audioState2500(){
 const interrupted=navigator.audioSession?.state==='interrupted'||ctx?.state==='interrupted'
 if(interrupted===interrupted2500)return
 interrupted2500=interrupted
 if(!current)return
 if(interrupted){
  remember75()
  clearTimeout(pocket500.stall)
  clearTimeout(pocket500.retry);pocket500.retry=null
  fault1200('Áudio interrompido pelo sistema')
 }else{
  if(pocket500.intent&&!audio.paused&&ctx?.state==='suspended')ctx.resume().catch(()=>{})
  if(pocket500.intent&&pocket500.recovering&&navigator.onLine)recover500()
  syncMedia(true)
 }
}
navigator.audioSession?.addEventListener?.('statechange',audioState2500)
navigator.mediaDevices?.addEventListener?.('devicechange',()=>{
 clearTimeout(routeTimer2500)
 routeTimer2500=setTimeout(()=>{
  if(!current)return
  remember75()
  if(!interrupted2500&&pocket500.intent&&!audio.paused&&ctx?.state==='suspended')ctx.resume().catch(()=>{})
  syncMedia(true)
 },400)
})
document.addEventListener('freeze',()=>{
 remember75()
 rememberTab900()
 fetch60?.abort()
})
document.addEventListener('resume',()=>{audioState2500();restoreOutput()})

function applyNight3000(){
 scheduleNight5000()
 const hour=new Date().getHours()
 const black=read700('autoNight5000')?hour>=21||hour<6:!!read700('night2250')
 document.body.classList.toggle('night2250',black)
 document.body.classList.toggle('night75',!black&&(read700('low3000')??(localStorage.getItem('night75')==='true')))
}
function setNight3000(v){
 if(privateM)return
 store700('autoNight5000',v==='auto')
 store700('night2250',v==='black')
 store700('low3000',v==='low')
 applyNight3000()
}
function appearance3000(d){
 d.insertAdjacentHTML('beforeend','<label>Modo noturno<select name="night"><option value="off">Desligado</option><option value="low">Luz baixa</option><option value="black">Preto OLED</option><option value="auto">OLED automático · 21h às 6h</option></select></label>'+btn('custom95','Personalizar início'))
 const night=d.querySelector('[name=night]')
 night.disabled=!!privateM
 night.value=read700('autoNight5000')?'auto':read700('night2250')||saved75('theme403')==='oled'?'black':document.body.classList.contains('night75')?'low':'off'
 night.onchange=()=>{
  if(saved75('theme403')==='oled'){localStorage.setItem(journalKey75('theme403'),JSON.stringify('classic'));appearance50()}
  setNight3000(night.value)
 }
 for(const [key,label] of [['live2250','Vinyl ao girar o celular'],['fine2250','Ajuste fino ao afastar o dedo']]){
  const el=document.createElement('label'),i=document.createElement('input')
  i.type='checkbox';i.disabled=!!privateM;i.checked=read700(key)??(key==='fine2250')
  i.onchange=()=>{store700(key,i.checked);buzz2250(8)}
  el.append(label,i);d.append(el)
 }
}
function modes3000(){
 modal('<h2>Modos de reprodução</h2>'+row((current?btn('cinema6000','Cinema')+btn('tv6000','Modo TV')+btn('car120','Carro')+btn('focus4000','Concentração')+btn('pip120','Miniplayer flutuante') :'')+(!current?btn('timer3000','Temporizador'):''))+'<details><summary>Ambiente</summary>'+row(btn('spaces','Cenário')+(current?btn('frame75','Exposição')+btn('display120','Galeria em outra janela')+btn('poster120','Exportar pôster'):''))+'</details>')
}
function timer3000(){
 const remaining=Math.ceil((sleepEnd60-Date.now())/60000)
 const d=modal('<h2>Temporizador</h2>'+(remaining>0?'<p>Restam '+remaining+' min</p>':sleepTracks120?'<p>Faixas restantes · '+sleepTracks120+'</p>':'')+row(btn('focus120','Pausar em 25 min')+(current?btn('end120','Após esta faixa','1')+btn('end120','Após 3 faixas','3')+btn('end120','Fim do álbum','album'):''))+'<form><label>Minutos<input type="number" min="1" max="1440" required value="30"></label><button type="submit" class="hot">Programar pausa</button></form>'+btn('end120','Cancelar temporizador','0'))
 d.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const m=d.querySelector('input').valueAsNumber
  sleep60(m);close();toast('Pausa programada em '+m+' min')
 }
}
function organize3000(d){
 if(d.classList.contains('vinyl')){
  void mount4000(d)
  if(matchMedia('(min-width: 1000px) and (pointer: fine)').matches){
   let timeout
   const wake=()=>{
    d.classList.remove('exhibit4000');clearTimeout(timeout)
    if(d.open&&!audio.paused&&!economical2500())timeout=setTimeout(()=>{
     if(d.open&&!audio.paused&&!d.matches('.bed2250,.car120,.frame75')&&!d.querySelector('.extras60').open)d.classList.add('exhibit4000')
    },7000)
   }
   for(const type of ['pointermove','pointerdown','keydown','focusin'])d.addEventListener(type,wake)
   const media=audio
   for(const type of ['play','pause'])media.addEventListener(type,wake)
   d.addEventListener('close',()=>{clearTimeout(timeout);for(const type of ['play','pause'])media.removeEventListener(type,wake)},{once:true})
   wake()
  }
 }
 const box=d.querySelector('.extras60'),more=document.createElement('div'),toggle=document.createElement('button')
 more.className='advanced3000';more.hidden=true
 toggle.textContent=d.classList.contains('vinyl')?'Personalizar toca-discos':'Mais ajustes';toggle.setAttribute('aria-expanded','false')
 toggle.onclick=()=>{more.hidden=!more.hidden;toggle.setAttribute('aria-expanded',String(!more.hidden))}
 const primary=box.querySelector('.row')
 more.append(primary.querySelector('[data-a=notes75]'),primary.querySelector('[data-a=k300]'))
 for(const el of [...box.children])if(el!==primary&&!el.matches('summary,.bedButton3000'))more.append(el)
 if(d.classList.contains('vinyl'))panel5000(d,more)
 if(d.classList.contains('vinyl'))more.insertAdjacentHTML('afterbegin',row(btn('disc95','Cor do vinil')+btn('controls30','Som e reprodução')))
 box.append(toggle,more)
}

// Load optional renderers only when the corresponding screen needs them.
const stats5000={mode:'Leve',fps:0,ms:0,ready:0,audio:0}
let playStart5000=0
for(const media of decks)media.addEventListener('playing',()=>{
 if(media===audio&&playStart5000){stats5000.audio=Math.round(performance.now()-playStart5000);playStart5000=0}
})
const scripts4000=new Map()
function script4000(src,integrity){
 if(scripts4000.has(src))return scripts4000.get(src)
 const p=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  if(integrity){script.crossOrigin='anonymous';script.integrity=integrity;script.referrerPolicy='no-referrer'}
  script.src=src;script.onload=()=>resolve()
  script.onerror=()=>{scripts4000.delete(src);script.remove();reject(Error('Não foi possível carregar o módulo. Tente novamente.'))}
  document.head.append(script)
 })
 scripts4000.set(src,p);return p
}
function eligible4000(){
 return !navigator.standalone&&!matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)').matches&&
  matchMedia('(min-width: 1000px) and (pointer: fine)').matches&&!economical2500()&&!navigator.connection?.saveData&&
  !read700('lite4000')&&typeof WebGL2RenderingContext!=='undefined'
}
let renderer5000
function mount4000(d){
 const standalone=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)')
 const wide=matchMedia('(min-width: 1000px) and (pointer: fine)')
 const eligible=()=>d.open&&!document.hidden&&eligible4000()&&!d.matches('.bed2250,.car120,.frame75')
 let loading=false,retry=0,attempt=0
 const check=async()=>{
  if(!d.open||document.hidden)return
  if(!eligible()){renderer5000?.dispose();renderer5000=null;stats5000.mode='Leve';return}
  if(loading||renderer5000?.dialog===d)return
  loading=true
  try{
   if(!window.StudioThree5000)await script4000('/vinyl4000.js?v=5000')
   if(!eligible())return
   if(renderer5000)renderer5000.attach(d,check)
   else renderer5000=turntable4000(d,window.StudioThree5000,check)
  }catch{stats5000.mode='Leve';d.dataset.renderer='lite'}
  finally{loading=false}
 }
 const recover=()=>{renderer5000=null;stats5000.mode='Leve';if(attempt++<2)retry=setTimeout(check,1200)}
 d.recover5000=recover
 const events=[[wide,'change'],[standalone,'change'],[window,'online'],[d,'refresh2500'],[document,'visibilitychange']]
 for(const [el,k] of events)el.addEventListener(k,check)
 const observer=new MutationObserver(check)
 observer.observe(d,{attributes:true,attributeFilter:['class']})
 observer.observe(document.body,{attributes:true,attributeFilter:['class']})
 d.addEventListener('close',()=>{
  clearTimeout(retry);observer.disconnect()
  for(const [el,k] of events)el.removeEventListener(k,check)
  if(renderer5000?.dialog===d){renderer5000.dispose();renderer5000=null}
 },{once:true})
 void check()
}
const links4000={likes:'Favoritas',recent:'Histórico',offline:'Baixados',lists:'Playlists',radio:'Rádio',records:'Álbuns',studio75:'Experiências',dna:'DNA musical',stories4000:'Retrospectivas',theme50:'Aparência',controls:'Som e reprodução',device900:'Downloads e armazenamento',connect50:'Symples Connect',health1200:'Diagnóstico',timer3000:'Temporizador',mix2000:'Sessão sob medida',room1200:'Ouvir juntos',karaoke200:'Karaokê',report2000:'Saúde da biblioteca'}
function savedForLaterBR(){
 const saved=read700('chartBR')
 if(!Array.isArray(saved)||!saved.length)return
 const section=document.createElement('details')
 section.className='filters501'
 section.innerHTML='<summary>Para depois</summary>'
 for(const t of saved){
  if(!String(t?.url).startsWith('https://music.apple.com/'))continue
  const line=document.createElement('p'),link=document.createElement('a')
  link.href=t.url;link.target='_blank';link.rel='noopener noreferrer'
  link.textContent=t.name+' · '+t.artistName+' ↗'
  const remove=document.createElement('button')
  remove.textContent='Remover'
  remove.setAttribute('aria-label','Remover de Para depois · '+t.name)
  remove.onclick=()=>{
   store700('chartBR',(read700('chartBR')||[]).filter(x=>x.url!==t.url))
   line.remove()
   if(section.children.length===1)section.remove()
  }
  line.className='row'
  line.append(link,remove);section.append(line)
 }
 if(section.children.length>1)main.append(section)
}
function search4000(value){
 const q=clean50(value.trim()),root=$('#links4000')
 if(!q){
  const recent=read700('search6000')||[]
  root.innerHTML=recent.length?row(recent.map(x=>btn('query50',x,x)).join('')+btn('clear6000','Limpar buscas')):''
  return
 }
 const match=x=>clean50(x).includes(q)
 const links=Object.entries(links4000).filter(([k,s])=>match(s)||match(({controls:'equalizador volume áudio',device900:'offline espaço',connect50:'controle remoto aparelhos',theme50:'tema cores'})[k]||'')).slice(0,4).map(([k,s])=>btn(k,s))
 for(const k of Object.keys(state).filter(k=>k.startsWith('list-')&&state[k]?.name&&match(state[k].name)).slice(0,4))links.push(btn('collection',state[k].name,k))
 root.innerHTML=links.length?row(links.join('')):''
}
function shortcuts4000(){
 if(privateM)return
 const box=document.createElement('section')
 box.className='panel120';box.innerHTML='<h2>Atalhos · até quatro</h2>'+row(Object.entries(links4000).map(([k,s])=>btn('pin4000',s,k).replace('<button','<button aria-pressed="'+!!read700('quick4000')?.includes(k)+'"')).join(''))
 main.append(box)
}
function quick4000(){
 const pins=read700('quick4000')||[],mainHome=$('.home50')
 if(!mainHome||!pins.length)return
 const buttons=pins.filter(k=>Object.hasOwn(links4000,k)).map(k=>{
  mainHome.querySelectorAll('.picks60 [data-a="'+k+'"],.home50>.row [data-a="'+k+'"]').forEach(el=>el.remove())
  return mainHome.querySelector('.feature50:not([hidden]) [data-a="'+k+'"]')?'':btn(k,links4000[k])
 }).filter(Boolean)
 if(buttons.length)(mainHome.querySelector('.feature50')||mainHome.firstElementChild).insertAdjacentHTML('afterend',row(buttons.join('')))
}
function archive4000(next){
 if(privateM||!profile||!current||!queue.length||queue===next)return
 const first=Math.max(0,pos-100),ids=queue.slice(first,first+500).map(t=>t.id)
 if(ids.length===next.length&&ids.every((id,i)=>next[i].id===id))return
 const snapshot={ids,pos:Math.max(0,pos-first),at:Math.floor(audio.currentTime||0)}
 store700('queues4000',[snapshot,...(read700('queues4000')||[]).filter(x=>x.ids[x.pos]!==current.id)].slice(0,5))
}
function actions4000(a,v,b){
 switch(a){
 case 'stories4000':return modal('<h2>Retrospectivas e memórias</h2>'+row(btn('year50','Meu ano')+btn('moments600','Momentos e Replay')+btn('time30','Máquina do tempo')+(!privateM&&onlineMode?btn('story60','Resumo mensal')+btn('capsule75','Cápsulas musicais')+btn('memories2000','Memórias musicais'):'')))
 case 'pin4000':{
  const pins=read700('quick4000')||[],on=!pins.includes(v)
  if(on&&pins.length>=4)return toast('Remova um atalho antes de incluir outro.')
  store700('quick4000',on?[...pins,v]:pins.filter(x=>x!==v));b.setAttribute('aria-pressed',String(on));return
 }
 case 'queues4000':return modal('<h2>Filas anteriores</h2><p>As cinco últimas filas deste aparelho, até 500 faixas por fila.</p>'+row((read700('queues4000')||[]).map((x,i)=>btn('restoreQueue4000',(byId.get(x.ids[x.pos])?.title||'Fila')+' · '+x.ids.length,String(i))).join(''))+btn('forget4000','Limpar histórico de filas'))
 case 'forget4000':if(confirm('Limpar as filas anteriores deste aparelho?')){store700('queues4000',[]);close()}return
 case 'restoreQueue4000':{
  const x=read700('queues4000')?.[+v]
  if(!x)return
  const items=tracksFor(x.ids),idx=byId.has(x.ids[x.pos])?tracksFor(x.ids.slice(0,x.pos)).length:-1
  return playQueue(items,Math.max(0,idx),idx>=0?x.at:0)
 }
 case 'focus4000':if(current){
  stage()
  const d=$('dialog.stage[open]')
  d.classList.add('focus4000')
  const leave=()=>d.classList.remove('focus4000')
  d.addEventListener('pointerdown',leave,{once:true});d.addEventListener('keydown',leave,{once:true})
  toast('Toque ou pressione uma tecla para voltar')
 }return
 case 'prefs4000':return preferences4000()
 }
}

const appearanceKeys4000=['vc:autoNight5000','vc:camera5000','vc:quality5000','vc:model5000','theme403','economy600','disc','finish400','vc:low3000','vc:night2250','vc:light','vc:contrast','vc:size']
const layoutKeys4000=['layout','order','dense','featured','pins','vc:quick4000']
const audioKeys4000=['offset','volume','balance','fade','normalize',...Array.from({length:10},(_,i)=>'eq'+i)]
const prefKeys4000=[...appearanceKeys4000,...layoutKeys4000,'vc:pins','vc:order:lists','vc:order:radio','vc:mode','vc:player4000','vc:rpm','vc:live2250','vc:fine2250','vc:swipe4000','vc:lite4000','vc:cap','vc:wifi','vc:keys']
function backup4000(){
 const values={}
 for(const k of prefKeys4000){const x=saved75(k);if(x!=null)values[k]=x}
 const audio=Object.fromEntries(audioKeys4000.filter(k=>opts[k]!=null).map(k=>[k,opts[k]]))
 const shifts=[]
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i),prefix=journalKey75('shift:')
  if(key?.startsWith(prefix)){
   const id=key.slice(prefix.length),delay=saved75('shift:'+id)
   if(Number.isFinite(delay))shifts.push([id,delay])
  }
 }
 const identity=saved75('identity')
 return {format:'symples-5000',values,audio,identity:typeof identity?.name==='string'?identity:null,shifts}
}
function validate4000(data){
 const fail=()=>{throw Error('Arquivo de preferências inválido ou incompatível.')}
 if(data&&data.format==null&&Object.hasOwn(data,'layout')&&Object.hasOwn(data,'appearance')){
  const values={}
  if(data.layout!=null)values.layout=data.layout
  if(data.appearance)values.theme403=data.appearance
  data={format:'symples-3000',values,audio:{},identity:data.identity}
 }else if(!['symples-4000','symples-5000'].includes(data?.format))fail()
 if(!data.values||typeof data.values!=='object'||Array.isArray(data.values)||!data.audio||typeof data.audio!=='object'||Array.isArray(data.audio))fail()
 if(data.shifts!=null&&(!Array.isArray(data.shifts)||data.shifts.some(x=>!Array.isArray(x)||typeof x[0]!=='string'||x[0].length>300||!Number.isFinite(x[1])||Math.abs(x[1])>60)))fail()
 const arrays=['order','layout','pins','vc:pins','vc:order:radio','vc:order:lists','vc:quick4000']
 const choices={'vc:camera5000':['classic','top','film','macro','auto'],'vc:quality5000':['auto','eco','balanced','ultra'],'vc:model5000':['heritage','studio','obsidian','crystal','minimal','midnight'],theme403:Object.keys(themes600Names),'vc:swipe4000':['off','normal','reverse'],'vc:mode':['grid','list','vinyl'],'vc:light':['auto','amber','blue','wood','black'],'vc:rpm':['33','45','still'],'vc:size':['1','1.2','1.45'],'vc:contrast':['default','high'],disc:[0,1,2,3,4,5,6,7],finish400:[0,1,2,3,4,5],'vc:cap':[0,256,512,1024,2048,4096,8192]}
 for(const [k,x] of Object.entries(data.values)){
  if(!prefKeys4000.includes(k))fail()
  if(k==='vc:keys'){
   if(!x||typeof x!=='object'||Object.entries(x).some(([key,val])=>!['toggle','prev','next','stage'].includes(key)||typeof val!=='string'||! /^[a-z]?$/.test(val)))fail()
  }else if(arrays.includes(k)){
   if(!Array.isArray(x)||x.length>5000||x.some(i=>typeof i!=='string'||i.length>300))fail()
   if(k==='vc:quick4000'&&(x.length>4||x.some(i=>!Object.hasOwn(links4000,i))))fail()
   if(['layout','order'].includes(k)&&x.some(i=>!Object.hasOwn(parts120,i)))fail()
  }else if(Object.hasOwn(choices,k)){if(!choices[k].includes(x))fail()}
  else if(k==='featured'){if(typeof x!=='string'||x.length>300)fail()}
  else if(typeof x!=='boolean')fail()
 }
 for(const [k,x] of Object.entries(data.audio)){
  if(!audioKeys4000.includes(k))fail()
  const [min,max]=({offset:[-15,15],volume:[0,1],balance:[-1,1],fade:[0,12]})[k]||[-12,12]
  if(k==='normalize'?typeof x!=='boolean':!Number.isFinite(x)||x<min||x>max)fail()
 }
 const p=data.identity
 if(p){
  if((p.photo&&typeof p.photo!=='string')||(p.symbol&&typeof p.symbol!=='string')||(p.color&&typeof p.color!=='string')||typeof p.name!=='string'||p.name.length>50||!['','♪','✦','☀','◉'].includes(p.symbol||'')||
   (p.color&&!/^#[0-9a-f]{6}$/i.test(p.color))||(p.photo&&!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(p.photo))||
   (p.favorite&&typeof p.favorite!=='string')||Object.keys(p).some(k=>!['name','symbol','photo','color','favorite','reach'].includes(k)))fail()
 }
 return data
}
function applyPrefs4000(values,sound){
 const original=Object.keys(values).map(k=>[journalKey75(k),localStorage.getItem(journalKey75(k))])
 try{
  for(const [key,v] of Object.entries(values)){
   if(v==null)localStorage.removeItem(journalKey75(key))
   else localStorage.setItem(journalKey75(key),JSON.stringify(v))
  }
 }catch(e){
  for(const [k,v] of original)if(v==null)localStorage.removeItem(k)
  for(const [k,v] of original)if(v!=null)localStorage.setItem(k,v)
  throw e
 }
 if(sound){for(const k of audioKeys4000)delete opts[k];Object.assign(opts,sound);configure()}
 if(typeof read700('player4000')==='boolean')opts.vinyl=read700('player4000')
 identity95();appearance50();applyNight3000()
}
function preferences4000(){
 if(privateM||!profile)return
 const owner=profile.id
 const d=modal('<h2>Preferências deste aparelho</h2><label>Deslizar no player<select name="swipe"><option value="normal">Normal</option><option value="reverse">Invertido</option><option value="off">Desativado</option></select></label><label>Vinyl leve também no computador<input type="checkbox" name="lite"></label><h3>Backup</h3><p>Inclui foto, aparência, organização e ajustes de som. Não inclui sessões, músicas ou senhas.</p><button id="export4000">Exportar JSON</button><label>Importar JSON<input type="file" accept=".json,application/json"></label><h3>Restaurar padrões</h3><p>Seu nome e sua foto serão preservados.</p><div class="row"><button name="look">Aparência</button><button name="home">Início</button><button name="sound">Som</button><button name="undo" hidden>Desfazer</button></div>','preferences4000')
 const get=k=>d.querySelector('[name='+k+']')
 const refresh=()=>{get('swipe').value=read700('swipe4000')||'normal';get('lite').checked=!!read700('lite4000')}
 refresh()
 get('swipe').onchange=e=>store700('swipe4000',e.target.value)
 get('lite').onchange=e=>store700('lite4000',e.target.checked)
 d.querySelector('#export4000').onclick=()=>download95('data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(backup4000())),'Symples-5000.json')
 let undo
 function apply(values,sound){
  if(profile?.id!==owner||privateM||!d.open)return
  if(sound)values['vc:audio4000']=sound
  const prev={values:Object.fromEntries(Object.keys(values).map(k=>[k,saved75(k)])),sound:sound?backup4000().audio:null}
  try{
   applyPrefs4000(values,sound);refresh()
   undo=prev;get('undo').hidden=false
   toast('Preferências aplicadas neste aparelho.')
  }catch{toast('Não foi possível salvar as preferências. Confira o espaço disponível.')}
 }
 get('undo').onclick=()=>{if(undo){applyPrefs4000(undo.values,undo.sound);refresh();get('undo').hidden=true;toast('Preferências recuperadas.')}}
 for(const [name,keys] of [['look',appearanceKeys4000],['home',layoutKeys4000],['sound',[]]]){
  get(name).onclick=()=>{
   const values=Object.fromEntries(keys.map(k=>[k,null]))
   if(name==='look'){values.theme403='classic';values['vc:low3000']=false}
   apply(values,name==='sound'?{}:null)
  }
 }
 d.querySelector('input[type=file]').onchange=async e=>{
  const f=e.target.files[0];e.target.value=''
  if(!f)return
  if(f.size>2e6)return toast('O arquivo deve ter até 2 MB.')
  try{
   const data=validate4000(JSON.parse(await f.text()))
   if(!d.open||profile?.id!==owner)return
   d.querySelector('.preview5000')?.remove()
   const preview=document.createElement('section')
   preview.className='preview5000'
   preview.innerHTML='<h3>Conferir backup · '+esc(data.format.slice(8))+'</h3><p>Somente as opções marcadas serão substituídas.</p>'
   const changes=[]
   const group=(label,n,run,checked=true)=>{
    if(!n)return
    const l=document.createElement('label'),input=document.createElement('input')
    input.type='checkbox';input.checked=checked;l.append(label+' ('+n+')',input);preview.append(l)
    changes.push(()=>{if(input.checked)run()})
   }
   let values,sound
   for(const [label,keys] of [['Aparência e Vinyl',appearanceKeys4000],['Início',layoutKeys4000],['Organização e aparelhos',prefKeys4000.filter(k=>!layoutKeys4000.includes(k)&&!appearanceKeys4000.includes(k))]]){
    const found=keys.filter(k=>Object.hasOwn(data.values,k))
    group(label,found.length,()=>{for(const k of found)values[k]=data.values[k]})
   }
   group('Som',Object.keys(data.audio).length,()=>sound={...backup4000().audio,...data.audio})
   if(lyricsEnabled)group('Ajustes de letras',data.shifts?.length,()=>{for(const [id,x] of data.shifts)values['shift:'+id]=x})
   group('Nome e foto',data.identity?1:0,()=>values.identity=data.identity,false)
   const commit=document.createElement('button');commit.textContent='Aplicar seleção'
   commit.onclick=()=>{values={};sound=null;changes.forEach(f=>f());if(!sound&&!Object.keys(values).length)return toast('Escolha uma seção.');apply(values,sound);preview.remove()}
   preview.append(commit);d.querySelector('input[type=file]').parentElement.after(preview);preview.scrollIntoView({block:'nearest'})
  }catch{toast('Arquivo inválido. Confira o formato do backup.')}
 }
 d.addEventListener('close',()=>{if(profile?.id===owner&&view==='profile95'&&!$('dialog[open]'))navigate('profile95')},{once:true})
}

function panel5000(d,more){
 const panel=document.createElement('section')
 panel.className='studio5000'
 const finish=more.querySelector('[aria-label="Acabamento do toca-discos"]')
 if(finish){
  const l=document.createElement('label');l.append('Toca-discos',finish);panel.append(l)
 }
 for(const [k,label,items] of [
  ['camera5000','Câmera 3D',{classic:'Clássica',top:'Superior',film:'Cinema',macro:'Detalhe da agulha',auto:'Movimento suave'}],
  ['quality5000','Qualidade 3D',{auto:'Automática',eco:'Econômica · 24 FPS',balanced:'Equilibrada · 30 FPS',ultra:'Ultra · 60 FPS'}]
 ]){
  const l=document.createElement('label'),select=document.createElement('select')
  for(const [id,name] of Object.entries(items))select.add(new Option(name,id))
  select.value=read700(k)||select.options[0].value
  select.onchange=()=>{store700(k,select.value);d.dataset[k]=select.value}
  d.dataset[k]=select.value
  l.className='gpu5000';l.append(label,select);panel.append(l)
 }
 const hint=document.createElement('small')
 hint.className='gpu5000';hint.textContent='Arraste a base para mudar o ângulo ou o disco para buscar um trecho. Duplo clique restaura a câmera. O botão à esquerda liga ou pausa. À direita, clique para alternar a rotação ou arraste o botão inferior para regular o volume.'
 panel.append(hint)
 const lift=document.createElement('button')
 lift.textContent='Levantar agulha';lift.className='gpu5000'
 lift.onclick=()=>{if(audio.paused)resume500();else pause500()}
 const sync=()=>lift.textContent=audio.paused?'Baixar agulha e ouvir':'Levantar agulha e pausar'
 const media=audio;sync()
 for(const event of ['play','pause'])media.addEventListener(event,sync)
 d.addEventListener('close',()=>{for(const event of ['play','pause'])media.removeEventListener(event,sync)},{once:true})
 panel.append(lift)
 more.prepend(panel)
 const platter=d.querySelector('.record60 .cover')
 if(platter?.animate&&!motion2500.matches){
  const spin=platter.animate([{rotate:'0deg'},{rotate:'360deg'}],{duration:1800,iterations:Infinity})
  spin.pause();platter.style.animation='none'
  let id=0,rate=0,last=0
  const draw=now=>{
   id=0
   if(!d.open||document.hidden||economical2500()||d.querySelector('.real4000')||d.matches('.bed2250,.car120,.frame75')){
    spin.pause();last=0;return
   }
   const target=media.paused||d.classList.contains('still2000')?0:d.querySelector('.choice2000 select')?.value==='45'?1.35:1
   const dt=Math.min(80,now-last);last=now
   rate+=(target-rate)*(1-Math.exp(-dt/210))
   if(Math.abs(rate-target)<.01)rate=target
   if(rate){spin.updatePlaybackRate(rate);if(spin.playState!=='running')spin.play()}else spin.pause()
   if(rate!==target)id=requestAnimationFrame(draw)
  }
  const wake=()=>{if(!id&&!document.hidden)id=requestAnimationFrame(draw);if(document.hidden)spin.pause()}
  const observer=new MutationObserver(wake)
  for(const el of [d,d.querySelector('.plinth60')])observer.observe(el,{attributes:true,attributeFilter:['class']})
  const events=[[document,'visibilitychange'],[media,'play'],[media,'pause'],[d,'change'],[d,'refresh2500']]
  for(const [el,k] of events)el.addEventListener(k,wake)
  d.addEventListener('close',()=>{observer.disconnect();cancelAnimationFrame(id);spin.cancel();for(const [el,k] of events)el.removeEventListener(k,wake)},{once:true})
  wake()
 }
}
let nightClock5000
function scheduleNight5000(){
 clearTimeout(nightClock5000)
 if(!profile||document.hidden||!read700('autoNight5000'))return
 const now=new Date(),next=new Date(now)
 next.setHours(now.getHours()<6?6:now.getHours()<21?21:30,0,0,0)
 nightClock5000=setTimeout(applyNight3000,next-now+100)
}
document.addEventListener('visibilitychange',()=>{if(profile)applyNight3000()})

// Remote commands are opt-in, scoped to the active transmission and acknowledged on the next pulse.
function remote6000(){
 if(!onlineMode||privateM||profile.kids)return
 const owner=profile.id,d=modal('<h2>Controle remoto</h2><div class="remote6000"><small role="status">Procurando aparelho…</small><section></section></div>')
 const status=d.querySelector('small'),body=d.querySelector('section')
 let timer,busy=false,pending,session,failures=0,last=''
 const valid=()=>d.open&&onlineMode&&!privateM&&profile?.id===owner&&!profile.kids
 const lyric=document.createElement('p')
 lyric.className='connectLyrics6500';if(lyricsEnabled)status.after(lyric)
 let remoteTimer,remoteTrack
 d.addEventListener('close',()=>clearTimeout(remoteTimer),{once:true})
 function remoteVerse(item,seconds,paused){
  if(!lyricsEnabled)return
  clearTimeout(remoteTimer)
  if(remoteTrack!==item){remoteTrack=item;lyric.textContent=''}
  const start=performance.now()
  lyrics151(item).then(({words=''})=>{
   if(!valid()||remoteTrack!==item)return
   const rows=timelines600.get(item)||[]
   const timed=rows.length?rows:parse151(words)
   if(timed.length)timelines600.set(item,timed)
   function advance(){
    if(!valid()||document.hidden||remoteTrack!==item)return
    const time=time6500(item,seconds+(paused?0:(performance.now()-start)/1000))
    const i=index6500(timed,time)
    lyric.textContent=timed.length?plain6500(timed[i]?.[3]||''):words?'Letra sem sincronização.':'Letra indisponível para esta música.'
    if(!paused&&timed[i+1])remoteTimer=setTimeout(advance,Math.max(10,1000*(timed[i+1][2]-time)/scale6500(item)))
   }
   advance()
  })
 }
 function later(ms){clearTimeout(timer);if(valid())timer=setTimeout(refresh,ms)}
 async function refresh(){
  if(!valid()){d.close();return}
  if(document.hidden||busy)return later(2000)
  busy=true
  try{
   const data=await call('connect2',{op:'read'})
   if(!valid())return
   if(!data.remote||data.own||session&&session!==data.session){body.replaceChildren();status.textContent='Libere o controle no aparelho de origem e abra este painel novamente.';return}
   session=data.session;failures=0
   const items=tracksFor(data.ids),item=byId.get(data.track)
   if(!item)throw Error('Faixa indisponível.')
   const confirmed=pending?.id&&pending.id===data.ack
   if(confirmed){
    globalThis.SymplesUI?.play(body.querySelector('.cover'),'pop')
    const take=pending.kind==='take'
    pending=null
    if(take&&data.paused){
     const art=globalThis.SymplesUI?.snapshot(body.querySelector('.cover'))
     close();flowMode=false;playQueue(items,0,data.seconds)
     if(current?.id===item.id)globalThis.SymplesUI?.land(art,$('#now .cover'))
     return
    }
   }
   if(pending&&Date.now()-pending.at>16500){pending=null;toast('Sem confirmação. Confira o aparelho de origem.')}
   const seconds=data.seconds+(data.paused?0:data.age/1000)
   remoteVerse(item,seconds,data.paused)
   const message=pending?'Aguardando confirmação…':data.label+' · '+(data.paused?'Em pausa':'Tocando')+' · '+fmt(seconds)+' / '+fmt(item.duration)
   if(status.textContent!==message)status.textContent=message
   if(confirmed)globalThis.SymplesUI?.signal(status,true)
   const mark=JSON.stringify([data.ids,data.paused])
   if(mark!==last){
    last=mark
    body.innerHTML='<div class="remoteNow6000">'+cover(item)+'<div><b>'+esc(item.title)+'</b><p>'+esc(item.artist)+'</p></div></div><progress max="1"></progress>'+row('<button data-c="'+(data.paused?'play':'pause')+'" class="hot">'+(data.paused?'Reproduzir':'Pausar')+'</button><button data-c="take">Continuar aqui</button>')+'<label>Volume<input type="range" min="0" max="1" step=".01"></label><details><summary>A seguir · '+(data.ids.length-1)+'</summary>'+data.ids.slice(1).map((id,i)=>byId.has(id)?'<button data-c="skip" data-n="'+(i+1)+'">'+esc(byId.get(id).title)+'</button>':'').join('')+'</details><button data-c="end">Encerrar transmissão</button>'
   }
   body.querySelector('progress').value=seconds/(+item.duration||1)
   const input=body.querySelector('input')
   if(!pending&&input!==document.activeElement&&!input.matches(':active'))input.value=data.volume
   later(pending?1500:4500)
  }catch(e){
   if(!valid())return
   if(e.status===403||++failures>4){body.replaceChildren();status.textContent=e.message;return}
   status.textContent='Aguardando transmissão · nova tentativa automática'
   later(4000)
  }finally{busy=false}
 }
 async function command(kind,value){
  if(!valid()||pending||!session)return
  const action=pending={kind,at:Date.now()}
  status.classList.add('connectSignal');status.textContent='Enviando…';globalThis.SymplesUI?.signal(status)
  try{
   const result=await call('connect2',{op:'command',session,kind,value})
   if(!valid())return
   action.id=result.id
   if(kind==='end'){close();return toast('Encerramento solicitado.')}
   later(1200)
  }catch(e){pending=null;status.textContent=e.message;later(2500)}
 }
 body.onclick=e=>{const b=e.target.closest('[data-c]');if(b)command(b.dataset.c,Number(b.dataset.n)||0)}
 body.onchange=e=>{if(e.target.matches('input'))command('volume',Number(e.target.value))}
 d.addEventListener('close',()=>clearTimeout(timer),{once:true})
 refresh()
}

// Local ranking. Each listen contributes once, with declining influence over time.
function smart6000(kind='daily',now=new Date()){return ranking6000(now)(kind)}
function ranking6000(now){
 const stats=new Map(),genres=new Map(),artists=new Map(),fav=new Set(privateM?[]:likes)
 const add=(m,k,w)=>{if(k)m.set(k,(m.get(k)||0)+w)}
 const day=86400000,hour=now.getHours()
 for(const h of privateM?[]:historyM){
  const t=byId.get(h.track)
  if(!t||!Number.isFinite(+h.at))continue
  const at=new Date(+h.at),age=Math.max(0,(now-at)/day)
  const delta=Math.abs(hour-at.getHours()),good=h.done||h.seconds>=Math.min(45,(+t.duration||180)*.7)
  const w=(good?1:h.seconds<15?-1.6:0)*(1+(Math.min(delta,24-delta)<=2?.6:0)+(at.getDay()===now.getDay()?.35:0))/(1+age/28)
  const s=stats.get(t.id)||{w:0,age:Infinity,good:false}
  s.w+=w;s.age=Math.min(age,s.age);s.good||=good;stats.set(t.id,s)
  add(genres,t.genre,w);add(artists,t.artist,w)
 }
 const affinity=(m,k)=>Math.tanh((m.get(k)||0)/4)
 const rows=[]
 for(const t of tracks){
  const s=stats.get(t.id),like=fav.has(t.id)
  let seed=Math.floor(+now/day)
  for(const c of String(t.id))seed=Math.imul(seed^c.charCodeAt(0),16777619)
  const boost=affinity(genres,t.genre)+affinity(artists,t.artist)
  const score=(like?2:0)+boost+(s?3*Math.tanh(s.w/3):.8)-(s?.age<1?5:0)+((seed^seed>>>16)>>>0)/4294967296
  rows.push({t,score,s})
 }
 rows.sort((a,b)=>b.score-a.score)
 const cache=new Map()
 return kind=>{
 if(cache.has(kind))return cache.get(kind)
 const selected=rows.filter(({s})=>kind==='back'?s?.good&&s.age>=30:kind==='fresh'?!s:kind==='again'?s&&s.w<0&&s.age>7:true)
 for(let i=1;i<selected.length;i++){
  if(selected[i].t.artist!==selected[i-1].t.artist)continue
  for(let j=i+1;j<Math.min(selected.length,i+12);j++)if(selected[j].t.artist!==selected[i-1].t.artist){
   selected.splice(i,0,selected.splice(j,1)[0]);break
  }
 }
 const result=selected.map(r=>r.t)
 cache.set(kind,result)
 return result
 }
}
function mixes6000(plan){
 if(privateM)return ''
 const seen=new Set(historyM.map(h=>h.track))
 const choices=[['daily','Mix do dia'],['back','Há mais de 30 dias'],['fresh','Nunca ouvidas'],['again','Segunda chance']]
 const used=new Set()
 return '<div class="mix6000">'+choices.map(([key,title])=>{
  if(key==='fresh'&&!seen.size)return ''
  const items=plan(key).slice(0,30),t=items[0],ids=items.map(x=>x.id).sort().join(',')
  if(!t||used.has(ids))return ''
  used.add(ids)
  return '<button data-a="preview6000" data-v="'+key+'">'+cover(t)+'<span>'+title+'<small>'+esc(t.artist||t.title)+'</small></span></button>'
 }).join('')+'</div>'
}
function actions6000(a,v,b){
 if(a==='together6000')return togetherPanel6000()
 if(a==='fixed6000'){store700('fixed6000',!read700('fixed6000'));close();return navigate('home')}
 if(a==='preview6000'){
  const items=smart6000(v).slice(0,30)
  const why={daily:'Favoritas, horário e dia da semana influenciam o mix. Faixas puladas ou muito recentes perdem prioridade.',fresh:'Sem reproduções no seu histórico.',back:'Você ouviu e não voltou há pelo menos 30 dias.',again:'Faixas puladas há mais de uma semana.'}
  const d=modal('<h2>Sua seleção</h2><p>'+esc(why[v])+'</p>'+row(btn('start6000','Ouvir seleção',v,'hot')+btn('fixed6000',read700('fixed6000')?'Personalizar início':'Fixar ordem do início'))+'<ol>'+items.map(t=>'<li>'+esc(t.title)+' · '+esc(t.artist)+'</li>').join('')+'</ol>')
  return d
 }
 if(a==='start6000'){close();return playQueue(smart6000(v).slice(0,30))}
 if(a==='clear6000'){store700('search6000',[]);return search4000('')}
 if(a==='collection6000'){
  const t=byId.get(v);if(!t)return
  const key='album:'+albumKey50(t),items=tracks.filter(x=>albumKey50(x)===albumKey50(t)),ids=new Set(items.map(x=>x.id))
  const saved=read700(key)||{}
  const d=modal('<h2>'+esc(t.album||'Single')+'</h2><p>'+esc(unique(items.flatMap(x=>[x.artist,x.composer,x.producer,x.label]).filter(Boolean)).join(' · '))+'</p><p>'+fmt(items.reduce((n,x)=>n+(+x.duration||0),0))+' · '+esc(unique(items.map(x=>x.ext).filter(Boolean)).join(', '))+' · '+historyM.filter(h=>ids.has(h.track)&&h.done).length+' audições completas</p>'+(privateM?'':'<form><label>Minha nota<select>'+[0,1,2,3,4,5].map(i=>'<option value="'+i+'">'+('★'.repeat(i)||'Sem nota')+'</option>').join('')+'</select></label><label>Notas neste aparelho<textarea maxlength="900"></textarea></label><button>Salvar</button></form>'))
  if(privateM)return
  const f=d.querySelector('form'),rating=f.querySelector('select'),notes=f.querySelector('textarea')
  rating.value=saved.rating||0;notes.value=saved.notes||''
  f.onsubmit=e=>{e.preventDefault();store700(key,{rating:rating.value,notes:notes.value});d.close()}
 }
 if(a==='cinema6000'||a==='tv6000'){
  if(!current)return
  opts.vinyl=false;stage()
  const d=$('dialog.stage[open]');if(!d)return
  d.classList.add('cinema6000')
  if(a==='tv6000'){d.classList.add('tv6000');d.requestFullscreen?.().catch(()=>toast('Tela cheia indisponível'))}
 }
}
