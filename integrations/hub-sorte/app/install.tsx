"use client";
import { useEffect, useState } from "react";
import { games, keys, type Game } from "./games";
type Prompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
export function Install() {
  const [prompt, offer] = useState<Prompt | null>(null);
  const [installed, standalone] = useState(false);
  useEffect(() => {
    const added = () => {
      standalone(true);
      offer(null);
    };
    const available = (e: Event) => {
      e.preventDefault();
      offer(e as Prompt);
    };
    if (
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone
    )
      added();
    addEventListener("appinstalled", added);
    addEventListener("beforeinstallprompt", available);
    return () => {
      removeEventListener("appinstalled", added);
      removeEventListener("beforeinstallprompt", available);
    };
  }, []);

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
      <details className="preferences">
        <summary>
          {installed
            ? "Avisos de resultados"
            : "Instalar o Hub Sorte e configurar avisos"}
        </summary>
        {!installed &&
          (prompt ? (
            <button
              className="check"
              onClick={async () => {
                try {
                  await prompt.prompt();
                  if ((await prompt.userChoice).outcome === "accepted")
                    standalone(true);
                } catch {
                  say("Use o menu do navegador para instalar.");
                } finally {
                  offer(null);
                }
              }}
            >
              Instalar aplicativo
            </button>
          ) : (
            <p>
              No iPhone, toque em Compartilhar e escolha Adicionar à Tela de
              Início. No Android, use Instalar aplicativo no menu do navegador.
            </p>
          ))}
        <p>
          Escolha quais resultados quer acompanhar. Os avisos são verificados
          com o app aberto e quando você volta.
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
