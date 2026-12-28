const sleep51=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function parseName51(t){
 const clean=s=>String(s||'').replace(/_/g,' ').replace(/\b(?:official\s+(?:music\s+)?(?:audio|video|lyrics?)|video\s+oficial|a[uú]dio oficial|clipe oficial|videoclipe oficial|lyrics?(?: video)?|hd|hq|4k|1080p|720p|320\s*kbps)\b/gi,' ').replace(/\(\s*\)|\[\s*\]/g,' ').replace(/\s+/g,' ').trim().replace(/^[|·–—-]+|[|·–—-]+$/g,'').trim()
 const parts=clean(t.title).split(/\s+[–—|-]\s+/)
 const artist=clean(t.artist|| (parts.length>1?parts.shift():''))
 const title=clean(parts.join(' - '))
 return {artist,title,generic:!title||/^(?:audio|track|faixa|musica|download|untitled|unknown)?[\s#-]*\d+$/i.test(clean50(title))}
}
function finger51(samples){
 return new Promise((resolve,reject)=>{
  const worker=new Worker('/acoustic-worker.js',{type:'module'})
  const stop=()=>{clearTimeout(timer);worker.terminate()}
  const timer=setTimeout(()=>{stop();reject(Error('Tempo de análise excedido.'))},30000)
  worker.onmessage=({data})=>{stop();if(data.error)reject(Error(data.error));else resolve(data)}
  worker.onerror=()=>{stop();reject(Error('Não foi possível iniciar o Chromaprint.'))}
  worker.postMessage(samples,[samples.buffer])
 })
}
async function fingerprint51(t,blob){
 if(t.bytes>32000000)throw Error('Análise limitada a arquivos de até 32 MB.')
 const res=blob?new Response(blob):await fetch('/cinema/music?action=stream&id='+encodeURIComponent(t.id))
 if(!res.ok)throw Error('Falha ao ler o Drive.')
 const input=await res.arrayBuffer()
 if(input.byteLength>32000000)throw Error('Arquivo muito grande para análise local.')
 const decoded=await new OfflineAudioContext(1,1,11025).decodeAudioData(input)
 if(decoded.duration<8)throw Error('Áudio muito curto.')
 const samples=new Int16Array(Math.min(decoded.length,120*11025))
 const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i))
 for(let i=0;i<samples.length;i++){
  let sum=0;for(const ch of channels)sum+=ch[i]
  samples[i]=Math.max(-32768,Math.min(32767,Math.round(sum/channels.length*32768)))
 }
 const window52=samples.length>90*11025?samples.slice(0,90*11025):null
 const result=await finger51(samples)
 if(window52){
  // Keep a short-lived second window for borderline matches only.
  result.recheck=()=>finger51(window52)
  setTimeout(()=>delete result.recheck,45000)
 }
 if(result.raw.length<32||new Set(result.raw).size<10)throw Error('Áudio sem informação suficiente para identificar.')
 result.duration=Math.round(decoded.duration)
 return result
}
function similarity51(a,b){
 let best=0
 for(let offset=-12;offset<=12;offset++){
  const i=Math.max(0,offset),j=Math.max(0,-offset),n=Math.min(a.length-i,b.length-j,900)
  if(n<32)continue
  let bits=0
  for(let k=0;k<n;k++){
   let v=a[i+k]^b[j+k]
   v-=v>>>1&0x55555555
   v=(v&0x33333333)+(v>>>2&0x33333333)
   bits+=((v+(v>>>4)&0x0f0f0f0f)*0x01010101)>>>24
  }
  best=Math.max(best,1-bits/(16*n))
 }
 return Math.round(best*100)
}

