import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, ChevronRight, Lock } from "lucide-react";
import { Button } from "@shared/design-system";
import type { Overview } from "@/shared/operations/contracts";
import { Status, Field } from "../components/OperationsElements";
import { blocked, executionFor, updateStep, type Mission, type Step } from "./model";

type Props = {
  m: Mission;
  data: Overview;
  sending: boolean;
  privacy: boolean;
  replace: (mission: Mission, text: string) => boolean;
  setPending: (input: { mission: Mission; step: Step }) => void;
};
export function MissionSteps({ m, data, sending, privacy, replace, setPending }: Props) {
  const [params, setParams] = useSearchParams();
  const stepId = params.get("stepId");
  const target = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!stepId) return;
    target.current?.focus({ preventScroll: true });
    target.current?.scrollIntoView({ block: "center" });
  }, [stepId, m.id]);
  const info = (value: number) => (privacy ? "****" : value);
  return (
    <>
      {m.steps.map((s, i) => {
        const execution = executionFor(s, data.executions);
        const agent = data.agents.find((a) => a.id === s.agentId);
        const locked = blocked(m, s);
        const executable =
          agent?.enabled && !data.policy.paused && (agent.provider !== "opencode-go" || s.kind === "coding");
        const targetId = execution?.id ?? s.executionId;
        const canAccept =
          m.state === "active" && !s.acceptedAt && (s.agentId ? execution?.status === "completed" : !locked);
        return (
          <section
            className="mission-stage"
            key={s.id}
            ref={s.id === stepId ? target : undefined}
            tabIndex={-1}
            aria-current={s.id === stepId ? "step" : undefined}
          >
            <div className="ops-actions">
              <h4>
                {info(i + 1)}. {s.title}
              </h4>
              {s.acceptedAt ? (
                <CheckCircle2 size={17} aria-label="Aprovada" />
              ) : execution ? (
                <Status value={execution.status} />
              ) : (
                locked && <Lock size={14} aria-label="Bloqueada" />
              )}
            </div>
            <p className="ops-note">
              {s.agentId ? (agent?.name ?? "Agente indisponível") : "Eu mesmo"}
              {s.requires.length
                ? " · Requer " + s.requires.map((id) => m.steps.find((x) => x.id === id)?.title).join(", ")
                : ""}
            </p>
            {s.instructions && <p className="ops-note">{s.instructions}</p>}
            {targetId && (
              <button
                type="button"
                className="ops-text-button"
                onClick={() => setParams({ tab: "executions", executionId: targetId })}
              >
                Ver pedido e entregas <ChevronRight size={14} />
              </button>
            )}
            {s.agentId &&
              !s.acceptedAt &&
              !targetId &&
              (!locked || (s.submitted && m.state === "active")) && (
                <>
                  <Button
                    variant="secondary"
                    type="button"
                    size="sm"
                    disabled={!executable || sending}
                    onClick={() => setPending({ mission: m, step: s })}
                  >
                    {s.submitted ? "Reconferir envio" : "Revisar envio"}
                  </Button>
                  {!executable && (
                    <p className="ops-note">Confira a pausa global, o provedor e a ativação do agente.</p>
                  )}
                </>
              )}
            {s.acceptedAt ? (
              <p className="ops-note">Aceite registrado · {s.evidence}</p>
            ) : (
              canAccept && (
                <form
                  className="ops-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const evidence = String(new FormData(event.currentTarget).get("evidence") ?? "").trim();
                    if (evidence)
                      replace(
                        updateStep(m, {
                          ...s,
                          evidence,
                          acceptedAt: Date.now(),
                          executionId: targetId,
                          cost: execution?.actualCostCents,
                          estimated: execution?.costEstimated,
                        }),
                        "Etapa aprovada · " + s.title,
                      );
                  }}
                >
                  <Field label="Evidência ou resumo da entrega">
                    <input name="evidence" maxLength={1000} required pattern=".*\S.*" />
                  </Field>
                  <Button type="submit" size="sm" disabled={sending}>
                    Aprovar etapa
                  </Button>
                </form>
              )
            )}
          </section>
        );
      })}
    </>
  );
}
