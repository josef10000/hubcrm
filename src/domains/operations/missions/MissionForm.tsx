import { useHubPrivacy } from "@/shared/hooks/useHubPrivacy";
import { useState, type FormEvent } from "react";
import { Button } from "@shared/design-system";
import { Plus, Trash2 } from "lucide-react";
import { HubSelect } from "@/shared/components/HubSelect";
import type { Overview } from "@/shared/operations/contracts";
import { Field, Modal } from "../components/OperationsElements";
import {
  draft,
  templates,
  newStep,
  updateStep,
  priorities,
  frequencies,
  records,
  type Template,
  type Mission,
  type Step,
} from "./model";

export function MissionForm({
  initial,
  agents,
  onSave,
  onClose,
}: {
  initial: Mission;
  agents: Overview["agents"];
  onSave: (m: Mission) => void;
  onClose: () => void;
}) {
  const privacy = useHubPrivacy();
  const [form, setForm] = useState(initial);
  const [template, setTemplate] = useState<Template>("blank");
  const [error, setError] = useState("");
  const [start, setStart] = useState("");
  const patch = (changes: Partial<Mission>) => setForm({ ...form, ...changes });
  const change = (step: Step, changes: Partial<Step>) => setForm(updateStep(form, { ...step, ...changes }));
  function submit(event: FormEvent) {
    event.preventDefault();
    const next = start ? new Date(start) : new Date();
    if (form.repeat !== "once" && start && next.getTime() <= Date.now())
      return setError("Escolha um início futuro para a rotina.");
    if (form.repeat !== "once" && Boolean(form.quietFrom) !== Boolean(form.quietTo))
      return setError("Preencha o início e o fim do silêncio.");
    const result = records.safeParse([{ ...form, next: next.getTime(), anchor: next.getDate() }]);
    if (!result.success) return setError("Confira os títulos, as dependências e os valores informados.");
    onSave(result.data[0]);
  }
  return (
    <Modal title="Nova missão" onClose={onClose}>
      <form className="ops-form" onSubmit={submit}>
        <Field label="Modelo" hint="Trocar o modelo substitui as etapas em edição.">
          <HubSelect
            value={template}
            onChange={(e) => {
              const key = e.target.value as Template;
              setTemplate(key);
              const next = draft(key);
              patch({
                steps: next.steps,
                title: !form.title || form.title === templates[template].title ? next.title : form.title,
              });
            }}
          >
            {Object.entries(templates).map(([key, val]) => (
              <option key={key} value={key}>
                {val.title}
              </option>
            ))}
          </HubSelect>
        </Field>
        <Field label="Objetivo">
          <input
            required
            maxLength={120}
            value={form.title}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder="Lançar um produto digital"
          />
        </Field>
        <div className="ops-form-columns">
          <Field label="Prioridade">
            <HubSelect
              value={form.priority}
              onChange={(e) => patch({ priority: e.target.value as Mission["priority"] })}
            >
              {Object.entries(priorities).map(([key, val]) => (
                <option key={key} value={key}>
                  {val}
                </option>
              ))}
            </HubSelect>
          </Field>
          <Field label="Prazo da primeira missão">
            <input type="date" value={form.due} onChange={(e) => patch({ due: e.target.value })} />
          </Field>
        </div>
        <Field
          label="Orçamento previsto em US$"
          hint="Estimativa por missão. Os bloqueios reais seguem as políticas de consumo."
        >
          <input
            type={privacy ? "password" : "text"}
            inputMode="decimal"
            placeholder="0,00"
            pattern="[0-9]{1,8}([.,][0-9]{1,2})?"
            defaultValue={form.budget ? String(form.budget / 100) : ""}
            onChange={(e) => patch({ budget: Math.round(Number(e.target.value.replace(",", ".")) * 100) })}
          />
        </Field>
        <h3>Etapas e entregas</h3>
        {form.steps.map((s, i) => (
          <section key={s.id} className="ops-form mission-stage">
            <div className="ops-actions">
              <strong>Etapa {i + 1}</strong>
              {form.steps.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={"Remover etapa " + (i + 1)}
                  onClick={() =>
                    patch({
                      steps: form.steps
                        .filter((item) => item.id !== s.id)
                        .map((item) => ({ ...item, requires: item.requires.filter((key) => key !== s.id) })),
                    })
                  }
                >
                  <Trash2 size={14} />
                </Button>
              )}
            </div>
            <Field label="Entrega">
              <input
                required
                maxLength={120}
                value={s.title}
                onChange={(e) => change(s, { title: e.target.value })}
              />
            </Field>
            <Field label="Instruções e critérios de aceite">
              <textarea
                rows={2}
                maxLength={4000}
                value={s.instructions}
                onChange={(e) => change(s, { instructions: e.target.value })}
              />
            </Field>
            <div className="ops-form-columns">
              <Field label="Responsável">
                <HubSelect
                  value={s.agentId}
                  onChange={(e) => {
                    const agent = agents.find((a) => a.id === e.target.value);
                    change(s, {
                      agentId: e.target.value,
                      kind: agent?.provider === "opencode-go" ? "coding" : s.kind,
                    });
                  }}
                >
                  <option value="">Eu mesmo</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id} disabled={!a.enabled}>
                      {a.name}
                      {a.enabled ? "" : " · inativo"}
                    </option>
                  ))}
                </HubSelect>
              </Field>
              {s.agentId && (
                <Field label="Tipo">
                  <HubSelect
                    disabled={agents.some((a) => a.id === s.agentId && a.provider === "opencode-go")}
                    value={s.kind}
                    onChange={(e) => change(s, { kind: e.target.value as Step["kind"] })}
                  >
                    <option value="coding">Programação</option>
                    <option value="content">Conteúdo</option>
                    <option value="general">Geral</option>
                  </HubSelect>
                </Field>
              )}
            </div>
            {i > 0 && (
              <fieldset>
                <legend className="ops-note">Depende de · desmarque tudo para executar em paralelo</legend>
                {form.steps.slice(0, i).map((prior, index) => (
                  <label key={prior.id} className="mission-check">
                    <input
                      type="checkbox"
                      checked={s.requires.includes(prior.id)}
                      onChange={(e) =>
                        change(s, {
                          requires: e.target.checked
                            ? [...s.requires, prior.id]
                            : s.requires.filter((id) => id !== prior.id),
                        })
                      }
                    />
                    {index + 1}. {prior.title}
                  </label>
                ))}
              </fieldset>
            )}
          </section>
        ))}
        <Button
          type="button"
          size="sm"
          disabled={form.steps.length >= 25}
          variant="secondary"
          onClick={() => patch({ steps: [...form.steps, newStep("", form.steps.at(-1)?.id)] })}
        >
          <Plus size={15} /> Adicionar etapa
        </Button>
        <Field label="Gerar próximas missões">
          <HubSelect
            value={form.repeat}
            onChange={(e) => {
              patch({ repeat: e.target.value as Mission["repeat"] });
              setStart("");
            }}
          >
            {Object.entries(frequencies).map(([key, val]) => (
              <option value={key} key={key}>
                {val}
              </option>
            ))}
          </HubSelect>
        </Field>
        {form.repeat !== "once" && (
          <>
            <p className="ops-note">
              A primeira missão fica disponível agora. Com a aba aberta, a rotina cria rascunhos no horário
              local ou por evento recente de outras execuções. Ocorrências acumuladas geram um único rascunho.
              Cada envio exige confirmação. Execução contínua depende da VPS.
            </p>
            {!["failed", "completed"].includes(form.repeat) && (
              <Field label="Primeira repetição">
                <input
                  type="datetime-local"
                  required
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </Field>
            )}
            <div className="ops-form-columns">
              <Field label="Silêncio a partir de">
                <input
                  type="time"
                  value={form.quietFrom}
                  onChange={(e) => patch({ quietFrom: e.target.value })}
                />
              </Field>
              <Field label="Até">
                <input
                  type="time"
                  value={form.quietTo}
                  onChange={(e) => patch({ quietTo: e.target.value })}
                />
              </Field>
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="ops-actions">
          <Button type="submit">Salvar missão local</Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
