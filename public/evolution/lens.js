const stamp = (r) => r.date.split("-").reverse().join("/") + " · " + r.time;
const poses = ["Frente", "Perfil", "Costas"];
const measures = [
  "Pescoço",
  "Ombros",
  "Peito",
  "Cintura",
  "Abdômen",
  "Quadril",
  ...["Braço", "Antebraço", "Coxa", "Panturrilha"].flatMap((n) => [
    n + " E",
    n + " D",
  ]),
];
const el = (root, name) => root.querySelector('[data-lens="' + name + '"]');
const btn = (name, label) =>
  '<button type="button" data-lens="' + name + '">' + label + "</button>";
function interval(rows, start, end, e) {
  const daily = rows.filter((r) => r.date >= start && r.date <= end);
  const bodies = daily
    .filter((r) => r.type === "corpo")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const products = new Set();
  const byId = new Map(rows.map((r) => [r.id, r]));
  daily.forEach((r) => {
    const ref =
      r.type === "uso" && r.mode === "Consumo"
        ? byId.get(r.ref)?.ref
        : r.type === "estetica"
          ? r.ref
          : r.produtoId;
    const product = byId.get(ref);
    if (product?.type === "produto") products.add(product.title);
  });
  const metrics = measures
    .map((n, i) => {
      const k = "med" + (i + 3),
        list = bodies.filter((b) => b[k] > 0);
      if (!list.length) return "";
      const first = Number(list[0][k]),
        last = Number(list.at(-1)[k]);
      return (
        "<span>" +
        n +
        " · " +
        first +
        (list.length > 1 ? " → " + last : "") +
        " cm</span>"
      );
    })
    .join("");
  return (
    "<small>NO PERÍODO · " +
    daily.filter((r) => r.type === "treino").length +
    " TREINOS</small><p>" +
    (products.size
      ? "Produtos registrados · " + e([...products].join(", "))
      : "Sem produtos registrados.") +
    '</p><div class="lensMeasures">' +
    (metrics || "Sem medidas registradas.") +
    "</div>"
  );
}
function compare(ctx, pics) {
  const e = ctx.esc,
    box = document.querySelector("dialog");
  const list = pics
    .map(
      (r, i) =>
        '<option value="' +
        i +
        '">' +
        e([stamp(r), r.pose, r.zona || r.title].filter(Boolean).join(" · ")) +
        "</option>",
    )
    .join("");
  box.innerHTML =
    '<section class="lensUI"><header><h2>Espelho do tempo</h2>' +
    btn("close", "Fechar") +
    '</header><div class="lensControls"><label>Imagem A<select data-lens="a">' +
    list +
    '</select></label><label>Imagem B<select data-lens="b">' +
    list +
    '</select></label></div><div data-lens="view"></div></section>';
  const first = el(box, "a"),
    last = el(box, "b"),
    view = el(box, "view");
  first.selectedIndex = pics.findLastIndex(
    (r, i) =>
      i > 0 &&
      r.pose === pics[0].pose &&
      r.region === pics[0].region &&
      r.zona === pics[0].zona,
  );
  if (first.selectedIndex < 0) first.selectedIndex = pics.length - 1;
  function update() {
    const [a, b] = [pics[first.value], pics[last.value]].sort((x, y) =>
      (x.date + x.time).localeCompare(y.date + y.time),
    );
    if (a === b) {
      view.textContent = "Escolha duas fotos diferentes.";
      return;
    }
    view.innerHTML =
      '<div class="lensStage lensSlide"><img alt="Antes"><img alt="Depois"><i></i><input type=range min=0 max=100 value=50 aria-label="Divisória entre fotos"></div><div class="lensControls"><small>Antes · ' +
      e(stamp(a)) +
      "</small><small>Depois · " +
      e(stamp(b)) +
      "</small></div><p>Arraste para comparar." +
      (a.pose !== b.pose ? " As poses são diferentes." : "") +
      "</p>" +
      interval(ctx.rows, a.date, b.date, e);
    const stage = view.firstElementChild;
    const adjust = document.createElement("details");
    adjust.innerHTML =
      "<summary>Alinhar e sobrepor</summary>" +
      ["Horizontal", "Vertical", "Zoom", "Rotação", "Opacidade"]
        .map(
          (label, i) =>
            "<label>" +
            label +
            '<input type=range min="' +
            [-40, -40, 70, -30, 0][i] +
            '" max="' +
            [40, 40, 170, 30, 100][i] +
            '" value="' +
            [0, 0, 100, 0, 100][i] +
            '"></label>',
        )
        .join("");
    stage.after(adjust);
    const second = stage.children[1];
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "position:absolute;inset:0;clip-path:inset(0 0 0 var(--cut));overflow:hidden";
    second.before(wrap);
    wrap.append(second);
    adjust.oninput = () => {
      const [x, y, z, r, opacity] = [...adjust.querySelectorAll("input")].map(
        (el) => +el.value,
      );
      second.style.transform =
        "translate(" +
        x +
        "%," +
        y +
        "%) scale(" +
        z / 100 +
        ") rotate(" +
        r +
        "deg)";
      second.style.opacity = opacity / 100;
    };
    stage.children[0].src = a.photo;
    second.src = b.photo;
    stage.lastElementChild.oninput = (ev) =>
      stage.style.setProperty("--cut", ev.target.value + "%");
  }
  first.onchange = last.onchange = update;
  el(box, "close").onclick = () => box.close();
  update();
  box.showModal();
  const hide = () => {
    if (document.hidden) box.close();
  };
  document.addEventListener("visibilitychange", hide);
  box.addEventListener(
    "close",
    () => {
      document.removeEventListener("visibilitychange", hide);
      if (!box.open) box.replaceChildren();
    },
    { once: true },
  );
}
function capture(ctx, pics, svg) {
  const box = document.querySelector("dialog"),
    e = ctx.esc,
    label = ctx.label || "Corpo inteiro";
  box.innerHTML =
    '<section class="lensUI"><header><h2>Foto guiada</h2>' +
    btn("close", "Fechar") +
    "</header><small>" +
    e(label) +
    '</small><div class="lensControls"><label>Pose<select data-lens="pose">' +
    poses.map((p) => "<option>" + p + "</option>").join("") +
    '</select></label><label>Data<input type=date data-lens="date" required value="' +
    ctx.today +
    '" max="' +
    ctx.today +
    '"></label></div><div class="lensStage"><video muted playsinline autoplay></video><canvas hidden></canvas><div data-lens="guide"></div><div data-lens="veil"></div></div><div data-lens="status" role=status></div><div class="actions">' +
    btn("camera", "Abrir câmera") +
    btn("snap", "Fotografar") +
    '<label class="lensFile">Escolher imagem<input type=file accept="image/*" data-lens="file"></label></div><label>Guia de pose<select data-lens="reference"><option value="body">Silhueta</option><option value="off">Sem guia</option>' +
    pics
      .map(
        (r, i) =>
          '<option value="' +
          i +
          '">' +
          e(stamp(r) + " · " + (r.pose || r.title)) +
          "</option>",
      )
      .join("") +
    '</select></label><label>Ocultar faixa superior antes de enviar · <output>0%</output><input type=range min=0 max=65 value=0 data-lens="mask"></label><p>A área coberta será removida da imagem salva. Confira o enquadramento antes de enviar.</p><label>Observação<textarea data-lens="notes" maxlength="600"></textarea></label><footer>' +
    btn("save", "Salvar foto na nuvem") +
    "</footer></section>";
  const ui = box.firstElementChild,
    get = (k) => el(ui, k),
    video = ui.querySelector("video"),
    canvas = ui.querySelector("canvas"),
    guide = get("guide"),
    ref = get("reference"),
    mask = get("mask"),
    save = get("save"),
    status = get("status");
  let stream,
    generation = 0;
  const stop = () => {
    ++generation;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    get("snap").hidden = true;
    get("camera").disabled = false;
  };
  function preview() {
    guide.replaceChildren();
    if (ref.value === "body")
      guide.innerHTML = svg({
        female: ctx.female || false,
        angle: poses.indexOf(get("pose").value) * 90,
      });
    else if (ref.value !== "off") {
      const im = document.createElement("img");
      im.alt = "Referência de pose";
      im.src = pics[ref.value].photo;
      guide.append(im);
    }
  }
  function sizeStage(width, height) {
    const stage = ui.querySelector(".lensStage");
    stage.style.aspectRatio = width + "/" + height;
    stage.style.maxWidth = (52 * width) / height + "dvh";
  }
  function render(source, w, h) {
    if (!w || !h) throw Error();
    stop();
    const ratio = Math.min(1, 1200 / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    canvas
      .getContext("2d")
      .drawImage(source, 0, 0, canvas.width, canvas.height);
    canvas.hidden = false;
    video.hidden = true;
    sizeStage(canvas.width, canvas.height);
    save.disabled = false;
    status.textContent = "Prévia · o guia não será salvo.";
  }
  get("camera").onclick = async () => {
    stop();
    const own = generation;
    get("camera").disabled = true;
    status.textContent = "Aguardando permissão…";
    try {
      const requested = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1080 },
          height: { ideal: 1440 },
        },
      });
      if (own !== generation || !box.open || !ui.isConnected) {
        requested.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = requested;
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      if (own !== generation) return;
      sizeStage(video.videoWidth, video.videoHeight);
      canvas.hidden = true;
      save.disabled = true;
      get("snap").hidden = false;
      status.textContent =
        "Alinhe a pose ao guia e mantenha a mesma distância.";
    } catch {
      if (own === generation) {
        stop();
        status.textContent =
          "Câmera indisponível. Escolha uma imagem do aparelho.";
      }
    }
  };
  get("snap").onclick = () => {
    const frame = document.createElement("canvas");
    frame.width = video.videoWidth;
    frame.height = video.videoHeight;
    if (!frame.width || !frame.height) return;
    frame.getContext("2d").drawImage(video, 0, 0);
    render(frame, frame.width, frame.height);
  };
  get("file").onchange = async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    stop();
    const own = generation;
    try {
      const bitmap = await createImageBitmap(file);
      try {
        if (own === generation && ui.isConnected)
          render(bitmap, bitmap.width, bitmap.height);
      } finally {
        bitmap.close();
      }
    } catch {
      status.textContent = "Não foi possível abrir a foto. Tente JPEG ou PNG.";
    }
    ev.target.value = "";
  };
  mask.oninput = () => {
    get("veil").style.height = mask.value + "%";
    ui.querySelector("output").textContent = mask.value + "%";
  };
  ref.onchange = preview;
  get("pose").onchange = () => {
    ref.value = "body";
    preview();
  };
  save.className = "primary";
  save.disabled = true;
  save.onclick = async () => {
    if (canvas.hidden || !get("date").reportValidity()) return;
    save.disabled = true;
    const out = document.createElement("canvas");
    let photo;
    for (const [width, q] of [
      [1100, 0.85],
      [960, 0.76],
      [800, 0.65],
    ]) {
      const scale = Math.min(1, width / Math.max(canvas.width, canvas.height));
      out.width = Math.max(1, Math.round(canvas.width * scale));
      out.height = Math.max(1, Math.round(canvas.height * scale));
      const p = out.getContext("2d");
      p.drawImage(canvas, 0, 0, out.width, out.height);
      p.fillStyle = "#081415";
      p.fillRect(0, 0, out.width, Math.ceil((out.height * mask.value) / 100));
      photo = out.toDataURL("image/jpeg", q);
      if (photo.length < 850000) break;
    }
    try {
      if (photo.length >= 850000) throw Error("Escolha uma imagem menor.");
      status.textContent = "Salvando…";
      const pose = get("pose").value;
      await ctx.save({
        type: "galeria",
        area: "Corpo",
        title: label + " · " + pose,
        zona: label,
        pose,
        region: ctx.key || "",
        photo,
        date: get("date").value,
        notes: get("notes").value.trim(),
      });
    } catch (err) {
      status.textContent = err.message;
      save.disabled = false;
    }
  };
  get("close").onclick = () => box.close();
  stop();
  preview();
  box.showModal();
  const hide = () => {
    if (document.hidden) {
      stop();
      status.textContent = "Câmera desligada.";
    }
  };
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("pagehide", stop);
  const observer = new MutationObserver(() => {
    if (!ui.isConnected) cleanup();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  function cleanup() {
    observer.disconnect();
    stop();
    document.removeEventListener("visibilitychange", hide);
    window.removeEventListener("pagehide", stop);
    box.removeEventListener("close", cleanup);
    if (ui.isConnected && !box.open) ui.remove();
  }
  box.addEventListener("close", cleanup);
}
export function lens(ctx, svg) {
  if (document.body.classList.contains("discreet"))
    return "<p>Mostre as fotos para usar a captura e a comparação.</p>";
  const images = ctx.rows.filter(
    (r) =>
      /^data:image\/jpeg;base64,/.test(r.photo) &&
      [
        "corpo",
        "estetica",
        "galeria",
        "produto",
        "roupa",
        "vestir",
        "look",
        "planoLook",
        "alimentacao",
        "diario",
        "referencias",
        "livro",
      ].includes(r.type),
  );
  const pics = ctx.key
    ? images.filter(
        (r) =>
          r.region === ctx.key ||
          (!r.region && (r.zona === ctx.label || (!r.zona && r[ctx.key] > 0))),
      )
    : images;
  return (
    '<section class="lensPanel"><small>FOTOGRAFIA · ' +
    pics.length +
    ' IMAGENS</small><h2>Espelho do tempo</h2><p>Repita uma pose com a silhueta ou uma foto anterior. Use a mesma luz e distância.</p><div class="actions">' +
    ctx.action("Foto guiada", () => capture(ctx, pics, svg), "primary") +
    (pics.length > 1
      ? ctx.action("Comparar fotos", () => compare(ctx, pics))
      : "<small>Adicione duas fotos para comparar.</small>") +
    "</div></section>"
  );
}
