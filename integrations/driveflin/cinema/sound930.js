// Optional local decoder. The video element remains the clock and transport.
let decoder930;
function library930() {
  return (decoder930 ??= import("/audio930.js?v=1.66.8-hd").then((m) => {
    m.registerAc3Decoder();
    m.registerDtsDecoder();
    m.registerTrueHdDecoder();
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
  const key = pref("audio1100-" + item.id + "-");
  const modes = [
    "Original",
    "Cinema",
    "Diálogo",
    "Noturno",
    "Fones",
    "TV",
    "Personalizado",
  ];
  let mode = Number(localStorage.getItem(pref("mode1100"))) || 0,
    auxInput,
    auxTrack,
    rescuing = false;
  if (!modes[mode]) mode = 0;
  const failed = new Set();
  function preset(i) {
    graph();
    mode = i;
    const [bass, voice, ratio] = [
      [0, 0, 1],
      [4, 1, 2],
      [-2, 5, 3],
      [-3, 3, 9],
      [1, 2, 2],
      [-4, 4, 4],
      [0, Number(localStorage.getItem(pref("voice1100"))) || 0, 2],
    ][i];
    v.bass1100.gain.value = bass;
    v.tone900.gain.value = voice;
    v.comp1100.ratio.value = ratio;
    localStorage.setItem(pref("mode1100"), i);
    return modes[i];
  }
  function adjust(n) {
    if (!active) return;
    offset = Math.max(-2, Math.min(2, n || 0));
    localStorage.setItem(key + active.index, String(offset));
    restart();
  }
  v.remote1100 = async (cmd, n) => {
    if (cmd === "sound") toast(preset((mode + 1) % modes.length));
    if (cmd === "delay") {
      if (!active) return toast("Ajuste disponível no áudio local");
      adjust(offset + (n ? 0.05 : -0.05));
      toast(Math.round(offset * 1000) + " ms");
    }
    if (cmd === "track") {
      const all = (await inspect()).filter((t) => t.ok);
      if (all.length && !signal.aborted)
        use(all[(all.indexOf(active) + 1) % all.length]);
    }
  };
  async function rescue() {
    if (rescuing || signal.aborted) return;
    rescuing = true;
    const stamp = version;
    try {
      if (!auxTrack) {
        const m = await library930();
        if (signal.aborted || stamp !== version) return;
        const url = new URL(v.currentSrc || v.src, location.href);
        if (url.origin !== location.origin || url.pathname !== "/cinema/video")
          throw Error();
        url.searchParams.set("aux", "1");
        auxInput?.dispose();
        auxInput = new m.Input({
          formats: [m.MP4],
          source: new m.UrlSource(url.href, {
            parallelism: navigator.connection?.saveData ? 1 : 2,
            getRetryDelay: () => null,
          }),
        });
        const [a] = await auxInput.getAudioTracks();
        if (!a || !(await a.canDecode())) throw Error();
        auxTrack = {
          codec: "AAC",
          index: "aux",
          lang: "Faixa auxiliar",
          ok: true,
          sink: new m.AudioBufferSink(a),
        };
      }
      if (!signal.aborted && stamp === version) use(auxTrack);
    } catch {
      if (!signal.aborted && stamp === version)
        status("Faixa auxiliar indisponível. Confira o áudio no Drive.", true);
    } finally {
      rescuing = false;
    }
  }
  const playing = new Set();
  const label = (item.audioCodec || "Não verificado")
    .replace(/A_EAC3|ec-3/gi, "E-AC-3")
    .replace(/A_AC3|ac-3/gi, "AC-3");
  const risk = /dts|truehd|mlp|dca/i.test(label);
  const ac = /ac-?3/i.test(label);
  const unsupported =
    ac &&
    !v.canPlayType(
      'audio/mp4; codecs="' + (/ec-?3/i.test(label) ? "ec-3" : "ac-3") + '"',
    );
  const box = v.parentElement;
  const button = tap900($(".tools"), "Ajustes de som", panel);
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
    button.textContent = "Ajustes de som";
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
    initializing = unsupported || risk,
    canStart = false,
    timeout,
    waiting = false;
  const note = document.createElement("output");
  note.className = "buffer931";
  note.textContent = "Sincronizando áudio…";
  note.hidden = true;
  box.append(note);
  // A decoder hold is internal. A real pause must cancel any pending resume.
  v.pauseIntent930=()=>{
    if(!held&&v.paused)stop()
    if(held){
      held=false
      v.audioHold930=false
      clearTimeout(timeout)
      note.hidden=true
      stop()
      v.dispatchEvent(new Event("intent930"))
    }
    v.pause()
  }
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
    v.audioHold930=true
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
    v.audioHold930=false;
    if (!signal.aborted && v.isConnected && !v.ended) {
      const expected=version
      v.play().catch((error) => {
        if(signal.aborted||expected!==version||held||!v.paused)return
        if(error.name==="AbortError"&&!v.ended&&!v.error){
          v.play().catch(()=>{if(!signal.aborted&&version===expected)status("Toque para retomar.",true)})
        }else status("Toque para retomar.",true)
      })
    }
  }
  let lastBuffer = 0,
    recoveries = 0;
  // Follow scheduled buffers, not signal level. Silent scenes still have samples.
  const watch = setInterval(() => {
    if (
      !active ||
      !canStart ||
      waiting ||
      v.paused ||
      v.seeking ||
      v.ended ||
      v.readyState < 3 ||
      v.duration - v.currentTime < 2
    )
      return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
      return;
    }
    if (performance.now() - lastBuffer < 2400 || playing.size) return;
    if (++recoveries > 2) {
      fail();
      return;
    }
    restart();
    hold();
  }, 750);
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
    if (active) failed.add(active);
    const next = tracks?.find((t) => t.ok && !failed.has(t));
    if (next) {
      clearTimeout(timeout);
      held = false;
      v.audioHold930=false;
      use(next);
      if (v.paused && !v.ended)
        v.play().catch(() => status("Toque para retomar", true));
      return;
    }
    native();
    if (!failed.has(auxTrack)) void rescue();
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
    lastBuffer = performance.now();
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
        timestamp + offset - v.currentTime > 3 * rate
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
      lastBuffer = performance.now();
      recoveries = 0;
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
          parallelism: navigator.connection?.saveData ? 1 : 2,
          getRetryDelay: (n) => (n < 2 ? 1 : null),
        }),
      });
      tracks = await Promise.all(
        (await input.getAudioTracks()).map(async (t, index) => {
          const lang = await t.getLanguageCode(),
            codec = await t.getCodec(),
            channels = await t.getNumberOfChannels();
          const ok = await t.canDecode();
          return {
            index,
            name: (await t.getName?.()) || "",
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
    if (signal.aborted) return;
    active = t;
    offset = Number(localStorage.getItem(key + t.index)) || 0;
    if (mode) preset(mode);
    v.native930.gain.value = 0;
    status(
      "Compatibilidade · " + t.codec.toUpperCase() + " · " + t.lang,
      ctx.state !== "running",
    );
    restart();
  }
  async function auto() {
    if (unsupported || risk) graph();
    const all = await inspect();
    if (signal.aborted || active) return;
    const best = all.find(t=>t.ok);
    if (!all.length) {
      void rescue();
      return status("Este arquivo não tem faixa de áudio.", true);
    }
    if (!best) {
      void rescue();
      return status("Não há decodificador local para esta faixa.", unsupported);
    }
    if (
      unsupported ||
      risk ||
      /^(dts|truehd)$/i.test(best.codec) ||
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
      adjust(Number(e.target.value) / 1000);
    };
    const group = document.createElement("div");
    group.className = "modes1100";
    d.insertBefore(group, list);
    modes.forEach((name, i) => {
      const b = tap900(group, name, () => {
        preset(i);
        group
          .querySelectorAll("button")
          .forEach((el, j) => el.setAttribute("aria-pressed", String(i === j)));
        slider.hidden = i !== 6;
      });
      b.setAttribute("aria-pressed", String(mode === i));
    });
    const slider = document.createElement("input");
    Object.assign(slider, {
      type: "range",
      min: -8,
      max: 8,
      value: localStorage.getItem(pref("voice1100")) || 0,
      hidden: mode !== 6,
    });
    slider.setAttribute("aria-label", "Ganho de voz em dB");
    slider.oninput = () => {
      localStorage.setItem(pref("voice1100"), slider.value);
      preset(6);
    };
    group.append(slider);
    tap900(d, "Buscar faixa auxiliar no Drive", async () => {
      await rescue();
      if (active === auxTrack && active) d.close();
    });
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
    if (canStart && !v.seeking) stop(); // Re-anchor once when video actually resumes.
  });
  let seekWarm
  on("seeking", () => {
    clearTimeout(seekWarm)
    // Overlap the audio and video requests only after the scrub settles.
    seekWarm=setTimeout(()=>{
      if(!signal.aborted && v.seeking && active && !job && (!v.paused || held)) restart()
    },0)
    waiting = true;
    stop();
  });
  on("seeked", () => {
    clearTimeout(seekWarm)
    waiting = false;
    if (active && !job && (!v.paused || held)) restart();
    if (!v.paused)
      setTimeout(() => {
        if (!v.seeking && v.readyState >= 3) hold();
      }, 40);
  });
  on("playing", () => {
    waiting = false;
    if (held && !v.paused) {
      held = false;
      v.audioHold930=false;
      note.hidden = true;
      clearTimeout(timeout);
    }
    if (active && !job && !v.seeking) restart();
    if (initializing || (active && ctx.state === "running")) hold();
  });
  for (const e of ["ended", "emptied"]) on(e, stop);
  on("ratechange", restart);
  on("volumechange", volume);
  if (mode)
    try {
      preset(mode);
    } catch {}

  if (unsupported || risk || !item.audioCodec || label === "unknown")
    auto()
      .catch(() => {
        if (unsupported || risk) fail();
      })
      .finally(() => {
        initializing = false;
        if (!active) release();
      });
  v.inspectAudio930 = inspect;
  v.useAudio930 = use;
  v.currentAudio930 = () => active;
  v.audioPanel930 = panel;
  v.nativeAudio930 = native;
  const before = cleanup;
  cleanup = () => {
    clearInterval(watch);
    clearTimeout(seekWarm);
    life.abort();
    v.audioHold930=false;
    auxInput?.dispose();
    clearTimeout(timeout);
    stop();
    input?.dispose();
    out?.disconnect();
    before();
  };
}