const signatures51=new Map(),reviews51=new Map()
let diagnostic51='',active51=false, external51=false, lastLookup51=0, status51=''
function reference51(t){
 const s=parseName51(t)
 return !s.generic&&s.artist&&(t.manual||t.recording||t.tagScan||t.album)&&t.matchStatus!=='pending'
}
async function signature51(t){
 if(signatures51.has(t.id))return signatures51.get(t.id)
 const f=await fingerprint51(t)
 if(signatures51.size>=500)signatures51.delete(signatures51.keys().next().value)
 signatures51.set(t.id,f)
 return f
}
function local51(f,t){
 const hits=[]
 for(const [id,known] of signatures51){
  const ref=byId.get(id)
  if(!ref||id===t.id||!reference51(ref)||Math.abs(f.duration-known.duration)>3)continue
  const confidence=similarity51(f.raw,known.raw)
  if(confidence>=75)hits.push({artist:ref.artist,title:ref.title,album:ref.album,year:ref.year,genre:ref.genre,release:ref.release,duration:known.duration,confidence,source:'Áudio local',ref:id})
 }
 return hits.sort((a,b)=>b.confidence-a.confidence)
}
const key51=s=>clean50(s).replace(/[^\p{L}\p{N}]+/gu,'')
function score51(query,r){
 const name=key51(r.title)===key51(query.title),artist=key51(r.artist)===key51(query.artist)
 const close=+query.duration>0&&r.length>0&&Math.abs(query.duration-r.length/1000)<=3
 const exactId=query.recording&&query.recording===r.recording||query.isrc&&r.isrc===query.isrc
 const mismatch=query.duration>0&&r.length>0&&Math.abs(query.duration-r.length/1000)>7
 if(!name||!artist||mismatch)return 60
 if(exactId)return 99
 return close&&r.score>=95?96:85
}
async function lookup51(t,query){
 if(!query.title||!query.artist||query.artist==='Symples Sessions')return []
 await sleep51(Math.max(0,1400+lastLookup51-Date.now()));lastLookup51=Date.now()
 const rows=await call('identify',{id:t.id,query:musicQuery50(query.title,query.artist)})
 const out=[]
 for(const r of rows){
  const confidence=score51(query,r)
  if(confidence<75)continue
  for(const e of r.editions?.length?r.editions:[r]){
   const matchesAlbum=query.album&&key51(query.album)===key51(e.album)
   const rank=matchesAlbum?confidence:query.album?Math.min(89,confidence):confidence
   out.push({...r,...e,confidence:rank,source:'MusicBrainz'})
  }
 }
 return out.sort((a,b)=>b.confidence-a.confidence).filter((x,i,a)=>a.findIndex(y=>x.release===y.release&&x.recording===y.recording)===i)
}
function choose51(rows){
 const best=rows[0]
 if(!best)return null
 const ambiguous=rows.some(x=>x!==best&&x.confidence>=best.confidence-4&&(x.release!==best.release||key51(x.artist+x.title)!==key51(best.artist+best.title)||x.recording!==best.recording||x.album!==best.album))
 return {...best,confidence:ambiguous?Math.min(89,best.confidence):best.confidence}
}
async function autoCover51(t,match){
 if(t.picture||t.folderArt||t.manual)return
 if(match.release){
  const r=await fetch(editionURL53(t,match.release))
  if(r.ok)await saveArt50(t,await r.blob(),false)
  return
 }
 const source=match.ref&&byId.get(match.ref)
 if(source&&picture50(source)){
  const r=await fetch(picture50(source));if(r.ok)await saveArt50(t,await r.blob(),false)
 }
}
function editionURL53(t,id){return '/cinema/music?action=edition53&id='+encodeURIComponent(t.id)+'&release='+id}
document.addEventListener('error',e=>{
 const img=e.target
 if(img.tagName!=='IMG'||!img.src.includes('action=edition53'))return
 const id=new URL(img.src).searchParams.get('release')
 if(/^[a-f0-9-]{36}$/.test(id))img.src='https://coverartarchive.org/release/'+id+'/front-250'
},true)
async function watch53(epoch,last,first=false){
 if(epoch!==libraryEpoch||!onlineMode||!me?.owner||privateM)return
 try{
  if(!document.hidden&&!active51&&audio.paused){
   const r=await call('updates53',{})
   if(r.ok&&r.at>last&&epoch===libraryEpoch&&!active51){
    const data=await call('library')
    if(epoch!==libraryEpoch)return
    last=r.at
    const added=data.rows.filter(t=>!byId.has(t.id)).map(t=>({...t,...JSON.parse(t.meta||'{}')}))
    let changed=false
    for(const row of data.rows){
     const currentRow=byId.get(row.id)
     if(!currentRow||currentRow.manual||row.meta===currentRow.meta)continue
     const meta=JSON.parse(row.meta||'{}')
     if(!meta.batchState)continue
     Object.assign(currentRow,row,meta)
     changed=true
    }
    if(added.length||changed){
     for(const t of added)byId.set(t.id,t)
     tracks.unshift(...added)
     if(!current&&!$('dialog[open]')&&['home','all'].includes(view))navigate(view)
    }
   }
   if(epoch===libraryEpoch&&(first||tracks.some(t=>pending51(t)&&!reviews51.has(t.id)&&Date.now()-Number(t.matchAt||0)>86400000)))await runRecognition(epoch)
  }
 }catch(e){
  note51(e.message)
  if(first&&epoch===libraryEpoch&&!document.hidden)await runRecognition(epoch)
 }finally{if(epoch===libraryEpoch)setTimeout(()=>watch53(epoch,last,first&&document.hidden),90000)}
}
async function coveredEdition52(hit,album,t){
 const editions=(hit.editions||[]).filter(e=>e.album&&/^[a-f0-9-]{36}$/.test(e.release)&&(!album||key51(album)===key51(e.album)))
 const artist=key51(hit.artist.trim().split(/ +/).pop())
 editions.sort((a,b)=>Number(key51(b.album).includes(artist))-Number(key51(a.album).includes(artist)))
 for(const edition of editions.slice(0,4)){
  const ok=await new Promise(resolve=>{
   const img=new Image(),timer=setTimeout(()=>resolve(false),7500)
   img.onerror=()=>{img.onerror=null;img.src='https://coverartarchive.org/release/'+edition.release+'/front-250'};img.onload=()=>{clearTimeout(timer);resolve(img.naturalWidth>0)}
   img.src=editionURL53(t,edition.release)
  })
  if(ok)return edition
 }
 return null
}
function unambiguous52(hit,rows,duration){
 return !!hit?.recording&&hit.confidence>=90&&Math.abs(hit.seconds-duration)<=2&&
  !rows.some(x=>x.recording!==hit.recording&&x.confidence>hit.confidence-6)
}
async function inspect51(t,force=false){
 const fallback=parseName51(t)
 const query={...t,...fallback}
 if(t.manual&&!force)return {rows:[],warning:'Edição manual preservada.'}
 let fp,rows=[],warning=''
 if(+t.bytes<=32000000&&(force||query.generic||!t.duration||reference51(t))){
  try{fp=await signature51(t);query.duration=fp.duration;rows=local51(fp,t)}catch(e){warning=e.message}
 }
 let best=choose51(rows)
 if(!best&&!query.generic&&query.artist){
  try{rows=await lookup51(t,query)}catch(e){warning=e.message}
  best=choose51(rows)
 }
 if(fp&&external51&&(force||!best||best.confidence<95)&&!privateM){
  try{
   const hits=await call('acoustic',{id:t.id,duration:fp.duration,fingerprint:fp.compressed})
   const viable=hits.filter(x=>x.confidence>=75&&x.artist&&x.title).sort((a,b)=>b.confidence-a.confidence)
   const audioHit=choose51(viable)
   if(audioHit&&audioHit.confidence>=(best?.confidence||0)){
    rows=viable;best=audioHit
    if(best.confidence<95&&fp.recheck&&unambiguous52(best,viable,fp.duration)){
     try{const second=await fp.recheck()
     await sleep51(1100)
     const check=await call('acoustic',{id:t.id,duration:fp.duration,fingerprint:second.compressed})
     const repeat=check.sort((a,b)=>b.confidence-a.confidence)[0]
     if(repeat?.confidence>=90&&repeat.recording!==best.recording)best.confidence=89
     if(unambiguous52(repeat,check,fp.duration)&&best.recording===repeat.recording&&repeat.confidence>=90){
      audioHit.source='AcoustID ×2 ('+best.confidence+'/'+repeat.confidence+')'
      audioHit.confidence=repeat.confidence
     }
    }
    catch(e){warning=e.message}
    }
    if(best.confidence>=90){
     const covered=await coveredEdition52(audioHit,t.album,t)
     if(covered)best={...audioHit,...covered}
     else {
     const editions=await lookup51(t,{...audioHit,duration:fp.duration})
     const edition=choose51(editions.filter(x=>x.recording===audioHit.recording))
     if(edition?.confidence>=90)best={...edition,...audioHit}
     else rows.push(...editions)
     }
    }
   }
  }catch(e){warning=e.message;diagnostic51=warning;if(/inválida|exige a chave/.test(warning))external51=false}
 }
 if(best&&best.confidence>=90&&!best.release&&rows.some(r=>r.release&&r.recording===best.recording))best.confidence=89
 const conflicting=best&&!query.generic&&query.artist&&(key51(query.title)!==key51(best.title)||key51(query.artist)!==key51(best.artist))
 if(conflicting)best.confidence=Math.min(89,best.confidence)
 const apply=!!best&&best.confidence>=90&&!t.manual&&!force
 const data=apply?{...best}:{source:best?.source||'Arquivo',confidence:best?.confidence||0}
 if(fp)data.duration=fp.duration
 if(!query.generic&&!t.manual&&query.artist&&!apply&&!t.artist&&query.title!==t.title){data.artist=query.artist;data.title=query.title}
 if(!t.manual&&!force){
  const updated=await call('recognition',{id:t.id,applied:apply,data})
  Object.assign(t,updated)
  if(apply)await autoCover51(t,best).catch(()=>{})
 }
 const review={rows,best,warning,apply,fp:!!fp}
 reviews51.set(t.id,review)
 return review
}
function pending51(t){
 return !t.manual&&t.artist!=='Symples Sessions'&&(!t.picture&&!t.release&&!t.folderArt||!t.artist||!t.album||parseName51(t).generic||t.matchStatus==='pending')
}
function note51(text){
 status51=text
 const el=$('dialog[open] #progress51');if(el)el.textContent=text
}
async function runRecognition(epoch,requested=false){
 if(active51||!onlineMode||!me?.owner||privateM)return
 active51=true
 try{
  await statusCheck51()
  note51('Lendo metadados…')
  for(const t of tracks.filter(t=>t.release&&!t.picture&&!t.folderArt&&!t.manual&&!t.tried53).slice(0,3)){
   if(epoch!==libraryEpoch||document.hidden)break
   t.tried53=true
   await autoCover51(t,t).catch(()=>{})
  }
  const unknown=tracks.filter(t=>!t.manual&&parseName51(t).generic)
  await scanTags(epoch,unknown.slice(0,3))
  const todo=tracks.filter(t=>pending51(t)&&(requested||(t.matchVersion!=='53'&&t.confidence>=90&&t.matchStatus==='pending')||Date.now()-Number(t.matchAt||0)>86400000)).sort((a,b)=>Number(parseName51(b).generic)-Number(parseName51(a).generic)).slice(0,requested?30:10)
  const refs=!external51&&todo.some(t=>parseName51(t).generic)?tracks.filter(t=>reference51(t)&&!todo.includes(t)&&!signatures51.has(t.id)).slice(0,requested?40:6):[]
  let size=0,done=0,matched=0
  for(const t of [...refs,...todo.filter(t=>parseName51(t).generic),...todo.filter(t=>!parseName51(t).generic)]){
   if(!unknown.slice(0,3).includes(t))await scanTags(epoch,[t])
   if(epoch!==libraryEpoch||!onlineMode||document.hidden||!requested&&!audio.paused)break
   if(t.bytes<=32000000&&!signatures51.has(t.id))size+=Number(t.bytes)
   if(size>(requested?250000000:45000000)){size-=Number(t.bytes);continue}
   note51('Analisando '+t.title+'…')
   try{
    if(refs.includes(t))await signature51(t)
    else{const r=await inspect51(t);done++;if(r.apply)matched++}
   }catch(e){reviews51.set(t.id,{rows:[],warning:e.message})}
  }
  await scanTags(epoch)
  note51('Faixas analisadas · '+done+'  |  Identificadas automaticamente · '+matched)
  if(requested&&$('dialog[open] #progress51'))center51()
  if(done&&!current&&!$('dialog[open]')&&view==='all'){const y=scrollY;navigate(view);scrollTo(0,y)}
  if(done&&!current&&!$('dialog[open]')&&view==='home')main.innerHTML=home50()
 }catch(e){note51(e.message)}finally{active51=false}
}
function center51(){
 const pending=tracks.filter(pending51)
 modal('<h2>Identificação automática</h2><details><summary>Como funciona e privacidade</summary><p>Chromaprint local · MusicBrainz · AcoustID '+(external51?'com chave cadastrada':'indisponível')+'</p><p>A análise usa o áudio neste aparelho. O MusicBrainz recebe título e artista. Com a chave configurada, o AcoustID recebe duração e assinatura das faixas sem identificação segura.</p><p>'+esc(diagnostic51)+'</p></details><p id="progress51">'+esc(status51)+'</p>'+row(btn('scan51','Analisar lote','','hot'))+'<h3>Revisar · '+pending.length+'</h3>'+(pending.length?'<p>Escolha uma faixa para conferir as sugestões. A aplicação automática exige pelo menos 90% e uma correspondência sem conflito.</p>':'')+pending.slice(0,100).map(t=>btn('recognize51',t.title+' · '+(t.confidence>0?t.confidence+'%':'pendente'),t.id)).join('')+(tracks.some(t=>t.matchStatus==='applied')?'<details><summary>Reconhecidas</summary>'+tracks.filter(t=>t.matchStatus==='applied').slice(0,50).map(t=>btn('more',t.title+' · '+t.matchSource,t.id)).join('')+'</details>':''),'admin502')
}
async function statusCheck51(manual=false){
 const status=await call('recognitionStatus')
 const rejected=[4,6,21].includes(status.code)
 diagnostic51=rejected?'AcoustID recusou a credencial (código '+status.code+'). Após atualizar a chave, toque em Reconhecer música para testar novamente.':status.last==='ok'?'Última consulta ao AcoustID concluída.':''
 external51=status.acoustid&&(!rejected||manual)
}
async function identifyAction(a,v,t){
 if(a==='sources51'){
  const d=modal('<h2>Fontes do artista</h2><p>Consultando os créditos…</p>')
  await sleep51(1200)
  if(!d.open)return true
  const x=await call('artistSources',{artistId:v})
  d.querySelector('p').innerHTML=(x.photo?'<a target="_blank" rel="noreferrer" href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(x.photo)+'"><img class="photo60" alt="Foto do artista" src="https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(x.photo)+'?width=480">Créditos e licença da foto ↗</a><br>':'')+esc(x.description||'Consulte os registros disponíveis.')+row([['Wikidata',x.wiki,'https://www.wikidata.org/wiki/'],['Wikimedia Commons',x.commons,'https://commons.wikimedia.org/wiki/'],['Discogs',x.discogs,'https://www.discogs.com/artist/']].filter(a=>a[1]).map(([name,id,url])=>'<a target="_blank" rel="noreferrer" href="'+url+encodeURIComponent(id)+'">'+name+' ↗</a>').join(''))
  return true
 }
 if(!['recognize51','center51','scan51','candidate51'].includes(a))return false
 if(!me.owner||!onlineMode||privateM)throw Error('Use o perfil do responsável fora do modo privado.')
 if(a==='center51'){await statusCheck51();center51()}
 if(a==='scan51'){if(active51)toast('Análise já em andamento.');else await runRecognition(libraryEpoch,true)}
 if(a==='recognize51'){
  const d=modal('<h2>'+esc(t.title)+'</h2><section id="scan51">Analisando áudio e metadados…</section>')
  await statusCheck51(true)
  const result=await inspect51(t,true)
  if(!d.open)return true
  d.querySelector('section').innerHTML='<p>'+esc(result.fp?'Assinatura gerada no aparelho.':'Sem assinatura.')+' '+esc(result.warning)+'</p>'+(result.rows.length?'<p>Confira a edição antes de salvar.</p>':'<p>Nenhuma correspondência segura. '+(external51?'':'AcoustID ainda sem chave.')+'</p>')+result.rows.slice(0,12).map((x,i)=>btn('candidate51',[x.source,Math.min(x.confidence,result.best.confidence)+'%',x.artist,x.title,x.album,x.year].filter(Boolean).join(' · '),JSON.stringify([t.id,i]))).join('')+row(btn('edit','Editar manualmente',t.id))
 }
 if(a==='candidate51'){const [id,index]=JSON.parse(v);const item=byId.get(id),hit=reviews51.get(id)?.rows[index];if(hit&&item){
   const edition=hit.release?null:await coveredEdition52(hit,item.album,item)
   edit(item,{...item,...hit,...edition})
  }}
 return true
}
boot()
