import { FlowHistory } from "./FlowHistory";
import { AdaptionLab } from "./AdaptionLab";
import { HubSelect } from "@/shared/components/HubSelect";
import { useEffect, useState } from "react";
import { authFetch } from "@/lib/authFetch";
import { useHubPrivacy } from "@/shared/hooks/useHubPrivacy";
import { page, used, type Board, type Command } from "@/shared/operations/flow";
import type { Overview } from "@/shared/operations/contracts";
import { Button } from "@shared/design-system";
import "./flow.css";

function download(name: string, content: string, type = "text/plain") {
  const url = URL.createObjectURL(
    new Blob([content], { type: type + ";charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const usd = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
function fields(form: HTMLFormElement) {
  const d = new FormData(form);
  return (key: string) => String(d.get(key) ?? "").trim();
}
const money = (s: string) => Math.round(Number(s.replace(",", ".")) * 100);
function Amount({ label }: { label: string }) {
  return (
    <label>
      {label} · US$
      <input
        name="amount"
        type="number"
        required
        min="0"
        max="100000"
        step=".01"
        defaultValue="0"
      />
    </label>
  );
}
export function Flow({
  orgId,
  data,
  models = false,
}: {
  orgId: string;
  uid: string;
  data: Overview;
  models?: boolean;
}) {
  const [board, set] = useState<Board>();
  const [msg, tell] = useState("");
  const [busy, lock] = useState(false);
  const [project, choose] = useState("");

  const hidden = useHubPrivacy();
  const endpoint =
    "/api/system_handler?" +
    new URLSearchParams({ action: "operations", op: "hub-flow", orgId });
  async function run(mode: string, command?: Command) {
    lock(true);
    tell("");
    try {
      const res = await authFetch(endpoint, {
        method: "POST",
        body: JSON.stringify({
          orgId,
          mode,
          command,
          revision: board?.revision,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error || "Operação indisponível.");
      {
        set(result);
        if (command) tell("Salvo na nuvem.");
        if (command?.action === "project") choose(command.project);
      }
      return true;
    } catch (e) {
      tell(e instanceof Error ? e.message : "Falha de conexão.");
      return false;
    } finally {
      lock(false);
    }
  }
  const save = (c: Command) => run("save", c);
  const p =
    board?.projects.find((x) => x.project === project) ?? board?.projects[0];
  const committed = board && p ? used(board, p.project, Date.now()) : 0;
  const percent = p?.limit ? Math.floor((100 * committed) / p.limit) : 0;
  const history = new Map<
    string,
    { n: number; ok: number; time: number; samples: number; tokens: number }
  >();
  for (const e of data.executions) {
    if (!e.runModel || !["completed", "failed"].includes(e.status)) continue;
    const k = (e.runProvider ?? "") + " " + e.runModel;
    const row = history.get(k) ?? {
      n: 0,
      ok: 0,
      time: 0,
      samples: 0,
      tokens: 0,
    };
    row.n++;
    if (e.status === "completed") row.ok++;
    if (e.finishedAtMs && e.startedAtMs) {
      row.time += e.finishedAtMs - e.startedAtMs;
      row.samples++;
    }
    row.tokens += (e.inputTokens ?? 0) + (e.outputTokens ?? 0);
    history.set(k, row);
  }
  useEffect(() => {
    if (hidden) {
      set(undefined);

      tell("");
    }
  }, [hidden]);
  if (hidden) return null;
  return (
    <details
      className="ops-divider hub-flow"
      onToggle={(e) => {
        if (e.currentTarget.open && !board && !busy) void run("read");
      }}
    >
      <summary>
        {models
          ? "Adaption e desempenho dos modelos"
          : "Hub Flow · Projetos e aprovações"}
      </summary>
      <fieldset disabled={busy}>
        <div className="flow-line">
          <Button size="sm" onClick={() => run("read")}>
            Atualizar
          </Button>
          <span role="status">{busy ? "Consultando…" : msg}</span>
        </div>
        {board &&
          (models ? (
            <>
              <h3>Adaption Labs</h3>
              <p>
                {board.balance
                  ? usd(board.balance.amount) +
                    " · saldo informado em " +
                    new Date(board.balance.at).toLocaleDateString("pt-BR")
                  : "Saldo ainda não conferido."}{" "}
                Consulte o painel oficial antes de registrar. Sem troca
                automática para APIs pagas.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void save({
                    action: "balance",
                    amount: money(fields(e.currentTarget)("amount")),
                  });
                }}
              >
                <Amount label="Saldo conferido" />
                <Button size="sm" type="submit">
                  Registrar saldo
                </Button>
              </form>
              <AdaptionLab orgId={orgId} paused={data.policy.paused} />
              <h3>Laboratório · Execuções recentes</h3>
              {!history.size && <p>Sem resultados com modelo identificado.</p>}
              {Array.from(history)
                .sort((a, b) => b[1].ok / b[1].n - a[1].ok / a[1].n)
                .map(([key, r]) => (
                  <p key={key}>
                    <strong>{key}</strong> · {r.ok}/{r.n} concluídas ·{" "}
                    {r.tokens} tokens registrados ·{" "}
                    {r.samples
                      ? (r.time / r.samples / 1000).toFixed(1) + " s em média"
                      : "tempo indisponível"}
                  </p>
                ))}
            </>
          ) : (
            <>
              <p>
                Planeje entregas e revise o resultado. Aprovar libera a
                exportação manual. Nenhuma publicação ou chamada de IA é
                disparada aqui.
              </p>
              {data.policy.paused && <strong>Operação pausada</strong>}
              <div className="flow-line">
                {board.projects.map((x) => (
                  <Button
                    size="sm"
                    key={x.project}
                    aria-pressed={p === x}
                    onClick={() => choose(x.project)}
                  >
                    {x.project}
                  </Button>
                ))}
              </div>
              <details open={!p}>
                <summary>
                  {p ? "Novo projeto ou editar limites" : "Criar projeto"}
                </summary>
                <form
                  key={p?.project + ":" + board.revision}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const get = fields(e.currentTarget);
                    void save({
                      action: "project",
                      project: get("name"),
                      limit: money(get("amount")),
                      memory: get("memory"),
                    });
                  }}
                >
                  <label>
                    Projeto
                    <input
                      required
                      maxLength={90}
                      name="name"
                      defaultValue={p?.project}
                    />
                  </label>
                  <label>
                    Limite mensal em US$
                    <input
                      required
                      min="0"
                      type="number"
                      step=".01"
                      name="amount"
                      defaultValue={(p?.limit ?? 0) / 100}
                    />
                  </label>
                  <label>
                    Decisões e padrões técnicos
                    <textarea
                      required
                      name="memory"
                      maxLength={3000}
                      defaultValue={p?.memory}
                    />
                  </label>
                  <Button size="sm" type="submit">
                    Salvar projeto
                  </Button>
                </form>
              </details>
              {p && (
                <>
                  <h3>{p.project}</h3>
                  <p>{p.memory}</p>
                  <p>
                    {usd(committed)} de {usd(p.limit)} · reservas abertas e
                    custos registrados no mês UTC
                  </p>
                  <div className="flow-line">
                    {p.limit > 0 ? (
                      <>
                        <progress
                          max={100}
                          value={percent}
                          aria-label="Percentual comprometido"
                        />
                        <strong>
                          {percent}% ·{" "}
                          {percent >= 100
                            ? "Limite atingido"
                            : percent >= 95
                              ? "Quase esgotado"
                              : percent >= 80
                                ? "Atenção"
                                : percent >= 50
                                  ? "Metade ou mais comprometida"
                                  : "Dentro do limite"}
                        </strong>
                      </>
                    ) : (
                      <span>Apenas entregas sem custo</span>
                    )}
                    <Button
                      size="sm"
                      onClick={() =>
                        download(
                          "projeto.json",
                          JSON.stringify(
                            {
                              project: p,
                              exported: new Date().toISOString(),
                              committedCents: committed,
                              tasks: board.tasks.filter(
                                (t) => t.project === p.project,
                              ),
                            },
                            null,
                            2,
                          ),
                          "application/json",
                        )
                      }
                    >
                      Exportar projeto
                    </Button>
                  </div>
                  <details>
                    <summary>Nova entrega</summary>
                    <form
                      key={p.project}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const f = e.currentTarget,
                          get = fields(f);
                        if (
                          await save({
                            action: "create",
                            project: p.project,
                            title: get("title"),
                            brief: get("brief"),
                            url: get("url"),
                            reserve: money(get("amount")),
                            kind: get("kind") as
                              "Página" | "Engenharia" | "Automação",
                          })
                        )
                          f.reset();
                      }}
                    >
                      <label>
                        Tipo
                        <HubSelect name="kind">
                          <option>Página</option>
                          <option>Engenharia</option>
                          <option>Automação</option>
                        </HubSelect>
                      </label>
                      <label>
                        Título
                        <input name="title" required maxLength={90} />
                      </label>
                      <label>
                        Texto da página ou escopo
                        <textarea name="brief" required maxLength={3000} />
                      </label>
                      <label>
                        Destino do botão ou referência HTTPS
                        <input
                          name="url"
                          type="url"
                          pattern="https://.*"
                          maxLength={500}
                        />
                      </label>
                      <Amount label="Reserva" />
                      <Button size="sm" type="submit">
                        Criar entrega
                      </Button>
                    </form>
                  </details>
                  {board.tasks
                    .filter((t) => t.project === p.project)
                    .map((t) => (
                      <details key={t.id}>
                        <summary>
                          {t.title} · {t.status}
                        </summary>
                        <p>
                          {t.kind} ·{" "}
                          {new Date(t.at).toLocaleDateString("pt-BR")} ·{" "}
                          {usd(t.closed ? t.cost : t.reserve)}
                        </p>
                        <p>{t.brief}</p>
                        {t.kind === "Página" && (
                          <iframe
                            sandbox=""
                            title={"Prévia de " + t.title}
                            srcDoc={page(t.title, t.brief, t.url)}
                          />
                        )}
                        <FlowHistory
                          orgId={orgId}
                          id={t.id}
                          editable={t.status === "Aberta"}
                        />
                        {t.evidence && <p>Validação · {t.evidence}</p>}
                        {t.reason && <p>Decisão · {t.reason}</p>}
                        {t.preview && (
                          <a href={t.preview} target="_blank" rel="noreferrer">
                            Abrir evidências ↗
                          </a>
                        )}
                        <div className="flow-line">
                          <Button
                            size="sm"
                            onClick={() =>
                              download(
                                "demanda-codex.txt",
                                [
                                  p.project,
                                  p.memory,
                                  t.title,
                                  t.brief,
                                  t.url,
                                  t.evidence,
                                  t.preview,
                                  t.reason,
                                ].join("\n\n"),
                              )
                            }
                          >
                            Exportar para Codex
                          </Button>
                          {t.kind === "Página" &&
                            ["Aprovada", "Concluída"].includes(t.status) && (
                              <Button
                                size="sm"
                                onClick={() =>
                                  download(
                                    "index.html",
                                    page(t.title, t.brief, t.url),
                                    "text/html",
                                  )
                                }
                              >
                                Baixar página
                              </Button>
                            )}
                        </div>
                        {t.status === "Aberta" && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const get = fields(e.currentTarget);
                              void save({
                                action: "review",
                                id: t.id,
                                evidence: get("tests"),
                                brief: get("revision"),
                                url: get("url"),
                              });
                            }}
                          >
                            <label>
                              Versão para revisão
                              <textarea
                                required
                                name="revision"
                                defaultValue={t.brief}
                                maxLength={3000}
                              />
                            </label>
                            <label>
                              Testes e resultados
                              <textarea
                                name="tests"
                                required
                                maxLength={3000}
                              />
                            </label>
                            <label>
                              Link da prévia ou revisão HTTPS
                              <input
                                name="url"
                                type="url"
                                pattern="https://.*"
                              />
                            </label>
                            <Button type="submit" size="sm">
                              Enviar à revisão
                            </Button>
                          </form>
                        )}
                        {!t.closed && (
                          <form
                            key={t.status}
                            onSubmit={(e) => {
                              e.preventDefault();
                              const get = fields(e.currentTarget);
                              void save({
                                action: "decision",
                                id: t.id,
                                decision: get("decision") as Extract<
                                  Command,
                                  { action: "decision" }
                                >["decision"],
                                reason: get("reason"),
                                cost: money(get("amount")),
                              });
                            }}
                          >
                            <label>
                              Decisão
                              <HubSelect
                                name="decision"
                                required
                                defaultValue=""
                              >
                                <option disabled value="">
                                  Escolha uma ação
                                </option>
                                {t.status === "Em revisão" && (
                                  <option>Aprovar</option>
                                )}
                                {t.status === "Aprovada" && (
                                  <option>Concluir</option>
                                )}
                                {t.status !== "Aberta" && (
                                  <option>Ajustar</option>
                                )}
                                <option>Cancelar</option>
                              </HubSelect>
                            </label>
                            <label>
                              Justificativa
                              <input required name="reason" maxLength={500} />
                            </label>
                            <Amount label="Custo ao concluir ou cancelar" />
                            <Button type="submit" size="sm">
                              Registrar decisão
                            </Button>
                          </form>
                        )}
                      </details>
                    ))}
                </>
              )}
            </>
          ))}
      </fieldset>
    </details>
  );
}
