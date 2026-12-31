// Symples Play · Sala 900
let room900 = null,
  guest900 = null,
  marathon900 = null;
const params900 = new URLSearchParams(location.hash.slice(1));
const film900 = () => document.querySelector(".deck > video");
const name900 = (i) => i.title.replace(/\.(mp4|mkv|webm|avi)$/i, "");
const call900 = (cine, fields = {}) =>
  api("personal", { profile: profile?.id, cine, ...fields });
function tap900(el, text, fn, cls = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = text;
  b.onclick = async (e) => {
    e.stopPropagation();
    if (b.disabled) return;
    b.disabled = true;
    try {
      await fn(b);
    } catch (err) {
      toast(err.message || "Operação indisponível.");
    } finally {
      b.disabled = false;
    }
  };
  el.append(b);
  return b;
}
function snapshot900() {
  const v = film900(),
    i = library?.items.find((x) => x.id === v?.dataset.item);
  if (!i) return { paused: true, name: "Escolhendo o filme" };
  return {
    id: i.id,
    name: name900(i),
    duration: v.duration || 0,
    time: v.currentTime,
    paused: v.paused || v.readyState < 3,
    volume: v.muted ? 0 : v.volume,
    rate: v.playbackRate,
  };
}
function episode900(item) {
  if (!item?.series) return;
  const list = sorted(library.items.filter((x) => x.series === item.series));
  return list[list.indexOf(item) + 1];
}
function next900() {
  const v = film900(),
    i = library.items.find((x) => x.id === v?.dataset.item);
  const next = room900?.queue.shift() || episode900(i);
  if (next) play(next.id);
  else toast("Fim da seleção.");
}
function captions900(v) { return v.toggleCC?.(); }
async function command900(r, { cmd, n, voter }) {
  const v = film900(),
    i = r.items[n];
  if(cmd==="vote"&&i&&voter){
    r.votes??=new Map()
    if(r.votes.size<100||r.votes.has(voter))r.votes.set(voter,n)
    return
  }
  if (cmd === "dequeue") {
    if (n < r.queue.length) r.queue.splice(n, 1);
    return;
  }
  if (cmd === "jump" && v && Number.isFinite(v.duration)) {
    v.currentTime = Math.max(
      0,
      Math.min(v.duration, v.currentTime + (n ? 10 : -10)),
    );
    return;
  }
  if (cmd === "queue" && i && r.queue.length < 50) {
    r.queue.push(i);
    toast("Na fila · " + name900(i));
    return;
  }
  if (cmd === "pick" && i) {
    play(i.id);
    return;
  }
  if (!v) return;
  if (cmd === "play")
    await v.play().catch(() => toast("Clique no player para liberar o áudio."));
  if (cmd === "pause") v.pause();
  if (cmd === "next") next900();
  if (cmd === "cc") captions900(v);
  if(["sound","delay","track"].includes(cmd))await v.remote1100?.(cmd,n)
  if (cmd === "seek" && isFinite(v.duration))
    v.currentTime = Math.min(n, v.duration);
  if (cmd === "rate") v.playbackRate = n;
  if (cmd === "vol") {
    v.volume = n;
    v.muted = !n;
    if ($("#vol")) $("#vol").value = n;
  }
}
// Host and guests use the same server deadline, even if they join mid-count.
function premiereUI(room,until,serverNow,host=false){
  const video=film900()
  if(!video||!until||until<=serverNow||room.intro===until)return
  room.intro=until
  room.stopIntro?.()
  const deadline=performance.now()+until-serverNow
  const panel=document.createElement('div')
  panel.className='groupIntroUI'
  panel.innerHTML='<small>SYMPLES PLAY APRESENTA</small><strong></strong><span></span><b></b>'
  panel.querySelector('strong').textContent=snapshot900().name
  const people=(room.members||[]).filter(p=>typeof p==='string'||p.ok&&!p.blocked).map(p=>p.name||p)
  panel.querySelector('span').textContent=[...new Set([profile.name,...people])].slice(0,12).join(' · ')
  video.parentElement.append(panel)
  let timer
  const stop=()=>{clearTimeout(timer);panel.remove();video.removeEventListener('playing',stop)}
  room.stopIntro=stop
  video.addEventListener('playing',stop,{once:true})
  globalThis.SymplesUI?.cascade(panel.children)
  const tick=()=>{
    const left=deadline-performance.now()
    if(!video.isConnected||room!==(host?room900:guest900))return stop()
    if(left<=0){
      stop()
      if(host&&left>-1800)video.play().catch(()=>toast('Toque em reproduzir para começar.'))
      return
    }
    const count=Math.ceil(left/1000)
    const label=panel.querySelector('b')
    label.textContent=count<=5?String(count):''
    if(count<=5)globalThis.SymplesUI?.play(label,'pop')
    timer=setTimeout(tick,Math.max(30,left-(count-1)*1000+5))
  }
  tick()
}
function clear900() {
  room900?.stopIntro?.();guest900?.stopIntro?.()
  for (const r of [room900, guest900]) if (r) clearTimeout(r.timer);
  room900 = guest900 = null;
  $("#watchPanel900")?.remove();
}
async function host900(r) {
  if (room900 !== r) return;
  if (
    r.owner !== profile?.id ||
    Date.now() > r.expires ||
    opts(profile).private
  )
    return clear900();
  try {
    const data = await call900("host", {
      room: r.room,
      snapshot: snapshot900(),
      received:r.received,
      lineup: r.queue.map((i) => r.items.indexOf(i)),
    });
    if (room900 !== r) return;
    for (const ev of data.events) {
      await command900(r, ev)
      if(ev.receipt){
        r.received=[...(r.received||[]),ev.receipt].slice(-20)
        globalThis.SymplesUI?.play(film900()?.parentElement.querySelector('#central'),'pop')
      }
    }
    const pending = data.members.filter((x) => !x.ok && !x.blocked);
    if (pending.length > r.pending)
      toast("Pedido de entrada · Abra a sala para aprovar.");
    r.pending = pending.length;
    r.members = data.members;
    r.chat = data.chat;
    r.errors = 0;
    renderRoom900(r);
  } catch (e) {
    if (++r.errors === 3) toast("Tentando reconectar o controle.");
    if (r.errors > 9) return clear900();
  }
  if (r === room900)
    r.timer = setTimeout(() => host900(r), r.errors ? 7000 : 2000);
}
async function showInvite900(role) {
  if (!room900) {
    if (profile.kids || opts(profile).private)
      throw Error("Use um perfil adulto fora do modo privado.");
    const items = [
      ...new Set([
        library.items.find((i) => i.id === film900()?.dataset.item),
        ...library.items,
      ]),
    ]
      .filter(Boolean)
      .slice(0, 150);
    const data = await call900("create", {
      choices: items.map((i) => name900(i).slice(0, 120)),
      snapshot: snapshot900(),
    });
    room900 = {
      ...data,
      owner: profile.id,
      items,
      queue: [],
      members: [],
      chat: [],
      pending: 0,
      errors: 0,
    };
    host900(room900);
  }
  const r = room900,
    remote = role === "phone";
  const url = location.origin + "/#" + role + "=" + r[role];
  const d = dialog(
    "<h2>" +
      (remote ? "Controle pelo celular" : "Assistir juntos") +
      "</h2><p>" +
      (remote
        ? "Quem receber este link poderá controlar a reprodução e ver até 150 títulos. O link não libera os vídeos."
        : "Cada pessoa entra com seu perfil e precisa ter acesso ao título. Aprove os pedidos em Participantes.") +
      '</p><div class="qr900"></div><input readonly aria-label="Link da sala" value="' +
      esc(url) +
      '"><div class="line"></div><small>Expira às ' +
      new Date(r.expires).toLocaleTimeString("pt-BR") +
      "</small>",
  );
  d.classList.add("pair900");
  const playing=library.items.find(i=>i.id===film900()?.dataset.item)
  if(playing){
   const ticket=document.createElement("div");ticket.className="pass2000"
   ticket.innerHTML=artwork(playing)+"<strong>"+esc(name900(playing))+"</strong><time>"+new Date().toLocaleString("pt-BR")+"</time>"
   d.querySelector(".qr900").before(ticket)
  }
  const a = d.querySelector(".line");
  tap900(
    a,
    "Copiar link",
    async () => {
      await navigator.clipboard.writeText(url);
      toast("Link copiado.");
    },
    "hot",
  );
  if (navigator.share)
    tap900(a, "Compartilhar", () =>
      navigator.share({ title: "Symples Play", url }),
    );
  tap900(a, "Participantes", () => {
    d.close();
    roomPanel900();
  });
  tap900(a, "Encerrar", () => end900(d));
  if (!window.qrcode)
    await new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "/play-qr.js";
      s.onload = ok;
      s.onerror = () => no(Error("QR indisponível. Use o link."));
      document.head.append(s);
    });
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  d.querySelector(".qr900").innerHTML = qr.createImgTag(5, 12);
}
async function end900(d) {
  if (room900) await call900("end", { room: room900.room });
  clear900();
  d?.close();
  toast("Conexão encerrada.");
}
function roomPanel900() {
  const r = room900 || guest900;
  if (!r && (profile.kids || opts(profile).private))
    return toast("Use um perfil adulto fora do modo privado.");
  const d = dialog(
    '<h2>Sala de cinema</h2><div class="line"></div><section id="people900"></section><div id="messages900" aria-live="polite"></div>',
  );
  d.id = "watchPanel900";
  d.setAttribute("aria-label","Sala de cinema");
  const heading=d.querySelector("h2");heading.tabIndex=-1;heading.focus();
  const actions = d.querySelector(".line");
  actions.className = "roomChoices";
  function choice(label, hint, path, run) {
    const button=tap900(actions,label,()=>{d.close();return run()});
    button.setAttribute("aria-label",label);
    button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg><span><strong>'+label+'</strong><small>'+hint+'</small></span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
  }
  if (!guest900) {
    choice("Controle remoto","Controle esta tela pelo celular.",
      "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18.5h4",
      ()=>showInvite900("phone"));
    choice("Assistir juntos","Sincronize o vídeo com amigos.",
      "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM1 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M16 4.5a4 4 0 0 1 0 7.5M18 14a6 6 0 0 1 5 6",
      ()=>showInvite900("invite"));
    if(room900&&film900())choice("Abertura da sala","Contagem regressiva com os convidados.",
      "M4 6h16v12H4ZM10 9l5 3-5 3Z",async()=>{
        const video=film900()
        if(!video||room900!==r)return
        const resume=!video.paused
        video.pause()
        try{
          const launch=await call900('premiere',{room:r.room,item:video.dataset.item})
          if(room900===r&&video===film900())premiereUI(r,launch.until,launch.now,true)
        }catch(err){if(resume&&video.isConnected)video.play().catch(()=>{});throw err}
      })
    if (film900()) choice("Reprodução","Ajuste o player desta tela.",
      "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
      ()=>film900()?.settings900());
  }
  if (!r) return;
  tap900(actions, room900 ? "Encerrar sala" : "Sair da sala", () => end900(d));
  const form = document.createElement("form");
  form.innerHTML =
    '<input aria-label="Mensagem" placeholder="Mensagem para a sala" maxlength="175" required><button>Enviar</button>';
  d.append(form);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const field = form.querySelector("input");
    if (!field.value.trim()) return;
    try {
      await call900(room900 ? "host" : "join", {
        room: r.room,
        token: r.token,
        snapshot: snapshot900(),
        message: field.value,
        chatOnly: true,
      });
      field.value = "";
    } catch (err) {
      toast(err.message);
    }
  };
  for (const text of ["👏", "❤️", "😂"])
    tap900(d, text, () => {
      form.querySelector("input").value = text;
      form.requestSubmit();
    });
  renderRoom900(r);
}
function renderRoom900(r) {
  const people = $("#people900"),
    chat = $("#messages900");
  if (!people || !chat) return;
  const markup = JSON.stringify([r.members, r.queue?.map((i) => i.id),votes2000(r)]);
  if (people.dataset.version !== markup) {
    people.dataset.version = markup;
    people.innerHTML = "<h3>Participantes</h3>";
    for (const member of r.members || []) {
      if (member.blocked) continue;
      const el = document.createElement("div");
      el.className = "line";
      el.textContent = member.name || member;
      if (room900) {
        const decide = (admit) => async () => {
          await call900("host", {
            room: r.room,
            member: member.key,
            admit,
            snapshot: snapshot900(),
            chatOnly: true,
          });
          el.remove();
        };
        if (!member.ok) tap900(el, "Aprovar", decide(true), "hot");
        tap900(el, member.ok ? "Remover" : "Recusar", decide(false));
      }
      people.append(el);
    }
    if(room900&&r.votes?.size){
      const label=document.createElement('h3')
      label.textContent="Votos da sala · "+r.votes.size;people.append(label)
      for(const [n,count] of votes2000(r).slice(0,5))tap900(people,count+" · "+name900(r.items[n]),()=>{people.closest("dialog")?.close();play(r.items[n].id)},"row900")
      tap900(people,"Zerar votação",()=>{r.votes.clear();renderRoom900(r)})
    }
    if (room900 && r.queue.length)
      people.insertAdjacentHTML(
        "beforeend",
        "<p>Fila · " + r.queue.map((i) => title(i)).join(" → ") + "</p>",
      );
  }
  const text = (r.chat || [])
    .map((m) => "<p><b>" + esc(m.name) + "</b> " + esc(m.text) + "</p>")
    .join("");
  if (chat.innerHTML !== text) {
    chat.innerHTML = text;
    chat.scrollTop = chat.scrollHeight;
  }
}
async function join900(r) {
  if (guest900 !== r) return;
  if (r.owner !== profile?.id || opts(profile).private) return clear900();
  try {
    const data = await call900("join", {
      token: r.token,
      request: true,
      name: profile.name,
    });
    if (guest900 !== r) return;
    if (data.blocked) throw Error("Participação encerrada.");
    if (data.waiting) {
      if (!r.waiting) {
        r.waiting = true;
        toast("Aguardando aprovação do anfitrião.");
      }
    } else {
      r.members = data.members;
      r.chat = data.chat;
      renderRoom900(r);
      const s = data.state;
      if (!s.id || data.now - s.stamp > 42000) {
        film900()?.pause();
        if (!r.away) toast("Aguardando o anfitrião.");
        r.away = true;
      } else if (library.items.some((i) => i.id === s.id)) {
        r.away = false;
        const t =
          s.time +
          (s.paused ? 0 : (Math.max(0, data.now - s.stamp) * s.rate) / 1000);
        if (film900()?.dataset.item !== s.id) {
          seek6 = t;
          play(s.id);
          if (s.paused) film900()?.pause();
        }
        const v = film900();
        if(s.premiere>data.now&&v){v.pause();premiereUI(r,s.premiere,data.now)}
        if (v && v.readyState >= 1) {
          if (Math.abs(v.currentTime - t) > 1.8)
            v.currentTime = Math.min(t, v.duration);
          v.playbackRate = s.rate;
          if (s.paused && !v.paused) v.pause();
          else if (!s.paused && !(s.premiere>data.now) && v.paused && !v.ended)
            await v.play().catch(() => {
              if (!r.warned) toast("Clique no player para iniciar.");
              r.warned = true;
            });
        }
      } else if (s.id && !library.loading)
        throw Error("Este título não está disponível no seu perfil.");
    }
    r.errors = 0;
  } catch (e) {
    if (++r.errors >= 3 || /encerrada|perfil/.test(e.message)) {
      clear900();
      toast(e.message);
      return;
    }
  }
  if (guest900 === r) r.timer = setTimeout(() => join900(r), 2500);
}
function startup900() {
  if (profile) {
    document.body.dataset.cinema = "immersive";
    const host = $("#feature12");
    if (host && !$(".options900")) {
      const bar = document.createElement("div");
      bar.className = "options900";
      host.after(bar);
      tap900(bar, "Escolher agora", discover900);
      tap900(bar, "Sala", roomPanel900);
    }
  }
  if (!profile || !library) return;
  syncProgress900();
  const shortcut=['lista','buscar','sala'].find(k=>params900.has(k))
  if(shortcut&&!params900.has('invite')&&!params900.has('scene')){
    params900.delete(shortcut)
    history.replaceState(history.state,'',location.pathname+location.search)
    queueMicrotask(()=>{
      if(!profile||!library||screen==='player')return
      if(shortcut==='lista')home('liked')
      if(shortcut==='buscar')document.querySelector('nav [data-action=find12]')?.click()
      if(shortcut==='sala')roomPanel900()
    })
  }
  if (params900.has("invite") && !guest900) {
    const token = params900.get("invite");
    params900.delete("invite");
    history.replaceState({}, "", location.pathname);
    const d = dialog(
      "<h2>Assistir juntos</h2><p>Ao entrar, seu nome ficará visível na sala e a reprodução seguirá o anfitrião.</p>",
    );
    tap900(
      d,
      "Solicitar entrada",
      () => {
        d.close();
        guest900 = { token, errors: 0, owner: profile.id };
        join900(guest900);
      },
      "hot",
    );
  }
  const id = params900.get("scene");
  if (id && library.items.some((i) => i.id === id)) {
    params900.delete("scene");
    const d = dialog("<h2>Momento compartilhado</h2>");
    tap900(
      d,
      "Assistir cena",
      () => {
        d.close();
        seek6 = Math.max(0, +params900.get("at") || 0);
        play(id);
      },
      "hot",
    );
  }
}
async function phone900(token) {
  document.body.classList.add("phone900");
  main.innerHTML =
    '<section class="hand900"><small>SYMPLES PLAY　 /　 CONTROLE</small><h1>Conectando…</h1><output aria-live="polite"></output><input id="pos900" type="range" min="0" max="1" aria-label="Posição"><div class="keys900"></div><label>Volume<input type="range" id="vol900" aria-label="Volume" min="0" max="1" step=".01"></label><div class="line"></div><section id="lineup900"></section><input type="search" placeholder="Buscar no catálogo da sessão" aria-label="Buscar filme"><section id="choices900"></section></section>';
  let state = {},
    choices = [],
    timer,
    busy = 0,
    stamp = 0;
  const output = main.querySelector("output"),
    slider = $("#pos900"),
    volume = $("#vol900");
  let voter=crypto.randomUUID()
  try{voter=localStorage.getItem("voteDevice2000")||voter;localStorage.setItem("voteDevice2000",voter)}catch{}
  let awaiting
  async function send(cmd, n) {
    const seq = ++busy
    const receipt=cmd?crypto.randomUUID():undefined
    if(cmd){
      awaiting={receipt,at:Date.now()}
      output.textContent="Enviando…"
      globalThis.SymplesUI?.signal(output)
    }
    try {
      const data = await api("personal", {
        cine: "phone",
        token,
        cmd,
        n,
        receipt,voter:cmd==="vote"?voter:undefined,list: !choices.length,
      });
      if(cmd==="vote")for(const b of document.querySelectorAll("[data-vote2000]"))b.textContent=+b.dataset.vote2000===n?"✓ Voto":"Votar"
      if (seq < stamp) return;
      stamp = seq;
      // Server timestamps share the host clock, even when the phone clock differs.
      const age = Math.max(0, data.now - data.stamp);
      if (!data.paused && age < 35000 && data.duration)
        data.time = Math.min(
          data.duration,
          data.time + (age * data.rate) / 1000,
        );
      state = data;
      if (data.choices) {
        choices = data.choices;
        drawChoices();
      }
      const q = $("#lineup900");
      const ids = data.lineup || [];
      if (q.dataset.ids !== JSON.stringify(ids)) {
        q.dataset.ids = JSON.stringify(ids);
        q.textContent = ids.length ? "A seguir · " + ids.length : "";
        ids.forEach((id, n) => {
          const row = document.createElement("div");
          row.textContent = choices[id];
          tap900(row, "Retirar", () => send("dequeue", n));
          q.append(row);
        });
      }
      main.querySelector("h1").textContent = data.name;
      const received=awaiting&&data.received?.includes(awaiting.receipt)
      const expired=awaiting&&Date.now()-awaiting.at>16000
      if(received||expired)awaiting=null
      output.textContent =
        clock6(data.time || 0) +
        " / " +
        clock6(data.duration || 0) +
        " · " +
        data.rate +
        "×" +
        (data.now - data.stamp > 35000
          ? " · Aguardando tela"
          : received?" · Recebido na TV":expired?" · Sem confirmação":awaiting?" · Enviado":"");
      if(received)globalThis.SymplesUI?.signal(output,true)
      slider.max = data.duration || 1;
      if (!slider.matches(":active")) slider.value = data.time || 0;
      slider.disabled = !data.duration;
      keys
        .querySelectorAll("button")
        .forEach((b) => (b.disabled = !data.duration));
      if (cmd && navigator.vibrate && navigator.userActivation?.hasBeenActive)
        navigator.vibrate(12);
      if (!volume.matches(":active")) volume.value = data.volume || 0;
      toggle.textContent = data.paused ? "Reproduzir" : "Pausar";
    } catch (e) {
      if(receipt===awaiting?.receipt&&cmd)awaiting=null
      output.textContent = e.message;
      if (/encerrado/.test(e.message)) {
        clearInterval(timer);
        main
          .querySelectorAll("button,input")
          .forEach((el) => (el.disabled = true));
      }
    }
  }
  const keys = $(".keys900");
  tap900(keys, "−10 s", () => send("jump", 0));
  const toggle = tap900(
    keys,
    "Reproduzir",
    () => send(state.paused ? "play" : "pause"),
    "hot",
  );
  tap900(keys, "+10 s", () => send("jump", 1));
  slider.oninput = () => {
    output.textContent =
      clock6(+slider.value) + " / " + clock6(state.duration || 0);
  };
  slider.onchange = () => send("seek", +slider.value);
  volume.onchange = () => send("vol", +volume.value);
  tap900(main.querySelector(".line"), "Legendas", () => send("cc"));
  for(const [title,cmd,n] of [["Perfil sonoro","sound",0],["Outra faixa","track",0],["−50 ms","delay",0],["+50 ms","delay",1]])tap900(main.querySelector(".line"),title,()=>send(cmd,n))
  tap900(main.querySelector(".line"), "Próximo", () => send("next"));
  tap900(main.querySelector(".line"), "Velocidade", () =>
    send("rate", state.rate === 1 ? 1.25 : state.rate === 1.25 ? 1.5 : 1),
  );
  const search = main.querySelector("[type=search]");
  function drawChoices() {
    const target = $("#choices900");
    target.replaceChildren();
    choices.forEach((label, n) => {
      if (!region25(label).includes(region25(search.value))) return;
      const row = document.createElement("div");
      tap900(row, label, () => send("pick", n));
      tap900(row, "+ Fila", () => send("queue", n));
      const vote=tap900(row,"Votar",()=>send("vote",n))
      vote.dataset.vote2000=n
      target.append(row);
    });
  }
  search.oninput = drawChoices;
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) send();
  });
  window.addEventListener("online", () => send());
  timer = setInterval(() => {
    if (!document.hidden) send();
  }, 2500);
  await send();
}

