"use client";
import { useEffect, useState } from "react";
import { games, keys, type Game } from "./games";
export function Install() {
  const [online, set] = useState(true),
    [alerts, select] = useState<Game[]>([]),
    [msg, say] = useState("");
  useEffect(() => {
    const sync = () => set(navigator.onLine);
    sync();
    addEventListener("online", sync);
    addEventListener("offline", sync);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    try {
      const stored = JSON.parse(localStorage.getItem("sorte-alertas") || "[]");
      if (Array.isArray(stored)) select(stored);
    } catch {}
    return () => {
      removeEventListener("online", sync);
      removeEventListener("offline", sync);
    };
  }, []);
  useEffect(() => {
    if (!alerts.length) return;
    let active = true;
    async function update() {
      if (document.hidden || !navigator.onLine) return;
      try {
        const data = await (await fetch("/api/resumo")).json();
        for (const d of data.games) {
          if (!active || !alerts.includes(d.id)) continue;
          const k = "sorte-visto-" + d.id,
            previous = Number(localStorage.getItem(k));
          if (
            previous &&
            previous < d.number &&
            Notification.permission === "granted"
          )
            await (
              await navigator.serviceWorker.ready
            ).showNotification(d.label + " · Concurso " + d.number, {
              body: "Resultado disponível no Hub Sorte",
              icon: "/192.png",
              tag: k,
            });
          if (d.number > previous) localStorage.setItem(k, String(d.number));
        }
      } catch {}
    }
    update();
    const timer = setInterval(update, 900000);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [alerts]);
  return (
    <>
      {!online && (
        <div className="demo" role="status">
          Sem conexão · Resultados salvos. Confira a data de cada concurso.
        </div>
      )}
      <details className="my-5">
        <summary className="cursor-pointer">
          Instalar o app e configurar avisos
        </summary>
        <p>
          Use o menu do navegador ou Compartilhar no iPhone e escolha Adicionar
          à Tela de Início. Os avisos funcionam com o app aberto, ao voltar ou
          consultar novamente.
        </p>
        <div className="flex flex-wrap gap-4 my-4">
          {keys.map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={alerts.includes(k)}
                onChange={async (e) => {
                  const enable = e.target.checked;
                  try {
                    if (
                      enable &&
                      (!("Notification" in window) ||
                        !("serviceWorker" in navigator) ||
                        (await Notification.requestPermission()) !== "granted")
                    )
                      return say(
                        "Ative as notificações do aplicativo instalado nas permissões do aparelho.",
                      );
                    const a = enable
                      ? [...alerts, k]
                      : alerts.filter((x) => x !== k);
                    localStorage.setItem("sorte-alertas", JSON.stringify(a));
                    select(a);
                    say("Preferências salvas neste aparelho.");
                  } catch {
                    say("Avisos indisponíveis neste navegador.");
                  }
                }}
              />{" "}
              {games[k].label}
            </label>
          ))}
        </div>
        <p role="status">{msg}</p>
      </details>
    </>
  );
}
