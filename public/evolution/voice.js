// The microphone is only requested by an explicit click. Nothing is persisted before save.
export function recorder(modal) {
  const field = modal.querySelector('[accept="audio/*"]');
  if (!field || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Gravar voz · até 20 s";
  const preview = document.createElement("audio");
  preview.controls = true;
  preview.hidden = true;
  preview.style.maxWidth = "100%";
  field.parentElement.after(btn, preview);
  const save = modal.querySelector("footer button");
  let stream,
    rec,
    timer,
    url,
    clip,
    closed = false;
  const stop = () => {
    clearTimeout(timer);
    if (rec?.state === "recording") rec.stop();
    stream?.getTracks().forEach((t) => t.stop());
  };
  const clear = () => {
    if (url) URL.revokeObjectURL(url);
    preview.hidden = true;
    clip = undefined;
  };
  const hidden = () => {
    if (document.hidden) stop();
  };
  field.onchange = clear;
  document.addEventListener("visibilitychange", hidden);
  modal.addEventListener(
    "close",
    () => {
      closed = true;
      stop();
      clear();
      document.removeEventListener("visibilitychange", hidden);
    },
    { once: true },
  );
  btn.onclick = async () => {
    if (rec?.state === "recording") {
      stop();
      return;
    }
    btn.disabled = save.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed || !btn.isConnected || document.hidden) {
        stop();
        return;
      }
      const chunks = [];
      rec = new MediaRecorder(stream, { audioBitsPerSecond: 48000 });
      rec.ondataavailable = (event) => chunks.push(event.data);
      rec.onstop = () => {
        if (closed) return;
        const blob = new Blob(chunks, { type: rec.mimeType.split(";")[0] });
        if (blob.size && blob.size <= 250000) {
          clear();
          field.value = "";
          clip = blob;
          url = URL.createObjectURL(blob);
          preview.src = url;
          preview.hidden = false;
          btn.textContent = "Gravar novamente";
        } else
          btn.textContent = "Áudio indisponível · tente uma gravação menor";
        save.disabled = field.disabled = false;
      };
      rec.start();
      field.disabled = true;
      timer = setTimeout(stop, 20000);
      btn.textContent = "Parar gravação";
    } catch {
      stop();
      btn.textContent = "Não foi possível gravar · tentar novamente";
    } finally {
      btn.disabled = false;
      if (!rec || rec.state === "inactive") save.disabled = false;
    }
  };
  return () => clip;
}
