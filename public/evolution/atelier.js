// Decoded images and layout live only for the duration of this dialog.
const load = async (src) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};
export async function atelier(ctx, items, mode, tone) {
  const edit = mode === "photo",
    { esc: e, save } = ctx;
  if (document.body.classList.contains("discreet"))
    throw Error("Mostre as fotos para abrir o estúdio.");
  const box = document.createElement("dialog");
  box.className = "atelier";
  const controls = edit
    ? [
        ["Zoom", 30, 350, 100],
        ["Rotação", -180, 180, 0],
        ["Brilho", 40, 180, 100],
        ["Contraste", 40, 180, 100],
        ["Saturação", 0, 200, 100],
        ["Tolerância do fundo", 0, 150, 0],
      ]
    : [
        ["Tamanho", 10, 230, 100],
        ["Rotação", -180, 180, 0],
      ];
  box.innerHTML = `<header><h2>${edit ? "Estúdio da peça" : "Mesa de composição"}</h2><button data-close>Fechar</button></header>
 <div class="workbench"><canvas width=800 height=1000></canvas><div>
 <p>${edit ? "Arraste para enquadrar. Toque no fundo e ajuste a tolerância. O recorte por cor atua em toda a foto." : "Escolha uma camada e arraste para posicionar. Peças sem foto usam a cor cadastrada."}</p>
 <select aria-label="Camada">${items.map((p, i) => '<option value="' + i + '">' + e(p.title) + "</option>").join("")}</select>
 <div class="actions">${edit ? "<button data-pick>Escolher fundo</button><button data-guide>Guia</button>" : "<button data-front>Trazer à frente</button>"}
 <label>Fundo<input type=color value="#ede9df"></label></div>
 ${controls.map(([label, min, max, v]) => "<label>" + label + '<input type=range min="' + min + '" max="' + max + '" value="' + v + '"></label>').join("")}
 <div class="actions"><button data-reset>Reiniciar</button><button data-export>Baixar PNG</button><button class=primary data-save>Salvar cópia no álbum</button></div>
 <output role=status></output></div></div>`;
  document.body.append(box);
  const $ = (q) => box.querySelector(q),
    canvas = $("canvas"),
    g = canvas.getContext("2d", { willReadFrequently: true }),
    ranges = [...box.querySelectorAll("input[type=range]")],
    select = $("select");
  $("[data-close]").onclick = () => box.close();
  const hide = () => {
    if (document.hidden) box.close();
  };
  box.onclose = () => {
    document.removeEventListener("visibilitychange", hide);
    box.remove();
  };
  document.addEventListener("visibilitychange", hide);
  box.showModal();
  try {
    const layers = await Promise.all(
      items.map(async (p, i) => {
        const img = p.photo ? await load(p.photo) : null;
        const w = edit ? 800 : items.length === 1 ? 570 : 345,
          h = edit ? 1000 : Math.min(440, 870 / Math.ceil(items.length / 2));
        const k = img ? Math.min(w / img.width, h / img.height) : 1;
        return {
          p,
          img,
          w: img ? img.width * k : w,
          h: img ? img.height * k : h,
          x: edit || items.length === 1 ? 400 : 220 + (i % 2) * 360,
          y:
            edit || items.length === 1
              ? 500
              : 75 +
                ((Math.floor(i / 2) + 0.5) * 850) / Math.ceil(items.length / 2),
          values: controls.map((c) => c[3]),
        };
      }),
    );
    const order = [...layers],
      current = () => layers[+select.value];
    let drag,
      picking = false,
      key,
      guide = false;
    const bg = $("input[type=color]");
    function paint(out = false) {
      g.clearRect(0, 0, 800, 1000);
      if (!edit) {
        g.fillStyle = bg.value;
        g.fillRect(0, 0, 800, 1000);
      }
      for (const l of order) {
        const [z, r, brightness, contrast, saturation, threshold] = l.values;
        g.save();
        g.translate(l.x, l.y);
        g.rotate((r * Math.PI) / 180);
        g.scale(z / 100, z / 100);
        if (edit)
          g.filter =
            "brightness(" +
            brightness +
            "%) contrast(" +
            contrast +
            "%) saturate(" +
            saturation +
            "%)";
        if (l.img) g.drawImage(l.img, -l.w / 2, -l.h / 2, l.w, l.h);
        else {
          g.fillStyle = tone(l.p);
          g.fillRect(-l.w / 2, -l.h / 2, l.w, l.h);
          g.fillStyle = "#fff";
          g.font = "bold 24px sans-serif";
          g.textAlign = "center";
          g.fillText(l.p.title, 0, 0, l.w - 12);
        }
        g.restore();
        if (edit && threshold && key) {
          const data = g.getImageData(0, 0, 800, 1000),
            c = data.data;
          for (let i = 0; i < c.length; i += 4)
            if (
              (c[i] - key[0]) ** 2 +
                (c[i + 1] - key[1]) ** 2 +
                (c[i + 2] - key[2]) ** 2 <
              threshold ** 2
            )
              c[i + 3] = 0;
          g.putImageData(data, 0, 0);
        }
      }
      if (!out || out === "jpeg") {
        g.save();
        g.globalCompositeOperation = "destination-over";
        g.fillStyle = bg.value;
        g.fillRect(0, 0, 800, 1000);
        g.restore();
      }
      if (guide && !out) {
        g.save();
        g.setLineDash([12, 10]);
        g.strokeStyle = "#427866";
        g.lineWidth = 3;
        g.strokeRect(54, 60, 692, 880);
        g.beginPath();
        g.moveTo(400, 0);
        g.lineTo(400, 1000);
        g.stroke();
        g.restore();
      }
    }
    select.onchange = () =>
      ranges.forEach((el, i) => (el.value = current().values[i]));
    ranges.forEach(
      (el, i) =>
        (el.oninput = () => {
          current().values[i] = +el.value;
          paint();
        }),
    );
    bg.oninput = () => paint();
    const point = (ev) => {
      const b = canvas.getBoundingClientRect();
      return [
        ((ev.clientX - b.left) * 800) / b.width,
        ((ev.clientY - b.top) * 1000) / b.height,
      ];
    };
    canvas.onpointerdown = (ev) => {
      const [x, y] = point(ev);
      if (picking) {
        key = g.getImageData(x, y, 1, 1).data;
        picking = false;
        ranges[5].value = current().values[5] = 36;
        paint();
        $("output").textContent = "Cor selecionada.";
        return;
      }
      canvas.setPointerCapture(ev.pointerId);
      drag = [x - current().x, y - current().y];
    };
    canvas.onpointermove = (ev) => {
      if (!drag) return;
      const [x, y] = point(ev);
      current().x = x - drag[0];
      current().y = y - drag[1];
      paint();
    };
    canvas.onpointercancel = canvas.onpointerup = () => (drag = null);
    if (edit) {
      $("[data-pick]").onclick = () => {
        picking = true;
        $("output").textContent = "Toque na cor a remover.";
      };
      $("[data-guide]").onclick = () => {
        guide = !guide;
        paint();
      };
    } else
      $("[data-front]").onclick = () => {
        order.splice(order.indexOf(current()), 1);
        order.push(current());
        paint();
      };
    $("[data-reset]").onclick = () => {
      box.close();
      atelier(ctx, items, mode, tone);
    };
    $("[data-export]").onclick = () => {
      paint("png");
      const a = document.createElement("a");
      a.download = "Evolution.png";
      a.href = canvas.toDataURL();
      a.click();
      paint();
    };
    $("[data-save]").onclick = async (ev) => {
      const btn = ev.target;
      btn.disabled = true;
      try {
        paint("jpeg");
        let photo;
        for (const q of [0.9, 0.8, 0.68, 0.54, 0.4]) {
          photo = canvas.toDataURL("image/jpeg", q);
          if (photo.length < 840000) break;
        }
        if (photo.length >= 840000) throw Error("Foto muito grande.");
        const pixels = g.getImageData(0, 0, 800, 1000).data,
          hist = new Map();
        for (let i = 0; i < pixels.length; i += 76) {
          const color =
            "#" +
            [pixels[i], pixels[i + 1], pixels[i + 2]]
              .map((v) => (v & 240).toString(16).padStart(2, "0"))
              .join("");
          hist.set(color, (hist.get(color) || 0) + 1);
        }
        const palette = [...hist]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([k]) => k);
        await save({
          type: "galeria",
          title: edit ? "Estúdio · " + items[0].title : "Composição de estilo",
          photo,
          area: "Vestuário",
          ref: edit ? items[0].id : "",
          ids: items.map((x) => x.id),
          notes: "Paleta · " + palette.join(" "),
        });
        box.close();
      } catch (error) {
        $("output").textContent = error.message;
        btn.disabled = false;
        paint();
      }
    };
    paint();
  } catch {
    box.close();
    throw Error("Não foi possível abrir a imagem.");
  }
}
