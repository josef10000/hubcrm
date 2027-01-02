import { useEffect, useState } from "react";
import { authFetch } from "@/lib/authFetch";
import { HubSelect } from "@/shared/components/HubSelect";
import { Button } from "@shared/design-system";
type Sample = {
  id: string;
  model: string;
  at: number;
  state: string;
  ms?: number;
  tokens?: number | null;
};
export function AdaptionLab({
  orgId,
  paused,
}: {
  orgId: string;
  paused: boolean;
}) {
  const [catalog, list] = useState<string[]>([]);
  const [model, choose] = useState("");
  const [ready, configure] = useState<boolean>();
  const [samples, update] = useState<Sample[]>([]);
  const [busy, lock] = useState(false);
  const [msg, tell] = useState("");
  const endpoint =
    "/api/system_handler?" +
    new URLSearchParams({ action: "operations", op: "hub-flow", orgId });
  async function request(mode: string, extra: Record<string, unknown> = {}) {
    const r = await authFetch(endpoint, {
      method: "POST",
      body: JSON.stringify({ mode, orgId, ...extra }),
    });
    const body = await r.json();
    if (!r.ok) throw Error(body.error || "Consulta indisponível.");
    return body;
  }
  async function refresh() {
    const r = await request("lab");
    configure(r.configured);
    update(r.samples);
  }
  useEffect(() => {
    void refresh().catch(() => tell("Não foi possível consultar o histórico."));
  }, [orgId]);
  const ranked = catalog
    .map((name) => {
      const attempts = samples.filter((x) => x.model === name);
      const hits = attempts.filter((x) => x.state === "ok");
      return {
        name,
        score: hits.length / (attempts.length + 1),
        latency: hits.reduce((n, x) => n + (x.ms ?? 0), 0) / (hits.length || 1),
      };
    })
    .sort((a, b) => b.score - a.score || a.latency - b.latency);
  const target = model || ranked[0]?.name;
  async function run(test: boolean) {
    if (
      test &&
      !confirm(
        "Enviar um teste ao modelo " +
          target +
          "? Pode consumir créditos ou gerar cobrança conforme seu plano. Até 32 tokens de saída.",
      )
    )
      return;
    lock(true);
    tell("");
    try {
      if (test) {
        const r = await request("probe", {
          model: target,
          id: crypto.randomUUID(),
          consent: true,
        });
        tell(
          r.state === "ok"
            ? "O modelo respondeu OK."
            : "O modelo respondeu fora do formato esperado.",
        );
      } else {
        const r = await request("models");
        list(r.models);
        choose("");
        configure(r.configured);
        tell(
          r.configured
            ? r.models.length + " modelos disponíveis."
            : "Aguardando configuração.",
        );
      }
    } catch (e) {
      tell((e as Error).message);
    } finally {
      await refresh().catch(() => {});
      lock(false);
    }
  }
  return (
    <>
      <details open={ready === false}>
        <summary>
          {ready
            ? "Chave configurada · ver instruções"
            : "Como conectar a Adaption"}
        </summary>
        <p>
          Crie uma chave em{" "}
          <a
            href="https://adaptionlabs.ai/app/settings?tab=api_keys"
            target="_blank"
            rel="noreferrer"
          >
            API keys ↗
          </a>
          . Em Vercel → hubcrm → Settings → Environment Variables, salve
          ADAPTION_API_KEY como sensível em Production. Use este identificador
          em ADAPTION_ORG_ID e faça um novo deploy.
        </p>
        <code>{orgId}</code>
        <p>
          <a
            href="https://adaptionlabs.ai/app/settings"
            target="_blank"
            rel="noreferrer"
          >
            Conferir créditos no painel oficial ↗
          </a>
        </p>
      </details>
      <Button size="sm" disabled={busy} onClick={() => run(false)}>
        Consultar modelos disponíveis
      </Button>
      {catalog.length > 0 && (
        <div className="flow-line">
          <label>
            Modelo
            <HubSelect value={model} onChange={(e) => choose(e.target.value)}>
              <option value="">
                Automático · {target === model ? ranked[0]?.name : target}
              </option>
              {catalog.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </HubSelect>
          </label>
          <Button size="sm" disabled={busy || paused} onClick={() => run(true)}>
            Testar com créditos
          </Button>
        </div>
      )}
      <p role="status">{busy ? "Consultando…" : msg}</p>
      <p>
        O teste pede apenas “OK”. A seleção automática prioriza respostas
        corretas e menor latência. Sem histórico, usa o primeiro modelo. Até
        cinco tentativas por dia UTC, sem repetição automática. Não debita as
        reservas manuais do Hub Flow.
      </p>
      {samples.length > 0 && (
        <details>
          <summary>Histórico de testes · {samples.length}</summary>
          {samples.map((s) => (
            <p key={s.id}>
              {new Date(s.at).toLocaleString("pt-BR")} · {s.model} ·{" "}
              {s.state === "ok"
                ? "OK"
                : s.state === "error"
                  ? "Falha"
                  : s.state === "pending"
                    ? "Sem confirmação"
                    : "Resposta inesperada"}{" "}
              {s.ms != null && " · " + s.ms + " ms"}{" "}
              {s.tokens != null && " · " + s.tokens + " tokens"}
            </p>
          ))}
        </details>
      )}
    </>
  );
}