function detail900(item) {
  const hero = main.querySelector(".hero");
  if (!hero) return;
  const bar = document.createElement("section");
  bar.className = "line bar900";
  hero.after(bar);
  const collection=item.meta?.extra?.collection
  if(collection&&!profile.kids){
    const entries=library.items.filter(i=>i.meta?.extra?.collection===collection)
    const count=entries.filter(i=>noteFor(i.id,'state12')==='done'||library.history.some(h=>h.ends&&h.item===i.id)).length
    tap900(bar,collection+' · '+count+'/'+entries.length+' vistos',async()=>{
      const res=await api("discover",{mode:"franchise",term:collection,page:1})
      if(!bar.isConnected)return
      const hit=res.results.find(x=>region25(x.title)===region25(collection))
      if(hit)discover('collection',collection,hit.id)
      else discover('franchise',collection)
    })
  }
  const cast = item.meta?.people || [];
  if (cast.length)
    tap900(bar, "Elenco e equipe", () => {
      const d = dialog("<h2>Elenco e equipe</h2>");
      for (const p of cast.filter((x) => x.Name).slice(0, 40)) {
        const list = library.items.filter((i) =>
          i.meta?.people?.some((x) => x.Name === p.Name),
        );
        tap900(
          d,
          p.Name + (p.Role ? " · " + p.Role : "") + "  ›",
          () => {
            d.close();
            const titles = dialog("<h2>" + esc(p.Name) + "</h2>");
            list.forEach((i) =>
              tap900(
                titles,
                name900(i),
                () => {
                  titles.close();
                  detail(i.id);
                },
                "row900",
              ),
            );
          },
          "row900",
        );
      }
    });
  if (item.series) {
    const episodes = sorted(
      library.items.filter((i) => i.series === item.series),
    );
    tap900(bar, "Temporadas · " + episodes.length + " episódios", () => {
      const d = dialog(
        "<h2>" +
          esc(item.series) +
          '</h2><div class="line"></div><section></section>',
      );
      const show = (s) => {
        const list = d.querySelector("section");
        list.replaceChildren();
        const season=episodes.filter(x=>x.season===s)
        const missing=seasonGaps2000(season)
        if(missing.length){const p=document.createElement("p");p.textContent="Ausentes na sequência · "+missing.slice(0,15).join(", ");list.append(p)}
        if(!opts(profile).private)tap900(list,"Marcar temporada como assistida",async()=>{
          if(!confirm("Marcar os "+season.length+" episódios desta temporada como assistidos?"))return
          for(const i of season)if(noteFor(i.id,"state12")!=="done")await changeQueue17(i,"done")
          show(s)
        })
        for (const i of season) {
          const seen = noteFor(i.id,"state12")==="done"||library.history.some((h) => h.item === i.id && h.ends);
          tap900(
            list,
            "T" +
              (s || 1) +
              " · E" +
              i.episode +
              (seen ? "  ✓" : i.position ? "  ↻" : "") +
              (seen || setting12("spoiler17") === "off"
                ? "  " + name900(i)
                : ""),
            () => {
              d.close();
              play(i.id);
            },
            "row900",
          );
        }
      };
      for (const s of new Set(episodes.map((i) => i.season)))
        tap900(d.querySelector(".line"), "T" + (s || 1), () => show(s));
      show(item.season);
    });
    tap900(
      bar,
      marathon900 === item.series ? "Parar maratona" : "Maratona daqui",
      (b) => {
        marathon900 = marathon900 === item.series ? null : item.series;
        if (marathon900) play(item.id);
        else b.textContent = "Maratona daqui";
      },
    );
  }
  tap900(bar, "Sala de cinema", roomPanel900);
}
function discover900() {
  const d = dialog(
    '<h2>O que cabe hoje?</h2><label>Tempo disponível <select><option value="45">45 min</option><option value="90">1h30</option><option value="120">2 horas</option><option value="999">Sem limite</option></select></label><div class="line"></div><section></section>',
  );
  const select = d.querySelector("select"),
    list = d.querySelector("section");
  const extra=document.createElement("div")
  extra.className="filter2000"
  extra.innerHTML='<select aria-label="Clima"><option value="">Qualquer clima</option><option value="Comédia|Animação|Romance">Leve</option><option value="Ação|Aventura|Ficção científica">Aventura</option><option value="Terror|Mistério|Thriller|Suspense">Tensão</option></select><select aria-label="Companhia"><option>Sozinho</option><option>A dois</option><option>Em família</option></select>'
  select.parentElement.after(extra)
  const [mood,company]=extra.children
  extra.onchange=drawList
  let genre = "";
  function drawList() {
    const candidates = eligible40().filter((i) => {
      if(mood.value&&!i.meta?.genres?.some(g=>mood.value.split("|").includes(g)))return false
      if(company.selectedIndex===2&&!i.meta?.genres?.some(g=>["Família","Animação"].includes(g)))return false
      const time = duration9(i) || i.meta?.extra?.runtime * 60;
      return (
        (!genre || i.meta?.genres?.includes(genre)) &&
        (+select.value === 999 ||
          (time && time - (+i.position || 0) <= +select.value * 60))
      );
    });
    list.textContent = candidates.length
      ? ""
      : "Nenhum título para este filtro.";
    const ranked=[...new Set([...rank32(candidates),...candidates])]
    if(company.selectedIndex===1)ranked.sort((a,b)=>Number(b.meta?.genres?.includes("Romance")||false)-Number(a.meta?.genres?.includes("Romance")||false))
    ranked.slice(0, 3).forEach((i) =>
      tap900(
        list,
        name900(i) + (i.position ? "  ·  Continuar" : ""),
        () => {
          d.close();
          detail(i.id);
        },
        "row900",
      ),
    );
  }
  select.onchange = drawList;
  for (const g of [
    "",
    ...new Set(library.items.flatMap((i) => i.meta?.genres || [])),
  ])
    tap900(d.querySelector(".line"), g || "Todos", (b) => {
      genre = g;
      d.querySelectorAll(".line button").forEach((x) =>
        x.classList.toggle("hot", x === b),
      );
      drawList();
    });
  d.querySelector(".line").classList.add("flow900");
  strips900(d);
  drawList();
}
function cues900(text) {
  const stamp = (t) =>
    t
      .replace(",", ".")
      .split(":")
      .reduce((s, x) => 60 * s + Number(x), 0);
  return text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.split("\n"),
        n = lines.findIndex((l) => l.includes("-->"));
      if (n < 0) return null;
      const [a, b] = lines[n].trim().split(/\s+-->\s+/);
      if (!b) return null;
      return {
        start: stamp(a),
        end: stamp(b.split(" ")[0]),
        text: lines
          .slice(n + 1)
          .join("\n")
          .replace(/<[^>]*>/g, ""),
      };
    })
    .filter((c) => c && c.end > c.start)
    .sort((a, b) => a.start - b.start);
}
function cinema900(v, i) {
  const box = v.parentElement,
    life = new AbortController(),
    key = pref("sections900:" + i.id);
  const store = opts(profile).private
    ? {}
    : JSON.parse(localStorage.getItem(key) || "{}");
  let skip;
  function update() {
    const intro = store.intro && v.currentTime < store.intro;
    const end =
      store.credits && v.currentTime >= store.credits && episode900(i);
    skip.hidden = !(intro || end);
    skip.textContent = intro ? "Pular abertura" : "Próximo episódio";
  }
  skip = tap900(
    box,
    "Pular abertura",
    () => {
      if (v.currentTime < store.intro) v.currentTime = store.intro;
      else next900();
    },
    "skip900",
  );
  skip.hidden = true;
  v.addEventListener("timeupdate", update);
  function panel() {
    const d = dialog(
      '<h2>Sala e reprodução</h2><div class="line"></div><h3>Marcar no ponto atual</h3><section class="line"></section><p>← → 5 s · J/L 10 s · 0–9 posição · Espaço pausa · F tela cheia · M som · C legendas · P janela · T cinema · S salvar cena · N próximo · ? atalhos</p>',
    );
    const top = d.querySelector("div.line");
    if(v.toggleCC)tap900(top,"Áudio e legendas",()=>{d.close();v.toggleCC()});
    tap900(
      top,
      "Controle e sala",
      () => {
        d.close();
        roomPanel900();
      },
      "hot",
    );
    tap900(top, "Modo cinema", () => box.classList.toggle("theater900"));
    tap900(top, "Capítulos locais", () => {
      d.close();
      chapters900(v, i);
    });
    tap900(top, "Salvar quadro", () => {
      const canvas = document.createElement("canvas");
      if (!v.videoWidth) return toast("Aguarde o vídeo.");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext("2d").drawImage(v, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (!blob) return toast("Não foi possível salvar este quadro.");
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = "cena-" + Math.floor(v.currentTime) + ".jpg";
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        },
        "image/jpeg",
        0.92,
      );
    });
    tap900(top, "Realçar vozes", async (b) => {
      if (!v.tone900) {
        await $("#low").onclick({ target: $("#low") });
        if (v.tone900) await $("#low").onclick({ target: $("#low") });
      }
      if (v.tone900) {
        v.tone900.gain.value = v.tone900.gain.value ? 0 : 5;
        b.textContent = v.tone900.gain.value
          ? "Vozes · +5 dB"
          : "Realçar vozes";
      }
    });
    tap900(top, "Copiar link da cena", async () => {
      await navigator.clipboard.writeText(
        location.origin +
          "/#scene=" +
          encodeURIComponent(i.id) +
          "&at=" +
          Math.floor(v.currentTime),
      );
      toast("Link copiado. Requer acesso ao filme.");
    });
    for (const [id, label] of [
      ["intro", "Fim da abertura"],
      ["credits", "Início dos créditos"],
    ]) {
      tap900(
        d.querySelector("section"),
        label + (store[id] ? " · " + clock6(store[id]) : ""),
        () => {
          if (store[id]) delete store[id];
          else store[id] = v.currentTime;
          if (!opts(profile).private)
            localStorage.setItem(key, JSON.stringify(store));
          update();
          d.close();
        },
      );
    }
  }
  v.settings900 = panel;
  tap900($(".decktop"), "Sala", roomPanel900, "roomkey900");
  tap900($(".tools"), "Sala e reprodução · ?", panel);
  window.addEventListener(
    "online",
    () => {
      if (v.error?.code === 2) $("#retry6")?.click();
    },
    { signal: life.signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        $("dialog[open]") ||
        box.classList.contains("touchLock") ||
        e.target.closest?.("input,textarea,select,[contenteditable]")
      )
        return;
      const key = e.key.toLowerCase();
      const jump = (s) => {
        if (isFinite(v.duration))
          v.currentTime = Math.max(0, Math.min(v.duration, s));
      };
      const cmd = {
        arrowleft: () => skipFluid(v,-5),
        arrowright: () => skipFluid(v,+5),
        j: () => skipFluid(v,-10),
        l: () => skipFluid(v,+10),
        c: () => captions900(v),
        p: () => $("[data-action=pip]")?.click(),
        s: () => $("#saveScene")?.click(),
        n: next900,
        t: () => box.classList.toggle("theater900"),
        "?": panel,
      }[key];
      if (typeof cmd !== "function" && !/^\d$/.test(key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (cmd) cmd();
      else jump((v.duration * +key) / 10);
      box.classList.remove("quiet");
    },
    { capture: true, signal: life.signal },
  );
  const before = cleanup;
  cleanup = () => {
    life.abort();
    before();
  };
}
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest(
      '[data-action="room900"],[data-action="discover900"]',
    );
    if (!b) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    b.closest("dialog")?.close();
    if (b.dataset.action === "room900") roomPanel900();
    else discover900();
  },
  true,
);
if (params900.has("phone")) phone900(params900.get("phone"));

