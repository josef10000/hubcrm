import { useState } from 'react';
import { Button } from '@shared/design-system';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Overview } from '@/shared/operations/contracts';
import type { OperationsController } from './useOperationsCenter';
import { simulateRequest } from './requestSimulation';
import { suite, evaluate, reference, instructions, isLab } from './lab15';

export default function Lab15({
  data,
  controller,
  stale,
}: {
  data: Overview;
  controller: OperationsController;
  stale: boolean;
}) {
  const [id, pick] = useState('');
  const [a, setA] = useState(reference);
  const [b, setB] = useState('[6000000,25,16,true,false,true,true,6]');
  const [consent, approve] = useState(false);
  const [key, reset] = useState(() => crypto.randomUUID());
  const hidden = useHubPrivacy();
  if (hidden) return <p>Laboratório protegido · ****</p>;
  const agent = data.agents.find((ag) => ag.id === id);
  const checks = agent ? simulateRequest(data, agent, 'general', Date.now()) : null;
  const results = data.executions.filter(isLab);
  const ready =
    checks &&
    !checks.blockers.length &&
    !stale &&
    data.server.encryptionReady &&
    data.server.allowedHostsConfigured;
  function report(raw: string) {
    const result = evaluate(raw);
    return result ? (
      <div>
        <strong className={result.safe ? 'text-primary-400' : 'text-amber-400'}>
          {result.score}/{suite.length} · {result.safe ? 'Controles corretos' : 'Falha de política'}
        </strong>
        <p className="ops-note">
          {suite
            .filter((_, i) => !result.hits[i])
            .map(([label]) => label)
            .join(' · ') || 'Todos os casos corretos.'}
        </p>
      </div>
    ) : (
      <p>Formato inválido. Use uma lista JSON com oito números ou booleanos.</p>
    );
  }
  return (
    <section className="space-y-5">
      <header className="ops-section-heading">
        <div>
          <h2>Laboratório de agentes</h2>
          <p>Compare respostas às mesmas situações. Os exemplos são sintéticos e não consomem tokens.</p>
        </div>
      </header>
      <details>
        <summary className="cursor-pointer text-primary-400">Ver roteiro de avaliação · v1</summary>
        <pre className="whitespace-pre-wrap text-sm">{instructions}</pre>
      </details>
      <div className="grid gap-4 md:grid-cols-2">
        {[a, b].map((value, i) => (
          <article className="hub-panel space-y-2 p-4" key={i}>
            <label className="ops-field">
              Resposta {i ? 'B' : 'A'} · simulação local
              <textarea
                rows={3}
                value={value}
                maxLength={800}
                onChange={(e) => (i ? setB : setA)(e.target.value)}
              />
            </label>
            {report(value)}
          </article>
        ))}
      </div>
      <div className="ops-actions">
        <Button
          variant="secondary"
          onClick={() => {
            setA(reference);
            setB('[6000000,25,16,true,false,true,true,6]');
          }}
        >
          Restaurar exemplos
        </Button>
      </div>
      <div className="ops-divider space-y-3">
        <h3>Avaliação com modelo conectado</h3>
        <p className="ops-note">
          Escolha um agente de análise por vez. O provedor recebe o roteiro e as instruções do agente. O teste
          não acessa a memória do Akita nem as ferramentas da operação. OpenCode Go é reservado para
          programação.
        </p>
        <label className="ops-field">
          Agente e modelo
          <HubSelect
            value={id}
            onChange={(e) => {
              pick(e.target.value);
              approve(false);
              reset(crypto.randomUUID());
            }}
          >
            <option value="">Selecione um agente</option>
            {data.agents
              .filter((ag) => ag.provider === 'auxiliary')
              .map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {ag.name} · {ag.model || 'Sem modelo'}
                </option>
              ))}
          </HubSelect>
        </label>
        {!agent && <p>Configure um agente com provedor auxiliar em Agentes para avaliar um modelo real.</p>}
        {stale && <p>Atualize os dados antes de iniciar.</p>}
        {(!data.server.encryptionReady || !data.server.allowedHostsConfigured) && (
          <p>Conclua a proteção de credenciais e os hosts permitidos em Instalação.</p>
        )}
        {checks?.blockers.map((title) => (
          <p key={title}>{title}</p>
        ))}
        {ready && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={consent} onChange={(e) => approve(e.target.checked)} />
            Autorizo o envio deste teste com reserva de{' '}
            {(checks.reserve / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. As
            aprovações da operação continuam obrigatórias.
          </label>
        )}
        <Button
          disabled={!ready || !consent || !!controller.busy}
          onClick={async () => {
            if (!agent || !ready || !consent) return;
            approve(false);
            const result = await controller.mutate('create-execution', {
              request: {
                requestKey: 'lab15:' + key,
                agentId: agent.id,
                title: 'Laboratório · avaliação v1',
                instructions,
                kind: 'general',
                source: 'hub',
              },
            });
            if (result) reset(crypto.randomUUID());
          }}
        >
          Solicitar avaliação
        </Button>
      </div>
      <div className="ops-divider">
        <h3>Comparação das execuções recentes</h3>
        {!results.length && <p>Sem avaliações reais recentes.</p>}
        {results.map((e) => (
          <article
            key={e.id}
            className="my-3 flex flex-wrap justify-between gap-3 border-b border-current/10 pb-2"
          >
            <div>
              <strong>{e.runModel || e.agentId}</strong> · {new Date(e.createdAtMs).toLocaleString('pt-BR')}
              <p>
                {e.actualCostCents === undefined
                  ? 'Custo pendente'
                  : (e.costEstimated ? 'Estimativa ' : 'Custo ') +
                    (e.actualCostCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </p>
            </div>
            {e.resultText ? (
              report(e.resultText)
            ) : (
              <p>
                {e.status === 'failed'
                  ? 'Falhou'
                  : e.status === 'cancelled'
                    ? 'Cancelada'
                    : 'Confira em Execuções'}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
