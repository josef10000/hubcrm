import { useState } from 'react';
import { money, parseMoney } from '../personal/ledger';
import { reportControl } from '../personal/analysis/analysisUtils';
import { ownerBridge } from './businessModel';

const fields = {
  personal: 'Patrimônio pessoal sem a empresa (R$)',
  liquid: 'Reserva pessoal já incluída (R$)',
  share: 'Participação no grupo (%)',
  draw: 'Pró-labore mensal adicional (R$)',
  living: 'Gasto pessoal por mês (R$)',
  months: 'Meses de reserva pessoal',
  multiple: 'Múltiplo do resultado anual',
};
export default function OwnerBridge({
  worth,
  plan,
}: {
  worth: number;
  plan: Parameters<typeof ownerBridge>[1];
}) {
  const [v, set] = useState({
    personal: '',
    liquid: '',
    share: '100',
    draw: '0',
    living: '',
    months: '6',
    multiple: '',
  });
  const amount = (s: string) => parseMoney(s) ?? NaN;
  const out = ownerBridge(worth, plan, {
    personal: amount(v.personal),
    liquid: amount(v.liquid),
    share: amount(v.share) / 10000,
    draw: amount(v.draw),
    living: amount(v.living),
    months: amount(v.months) / 100,
    multiple: v.multiple ? amount(v.multiple) / 100 : 0,
  });
  return (
    <details className="border-t border-current/10 pt-4">
      <summary className="cursor-pointer text-primary-400">
        Quanto a empresa sustenta da minha vida pessoal?
      </summary>
      <p className="my-3 text-text-muted">
        Grupo inteiro · simulação privada nesta tela. Use dados do Patrimônio sem repetir sua participação
        societária. Informe apenas o pró-labore ainda não previsto nas despesas. Os valores não são salvos.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
          <label key={k}>
            {fields[k]}
            <input
              className={reportControl}
              inputMode="decimal"
              placeholder={k === 'multiple' ? 'Opcional' : 'Informar'}
              value={v[k]}
              onChange={(e) => set({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {out ? (
        <div className="mt-4 space-y-3">
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries({
              'Patrimônio consolidado hoje': money(out.consolidated),
              'Falta para a reserva pessoal': money(out.reserveGap),
              'Reserva empresarial ajustada': money(out.reserve),
              'Sua distribuição projetada': money(out.dividend),
              'Média mensal antes de retenções': money(out.average),
              'Cobertura dos gastos': out.coverage.toLocaleString('pt-BR', {
                style: 'percent',
                maximumFractionDigits: 1,
              }),
            }).map(([k, value]) => (
              <div key={k}>
                <dt className="text-text-muted">{k}</dt>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {out.risk && (
            <p role="alert" className="text-amber-400">
              Caixa projetado negativo em {out.risk}. Revise a retirada antes de contar com esse rendimento.
            </p>
          )}
          {v.multiple && (
            <p>
              Valor indicativo por múltiplo do resultado após pró-labore ·{' '}
              {out.valuation === null ? 'Sem resultado positivo para estimar' : money(out.valuation)}. A
              estimativa não entra no patrimônio consolidado.
            </p>
          )}
          <p className="text-xs text-text-muted">
            A distribuição ocorre ao final do ano. A média inclui pró-labore e sua parcela do lucro
            distribuído, sem tributos pessoais. A cobertura mede dependência da empresa, não renda passiva.
          </p>
        </div>
      ) : (
        <p className="mt-3 text-text-muted">
          Preencha os campos com gastos positivos, participação até 100% e reserva de até 120 meses. Apenas o
          patrimônio pode ser negativo.
        </p>
      )}
    </details>
  );
}
