import { MissionReplay } from './missions/MissionReplay';
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronRight, Pause, Play, Plus, Send } from "lucide-react";
import { useAuth } from "@auth";
import { Button } from "@shared/design-system";
import { useHubPrivacy } from "@/shared/hooks/useHubPrivacy";
import type { Execution, Overview } from "@/shared/operations/contracts";
import type { OperationsController } from "./useOperationsCenter";
import { formatDate, formatMoney } from "./operationsMeta";
import { Empty, Field, Modal } from "./components/OperationsElements";
import { MissionSteps } from "./missions/MissionSteps";
import { MissionForm } from "./missions/MissionForm";
import {
  logged,
  records,
  priorities,
  frequencies,
  runSchedules,
  cloneMission,
  executionFor,
  requestFor,
  updateStep,
  draft,
  complete,
  type Mission,
  type Step,
} from "./missions/model";
import "./missions/missions.css";

type Props = { proposal?: Mission; orgId: string; controller: OperationsController; data: Overview };
function read(key: string) {
  try {
    return records.parse(JSON.parse(localStorage.getItem(key) ?? "[]"));
  } catch {
    return null;
  }
}
export function MissionsPanel(props: Props) {
  const uid = useAuth().user?.uid;
  if (!uid || !props.orgId) return null;
  const store = JSON.stringify(["hub.missions.v1", props.orgId, uid]);
  return <Workspace key={store} store={store} {...props} />;
}
function Workspace({ proposal, controller, data, store }: Props & { store: string }) {
  const [items, setItems] = useState(() => read(store));
  const [selected, setSelected] = useState(items?.[0]?.id ?? "");
  const [params, setParams] = useSearchParams();
  const stepId = params.get("stepId");
  const linked = items?.find((item) => item.steps.some((step) => step.id === stepId));
  function selectPlan(id: string) {
    setSelected(id);
    if (stepId) {
      const next = new URLSearchParams(params);
      next.delete("stepId");
      next.delete("missionTitle");
      setParams(next, { replace: true });
    }
  }
  const [form, setForm] = useState<Mission | null>(() =>
    proposal ?? (params.get("missionTitle") ? draft("blank", params.get("missionTitle")?.slice(0, 120)) : null),
  );
  const [error, setError] = useState("");
  const [cancel, setCancel] = useState(false);
  const [pending, setPending] = useState<{ mission: Mission; step: Step } | null>(null);
  const privacy = useHubPrivacy();
  function closeForm() {
    setForm(null);
    if (params.has("missionTitle")) {
      const next = new URLSearchParams(params);
      next.delete("missionTitle");
      setParams(next, { replace: true });
    }
  }
  function save(next: Mission[]) {
    try {
      const stored = read(store);
      if (!stored || JSON.stringify(stored) !== JSON.stringify(items)) {
        setItems(stored);
        setPending(null);
        setCancel(false);
        setError("O plano mudou em outra aba. Confira a versão atual antes de tentar novamente.");
        return false;
      }
      const safe = records.parse(next);
      localStorage.setItem(store, JSON.stringify(safe));
      window.dispatchEvent(new Event('flow-local-save'));
      setItems(safe);
      setError("");
      return true;
    } catch {
      setError("Não foi possível salvar o plano local. Confira o espaço do navegador.");
      return false;
    }
  }
  useEffect(() => {
    if (!items?.some((m) => m.repeat !== "once" && m.state === "active")) return;
    const tick = () => {
      if (document.hidden || form || pending || cancel || controller.busy) return;
      const next = runSchedules(items, data.executions, Date.now());
      if (next !== items) save(next);
    };
    tick();
    const timer = window.setInterval(tick, 30000);
    return () => window.clearInterval(timer);
  }, [items, data.executions, form, pending, cancel, controller.busy, store]);
  if (!items)
    return (
      <p role="alert">
        Os planos locais não puderam ser lidos. Os registros foram preservados. Verifique o armazenamento do
        navegador.
      </p>
    );
  const m = linked ?? items.find((item) => item.id === selected) ?? items[0];
  const replace = (updated: Mission, text: string) =>
    save(items.map((old) => (old.id === updated.id ? logged(updated, text) : old)));
  const count = m?.steps.filter((s) => s.acceptedAt !== undefined).length ?? 0;
  const known =
    m?.steps
      .map((s) => s.cost ?? executionFor(s, data.executions)?.actualCostCents)
      .filter((v): v is number => typeof v === "number") ?? [];
  const info = (v: string | number) => (privacy ? "****" : v);
  const sending = Boolean(controller.busy);
  async function send() {
    if (!pending || sending || data.policy.paused) return;
    const { mission, step } = pending;
    const agent = data.agents.find((a) => a.id === step.agentId);
    if (
      !agent?.enabled ||
      mission.state !== "active" ||
      (agent.provider === "opencode-go" && step.kind !== "coding")
    )
      return;
    const submitted = { ...step, submitted: true };
    const prepared = updateStep(mission, submitted);
    if (!replace(prepared, "Envio solicitado · " + step.title)) return;
    setPending(null);
    // A stable key is stored before sending. Retrying a lost response reuses the same server request.
    const result = await controller.mutate<{ execution: Execution }>("create-execution", {
      request: requestFor(mission, step),
    });
    if (!result?.execution?.id) return;
    const latest = read(store);
    if (!latest) return;
    const merged = latest.map((item) =>
      item.id === mission.id
        ? logged(
            updateStep(item, { ...submitted, executionId: result.execution.id }),
            "Pedido registrado · " + step.title,
          )
        : item,
    );
    try {
      localStorage.setItem(store, JSON.stringify(merged));
      window.dispatchEvent(new Event('flow-local-save'));
      setItems(merged);
    } catch {
      setError("Pedido registrado. Consulte a lista de execuções para confirmar o vínculo.");
    }
  }
  return (
    <>
      <div className="ops-section-heading">
        <div>
          <h2>Missões e rotinas</h2>
          <p>
            Os planos sincronizam por organização. Somente etapas enviadas entram na fila da
            operação.
          </p>
        </div>
        <Button size="sm" type="button" className="gap-2" onClick={() => setForm(draft("blank"))}>
          <Plus size={15} /> Nova missão
        </Button>
      </div>
      {stepId && !linked && (
        <p role="status" className="ops-callout">
          A etapa indicada não está nos planos desta conta neste navegador. Abra a missão no dispositivo onde
          ela foi criada.
        </p>
      )}
      {error && (
        <p role="alert" className="ops-error">
          {error}
        </p>
      )}
      {form && (
        <MissionForm
          initial={form}
          agents={data.agents}
          onClose={closeForm}
          onSave={(mission) => {
            if (save([logged(mission, "Missão criada"), ...items])) {
              selectPlan(mission.id);
              closeForm();
            }
          }}
        />
      )}
      {m ? (
        <div className="ops-split">
          <div className="ops-record-list">
            {items.map((item) => (
              <button
                type="button"
                key={item.id}
                className="ops-record"
                aria-pressed={m.id === item.id}
                onClick={() => selectPlan(item.id)}
              >
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {item.state === "cancelled"
                      ? "Cancelada"
                      : item.state === "paused"
                        ? "Pausada"
                        : complete(item)
                          ? "Concluída"
                          : "Em aberto"}{" "}
                    · {priorities[item.priority]}
                  </small>
                  <small>{frequencies[item.repeat]}</small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
          <article className="ops-detail">
            <h3>{m.title}</h3>
            <p className="ops-note">
              {info(count)} de {info(m.steps.length)} etapas aprovadas
              {m.due ? " · Prazo " + info(m.due.split("-").reverse().join("/")) : ""}
            </p>
            {!privacy && (
              <progress
                className="mission-progress"
                aria-label="Progresso da missão"
                value={count}
                max={m.steps.length}
              />
            )}
            <p className="ops-note">
              Orçamento {m.budget ? info(formatMoney(m.budget)) : "livre"} · Custo parcial com estimativas{" "}
              {known.length ? info(formatMoney(known.reduce((x, y) => x + y, 0))) : "indisponível"}
            </p>
            {m.repeat !== "once" && (
              <p className="ops-note">
                {frequencies[m.repeat]} ·{" "}
                {["daily", "weekly", "monthly"].includes(m.repeat)
                  ? "Próxima geração " + info(formatDate(m.next))
                  : "Somente eventos recentes de outras execuções"}{" "}
                · Requer esta aba aberta
              </p>
            )}
            <div className="ops-actions mt-3">
              {m.state !== "cancelled" && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-2"
                    disabled={sending}
                    onClick={() =>
                      replace(
                        { ...m, state: m.state === "active" ? "paused" : "active" },
                        m.state === "active" ? "Plano pausado" : "Plano retomado",
                      )
                    }
                  >
                    {m.state === "active" ? <Pause size={14} /> : <Play size={14} />}
                    {m.state === "active" ? "Pausar plano" : "Retomar plano"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={sending}
                    onClick={() => setCancel(true)}
                  >
                    Cancelar plano
                  </Button>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setForm(cloneMission(m, Date.now()))}
              >
                Duplicar
              </Button>
            </div>
            {m.state === "cancelled" && (
              <button
                type="button"
                className="ops-text-button"
                onClick={() => {
                  if (save(items.filter((item) => item.id !== m.id))) selectPlan("");
                }}
              >
                Excluir plano cancelado
              </button>
            )}
            <p className="ops-note">Para interromper pedidos já enviados, use a área de Execuções.</p>
            {!privacy && <MissionReplay key={m.id} mission={m} data={data}/>}
            <MissionSteps
              m={m}
              data={data}
              sending={sending}
              privacy={privacy}
              replace={replace}
              setPending={setPending}
            />
            <details className="ops-divider">
              <summary>Histórico do plano</summary>
              {m.log.map((entry, i) => (
                <p key={i} className="ops-note">
                  {info(formatDate(entry.at))} · {entry.text}
                </p>
              ))}
            </details>
          </article>
        </div>
      ) : (
        <Empty title="Comece por um objetivo">
          Escolha um modelo, defina as entregas e distribua o trabalho entre você e os agentes.
        </Empty>
      )}
      {cancel && m && (
        <Modal title="Cancelar plano?" onClose={() => setCancel(false)}>
          <p>
            Isso interrompe a rotina e as próximas etapas. Pedidos já registrados continuam na fila de
            Execuções.
          </p>
          <Button
            type="button"
            onClick={() => {
              replace({ ...m, state: "cancelled" }, "Plano cancelado");
              setCancel(false);
            }}
          >
            Confirmar cancelamento
          </Button>
        </Modal>
      )}
      {pending && (
        <Modal title="Enviar etapa para a fila?" onClose={() => setPending(null)}>
          <p>
            {data.agents.find((agent) => agent.id === pending.step.agentId)?.name} · {pending.step.kind}
          </p>
          {!pending.step.submitted && (
            <Field
              label="Contexto adicional a compartilhar"
              hint="Confira as referências antes de enviar. Não inclua senhas ou tokens."
            >
              <textarea
                maxLength={8000}
                rows={3}
                value={pending.step.context ?? ""}
                onChange={(e) =>
                  setPending({ ...pending, step: { ...pending.step, context: e.target.value } })
                }
              />
            </Field>
          )}
          {!pending.step.submitted && pending.step.requires.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setPending({
                  ...pending,
                  step: {
                    ...pending.step,
                    context: [
                      pending.step.context,
                      ...pending.mission.steps
                        .filter((s) => pending.step.requires.includes(s.id))
                        .map((s) => s.title + " · " + s.evidence),
                    ]
                      .filter(Boolean)
                      .join("\n")
                      .slice(0, 8000),
                  },
                })
              }
            >
              Incluir resumos das etapas anteriores
            </Button>
          )}
          <p className="ops-prewrap">{requestFor(pending.mission, pending.step).instructions}</p>
          <p className="ops-note">
            O pedido poderá consumir créditos conforme a política do agente. O texto acima será enviado à fila
            de Execuções.
          </p>
          <Button
            className="gap-2"
            type="button"
            disabled={sending || data.policy.paused}
            onClick={() => void send()}
          >
            <Send size={14} /> Confirmar envio
          </Button>
        </Modal>
      )}
    </>
  );
}
