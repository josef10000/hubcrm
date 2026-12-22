import { useState } from 'react';
import { CircleArrowRight, Clock, GitBranch, ShieldCheck, Bot, AlertCircle } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { actions, triggers, selectPath, rehearse, flowSchema, isRequest, type Flow } from '@/shared/automation';

const input = 'block mt-1 w-full rounded-xl p-2 border border-current/15';
export function AutomationMap({
  flow,
  edit,
  move,
}: {
  flow: Flow;
  edit: (patch: Partial<Flow>) => void;
  move: (a: number, b: number) => void;
}) {
  const [amount, setAmount] = useState('100');
  const [approve, allow] = useState(true);
  const [failure, fail] = useState(-1);
  const [drag, pick] = useState(-1);
  const [show, toggle] = useState(false);
  const branched = flow.thresholdCents !== undefined;
  const cents = Math.round(Number(amount) * 100);
  const ok = flowSchema.safeParse({ ...flow, name: 'Ensaio' }).success;
  const choices = branched
    ? [
        { amount: flow.thresholdCents!, name: 'Sim' },
        { amount: 0, name: 'Não' },
      ]
    : [{ amount: 0, name: 'Sequência' }];
  const rows = ok ? rehearse(flow, cents, approve, failure) : [];
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="inline-flex items-center gap-2 font-semibold">
          <GitBranch size={17} className="text-primary-400" /> {triggers[flow.trigger]}
        </h3>
        {['orders', 'ecommerce_orders'].includes(flow.trigger) && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={branched}
              onChange={(e) =>
                edit({
                  thresholdCents: e.target.checked ? 10000 : undefined,
                  enabled: false,
                  steps: flow.steps.map((s, i) => ({
                    ...s,
                    branch: e.target.checked && i === 0 ? 'above' : undefined,
                  })),
                })
              }
            />{' '}
            Separar por valor do pedido
          </label>
        )}
      </div>
      {branched && (
        <div className="flex flex-wrap items-center gap-3">
          <label>
            Valor igual ou superior a (R$)
            <input
              className={input}
              type="number"
              min=".01"
              step=".01"
              value={flow.thresholdCents! / 100}
              onChange={(e) => edit({ thresholdCents: Math.round(+e.target.value * 100), enabled: false })}
            />
          </label>
          <small className="max-w-sm text-text-muted">
            Associe pelo menos uma etapa a um ramo e deixe uma ação em cada caminho. Alterar a condição pausa o
            fluxo ao salvar.
          </small>
        </div>
      )}
      {choices.map((choice) => (
        <div key={choice.name} className="flex items-center gap-3">
          <span className="text-xs font-semibold text-text-muted">{choice.name}</span>
          <div className="flex flex-1 gap-2 min-w-0 overflow-x-auto pb-2">
            {!selectPath(flow, choice.amount)?.steps.length && (
              <span className="text-amber-400">Sem etapas</span>
            )}
            {flow.steps.map((s, i) => {
              if (!selectPath(flow, choice.amount)?.steps.includes(s)) return null;
              const Icon =
                s.kind === 'wait'
                  ? Clock
                  : s.kind === 'agent'
                    ? Bot
                    : s.kind === 'approval' || isRequest(s.kind)
                      ? ShieldCheck
                      : CircleArrowRight;
              const hit =
                show &&
                rows.some((r) => r.index === i) &&
                (!branched || (choice.name === 'Sim') === cents >= flow.thresholdCents!);
              return (
                <div key={i} className="flex items-center gap-2">
                  <span aria-hidden>→</span>
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      pick(i);
                      e.dataTransfer.setData('text/plain', String(i));
                    }}
                    onDragEnd={() => pick(-1)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (drag >= 0 && drag < flow.steps.length && i !== drag) move(drag, i);
                      pick(-1);
                    }}
                    onClick={() => document.getElementById('automation-step-' + i)?.focus()}
                    className={
                      'flex items-center gap-2 text-left w-48 p-3 rounded-xl border ' +
                      (hit ? 'border-primary-400 bg-primary-500/10' : 'border-current/15')
                    }
                  >
                    <Icon className="shrink-0 text-primary-400" size={16} />
                    <span className="min-w-0 text-xs">
                      <strong>
                        {i + 1} · {actions[s.kind]}
                      </strong>
                      <span className="mt-1 block truncate text-text-muted">{s.text || 'Configurar'}</span>
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-text-muted">
        Clique em um bloco para editar ou arraste sobre outro para trocar posições. As etapas comuns são
        compartilhadas entre os ramos.
      </p>
      <button
        type="button"
        className="rounded-xl px-4 py-2 text-primary-400 bg-primary-500/10"
        aria-expanded={show}
        onClick={() => toggle(!show)}
      >
        {show ? 'Fechar ensaio' : 'Simular sem executar'}
      </button>
      {show && (
        <div className="space-y-3 border-y border-current/10 py-4">
          <p className="text-xs text-text-muted">
            Ensaio local · nenhum item é criado. Agentes e serviços externos são apenas previstos. O cronograma
            considera apenas os dias de espera.
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {branched && (
              <label>
                Pagamento de teste (R$)
                <input
                  className={input}
                  type="number"
                  min="0"
                  step=".01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
            )}
            <label>
              Falha simulada
              <HubSelect className={input} value={String(failure)} onChange={(e) => fail(+e.target.value)}>
                <option value="-1">Nenhuma</option>
                {flow.steps.map((s, i) => (
                  <option key={i} value={i}>
                    Etapa {i + 1} · {actions[s.kind]}
                  </option>
                ))}
              </HubSelect>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={approve} onChange={(e) => allow(e.target.checked)} /> Simular
              aprovações
            </label>
          </div>
          {!ok || (branched && (!amount || cents < 0 || !Number.isSafeInteger(cents))) ? (
            <p className="text-amber-400">
              <AlertCircle size={14} className="inline" /> Confira os ramos, valores e instruções de cada etapa.
            </p>
          ) : (
            rows.map((r) => (
              <div key={r.index} className="pl-4 border-l border-primary-400/40">
                <small>
                  Dia {r.days} · Etapa {r.index + 1}
                </small>
                <p className="break-words">
                  {r.state} · {r.text}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
