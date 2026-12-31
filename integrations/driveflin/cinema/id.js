
export function symplesIdentity(mode,transport,initial=""){
 const dialog=document.createElement("dialog")
 dialog.setAttribute("aria-label","Symples ID")
 dialog.style.cssText="position:fixed;inset:0;margin:auto;padding:0;width:min(94vw,510px);height:auto;max-height:90dvh;overflow:auto;background:#15151d;color:#fafafa;border:1px solid #ffffff18;border-radius:24px;box-shadow:0 24px 90px #0009"
 const root=document.createElement("div")
 dialog.append(root)
 const ui=root.attachShadow({mode:"open"})
 ui.innerHTML='<style>*{box-sizing:border-box}section{font:15px/1.5 system-ui;padding:clamp(18px,5vw,30px);color:#fafafa}header,article,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between;color:#ff9689;font-weight:700;letter-spacing:.12em}article{padding:14px 0;border-top:1px solid #ffffff19}strong{width:100%;overflow-wrap:anywhere}small,p{color:#c6c6d2}h2{font-size:26px;line-height:1.15}button,input,select{font:inherit;color:inherit;background:#272730;border:1px solid #ffffff14;padding:10px 13px;border-radius:13px;min-height:44px}button{cursor:pointer;font-size:14px;font-weight:600}button:disabled{opacity:.55}input:not([type=checkbox]),select{width:100%;font-size:16px}input[type=checkbox]{min-height:0;accent-color:#ff7964}label{display:block;margin:10px 0}button.main{background:#ff826d;color:#171318}footer{margin:15px 0}output{color:#ffbfad;display:block;margin-top:10px}details{border-top:1px solid #ffffff18}summary{cursor:pointer;min-height:44px;padding:13px 0;font-weight:600;overflow-wrap:anywhere}summary small{display:block;margin-left:18px;font-weight:400}details footer{margin:0 0 12px}footer>button{flex:1}header{font-size:12px}h2{margin:8px 0 18px}footer label{display:flex;align-items:center;gap:6px;background:#ffffff08;padding:10px;border-radius:12px;flex:1;margin:0}label input:not([type=checkbox]),select{margin-top:6px}input,select,button{min-width:0}button:focus-visible,summary:focus-visible{outline:2px solid #ff9689}header button{width:44px}footer label input{width:18px;height:18px}h3{font-size:16px;margin-top:24px}output:empty{display:none}</style><section><header>SYMPLES ID<button aria-label="Fechar">×</button></header><main></main><output role="status"></output></section>'
 const main=ui.querySelector("main"),out=ui.querySelector("output")
 const api=transport|| (async data=>{
 const r=await fetch("/cinema/music",{method:"POST",headers:{"Content-Type":"application/json","X-Cinema":"1"},body:JSON.stringify(data),cache:"no-store"})
 const obj=await r.json();if(!r.ok)throw Error(obj.error);return obj
 })
 const send=(mode,data={})=>api({...data,action:"symplesID",mode})
 dialog.addEventListener("keydown",e=>e.stopPropagation())
 dialog.addEventListener("click",e=>e.stopPropagation())
 dialog.onclose=()=>dialog.remove()
 ui.querySelector("button").onclick=()=>dialog.close()
 document.body.append(dialog);dialog.showModal()
 function button(parent,text,fn,hot=false){
 const b=document.createElement("button");b.textContent=text;b.className=hot?"main":""
 b.onclick=async()=>{out.textContent="";b.disabled=true;try{await fn()}catch(e){out.textContent=e.message}finally{b.disabled=false}}
 parent.append(b)
 }
 function result(value,link){
 main.innerHTML='<h2></h2><p></p><input readonly aria-label="Código ou convite"><footer></footer>'
 main.querySelector("h2").textContent=link?"Convite pronto":"Seu código pessoal"
 main.querySelector("p").textContent=link?"Válido por até 48 horas e uma única ativação. Envie em particular.":"Guarde no gerenciador de senhas. Use este código para entrar nos aplicativos autorizados. Ele só aparece agora."
 const input=main.querySelector("input");input.value=value;input.onclick=()=>input.select()
 const row=main.querySelector("footer")
 button(row,"Copiar",async()=>{input.select();await navigator.clipboard.writeText(value);out.textContent="Copiado."},true)
 if(link){
 const sendLink=document.createElement("a")
 sendLink.href="https://wa.me/?text="+encodeURIComponent("Convite para o Symples ID\nAbra o link para ativar seu acesso.\n"+value)
 sendLink.textContent="WhatsApp"
 sendLink.target="_blank";sendLink.rel="noopener noreferrer"
 sendLink.style.cssText="display:inline-flex;align-items:center;min-height:44px;border-radius:13px;background:#17513b;color:#baffd8;padding:10px 14px;text-decoration:none;font-weight:650"
 row.prepend(sendLink)
 const panel=document.createElement("div")
 panel.style.cssText="text-align:center;padding:10px 0"
 main.append(panel)
 button(row,"QR Code",async()=>{
 if(panel.childElementCount){panel.replaceChildren();return}
 if(!window.qrcode)await new Promise((ok,no)=>{
 const script=document.createElement("script")
 script.src="/play-qr.js";script.onload=ok;script.onerror=()=>no(Error("Não foi possível abrir o QR. Copie o link."));document.head.append(script)
 })
 const qr=window.qrcode(0,"M");qr.addData(value);qr.make()
 panel.innerHTML=qr.createImgTag(8,32,"QR Code do convite")+ "<p>Leia com a câmera do celular para ativar o convite.</p>"
 panel.firstChild.style.cssText="width:min(100%,320px);height:auto;image-rendering:pixelated;border-radius:12px"
 panel.scrollIntoView({block:"nearest"})
 })
 }
 if(link&&navigator.share)button(row,"Compartilhar",()=>navigator.share({url:value,title:"Symples ID"}))
 button(row,link?"Voltar":"Entrar",link?admin:()=>location.replace("/"))
 if(!link){dialog.onclose=()=>location.replace("/")}
 }
 function invite(r,apps){
 const app=apps.includes("music")?"music":"filmes"
 result("https://hubsymples-"+app+".vercel.app/#symples-id="+r.invite,true)
 }
 async function admin(){
 main.innerHTML='<h2>Convites</h2><label>Nome do novo perfil<input maxlength="32" placeholder="Nome ou apelido"></label><footer><label><input type="checkbox" checked> Play</label><label><input type="checkbox" checked> Music</label></footer><label>Duração do acesso<select><option value="0">Permanente</option><option value="1">24 horas</option><option value="7">7 dias</option><option value="30">30 dias</option><option value="365">1 ano</option></select></label><label>Limite de sessões<select><option>1</option><option>2</option><option>3</option><option selected>5</option><option>10</option></select></label><footer></footer><h3>Acessos</h3><div></div>'
 const [name,play,music]=main.querySelectorAll("input"),[days,cap]=main.querySelectorAll("select")
 button(main.querySelectorAll("footer")[1],"Gerar convite",async()=>{
 const values={name:name.value,play:play.checked,music:music.checked,days:+days.value,cap:+cap.value}
 invite(await send("invite",values),values.music?"music":"play")
 },true)
 const list=main.querySelector("div")
 if(!transport){
  const screens=document.createElement('details')
  screens.innerHTML='<summary>Conectar aparelho</summary><p>Confira o código na outra tela. Só autorize aparelhos seus. Eles terão acesso aos perfis por até 90 dias.</p><input maxlength="11" aria-label="Código do aparelho" placeholder="Código de 10 caracteres"><footer></footer><article></article>'
  main.prepend(screens)
  const field=screens.querySelector('input'),area=screens.querySelector('article')
  async function refresh(){
   const {pending}=await send('pending')
   if(!screens.isConnected)return
   screens.firstChild.textContent='Conectar aparelho'+(pending.length?' · '+pending.length+' pendente(s)':'')
   area.replaceChildren()
   for(const item of pending){
    button(area,'Conferir '+item.code.slice(0,5)+' '+item.code.slice(5),()=>{field.value=item.code;field.focus()})
   }
  }
  for(const [title,mode] of [['Autorizar','allowScreen'],['Recusar','denyScreen']]){
   button(screens.querySelector('footer'),title,async()=>{
    const code=field.value.replace(/\s/g,'').toUpperCase()
    if(!/^[0-9A-F]{10}$/.test(code))throw Error('Confira o código na outra tela.')
    if(mode==='allowScreen'&&!confirm('O código '+code+' aparece no seu aparelho? Autorizar acesso aos perfis por até 90 dias?'))return
    await send(mode,{code})
    field.value='';out.textContent=mode==='allowScreen'?'Aparelho autorizado.':'Solicitação recusada.'
    await refresh()
   },mode==='allowScreen')
  }
  const poll=async()=>{
   if(!screens.isConnected)return
   if(!document.hidden)await refresh().catch(()=>{})
   if(screens.isConnected)setTimeout(poll,12000)
  }
  poll()
 }
 const {members}=await send("members")
 list.textContent=members.length?"":"Ainda não há convites."
 function eraseButton(row,x){
  button(row,"Excluir definitivamente",async()=>{
   if(!confirm('Excluir “'+x.name+'” do Music e do Play? Isso apaga os dados do perfil, histórico, listas, imagens e convites e encerra suas sessões vinculadas. Sem recuperação.'))return
   await send('purge',{id:x.id,name:x.name,permanent:true})
   forgetLocalProfile(x.id)
   location.reload()
  })
 }
 const controls=document.createElement('details')
 controls.innerHTML='<summary>Perfis e aparelhos</summary><div></div>'
 main.append(controls)
 controls.ontoggle=async()=>{
  if(!controls.open)return
  const area=controls.querySelector('div')
  area.textContent='Carregando…'
  try{
   const {profiles,devices}=await send('accessList')
   area.replaceChildren()
   function line(text){
    const p=document.createElement('p'),row=document.createElement('footer')
    p.textContent=text;area.append(p,row);return row
   }
   for(const p of profiles)eraseButton(line(p.name),p)
   const title=document.createElement('h3')
   title.textContent='Aparelhos autorizados ('+devices.length+')';area.append(title)
   for(const d of devices){
    const title=[d.name,d.label,'#'+d.id.slice(-6).toUpperCase(),d.owner?'Administrador':'Espectador','até '+new Date(d.expiry).toLocaleDateString('pt-BR')].filter(Boolean).join(' · ')
    button(line(title),'Excluir aparelho',async()=>{
     if(!confirm('Encerrar o acesso deste aparelho no Music e no Play?\n'+title))return
     await send('forgetDevice',{id:d.id,permanent:true})
     await controls.ontoggle()
    })
   }
  }catch(e){area.textContent=e.message}
 }
 for(const x of members){
 const item=document.createElement("details");list.append(item)
 const title=document.createElement("summary");title.textContent=x.name;item.append(title)
 const detail=document.createElement("small")
 detail.textContent=[x.apps.split(",").join(" + "),x.disabled?"Revogado":x.expiry<Date.now()?"Vencido":x.active?"Ativo":x.deadline<Date.now()?"Convite expirado":"Pendente",x.devices+"/"+x.cap+" sessões"].join(" · ");title.append(detail)
 const row=document.createElement("footer");item.append(row)
 for(const [act,label] of [["renew","Reemitir"],["reset","Desconectar"],["disable","Revogar"]]){
 if(x.disabled&&act!=="renew"||act==="reset"&&!x.devices)continue
 button(row,label,async()=>{
 if(!confirm(label+" o acesso de "+x.name+"? As sessões serão encerradas."))return
 const res=await send(act,{id:x.id});if(res.invite)invite(res,x.apps);else await admin()
 })
 }
 eraseButton(row,x)
 }
 }
 if(mode==="admin")admin().catch(e=>out.textContent=e.message)
 else{
 const request=async(op,data)=>{
  const res=await fetch('/cinema/'+op,{method:'POST',headers:{'Content-Type':'application/json','X-Cinema':'1'},body:JSON.stringify(data),cache:'no-store'})
  const value=await res.json()
  if(!res.ok)throw Error(value.error||'Tente novamente.')
  return value
 }
 async function finishSignin(account){
  // Keep the regular picker on locked profiles, switched sessions and network errors.
  try{
   const res=await fetch('/cinema/me',{cache:'no-store'})
   if(res.ok){
    const {profiles,active,owner}=await res.json()
    const only=profiles?.length===1?profiles[0]:null
    if(!owner&&!active&&only&&!only.locked&&only.id===account.profile){
     await request('enter',{profile:only.id})
    }
   }
  }catch{}
  location.replace('/')
 }
 async function picture(file){
  if(!file)return ''
  if(file.size>12000000||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error('Use JPG, PNG ou WebP até 12 MB.')
  const img=await createImageBitmap(file),canvas=document.createElement('canvas')
  canvas.width=canvas.height=300
  const side=Math.min(img.width,img.height)
  canvas.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,300,300)
  img.close()
  return canvas.toDataURL('image/jpeg',.82)
 }
 function loginForm(token){
  out.textContent=''
  main.innerHTML=(token?'<h2>Boas-vindas ao Symples</h2><p>Crie seu acesso para os aplicativos do convite.</p><label>Seu nome<input name="display" maxlength="32" required autocomplete="name"></label><label>Foto opcional<input type="file" accept="image/jpeg,image/png,image/webp"></label>':'<h2>Entrar com Symples ID</h2>')+
   '<label>Usuário<input name="login" autocomplete="username" maxlength="32" autocapitalize="none" placeholder="ex. ana.silva"></label><label>Senha<input type="password" autocomplete="'+(token?'new-password':'current-password')+'" placeholder="Mínimo de 10 caracteres" maxlength="128"></label><footer></footer>'
  const login=main.querySelector('[name=login]'),pass=main.querySelector('[type=password]'),row=main.querySelector('footer')
  button(row,token?'Aceitar convite':'Entrar',async()=>{
   const user=login.value.trim().toLowerCase(),name=main.querySelector('[name=display]')?.value.trim()
   if(token&&!name)throw Error('Informe seu nome.')
   if(!/^[a-z0-9._-]{3,32}$/.test(user))throw Error('Use 3 a 32 letras sem acentos, números, ponto, hífen ou sublinhado.')
   if(pass.value.length<10)throw Error('Use ao menos 10 caracteres na senha.')
   const photo=token?await picture(main.querySelector('[type=file]').files[0]):''
   const enc=new TextEncoder(),base=await crypto.subtle.importKey('raw',enc.encode(pass.value),'PBKDF2',false,['deriveBits'])
   const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('SymplesID/login/v1/'+user),iterations:600000},base,192)
   const proof=Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')
   const r=await send(token?'accept':'signin',token?{login:user,secret:token,proof}:{login:user,secret:proof})
   pass.value=''
   if(!token)return finishSignin(r)
   if(r.profile){
    try{
     await request('enter',{profile:r.profile})
     const prev=await request('passport',{profile:r.profile})
     if(!prev.revision)await request('passport',{profile:r.profile,task:'save',revision:'',name,photo:photo||'',cover:'',color:'#ff7964'})
    }catch{
     main.innerHTML='<h2>Convite aceito</h2><p>Seu acesso está pronto. Conclua o nome e a foto em Perfil → Symples ID.</p><footer></footer>'
     button(main.querySelector('footer'),'Continuar',()=>location.replace('/'),true)
     return
    }
   }
   location.replace('/')
  },true)
  pass.onkeydown=e=>{if(e.key==='Enter')row.firstChild.click()}
  if(!token){
   const extra=document.createElement('details')
   extra.innerHTML='<summary>Usar link de convite ou código pessoal</summary><input aria-label="Convite ou código" type="password" autocomplete="off"><footer></footer>'
   main.append(extra)
   button(extra.querySelector('footer'),'Continuar',async()=>{
    const value=extra.querySelector('input').value.trim()
    if(value.includes('#symples-id='))return loginForm(new URLSearchParams(new URL(value).hash.slice(1)).get("symples-id"))
    return finishSignin(await send('signin',{secret:value}))
   })
  }
 }
 loginForm(initial)
 }
}
if(typeof document!=="undefined"&&typeof location!=="undefined"&&/^(music|filmes)\.hubsymples\.com\.br$|^hubsymples-(music|filmes)\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)){
 const code=new URLSearchParams(location.hash.slice(1)).get("symples-id")
 if(code){
  window.symplesInviteOpen=true
  history.replaceState(null,"",location.pathname)
  symplesIdentity("signin",null,code)
  document.querySelector('dialog[aria-label="Symples ID"]').addEventListener('close',()=>location.replace('/'),{once:true})
 }
 document.addEventListener("click",e=>{const b=e.target.closest?.("[data-symples],[data-action=id402]");if(b){e.preventDefault();e.stopPropagation();symplesIdentity(b.dataset.symples||"admin")}},true)
}

