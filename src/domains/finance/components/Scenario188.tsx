import { useState, type ReactNode } from 'react';
import { useCRM } from '@crm';
import type { Book } from '@/shared/books58';
import type { Transaction } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';
import { real } from '@/shared/fiscal78';
import { annexes, type Annex } from '@/shared/regimes78';
import { version148 } from '@/shared/tax148';
import { launch188, parse188, factorScenario188, thresholds188 } from '@/shared/scenario188';
import sources from '@/shared/sources60';
const field = 'mt-1 block w-full min-w-0 rounded-xl border border-current/20 bg-transparent p-2';
const grid = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3';
const button = 'rounded-xl px-3 py-2 text-primary-400 bg-primary-500/10 disabled:opacity-40';
const labels = {
  price: 'Preço unitário',
  units: 'Vendas no mês',
  fx: 'Câmbio em R$ por unidade',
  fee: 'Checkout (%)',
  fixed: 'Custos fixos e tributos fixos (R$)',
  variable: 'Custos por unidade (R$)',
  ads: 'Publicidade por venda (R$)',
  rate: 'Carga variável estimada (%)',
  annual: 'RBT12 (R$)',
  credit: 'Crédito já validado para cenário (R$)',
  employees: 'Nº de contratações',
  salary: 'Salário por pessoa (R$)',
  payrollRate: 'Encargos estimados (%)',
  proLabore: 'Pró-labore mensal (R$)',
  ISS: 'ISS (%)',
  INSS: 'INSS (%)',
  IRRF: 'IRRF (%)',
  other: 'Outras retenções (%)',
  domestic: 'Receita interna no ano (R$)',
  exports: 'Exportação no ano (R$)',
  fs: 'Folha elegível de 12 meses (R$)',
  extra: 'Folha elegível adicional em 12 meses (R$)',
  subject: 'Serviços sujeitos ao Fator R no mês (R$)',
};
type Key = keyof typeof labels;
const held: Key[] = ['ISS', 'INSS', 'IRRF', 'other'];
type Props = { book: Book; month: string; paid: Transaction[]; product?: string };
function render(fn: () => ReactNode) {
  try {
    return fn();
  } catch (e) {
    return <p role="status">{e instanceof Error ? e.message : 'Revise os valores.'}</p>;
  }
}
export default function Scenario188(props: Props) {
  return <Launch key={JSON.stringify([props.month, props.product])} {...props} />;
}
function Launch({ book, month, paid, product }: Props) {
  const { offers = [] } = useCRM();
  const [id, select] = useState(product || '');
  const offer = offers.find((o) => o.id === id);
  const [mode, choose] = useState<'manual' | Annex>('manual');
  const [ceiling, limit] = useState('');
  const [baseline, save] = useState<{ name: string; profit: number }>();
  const [fields, set] = useState<Partial<Record<Key, string>>>({
    units: '1',
    fx: '1',
    rate: '',
    annual: '',
    domestic: '',
    exports: '',
    fs: '',
    subject: '',
    extra: '',
  });
  const get = (k: Key) => fields[k] ?? (k === 'price' ? (offer ? String(offer.price) : '') : '0');
  const n = (k: Key) => parse188(get(k), k === 'units' || k === 'employees' ? 0 : k === 'fx' ? 6 : 2);
  const inputs = (...keys: Key[]) => (
    <div className={grid}>
      {keys.map((k) => (
        <label key={k} className="min-w-0">
          {labels[k]}
          <input
            className={field}
            value={get(k)}
            inputMode="decimal"
            onChange={(e) => set({ ...fields, [k]: e.target.value })}
          />
        </label>
      ))}
    </div>
  );
  const paidOffer = paid.filter((t) => id && t.offerId === id && t.type === 'INCOME' && t.status === 'PAID');
  const revenue = paidOffer.reduce((s, t) => s + Math.round(t.amount * 100), 0);
  const fees = paidOffer.reduce((s, t) => s + Math.round((t.gatewayFee || 0) * 100), 0);
  const profile = book.fiscal?.find((i) => i.area === 'profile')?.values;
  const items = (book.fiscal || []).filter((i) => i.area === 'product' && i.values[0] === id);
  const credits = (book.fiscal || []).filter((i) => i.area === 'credit' && i.values[4] !== 'Descartado');
  const version = version148(month);
  return (
    <section className="space-y-4 break-words">
      <header>
        <h3 className="text-lg font-semibold">Antes de lançar</h3>
        <p>
          {month} · {book.regime} · {version?.id || 'Sem tabela revisada. Apenas hipóteses manuais.'}
        </p>
        <p>
          Compare cenários sem alterar as vendas. Informe valores em reais, exceto o preço quando convertido.
          Para câmbio use a cotação aplicável à data da operação.
        </p>
      </header>
      <div className={grid}>
        <label>
          Oferta
          <HubSelect
            aria-label="Oferta do cenário"
            className={field}
            value={id}
            onChange={(e) => {
              select(e.target.value);
              set({ ...fields, price: undefined, fx: '1', fee: '0', rate: '' });
              choose('manual');
            }}
          >
            <option value="">Produto em planejamento</option>
            {offers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </HubSelect>
        </label>
        <label>
          Hipótese tributária
          <HubSelect
            aria-label="Hipótese tributária"
            className={field}
            value={mode}
            onChange={(e) => choose(e.target.value as typeof mode)}
          >
            <option value="manual">Carga informada</option>
            {version &&
              annexes.map((a) => (
                <option key={a} value={a}>
                  Simples · Anexo {a}
                </option>
              ))}
          </HubSelect>
        </label>
      </div>
      {offer && (
        <p>
          {offer.productConfig?.businessNiche} ·{' '}
          {offer.type === 'SUBSCRIPTION' ? 'Por cobrança recorrente' : 'Por venda'} · {paidOffer.length}{' '}
          pagamentos · {real(revenue)}
        </p>
      )}
      {id && !offer && <p>Oferta indisponível. Selecione um produto autorizado.</p>}
      {revenue > 0 && paidOffer.every((t) => t.gatewayFee != null) && (
        <button
          type="button"
          className={button}
          onClick={() => set({ ...fields, fee: ((fees * 100) / revenue).toFixed(2) })}
        >
          Usar taxa média do checkout · {((fees * 100) / revenue).toFixed(2)}%
        </button>
      )}
      {items.map((i) => (
        <p key={i.version}>
          {i.values[1]} · CNAE {i.values[2]} · destino {i.values[5]} · {i.values[6]}
        </p>
      ))}
      <p>
        {offer?.productConfig?.kind === 'software' || offer?.productConfig?.kind === 'micro_saas'
          ? 'Confira licenciamento, desenvolvimento e hospedagem separadamente.'
          : 'Para infoprodutos confira autoria e licença. Para afiliado use a comissão como preço quando ela for a sua única receita.'}{' '}
        Confira o enquadramento e a permissão da atividade no MEI.
      </p>
      {inputs(
        'price',
        'units',
        'fx',
        'fee',
        'variable',
        'ads',
        'fixed',
        mode === 'manual' ? 'rate' : 'annual',
      )}
      <p>
        {mode === 'manual'
          ? 'No MEI inclua o DAS em custos fixos. Preencha a carga variável ou confirme zero.'
          : 'Estimativa bruta de um anexo. Não segrega exportação, substituição tributária, CPP ou benefícios.'}
      </p>
      <details className="space-y-2">
        <summary>Folha e pró-labore</summary>
        {inputs('employees', 'salary', 'payrollRate', 'proLabore')}
        <p>Encargos aplicados apenas aos salários. Inclua demais custos nos fixos.</p>
      </details>
      <details className="space-y-2">
        <summary>Retenções e créditos em análise</summary>
        {inputs(...held, 'credit')}
        <p>
          Retenções simuladas sobre o bruto do mês. Use somente percentuais efetivos para essa base. Não são
          deduzidas outra vez do lucro. Créditos não são aplicados ao livro.
        </p>
        {credits.map((i) => (
          <p key={i.version}>
            {i.values[1]} · {real(Math.round(Number(i.values[2]) * 100))} · {i.values[4]} · revisar até{' '}
            {i.values[3]}
          </p>
        ))}
      </details>
      {render(() => {
        const x = launch188({
          month,
          mode,
          price: n('price'),
          units: n('units'),
          fx: n('fx'),
          fee: n('fee'),
          ads: n('ads'),
          variable: n('variable'),
          fixed: n('fixed'),
          employees: n('employees'),
          salary: n('salary'),
          payrollRate: n('payrollRate'),
          proLabore: n('proLabore'),
          withholdings: held.map((k) => n(k)),
          credit: n('credit'),
          annual: mode === 'manual' ? 0 : n('annual'),
          rate: mode === 'manual' ? n('rate') : 0,
        });
        return (
          <article className="space-y-3 border-y border-current/15 py-4">
            <div className={grid}>
              {Object.entries({
                Faturamento: x.revenue,
                Checkout: x.fees,
                'Custos variáveis e anúncios': x.operating,
                'Folha e retirada': x.personnel,
                'Tributos variáveis': x.tax,
                Retenções: x.totalHeld,
                'Recebimento após taxa e retenções': x.grossCash,
                'Resultado por unidade': x.unitProfit,
                'Resultado mensal': x.profit,
              }).map(([label, v]) => (
                <div key={label}>
                  <p>{label}</p>
                  <strong className="text-lg">{real(v)}</strong>
                </div>
              ))}
            </div>
            <p>Margem estimada · {x.margin.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%</p>
            {x.totalHeld > 0 && (
              <p>
                {held.map((k, i) => labels[k].replace(' (%)', '') + ' ' + real(x.withheld[i])).join(' · ')}
              </p>
            )}
            {n('credit') > 0 && (
              <p>
                Imposto variável após crédito hipotético, antes de retenções · {real(x.netTaxAfterCredit)} ·
                saldo sem uso {real(x.unusedCredit)}
              </p>
            )}
            <button
              type="button"
              className={button}
              onClick={() => save({ name: offer?.name || 'Produto em planejamento', profit: x.profit })}
            >
              Fixar resultado para comparar
            </button>
            {baseline && (
              <p>
                Diferença mensal frente a {baseline.name} ({real(baseline.profit)}) ·{' '}
                {real(x.profit - baseline.profit)}
              </p>
            )}
          </article>
        );
      })}
      {version && (
        <>
          <details className="space-y-2">
            <summary>Fator R · impacto de alterar a folha</summary>
            {inputs('annual', 'fs', 'extra', 'subject')}
            {render(() => {
              const r = factorScenario188(month, n('annual'), n('fs'), n('extra'), n('subject'));
              return (
                <p>
                  Atual {r.current.factor}% · Anexo {r.current.annex} · {real(r.current.tax)}. Projetado{' '}
                  {r.proposed.factor}% · Anexo {r.proposed.annex} · {real(r.proposed.tax)}. Diferença mensal
                  de imposto {real(r.saving)}. Folha adicional para o limiar de 28% em 12 meses ·{' '}
                  {real(r.gap)}. Compare o custo real antes de decidir.
                </p>
              );
            })}
          </details>
          <details className="space-y-2">
            <summary>Sublimites de ICMS e ISS · {profile?.[1]}</summary>
            <label>
              Sublimite anual confirmado para a UF
              <HubSelect
                className={field}
                aria-label="Sublimite anual confirmado para a UF"
                value={ceiling}
                onChange={(e) => limit(e.target.value)}
              >
                <option value="">Selecione após conferir a portaria anual</option>
                <option value="360000000">R$ 3.600.000</option>
                <option value="180000000">R$ 1.800.000</option>
              </HubSelect>
            </label>
            {inputs('domestic', 'exports')}
            {render(() => {
              const t = thresholds188(
                month,
                profile?.[6]?.slice(0, 7) || '',
                Number(ceiling),
                n('domestic'),
                n('exports'),
              );
              return (
                <>
                  <p>Sublimite do exercício por mercado · {real(t.ceiling)}</p>
                  {[t.domestic, t.exported].map((s, i) => (
                    <p key={i}>
                      {i ? 'Exportação' : 'Interno'} · saldo do sublimite {real(s.room)} · saldo do limite
                      federal {real(s.federal)}{' '}
                      {s.over20
                        ? '· Excesso do sublimite superior a 20%'
                        : s.room < 0
                          ? '· Revise os efeitos do excesso'
                          : ''}
                    </p>
                  ))}
                </>
              );
            })}
            <a
              className="underline"
              href={sources['Receita · Perguntas e respostas SN']}
              target="_blank"
              rel="noreferrer"
            >
              Conferir critérios e início de atividade · Receita, seção 4
            </a>
          </details>
        </>
      )}
      <p className="text-xs">
        Hipóteses temporárias. Sem lançamento contábil, compensação, alteração de regime ou transmissão.
      </p>
    </section>
  );
}
