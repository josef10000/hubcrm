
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
 const {members}=await send("members")
 list.textContent=members.length?"":"Ainda não há convites."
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
 }
 }
 if(mode==="admin")admin().catch(e=>out.textContent=e.message)
 else{
 main.innerHTML='<h2>Entre com Symples ID</h2><p>Use o convite recebido ou seu código pessoal.</p><input aria-label="Convite ou código" type="password" autocomplete="off"><footer></footer>'
 const input=main.querySelector("input");input.value=initial
 async function submit(){
 const raw=input.value.trim(),secret=raw.split("#symples-id=").at(-1)
 const r=await send(raw.includes("#symples-id=")||initial&&raw===initial?"accept":"signin",{secret})
 if(r.credential)result(r.credential,false);else location.replace("/")
 }
 button(main.querySelector("footer"),initial?"Ativar convite":"Entrar",submit,true)
 input.onkeydown=e=>{if(e.key==="Enter")main.querySelector("button").click()}
 input.focus()
 }
}
if(typeof document!=="undefined"&&typeof location!=="undefined"&&/^(music|filmes)\.hubsymples\.com\.br$|^hubsymples-(music|filmes)\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)){
 const code=new URLSearchParams(location.hash.slice(1)).get("symples-id")
 if(code){history.replaceState(null,"",location.pathname);setTimeout(()=>symplesIdentity("signin",null,code),350)}
 document.addEventListener("click",e=>{const b=e.target.closest?.("[data-symples],[data-action=id402]");if(b){e.preventDefault();e.stopPropagation();symplesIdentity(b.dataset.symples||"admin")}},true)
}
