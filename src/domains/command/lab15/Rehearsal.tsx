import { useState } from 'react';
import { brl } from '../laboratory';
import type { sampleShop } from './model';
import { incidentTimeline } from './rehearsal';

export function Rehearsal({ shop }: { shop: typeof sampleShop }) {
  const [position, jump] = useState(0);
  const steps = incidentTimeline(shop);
  const current = steps[position];
  const next = steps[position + 1];
  const actions = [
    'Confirmar pedido A',
    'Repetir pedido A',
    'Simular queda dos avisos',
    'Confirmar pedido B',
    'Restabelecer canal',
    'Autorizar reenvio',
  ];
  return (
    <details className="border-t border-current/10 pt-4">
      <summary className="cursor-pointer font-semibold">Testar venda, falha de automação e recuperação</summary>
      <p className="my-3 text-text-muted">
        Ensaio independente com dois pedidos fictícios, o preço e o estoque inicial acima. Você pode voltar uma
        etapa ou restaurar o início. Alterar o cenário reinicia o teste.
      </p>
      <div aria-live="polite" className="space-y-3">
        <p>
          {position} de {steps.length - 1} · {current.action}
        </p>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {Object.entries({
            Vendas: current.sales,
            Recebido: brl(current.revenueCents / 100),
            Estoque: current.stock,
            Avisos: current.paused ? 'Suspensos' : current.offline ? 'Sem conexão' : 'Disponíveis',
            Pendentes: current.pending,
            Entregues: current.delivered,
          }).map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-text-muted">{label}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-primary-400">
        {next && (
          <button className="rounded-xl bg-primary-500/10 px-3 py-2" onClick={() => jump(position + 1)}>
            {actions[position]}
          </button>
        )}
        <button disabled={!position} className="disabled:opacity-50" onClick={() => jump(position - 1)}>
          Desfazer etapa
        </button>
        <button disabled={!position} className="disabled:opacity-50" onClick={() => jump(0)}>
          Reiniciar ensaio
        </button>
      </div>
    </details>
  );
}
