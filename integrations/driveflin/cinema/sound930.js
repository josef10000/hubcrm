// Optional local decoder. The video element remains the clock and transport.
let decoder930;
function library930() {
  return (decoder930 ??= import("/audio930.js?v=1.66.8").then((m) => {
    m.registerAc3Decoder();
    return m;
  }));
}
function sound930(v, item) {
  const life = new AbortController(),
    signal = life.signal;
  const on = (event, f) => v.addEventListener(event, f, { signal });
  let input,
    tracks,
    ctx,
    out,
    active,
    job,
    version = 0,
    loading,
    offset = 0;
  const playing = new Set();
  const label = (item.audioCodec || "Não verificado")
    .replace(/A_EAC3|ec-3/gi, "E-AC-3")
    .replace(/A_AC3|ac-3/gi, "AC-3");
  const ac = /ac-?3/i.test(label);
  const unsupported =
    ac &&
    !v.canPlayType(
      'audio/mp4; codecs="' + (/ec-?3/i.test(label) ? "ec-3" : "ac-3") + '"',
    );
  const box = v.parentElement;
  const button = tap900($(".tools"), "Áudio · " + label, panel);
  const prompt = tap900(
    box,
    "Ativar som",
    async () => {
      if (ctx?.state === "suspended") await ctx.resume();
      if (!active) return panel();
      prompt.hidden = true;
      if (v.paused) await v.play();
      else restart();
    },
    "prompt930",
  );
  prompt.hidden = true;
  let message = unsupported
    ? "Preparando o áudio local…"
    : "Áudio do navegador";
  function status(m, warn = false) {
    message = m;
    button.textContent = "Áudio · " + (active ? "Compatibilidade" : label);
    prompt.textContent = active ? "Ativar som" : "Verificar áudio";
    prompt.hidden = !warn;
    const p = document.getElementById("audioState930");
    if (p) p.textContent = m;
  }
  function volume() {
    if (out) out.gain.value = v.muted ? 0 : v.volume;
  }
  function graph() {
    ctx = v.graph930();
    if (!out) {
      out = ctx.createGain();
      out.connect(v.tone900);
      volume();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  // A seek can take seconds on Drive. Buffer decoded samples while the video seeks.
  let held = false,
    initializing = unsupported,
    canStart = false,
    timeout,
    waiting = false;
  const note = document.createElement("output");
  note.className = "buffer931";
  note.textContent = "Sincronizando áudio…";
  note.hidden = true;
  box.append(note);
  function hold() {
    if (
      signal.aborted ||
      held ||
      v.paused ||
      v.ended ||
      canStart ||
      (!initializing && !active)
    )
      return;
    held = true;
    if (active && !job) {
      restart();
      if (!held) return;
    }
    note.hidden = false;
    v.pause();
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      if (held) {
        initializing = false;
        fail();
      }
    }, 20000);
  }
  function release() {
    clearTimeout(timeout);
    note.hidden = true;
    if (!held) return;
    held = false;
    if (!signal.aborted && v.isConnected && !v.ended)
      v.play().catch(() => {
        if (!signal.aborted) status("Toque para retomar.", true);
      });
  }
  function stop() {
    canStart = false;
    version++;
    job?.return?.().catch(() => {});
    job = null;
    for (const s of playing) {
      s.stop();
      s.disconnect();
    }
    playing.clear();
  }
  function native() {
    stop();
    active = null;
    if (v.native930) v.native930.gain.value = 1;
    initializing = false;
    release();
    status("Áudio do navegador");
  }
  function fail() {
    if (signal.aborted) return;
    native();
    status(
      "Falha ao decodificar o áudio. Verifique a faixa ou tente novamente.",
      true,
    );
  }
  function restart() {
    stop();
    if (!active || v.ended || (v.paused && !held)) return;
    if (ctx.state !== "running") {
      release();
      status("Toque em Ativar som para liberar o áudio.", true);
      return;
    }
    const token = version;
    pump(token, active).catch(() => {
      if (version === token) fail();
    });
  }
  async function pump(token, track) {
    const rate = v.playbackRate;
    const it = (job = track.sink.buffers(
      Math.max(0, v.currentTime - offset - 0.15),
    ));
    let next = -Infinity;
    // Pre-roll protects the first spoken syllables against HTTP range latency.
    const early = [];
    while (true) {
      const { value: frame, done } = await it.next();
      if (done) break;
      if (token !== version) return;
      const { timestamp, buffer } = frame;
      if (timestamp + offset + buffer.duration < v.currentTime - 0.04) continue;
      early.push(frame);
      if (
        timestamp + offset + buffer.duration >= v.currentTime + 0.32 ||
        early.length >= 40
      )
        break;
    }
    if (token !== version) return;
    if (!early.length) {
      fail();
      return;
    }
    canStart = true;
    release();
    async function* frames() {
      yield* early;
      yield* it;
    }
    for await (const { buffer, timestamp } of frames()) {
      if (token !== version) return;
      while (
        v.seeking ||
        waiting ||
        v.paused ||
        v.readyState < 2 ||
        timestamp + offset - v.currentTime > 1.2 * rate
      ) {
        await new Promise((r) =>
          setTimeout(r, v.seeking || waiting || v.paused ? 12 : 60),
        );
        if (token !== version) return;
      }
      const now = ctx.currentTime;
      const latency = Math.min(
        0.15,
        (ctx.outputLatency || 0) + (ctx.baseLatency || 0),
      );
      const target =
        now + (timestamp + offset - v.currentTime) / rate - latency;
      const when = Math.abs(target - next) < 0.045 ? next : target;
      const trim = Math.max(0, (now - when) * rate);
      if (trim >= buffer.duration) continue;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      source.connect(out);
      playing.add(source);
      source.onended = () => {
        source.disconnect();
        playing.delete(source);
      };
      source.start(Math.max(now, when), trim);
      next = when + buffer.duration / rate;
    }
  }
  async function inspect() {
    if (loading) return loading;
    loading = (async () => {
      const m = await library930();
      if (signal.aborted) return [];
      const url = new URL(v.currentSrc || v.src, location.href);
      if (url.origin !== location.origin || url.pathname !== "/cinema/video")
        throw Error("Fonte indisponível");
      input = new m.Input({
        formats: [m.MP4, m.MATROSKA],
        source: new m.UrlSource(url.href, {
          maxCacheSize: 12 * 1024 * 1024,
          parallelism: 1,
          getRetryDelay: (n) => (n < 2 ? 1 : null),
        }),
      });
      tracks = await Promise.all(
        (await input.getAudioTracks()).map(async (t) => {
          const lang = await t.getLanguageCode(),
            codec = await t.getCodec(),
            channels = await t.getNumberOfChannels();
          const ok = await t.canDecode();
          return {
            lang,
            codec,
            channels,
            ok,
            sink: ok ? new m.AudioBufferSink(t) : null,
          };
        }),
      );
      return tracks;
    })();
    return loading;
  }
  function use(t) {
    graph();
    initializing = false;
    active = t;
    v.native930.gain.value = 0;
    status(
      "Compatibilidade · " + t.codec.toUpperCase() + " · " + t.lang,
      ctx.state !== "running",
    );
    restart();
  }
  async function auto() {
    if (unsupported) graph();
    const all = await inspect();
    if (signal.aborted || active) return;
    const pt = (t) => /^(por|pt)(-|$)/i.test(t.lang) && t.ok;
    const best = all.find(pt) || all.find((t) => t.ok);
    if (!all.length)
      return status("Este arquivo não tem faixa de áudio.", true);
    if (!best)
      return status("Não há decodificador local para esta faixa.", unsupported);
    if (
      unsupported ||
      (!label.includes("mp4a") &&
        /ac-?3/i.test(best.codec) &&
        !v.canPlayType('audio/mp4; codecs="ac-3"'))
    )
      use(best);
  }
  async function panel() {
    const d = dialog(
      '<h2>Áudio do filme</h2><p id="audioState930"></p><section>Verificando faixas…</section><label>Atraso do áudio local (ms)<input type="number" min="-2000" max="2000" step="50" value="' +
        Math.round(offset * 1000) +
        '"></label><p>Valores negativos adiantam o som.</p><a href="/audio930-license.txt" target="_blank" rel="noopener">Licenças do decodificador</a>',
    );
    d.querySelector("p").textContent = message;
    const list = d.querySelector("section");
    d.querySelector("input").onchange = (e) => {
      offset = Math.max(-2, Math.min(2, Number(e.target.value) / 1000 || 0));
      restart();
    };
    tap900(d, "Usar áudio do navegador", () => {
      native();
      d.close();
    });
    try {
      const all = await inspect();
      list.textContent = all.length ? "" : "Nenhuma faixa encontrada.";
      all.forEach((t, i) => {
        const language =
          {
            por: "Português",
            eng: "Inglês",
            spa: "Espanhol",
            und: "Idioma não informado",
          }[t.lang] || t.lang;
        const title = [
          i + 1,
          language,
          t.codec?.toUpperCase() || "Desconhecido",
          t.channels + " canais",
          t === active ? "Em uso" : t.ok ? "Usar" : "Indisponível",
        ].join(" · ");
        tap900(
          list,
          title,
          () => {
            use(t);
            d.close();
          },
          "row900",
        ).disabled = !t.ok;
      });
    } catch {
      list.textContent = "Leitura de faixas indisponível.";
      input?.dispose();
      loading = null;
      tap900(list, "Tentar novamente", () => {
        d.close();
        panel();
      });
    }
  }
  on("pause", () => {
    if (!held && v.paused) stop();
  });
  on("waiting", () => {
    waiting = true;
    if (canStart && !v.seeking) restart();
  });
  on("seeking", () => {
    waiting = true;
    restart();
  });
  on("seeked", () => {
    waiting = false;
    if (!v.paused)
      setTimeout(() => {
        if (!v.seeking && v.readyState >= 3) hold();
      }, 40);
  });
  on("playing", () => {
    waiting = false;
    if (held && !v.paused) {
      held = false;
      note.hidden = true;
      clearTimeout(timeout);
    }
    if (active && !job) restart();
    if (initializing || (active && ctx.state === "running")) hold();
  });
  for (const e of ["ended", "emptied"]) on(e, stop);
  on("ratechange", restart);
  on("volumechange", volume);
  on("loadedmetadata", () => {
    for (const track of Array.from(v.audioTracks || []))
      if (/^(por|pt)(-|$)/i.test(track.language)) {
        track.enabled = true;
        break;
      }
  });
  if (unsupported || !item.audioCodec || label === "unknown")
    auto()
      .catch(() => {
        if (unsupported) fail();
      })
      .finally(() => {
        initializing = false;
        if (!active) release();
      });
  v.audioPanel930 = panel;
  v.nativeAudio930 = native;
  const before = cleanup;
  cleanup = () => {
    life.abort();
    clearTimeout(timeout);
    stop();
    input?.dispose();
    out?.disconnect();
    before();
  };
}