function forgetLocalProfile(id){
 try{
  if(localStorage.getItem('playDefault')===id)localStorage.removeItem('playDefault')
  for(const key of Object.keys(localStorage)){
   if(key.startsWith('play4-'+id+'-')||key.startsWith('music75:'+id+':')||key==='first60-'+id)localStorage.removeItem(key)
  }
 }catch{}
}
// Symples ID 2. Keep the legacy local identity intact for import and rollback.
let currentPassport,passportRequest
function musicPassport(){return typeof journalKey75==='function'}
function localPassport(p){
 try{return musicPassport()?JSON.parse(localStorage.getItem('music75:'+p.id+':identity')||'{}'):{}}
 catch{return {}}
}
function passportData(p){return p&&currentPassport?.owner===p?currentPassport.value:null}
function sharedIdentity(p){
 const local=localPassport(p),data=passportData(p)
 if(!data?.revision)return local
 return {...local,name:data.name,photo:data.photo,color:data.color}
}
function fetchPassport(p,force=false){
 if(!p?.id||profile!==p||musicPassport()&&(!onlineMode||privateM))return Promise.resolve(null)
 if(!force&&passportRequest?.owner===p)return passportRequest.pending
 if(!force&&passportData(p)&&Date.now()-currentPassport.at<15000)return Promise.resolve(currentPassport.value)
 const task={owner:p}
 passportRequest=task
 task.pending=api('passport',{profile:p.id,revision:passportData(p)?.revision}).then(data=>{
  if(profile!==p||passportRequest!==task)return null
  if(data.unchanged)data=passportData(p)
  currentPassport={value:data,owner:p,at:Date.now()}
  paintPassport(p)
  return data
 }).finally(()=>{if(passportRequest===task)passportRequest=null})
 return task.pending
}
function paintPassport(p){
 const data=passportData(p)
 if(!data||profile!==p)return
 const music=musicPassport(),personal=music?sharedIdentity(p):data
 const name=personal.name||p.name
 if(music){
  const who=document.querySelector('#who')
  if(who){who.textContent=name;who.dataset.initial=name[0]?.toUpperCase()}
  if(data.color)document.body.style.setProperty('--personal',data.color)
 }
 if(!music){
  const who=document.querySelector('.who12 > span:last-child')
  if(who)who.textContent=name
  if(data.color&&typeof surface12==='function'&&typeof library!=='undefined'&&library)surface12()
 }
 document.querySelectorAll('[data-id-card]').forEach(node=>{
  if(node.dataset.idCard!==p.id)return
  const target=node.nextElementSibling
  node.replaceChildren()
  if(data.cover){
   const hero=new Image();hero.alt='';hero.src=data.cover
   hero.style.cssText='width:100%;aspect-ratio:3;object-fit:cover;border-radius:18px;display:block;margin-bottom:12px'
   hero.onload=()=>globalThis.SymplesUI?.play(hero,'fade')
   node.append(hero)
  }
  if(music&&target){
   const title=target.querySelector('h1'),face=target.querySelector('.avatar95')
   if(title)title.textContent=name
   if(face){
    face.outerHTML=avatar95(personal)
    globalThis.SymplesUI?.play(target.querySelector('.avatar95'),'fade')
   }
  }else if(!music){
   const heading=node.closest('dialog')?.querySelector('h2')
   if(heading)heading.textContent=name
   if(data.photo){
    const img=new Image();img.src=data.photo;img.alt='';img.style.cssText='width:60px;height:60px;object-fit:cover;border-radius:50%'
    node.append(img)
   }
   if(data.cover&&target)target.querySelectorAll('img').forEach(img=>img.hidden=true)
   const b=document.createElement('button')
   b.textContent='Symples ID · Minha conta';b.dataset.passport=''
   b.style.cssText='margin:8px 12px;padding:12px 16px;border-radius:20px;background:#ffffff12;color:inherit'
   node.append(b)
  }
  const text=document.createElement('p')
  text.textContent=[data.handle?'@'+data.handle:'',data.bio].filter(Boolean).join(' · ')
  text.style.cssText='overflow-wrap:anywhere;margin:6px 0 14px'
  if(text.textContent)node.append(text)
 })
}
function mountPassport(target,music){
 if(!target||!profile?.id)return
 const node=document.createElement('div')
 node.dataset.idCard=profile.id
 if(!music){
  const b=document.createElement('button')
  b.dataset.passport='';b.textContent='Symples ID · Minha conta'
  node.append(b)
 }
 target.before(node)
 paintPassport(profile)
 fetchPassport(profile).catch(()=>{})
}
async function openPassport(){
 const p=profile,music=musicPassport()
 if(!p?.id)return
 const d=document.createElement('dialog')
 d.setAttribute('aria-label','Symples ID')
 d.style.cssText='padding:0;width:min(468px,94vw);max-width:94vw;max-height:90dvh;overflow:auto;background:#14151b;color:white;border:1px solid #ffffff20;border-radius:22px;margin:auto;scrollbar-width:none'
 const host=document.createElement('div')
 d.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 *{box-sizing:border-box}section{padding:20px;color:#f7f7fb;font:14px/1.5 system-ui;text-align:left;color-scheme:dark}
 header,nav,.line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between;font-size:19px;font-weight:650;margin-bottom:16px}
 button,a,input,textarea{font:inherit;color:inherit;border-radius:12px;border:1px solid #ffffff18;background:#22242d;padding:10px 13px;max-width:100%;min-height:44px}
 button,a{cursor:pointer;text-decoration:none;font-weight:600}button:hover,a:hover{background:#343642}
 label{display:block;margin:14px 0 6px}input,textarea{display:block;width:100%;margin-top:6px;font-size:16px}
 input[type=color]{padding:3px}input[type=range]{padding:0;margin:0}p,small{color:#c5c7d2;overflow-wrap:anywhere}
 .hero{background:linear-gradient(115deg,var(--accent),#21232e);border-radius:16px;aspect-ratio:3;position:relative;margin-bottom:42px}
 .hero img{width:100%;height:100%;border-radius:inherit;object-fit:cover;position:absolute}
 .hero img.face{width:78px;height:78px;left:15px;bottom:-31px;border:4px solid #14151b;border-radius:50%;background:#363946}
 .hot{background:#ff996d;color:#211107;border:none}.hot:hover{background:#ffb28e}button:disabled{opacity:.5}
 details{margin-top:16px;padding-top:12px;border-top:1px solid #ffffff16}summary{cursor:pointer;padding:8px 0;font-weight:600}
 .choice img{width:38px;height:38px;object-fit:cover;border-radius:50%;vertical-align:middle;margin-right:5px}
 .choice[aria-pressed=true]{outline:2px solid #ff996d}h2{margin:4px 0;overflow-wrap:anywhere}
 [role=status]{white-space:pre-wrap;color:#ffc39c}.qr img{width:180px;height:auto;border-radius:14px}
 </style><section><header>Symples ID<button aria-label="Fechar">×</button></header><div role="status">Carregando perfil…</div><main></main></section>`
 const get=s=>root.querySelector(s),main=get('main'),status=get('[role=status]')
 get('header button').onclick=()=>d.close()
 document.body.append(d);d.showModal()
 const alive=()=>d.open&&profile===p
 const timer=setInterval(()=>{if(!alive())d.close()},1000)
 d.onclose=()=>{clearInterval(timer);d.remove()}
 const fail=e=>{status.textContent=e.message||'Não foi possível concluir.';d.scrollTop=0}
 function el(tag,parent,text,cls){
  const n=document.createElement(tag);if(cls)n.className=cls
  if(text)n.textContent=text
  parent.append(n);return n
 }
 function button(parent,text,fn,cls){
  const b=el('button',parent,text,cls)
  b.onclick=async()=>{if(!alive())return;b.disabled=true;try{await fn()}catch(e){fail(e)}finally{b.disabled=false}}
  return b
 }
 function group(title){
  const box=el('details',main);el('summary',box,title);return box
 }
 try{
  const data=await fetchPassport(p,true)
  if(!alive())return
  if(!data)throw Error('Saia do modo privado e conecte-se para editar sua conta.')
  const local=localPassport(p)
  let photo=data.revision?data.photo:local.photo||data.legacy||'',cover=data.cover||'',color=data.color||local.color||'#ce664c'
  const title=data.revision?data.name:local.name||data.name
  status.textContent=''
  const hero=el('div',main,'','hero'),banner=el('img',hero),face=el('img',hero,'','face')
  banner.alt=face.alt=''
  function redraw(){
   hero.style.setProperty('--accent',color)
   for(const [node,src] of [[banner,cover],[face,photo]]){
    node.hidden=!src
    if(src)node.src=src;else node.removeAttribute('src')
   }
  }
  redraw()
  el('h2',main,title)
  el('small',main,[data.handle&&'@'+data.handle,data.created&&'Identidade criada em '+new Date(data.created).toLocaleDateString('pt-BR')].filter(Boolean).join(' · '))
  if(data.bio)el('p',main,data.bio)
  const links=el('nav',main)
  links.style.marginTop='14px'
  for(const [app,label,domain] of [['music','Music','music'],['play','Play','filmes']]){
   if(!data.apps.includes(app))continue
   const a=el('a',links,label);a.href=music===(app==='music')?'/':'https://hubsymples-'+domain+'.vercel.app/'
   if(music===(app==='music')){a.onclick=e=>{e.preventDefault();d.close()}}
  }
  if(music)button(links,'Karaokê',()=>{d.close();go300('home')})
  else if(data.apps.includes('music'))el('a',links,'Karaokê').href='https://hubsymples-music.vercel.app/#karaoke=home'
  if(!data.child){
   const edit=group('Editar perfil compartilhado')
   edit.open=!data.revision
   el('p',edit,'As alterações valem para o Music e o Play. As fotos anteriores dos aplicativos continuam disponíveis na origem.')
   function input(label,value,max,type='text'){
    const field=el('input',el('label',edit,label))
    field.type=type;field.value=value||'';field.maxLength=max;return field
   }
   const name=input('Nome de exibição',title,50),handle=input('Identificador · 3 a 24 letras sem acentos, números ou _',data.handle,24),bio=input('Biografia',data.bio,180)
   const tone=input('Cor de destaque',color,7,'color')
   tone.oninput=()=>{color=tone.value;redraw()}
   const choices=el('div',edit,'','line')
   let selected=!data.revision&&local.photo&&data.legacy&&local.photo!==data.legacy?false:true
   if(!selected)el('p',edit,'Há duas fotos diferentes. Escolha qual usar antes de salvar.')
   for(const [src,label] of [[local.photo,'Music'],[data.legacy,'Play'],[data.revision&&data.photo,'Atual']]){
    if(!src)continue
    const b=button(choices,label,()=>{photo=src;selected=true;redraw();choices.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n===b)))},'choice')
    const img=new Image();img.src=src;img.alt='';b.prepend(img)
   }
   for(const isFace of [true,false]){
    const file=input(isFace?'Foto':'Capa','',1,'file')
    if(!music&&!isFace&&typeof cfg32==='function'){
     const item=library?.items?.find(item=>item.id===cfg32('identity32').cover)
     const path=String(item?.backdrop||item?.poster||'').replace(/^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+/,'')
     if(/^\/[\w.-]+\.(jpg|png|webp)$/i.test(path))button(edit,'Importar capa atual do Play',async()=>{
      const img=new Image();img.crossOrigin='anonymous';img.src='https://image.tmdb.org/t/p/w1280'+path
      await img.decode()
      const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight
      c.getContext('2d').drawImage(img,0,0)
      await importFile(await new Promise(done=>c.toBlob(done,'image/jpeg',.94)))
     })
    }
    file.accept='image/png,image/jpeg,image/webp'
    const tools=el('div',edit)
    let version=0
    file.onchange=()=>importFile(file.files[0])
    async function importFile(f){
     const seq=++version
     if(!f)return
     try{
      if(f.size>12000000||!/^image\/(jpeg|png|webp)$/.test(f.type))throw Error('Use JPG, PNG ou WebP de até 12 MB.')
      const img=await createImageBitmap(f)
      if(seq!==version||!alive()){img.close();return}
      const c=document.createElement('canvas'),ctx=c.getContext('2d')
      c.width=isFace?480:1200;c.height=isFace?480:400
      tools.replaceChildren()
      function slider(text,start,max){
       const n=el('input',el('label',tools,text));n.type='range';n.max=max;n.value=start;n.oninput=crop;return n
      }
      const zoom=slider('Zoom',100,300),x=slider('Horizontal',50,100),y=slider('Vertical',50,100)
      zoom.min=100
      function crop(){
       const scale=Math.max(c.width/img.width,c.height/img.height)*zoom.value/100
       const w=c.width/scale,h=c.height/scale
       ctx.fillStyle='#171820';ctx.fillRect(0,0,c.width,c.height)
       ctx.drawImage(img,(img.width-w)*x.value/100,(img.height-h)*y.value/100,w,h,0,0,c.width,c.height)
       let quality=.88,value
       do{value=c.toDataURL('image/jpeg',quality);quality-=.1}while(value.length>(isFace?180000:420000)&&quality>.25)
       if(isFace){photo=value;selected=true}else cover=value
       redraw()
      }
      crop()
      const preview=el('canvas',tools);preview.width=c.width;preview.height=c.height;preview.style.cssText='width:100%;max-height:150px;object-fit:contain'
      const show=()=>preview.getContext('2d').drawImage(c,0,0)
      tools.oninput=show;show()
      if(!isFace)button(tools,'Usar cor da capa',()=>{
       const sample=document.createElement('canvas');sample.width=sample.height=1
       const g=sample.getContext('2d');g.drawImage(c,0,0,1,1)
       tone.value=color='#'+Array.from(g.getImageData(0,0,1,1).data.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');redraw()
      })
      d.addEventListener('close',()=>img.close(),{once:true})
     }catch(e){file.value='';fail(e)}
    }
    button(edit,isFace?'Remover foto':'Remover capa',()=>{version++;tools.replaceChildren();file.value='';if(isFace){photo='';selected=true}else cover='';redraw()})
   }
   el('p',edit,'Apenas quem tem acesso a este perfil pode abrir a identidade compartilhada.')
   button(edit,'Salvar nos dois aplicativos',async()=>{
    if(!selected)throw Error('Escolha a foto do Music ou do Play.')
    await api('passport',{profile:p.id,task:'save',name:name.value,handle:handle.value,bio:bio.value,color,revision:data.revision,photo,cover})
    if(!alive())return
    await fetchPassport(p,true)
    d.close();if(typeof toast==='function')toast('Perfil salvo no Symples ID.')
   },'hot')
  }
  if(!music)button(group('Preferências do Play'),'Visual do Play',()=>{d.close();identity32()})
  if(music&&data.revision)button(group('Preferências do Music'),'Símbolo, favorita e ajustes locais',()=>{d.close();navigate('edit95')})
  const stats=group('Retrospectiva e aparelhos')
  stats.ontoggle=async()=>{
   if(!stats.open)return
   try{
    const info=await api('passport',{profile:p.id,task:'overview'})
    if(!alive())return
    stats.querySelector('article')?.remove()
    const panel=el('article',stats)
    for(const [k,label] of [['music','faixas'],['play','títulos']])if(info[k])el('p',panel,info.year+' · '+info[k].n+' '+label+' · '+Math.floor((info[k].seconds||0)/60)+' min')
    if(info.live)el('p',panel,'Connect · '+info.live.title)
    for(const device of info.devices){
     const row=el('div',panel,'','line')
     el('span',row,device.label+' · '+device.scope+(device.current?' · Este aparelho':''))
     if(!device.current)button(row,'Encerrar',async()=>{await api('passport',{profile:p.id,task:'revoke',target:device.id});row.remove()})
    }
   }catch(e){fail(e)}
  }
  if(!data.child){
   const box=group('Passaporte · QR pessoal')
   el('p',box,'Mostra apenas o nome e o identificador. Não concede acesso.')
   button(box,'Mostrar QR',async()=>{
    if(!window.qrcode)await new Promise((ok,no)=>{const script=document.createElement('script');script.src='/play-qr.js';script.onload=ok;script.onerror=no;document.head.append(script)})
    const qr=window.qrcode(0,'M');qr.addData(unescape(encodeURIComponent('Symples ID · '+title+(data.handle?' @'+data.handle:''))));qr.make()
    box.querySelector('.qr')?.remove()
    el('div',box,'','qr').innerHTML=qr.createImgTag(5,20,'Passaporte')
   })
  }
  const access=group('Conta e privacidade')
  el('p',access,'Sua foto, capa e biografia são compartilhadas entre os apps. O histórico e as preferências de reprodução continuam separados.')
  if(music)button(access,'Aparelhos e Connect',()=>{d.close();act('connect50')})
  if(me.owner)button(access,'Convites',()=>{d.close();symplesIdentity('admin')})
  button(access,'Trocar perfil',()=>{d.close();if(music)act('switch');else{document.querySelector('[data-action=profiles]')?.click()}})
 }catch(e){fail(e)}
}
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-passport]')){e.preventDefault();e.stopPropagation();openPassport()}
 },true)
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&typeof profile!=='undefined'&&profile?.id)fetchPassport(profile,!!document.querySelector('[data-id-card]')).catch(()=>{})
 })
}

// One top-level round trip. Only the initiating tab holds the verifier.
const bridgeOrigins={
 'hubsymples-music.vercel.app':'hubsymples-filmes.vercel.app',
 'hubsymples-filmes.vercel.app':'hubsymples-music.vercel.app',
 'music.hubsymples.com.br':'filmes.hubsymples.com.br',
 'filmes.hubsymples.com.br':'music.hubsymples.com.br'
}
function bridgePeer(){
 return location.protocol==='https:'&&location.pathname==='/'&&!location.search&&window.top===window&&bridgeOrigins[location.host]
}
async function bridgeRequest(body){
 const response=await fetch('/cinema/bridge',{method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000),headers:{'Content-Type':'application/json','X-Cinema':'1'},body:JSON.stringify(body)})
 if(!response.ok)throw Error('Entre neste aplicativo para continuar.')
 return response.json()
}
let triedBridge=false
async function bridgeStart(){
 const peer=bridgePeer()
 if(!peer||triedBridge||!navigator.onLine||location.hash&&!/^#karaoke=home$/.test(location.hash))return false
 triedBridge=true
 try{
  const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
  const verifier=hex(crypto.getRandomValues(new Uint8Array(32)))
  const challenge=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
  sessionStorage.setItem('symples-transfer',JSON.stringify({verifier,at:Date.now(),hash:location.hash}))
  location.replace('https://'+peer+'/#id-request='+challenge)
  return true
 }catch{return false}
}
async function bridgeArrival(){
 const peer=bridgePeer(),match=/^#id-(request|return)=([a-f0-9]{64}|none)$/.exec(location.hash)
 if(!peer||!match)return false
 triedBridge=true
 history.replaceState(null,'','/')
 if(match[1]==='request'){
  let secret='none'
  try{secret=(await bridgeRequest({task:'issue',challenge:match[2]})).secret}catch{}
  location.replace('https://'+peer+'/#id-return='+secret)
  return true
 }
 try{
  const state=JSON.parse(sessionStorage.getItem('symples-transfer'))
  sessionStorage.removeItem('symples-transfer')
  if(state?.hash==='#karaoke=home')history.replaceState(null,'','/'+state.hash)
  if(match[2]!=='none'&&state&&Date.now()-state.at<90000)await bridgeRequest({task:'redeem',secret:match[2],verifier:state.verifier})
 }catch{}
 return false
}