// Keep only failed positions. The server rejects retries older than another device's save.
const pending900 = new Set();
async function sendProgress900(data) {
  const key = "play900:pending:" + data.profile + ":" + data.id;
  try {
    const res = await fetch("/cinema/progress", {
      method: "POST",
      headers: { "X-Cinema": "1", "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify(data),
    });
    if (!res.ok && res.status >= 500) throw Error();
    const old = JSON.parse(localStorage.getItem(key) || "null");
    if (old && old.at <= data.at) localStorage.removeItem(key);
    if (!res.ok) toast("Não foi possível salvar o progresso.");
  } catch {
    if (profile?.id !== data.profile || opts(profile).private) return;
    try {
      const old = JSON.parse(localStorage.getItem(key) || "null");
      if (!old || old.at < data.at)
        localStorage.setItem(key, JSON.stringify(data));
    } catch {
      toast("Progresso indisponível neste aparelho.");
    }
  }
}
async function syncProgress900() {
  if (!navigator.onLine || !profile || opts(profile).private) return;
  const prefix = "play900:pending:" + profile.id + ":";
  for (const k of Object.keys(localStorage).filter((k) =>
    k.startsWith(prefix),
  )) {
    if (pending900.has(k)) continue;
    pending900.add(k);
    try {
      const data = JSON.parse(localStorage.getItem(k));
      if (data?.profile !== profile?.id || opts(profile).private) return;
      if (Date.now() - data.at > 7 * 86400000) localStorage.removeItem(k);
      else await sendProgress900({ ...data, retry900: true });
    } catch {
    } finally {
      pending900.delete(k);
    }
  }
}
window.addEventListener("online", syncProgress900);

function topicShelf900(label, get, action) {
  const counts = new Map();
  for (const i of library.items) {
    for (const term of new Set(get(i) || []))
      if (term) counts.set(term, (counts.get(term) || 0) + 1);
  }
  if (!counts.size) return "";
  const entries = [...counts].sort(
    ([a, x], [b, y]) => y - x || a.localeCompare(b, "pt-BR"),
  );
  return (
    '<section class="topics900"><h2>' +
    label +
    '</h2><div class="line flow900" aria-label="' +
    label +
    '">' +
    entries
      .map(([term, n]) =>
        button(action, esc(term) + "<small>" + n + "</small>", term),
      )
      .join("") +
    "</div></section>"
  );
}
function strips900(root) {
  for (const el of root.querySelectorAll(
    ".flow900,#tags9,#groups17,#filters17,#finder+.line,.line:has(> [data-action=topic]),.line:has(> [data-action=season9]),.line:has(> [data-action=prelude40])",
  )) {
    if (el.parentElement.classList.contains("band900")) continue;
    const wrap = document.createElement("div");
    wrap.className = "band900";
    el.before(wrap);
    wrap.append(el);
    el.classList.add("flow900");
    el.tabIndex = 0;
    el.setAttribute("role", "group");
    if (!el.ariaLabel) el.ariaLabel = "Opções da seção";
    const step = (dir) =>
      el.scrollBy({
        left: dir * el.clientWidth * 0.78,
        behavior: reduced12() ? "instant" : "smooth",
      });
    const [prev, next] = [-1, 1].map((dir) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = dir < 0 ? "‹" : "›";
      b.onclick = () => step(dir);
      wrap.append(b);
      return b;
    });
    prev.ariaLabel = "Opções anteriores";
    next.ariaLabel = "Próximas opções";
    function edges() {
      const overflow = el.scrollWidth > el.clientWidth + 2;
      prev.hidden = next.hidden = !overflow;
      prev.disabled = el.scrollLeft <= 1;
      next.disabled = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    }
    el.addEventListener("scroll", edges, { passive: true });
    el.addEventListener("keydown", (e) => {
      if (e.target !== el || !["ArrowRight", "ArrowLeft"].includes(e.key))
        return;
      e.preventDefault();
      e.stopPropagation();
      step(e.key === "ArrowRight" ? 1 : -1);
    });
    const resize = new ResizeObserver(edges);
    resize.observe(el);
    const changes = new MutationObserver(edges);
    changes.observe(el, { childList: true });
    const stop = () => {
      resize.disconnect();
      changes.disconnect();
    };
    if (root === main) {
      const before = cleanup;
      cleanup = () => {
        stop();
        before();
      };
    } else root.addEventListener("close", stop, { once: true });
    edges();
  }
}
document.addEventListener(
  "wheel",
  (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      !e.deltaY ||
      Math.abs(e.deltaX) >= Math.abs(e.deltaY)
    )
      return;
    const el = e.target.closest(".flow900,.strip12,.stills");
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    const dx =
      e.deltaY *
      (e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? el.clientWidth : 1);
    if (
      dx < 0
        ? el.scrollLeft <= 1
        : el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
    )
      return;
    e.preventDefault();
    el.scrollBy({ left: dx, behavior: "instant" });
  },
  { passive: false },
);
function chapters900(video, item) {
  const d = dialog(
    '<h2>Capítulos locais</h2><p>Marque um ponto do vídeo neste aparelho.</p><form><input maxlength="64" placeholder="Nome do capítulo" aria-label="Nome do capítulo"><button class="hot">Marcar agora</button></form><section></section>',
  );
  const key = pref("chapters900:" + item.id),
    local = !opts(profile).private;
  const chapters = (video.chapters900 ??= local
    ? JSON.parse(localStorage.getItem(key) || "[]")
    : []);
  const form = d.querySelector("form"),
    field = form.querySelector("input"),
    list = d.querySelector("section");
  function render() {
    list.replaceChildren();
    function add(t, title, own) {
      const line = document.createElement("div");
      line.className = "chapter900";
      tap900(line, clock6(t) + "　" + title, () => {
        video.currentTime = t;
        d.close();
      });
      if (own)
        tap900(line, "Excluir", () => {
          chapters.splice(chapters.indexOf(own), 1);
          save();
        });
      list.append(line);
    }
    chapters.forEach((c) => add(c.t, c.title, c));
    if (Number.isFinite(video.duration)) {
      const step = Math.max(60, Math.ceil(video.duration / 12 / 60) * 60);
      for (let t = 0; t < video.duration; t += step)
        add(t, t ? "Ir para este ponto" : "Do começo");
    }
  }
  function save() {
    if (local) localStorage.setItem(key, JSON.stringify(chapters));
    render();
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (chapters.length >= 80) return toast("Limite de 80 capítulos.");
    chapters.push({
      t: Math.floor(video.currentTime),
      title: field.value.trim() || "Meu capítulo",
    });
    chapters.sort((a, b) => a.t - b.t);
    field.value = "";
    save();
  };
  render();
}

