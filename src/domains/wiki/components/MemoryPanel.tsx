import { useState } from "react";
import { toast } from "sonner";
import { Star, Network, Plus, Archive, Download, Brain } from "lucide-react";
import { HubSelect } from "@/shared/components/HubSelect";
import { useMemoryLibrary } from "@/shared/memory/useMemoryLibrary";
import {
  approved,
  comparisonResults,
  categories,
  expired,
  issue,
  memoryId,
  normalize,
  restore,
  revise,
  states,
  type Memory,
  type Scope,
} from "@/shared/memory/library";
import MemoryForm from "./MemoryForm";
import "./memory.css";

function download(data: unknown, file: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export default function MemoryPanel({
  scope,
  initial,
  back,
}: {
  scope: Scope;
  initial: string;
  back: () => void;
}) {
  const { records, write, privacy } = useMemoryLibrary(scope);
  const [query, search] = useState("");
  const [category, filter] = useState("");
  const [state, tab] = useState("");
  const [agent, pick] = useState("");
  const [selected, select] = useState(initial);
  const [editor, edit] = useState<Memory | null>();
  const [remove, prompt] = useState("");
  if (!records)
    return (
      <section className="p-8">
        <button onClick={back}>← Wiki</button>
        <p role="status">
          {privacy
            ? "Memórias ocultas pelo modo privacidade."
            : "Não foi possível abrir as memórias deste perfil. Verifique a conta e o armazenamento deste navegador."}
        </p>
      </section>
    );
  const listed = records.filter((m) => m.state !== "Lixeira");
  const approvedCount = listed.filter((m) => m.state === "Aprovada" && !expired(m)).length;
  const visible = records
    .filter(
      (m) =>
        (state === "Lixeira" ? m.state === "Lixeira" : m.state !== "Lixeira") &&
        (!state ||
          m.state === state ||
          (state === "Favoritas" && m.favorite) ||
          (state === "Expiradas" && expired(m)) ||
          (state === "Conflitos" && !!issue(m, records, m.id))) &&
        (!category || category === m.category) &&
        normalize([m.title, m.subject, m.body, m.evidence, m.source, m.type, ...m.agents].join(" ")).includes(
          normalize(query),
        ),
    )
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt);
  const current = visible.find((m) => m.id === selected) ?? visible[0];
  const agents = [...new Set(listed.flatMap((m) => m.agents))];
  const result = approved(records, agent);
  const exportData = { ...scope, version: 1, agentId: agent, memories: result };
  const tooLarge = result.length > 100 || new Blob([JSON.stringify(exportData)]).size > 16000;
  function update(create: () => Memory) {
    try {
      const m = create();
      write([m, ...(records ?? []).filter((r) => r.id !== m.id)]);
      select(m.id);
      edit(undefined);
      tab(m.state === "Lixeira" ? "Lixeira" : "");
      filter("");
      search("");
      prompt("");
      toast.success("Memória atualizada neste navegador.");
    } catch (e) {
      toast.error(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Confira os campos, os IDs dos agentes e a validade.",
      );
    }
  }
  const rates = current?.comparison && comparisonResults(current.comparison);
  const percentage = (n: number) => n.toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: 2 });
  const warning = current && issue(current, records, current.id);
  return (
    <section className="kb-shell">
      <header className="kb-actions">
        <div className="mr-auto">
          <button onClick={back}>← Wiki</button>
          <h1>Segundo Cérebro</h1>
          <small>Somente neste navegador · AI Memory ainda não sincronizado</small>
        </div>
        <a href="/ideas-studio?view=knowledge" target="_blank" rel="noopener noreferrer">
          <Network size={16} />
          Mapa no Studio
        </a>
        <button className="primary" disabled={editor !== undefined} onClick={() => edit(null)}>
          <Plus size={16} />
          Nova memória
        </button>
      </header>
      <details>
        <summary>Backup e compartilhamento</summary>
        <p>
          O backup inclui versões privadas e lixeira em texto aberto. Guarde em local seguro. A importação
          preserva registros existentes e traz novos itens para revisão, sem permissões.
        </p>
        <div className="kb-actions">
          <button onClick={() => download({ ...scope, version: 1, records }, "memorias-backup")}>
            <Archive size={15} />
            Baixar backup
          </button>
          <label>
            Importar backup
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  if (file.size > 10000000) throw Error();
                  const next = restore(await file.text(), scope, records);
                  write(next);
                  toast.success(`${next.length - records.length} memórias importadas.`);
                } catch {
                  toast.error("Verifique o arquivo, a conta, a organização e o espaço disponível.");
                }
              }}
            />
          </label>
        </div>
        <p>
          O pacote para AI Memory contém apenas o conteúdo atual autorizado, aprovado, vigente e sem conflito.
          Fontes e evidências ficam no Hub. O filtro de informações sensíveis é parcial. Confira cada item
          antes de compartilhar. Alterações futuras exigem republicar o pacote na VPS.
        </p>
        <div className="kb-actions">
          <HubSelect value={agent} aria-label="Agente autorizado" onChange={(e) => pick(e.target.value)}>
            <option value="">Agente autorizado…</option>
            {agents.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </HubSelect>
          <button
            disabled={!result.length || tooLarge}
            onClick={() => download(exportData, "memorias-" + agent)}
          >
            <Download size={15} />
            Exportar {result.length} para o agente
          </button>
        </div>
        {tooLarge && <p role="alert">Reduza o escopo deste agente para até 100 registros e 16 KB.</p>}
        {result.length > 0 && <small>{result.map((m) => m.title).join(" · ")}</small>}
      </details>
      <div className="kb-actions">
        <small>
          {listed.length} {listed.length === 1 ? "memória" : "memórias"} · {approvedCount} {approvedCount === 1 ? "aprovada vigente" : "aprovadas vigentes"}
          · {listed.filter((m) => !!m.evidence).length} com evidência
        </small>
      </div>
      <div className="kb-columns">
        <aside>
          <div className="kb-actions">
            <input
              type="search"
              placeholder="Buscar termo, agente ou fonte"
              aria-label="Buscar nas memórias"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <HubSelect aria-label="Categoria" value={category} onChange={(e) => filter(e.target.value)}>
              <option value="">Categorias</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </HubSelect>
            <HubSelect aria-label="Estado" value={state} onChange={(e) => tab(e.target.value)}>
              <option value="">Todas</option>
              {[...states, "Favoritas", "Expiradas", "Conflitos"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </HubSelect>
          </div>
          <nav>
            {visible.map((m) => (
              <button
                key={m.id}
                disabled={editor !== undefined}
                aria-pressed={current?.id === m.id}
                onClick={() => {
                  select(m.id);
                  prompt("");
                }}
              >
                <strong>
                  {m.favorite ? "★ " : ""}
                  {m.title}
                </strong>
                <small>
                  {m.category} · {expired(m) ? "Expirada" : m.state}
                </small>
              </button>
            ))}
            {!visible.length && <p>Nenhum registro nesta seleção.</p>}
          </nav>
        </aside>
        <article className="hub-panel">
          {editor !== undefined ? (
            <MemoryForm
              records={records}
              source={editor ?? undefined}
              cancel={() => edit(undefined)}
              save={(f) => {
                if (editor && editor.updatedAt !== records.find((m) => m.id === editor.id)?.updatedAt)
                  return toast.error("A memória mudou em outra aba. Reabra antes de editar.");
                update(() => revise(editor ?? undefined, f));
              }}
            />
          ) : current ? (
            <>
              <div className="kb-actions">
                <small className="mr-auto">
                  {current.type} · {current.subject || current.category} · Confiança{" "}
                  {current.confidence.toLowerCase()}
                </small>
                <button
                  aria-label="Favoritar memória"
                  aria-pressed={current.favorite}
                  onClick={() => update(() => ({ ...current, favorite: !current.favorite }))}
                >
                  <Star size={16} />
                </button>
              </div>
              <h2>{current.title}</h2>
              <p>{current.body}</p>
              {rates && current.comparison && (
                <div>
                  <strong>
                    Diferença observada ·{" "}
                    {rates.points.toLocaleString("pt-BR", {
                      maximumFractionDigits: 2,
                      signDisplay: "exceptZero",
                    })}{" "}
                    p.p.
                  </strong>
                  <p>
                    Controle {percentage(rates.control)} ({current.comparison.control.conversions}/
                    {current.comparison.control.visitors}) · Variante {percentage(rates.variant)} (
                    {current.comparison.variant.conversions}/{current.comparison.variant.visitors})
                  </p>
                  <small>
                    Dados manuais. Confira amostra, período e segmentação antes de atribuir o resultado à
                    mudança.
                  </small>
                </div>
              )}
              {current.evidence && (
                <>
                  <strong>Evidência e resultado</strong>
                  <p>{current.evidence}</p>
                </>
              )}
              <small>
                Fonte · {current.source || "Pendente"}
                <br />
                Validade · {current.expires || "Permanente"}
                <br />
                Agentes · {current.agents.join(", ") || "Privada"}
              </small>
              {warning && <p className="text-amber-300">{warning}</p>}
              <div className="kb-actions">
                {current.state === "Lixeira" ? (
                  <>
                    <button onClick={() => update(() => revise(current, current))}>
                      Restaurar para análise
                    </button>
                    {remove === current.id ? (
                      <>
                        <button
                          onClick={() => {
                            try {
                              write(records.filter((m) => m.id !== current.id));
                              prompt("");
                            } catch {
                              toast.error("Falha ao excluir.");
                            }
                          }}
                        >
                          Confirmar exclusão definitiva
                        </button>
                        <button onClick={() => prompt("")}>Cancelar</button>
                      </>
                    ) : (
                      <button onClick={() => prompt(current.id)}>Excluir definitivamente</button>
                    )}
                  </>
                ) : (
                  <>
                    <button onClick={() => edit(current)}>Editar</button>
                    {current.state !== "Aprovada" && (
                      <button
                        className="primary"
                        disabled={!!warning || expired(current)}
                        onClick={() => update(() => revise(current, current, "Aprovada"))}
                      >
                        Aprovar
                      </button>
                    )}
                    {current.state !== "Rejeitada" && (
                      <button onClick={() => update(() => revise(current, current, "Rejeitada"))}>
                        Rejeitar
                      </button>
                    )}
                    <button onClick={() => update(() => revise(current, current, "Lixeira"))}>
                      Mover para lixeira
                    </button>
                  </>
                )}
              </div>
              {listed
                .filter(
                  (m) => current.links.includes(memoryId(m.id)) || m.links.includes(memoryId(current.id)),
                )
                .map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      tab("");
                      filter("");
                      search("");
                      select(m.id);
                    }}
                  >
                    ↗ {m.title}
                  </button>
                ))}
              <details>
                <summary>Histórico · {current.history.length} {current.history.length === 1 ? "versão anterior" : "versões anteriores"}</summary>
                {current.history.map((r, i) => (
                  <div key={i}>
                    <small>
                      {new Date(r.updatedAt).toLocaleString("pt-BR")} · {r.state}
                    </small>
                    <p>
                      {r.title} · {r.body}
                    </p>
                    <button onClick={() => update(() => revise(current, { ...r, agents: [] }))}>
                      Restaurar sem permissões
                    </button>
                  </div>
                ))}
              </details>
            </>
          ) : (
            <div>
              <Brain size={32} />
              <h2>Registre o que aprendeu</h2>
              <p>Guarde decisões, hipóteses e resultados com suas fontes para poder conferir depois.</p>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