// Keep the title available to screen readers and as a fallback for missing art.
function posterLabelAuto(image){
 if(!image.matches?.('#rails12 .rail12 .tile img.poster'))return
 const title=image.closest('.tile').querySelector('b')
 if(!title)return
 if(image.naturalWidth)title.style.cssText='position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
 else title.removeAttribute('style')
}
document.addEventListener('load',e=>posterLabelAuto(e.target),true)
document.addEventListener('error',e=>posterLabelAuto(e.target),true)

function comfort2000(video,item){
 const box=video.parentElement,tools=box.querySelector('.tools')
 for(const [k,v] of [['--face2000',setting12('font2000')||'system-ui'],['--plate2000','rgba(0,0,0,'+Number(setting12('bg2000')||40)/100+')'],['--shade2000',setting12('shadow2000')==='off'?'none':'0 2px 4px black']])video.style.setProperty(k,v)
 const badge=document.createElement('output')
 badge.className='feedback2000';badge.hidden=true;box.append(badge)
 let timer,waiting
 function show(text,ms=900){
  clearTimeout(timer);badge.hidden=false;badge.textContent=text;globalThis.SymplesUI?.play(badge,"rise")
  timer=setTimeout(()=>badge.hidden=true,ms)
 }
 video.addEventListener('waiting',()=>{clearTimeout(waiting);waiting=setTimeout(()=>{if(!video.paused&&video.readyState<3)show('Carregando…',4000)},650)})
 video.addEventListener('playing',()=>{clearTimeout(waiting);if(badge.textContent==='Carregando…')badge.hidden=true})
 video.addEventListener('wheel',e=>{
  if(box.classList.contains('touchLock')||e.ctrlKey||!e.deltaY)return
  e.preventDefault()
  video.volume=Math.max(0,Math.min(1,(video.muted?0:video.volume)-Math.sign(e.deltaY)*.04))
  video.muted=false;show('Volume · '+Math.round(video.volume*100)+'%')
 },{passive:false})
 for(const [id,msg] of [['less','−10 s'],['plus','+10 s']])box.querySelector('#'+id).addEventListener('click',()=>show(msg))
 video.addEventListener('pause',()=>{if(!video.ended)globalThis.SymplesUI?.play(box.querySelector('#central'),'rise')})
 video.addEventListener('volumechange',()=>globalThis.SymplesUI?.signal(box.querySelector('.transport')))
 if(!navigator.connection?.saveData)video.preload='auto'
 const night=()=>{const h=new Date().getHours();return h>=22||h<6}
 if(night()&&setting12('autoNight2000')==='on')box.classList.add('night32')
 const action=document.createElement('button')
 action.textContent='Assistir do início'
 action.onclick=()=>{video.currentTime=0;video.play().catch(()=>{});tools.hidden=true}
 tools.append(action)
 const delay=document.createElement('select')
 delay.setAttribute('aria-label','Intervalo entre episódios')
 for(const seconds of [0,5,10,15,30])delay.add(new Option(seconds?'Próximo em '+seconds+' s':'Próximo sem espera',seconds))
 delay.value=setting12('countdown2000')||'10'
 delay.onchange=()=>localStorage.setItem(pref('countdown2000'),delay.value)
 if(item.series)tools.append(delay)
}
function cueStyle2000(video,id,menu){
 const style=document.createElement('details')
 style.className='caption2000'
 style.innerHTML='<summary>Ajustar legendas</summary><div class="sample2000">Uma noite de cinema</div><label>Fonte<select><option value="system-ui">Sistema</option><option value="Georgia">Serifada</option><option value="monospace">Monoespaçada</option></select></label><label>Fundo<input type="range" min="0" max="100" step="5"></label><label>Sombra<input type="checkbox"></label><label><span></span><input aria-label="Sincronização em milissegundos" type="range" min="-10000" max="10000" step="50"></label><button type="button">Zerar atraso</button>'
 const [font,bg,shadow,delay]=style.querySelectorAll('select,input')
 font.value=setting12('font2000')||'system-ui'
 bg.value=setting12('bg2000')||'40'
 shadow.checked=setting12('shadow2000')!=='off'
 delay.value=setting12('delay2000-'+id)||'0'
 function apply(){
  for(const el of [video,style.querySelector('div')]){
   el.style.setProperty('--face2000',font.value)
   el.style.setProperty('--plate2000','rgba(0,0,0,'+(+bg.value/100)+')')
   el.style.setProperty('--shade2000',shadow.checked?'0 2px 4px black':'none')
  }
  style.querySelector('span').textContent='Sincronia · '+delay.value+' ms'
  adjustCues2000(video,+delay.value)
 }
 style.oninput=e=>{
  e.stopPropagation()
  for(const [k,v] of [['font2000',font.value],['bg2000',bg.value],['shadow2000',shadow.checked?'on':'off'],['delay2000-'+id,delay.value]])localStorage.setItem(pref(k),v)
  apply()
 }
 style.querySelector('button').onclick=()=>{delay.value=0;delay.dispatchEvent(new Event('input',{bubbles:true}))}
 menu.append(style);apply()
}
const cueTimes2000=new WeakMap()
function adjustCues2000(video,ms){
 for(const track of video.textTracks){
  if(!['captions','subtitles'].includes(track.kind)||!track.cues)continue
  for(const cue of Array.from(track.cues)){
   if(!cueTimes2000.has(cue))cueTimes2000.set(cue,[cue.startTime,cue.endTime])
   const [a,b]=cueTimes2000.get(cue)
   cue.startTime=Math.max(0,a+ms/1000);cue.endTime=Math.max(.001,b+ms/1000)
  }
 }
}
function wishRows2000(){
 const done=new Set(library.history.filter(h=>h.ends).map(h=>h.item))
 return library.notes.filter(n=>n.kind==='later').map(n=>{
  const match=/^tmdb-(movie|tv)(\d+)$/.exec(n.item)
  const item=match&&owned({kind:match[1],id:Number(match[2])})
  const status=!item?'Quero assistir':done.has(item.id)||noteFor(item.id,'state12')==='done'?'Assistido':item.position?'Assistindo':'Disponível'
  return {item,status,n}
 })
}
function wishes2000(){
 const d=dialog('<h2>Quero assistir</h2><div class="line"></div><section></section>')
 const bar=d.querySelector('.line'),list=d.querySelector('section')
 function show(filter){
  list.replaceChildren()
  for(const {item,status,n} of wishRows2000()){
   if(filter&&filter!==status)continue
   const row=document.createElement('div');row.className='wish2000'
   const label=String(n.value).split(' · ')[0]
   tap900(row,label+' · '+status,()=>{d.close();item?detail(item.id):discover('search',label.replace(/ \(\d{4}\)$/,''))},'row900')
   tap900(row,'Remover',async()=>{await record(n.item,'later',null);show(filter)})
   list.append(row)
  }
  if(!list.children.length)list.textContent='Nenhum título nesta seleção.'
 }
 for(const k of ['','Quero assistir','Disponível','Assistindo','Assistido'])tap900(bar,k||'Todos',()=>show(k))
 tap900(bar,'Buscar no TMDB',()=>{d.close();discover()},'hot')
 show('')
}
function notifyWishes2000(){
 if(profile.kids||library.loading||opts(profile).private||!library.notes?.some(n=>n.kind==='later'))return
 const ready=wishRows2000().filter(x=>x.status==='Disponível')
 const ids=ready.map(x=>x.n.item)
 let old=[]
 try{old=JSON.parse(setting12('ready2000')||'[]')}catch{}
 const added=ready.filter(x=>!old.includes(x.n.item))
 if(added.length)toast(added.length===1?'Já disponível · '+name900(added[0].item):added.length+' títulos da sua lista chegaram ao Play')
 localStorage.setItem(pref('ready2000'),JSON.stringify(ids))
}
function seasonGaps2000(rows){
 const nums=rows.map(i=>Number(i.episode)).filter(n=>Number.isInteger(n)&&n>0&&n<5000)
 const have=new Set(nums)
 return Array.from({length:Math.max(0,...nums)},(_,k)=>k+1).filter(n=>!have.has(n))
}
function votes2000(r){
 const tally=new Map()
 for(const n of r.votes?.values()||[])tally.set(n,(tally.get(n)||0)+1)
 return [...tally].sort((a,b)=>b[1]-a[1])
}

document.addEventListener('visibilitychange',()=>document.body.classList.toggle('motionHiddenUI',document.hidden))
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
 let frameUI=0
 main.addEventListener('pointermove',e=>{
  const stage=e.target.closest('#feature12 .hero')
  if(!stage||frameUI||!globalThis.SymplesUI?.enabled()||globalThis.SymplesUI.light()||economy40())return
  frameUI=requestAnimationFrame(()=>{
   frameUI=0
   const rect=stage.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   stage.style.setProperty('--lens-x',((e.clientX-rect.left)/rect.width-.5)*-9+'px')
   stage.style.setProperty('--lens-y',((e.clientY-rect.top)/rect.height-.5)*-6+'px')
  })
 },{passive:true})
}
