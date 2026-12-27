import Tax148 from './Tax148';
import { version148 } from '@/shared/tax148';
import type { Book } from '@/shared/books58';
import { useState } from 'react';
import { HubSelect } from '@/shared/components/HubSelect';
import { irpf78, dividends78, simples78, mei78, corporate78, annexes, type Annex } from '@/shared/regimes78';
import { real } from '@/shared/fiscal78';
import sources from '@/shared/sources60';
const modes = [
  'Simples Nacional',
  'MEI geral',
  'Lucro Presumido',
  'Lucro Real',
  'Lucro Arbitrado',
  'IRPF mensal',
  'Dividendos · PF residente',
];
const css = 'w-full bg-transparent rounded-lg border border-current/20 p-2';
export function Regimes78({ month, book }: { month: string; book?: Book }) {
  const version = version148(month);
  if (!version)
    return (
      <section className="space-y-2">
        <strong>Simulação indisponível em {month}</strong>
        <p>
          Tabelas revisadas somente para 2026. Confira as fontes e as regras vigentes antes de calcular.
          Nenhuma alíquota foi aplicada a esta competência.
        </p>
      </section>
    );
  return <Simulator key={month + '-' + book?.regime} month={month} book={book} version={version.id} />;
}
function Simulator({ month, book, version }: { month: string; book?: Book; version: string }) {
  const initial = book?.regime === 'MEI' ? 'MEI geral' : modes.find((m) => m === book?.regime) || modes[0];
  const [mode, pick] = useState(initial),
    [annex, set] = useState<Annex>('I'),
    [values, update] = useState<string[]>([]);
  const simple = mode === modes[0],
    mei = mode === modes[1];
  const personal = mode === modes[5],
    dividend = mode === modes[6];
  const inputs = personal
    ? ['Rendimentos tributáveis do mês (R$)', 'Deduções legais permitidas (R$)']
    : dividend
      ? [
          'Total mensal sujeito à regra da mesma PJ para a mesma PF (R$)',
          'IR já retido nestes pagamentos (R$)',
        ]
      : simple
        ? ['RBT12 de meses anteriores (R$)', 'Receita mensal do anexo (R$)']
        : mei
          ? ['Mês inicial no ano · 1 a 12', 'Receita acumulada (R$)']
          : ['Meses do período · 1 a 12', 'Base tributável do IRPJ (R$)', 'Base tributável da CSLL (R$)'];
  const refs = personal
    ? ['Receita · IRPF 2026', 'Receita · exemplos IRPF']
    : dividend
      ? ['Lei 15.270/2025 · Câmara (original)']
      : simple
        ? ['LC 123/2006 · Câmara', 'Receita · Perguntas e respostas SN']
        : mei
          ? ['Receita · MEI e Simei']
          : ['Lei 9.249/1995 · Câmara', 'Receita · IRPJ', 'Receita · CSLL'];
  function result() {
    if (inputs.some((_, i) => !values[i])) return 'Preencha todas as bases para simular.';
    try {
      const numbers = values.map((v, i) => {
        if (!simple && !personal && !dividend && !i) return /^\d{1,2}$/.test(v) ? Number(v) : NaN;
        return /^\d{1,10}([,.]\d{1,2})?$/.test(v) ? Math.round(100 * Number(v.replace(',', '.'))) : NaN;
      });
      if (personal) {
        const x = irpf78(numbers[0], numbers[1]);
        return (
          'Base ' +
          real(x.base) +
          ' · imposto ' +
          real(x.tax) +
          ' · redução ' +
          real(x.reduction) +
          ' · após redução ' +
          real(x.net)
        );
      }
      if (dividend) {
        const x = dividends78(numbers[0], numbers[1]);
        return 'Retenção mensal estimada ' + real(x.total) + ' · restante ' + real(x.remaining);
      }
      if (simple) {
        const r = simples78(annex, numbers[0], numbers[1]);
        return (
          'Faixa ' +
          r.band +
          ' · nominal ' +
          r.rate +
          '% · dedução ' +
          real(r.discount) +
          ' · efetiva ' +
          r.effective.toFixed(5) +
          '% · estimativa bruta ' +
          real(r.amount) +
          ' · até o teto da faixa ' +
          real(r.room)
        );
      }
      if (mei) {
        const m = mei78(numbers[0], numbers[1]);
        return (
          'Limite proporcional ' +
          real(m.limit) +
          ' · ' +
          (m.room < 0 ? 'excesso ' : 'restante ') +
          real(Math.abs(m.room))
        );
      }
      const c = corporate78(numbers[1], numbers[2], numbers[0]);
      return (
        'IRPJ ' +
        real(c.irpj) +
        ' · adicional ' +
        real(c.additional) +
        ' · CSLL ' +
        real(c.csll) +
        ' · total parcial ' +
        real(c.total)
      );
    } catch {
      return 'Base inválida ou fora da faixa coberta.';
    }
  }
  return (
    <section className="space-y-3">
      <p>
        {version} · {month} · simulação sem homologação.{' '}
        {book?.regime && 'Regime registrado no Financeiro · ' + book.regime + '. '}Trocar de cenário mantém o
        cadastro.
      </p>
      <HubSelect
        className={css}
        aria-label="Simular regime"
        value={mode}
        onChange={(e) => {
          pick(e.target.value);
          update([]);
        }}
      >
        {modes.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </HubSelect>
      {simple && (
        <HubSelect
          className={css}
          aria-label="Anexo"
          value={annex}
          onChange={(e) => set(e.target.value as Annex)}
        >
          {annexes.map((a) => (
            <option key={a} value={a}>
              Anexo {a}
            </option>
          ))}
        </HubSelect>
      )}
      <div className="grid sm:grid-cols-2 gap-3">
        {inputs.map((l, i) => (
          <label key={l}>
            {l}
            <input
              className={css}
              inputMode="decimal"
              value={values[i] || ''}
              onChange={(e) => {
                const next = [...values];
                next[i] = e.target.value;
                update(next);
              }}
            />
          </label>
        ))}
      </div>
      <p role="status" className="font-semibold">
        {result()}
      </p>
      <p>
        {personal
          ? 'Maior entre as deduções informadas e o desconto simplificado mensal. Não substitui ajuste anual e não inclui rendimentos de tributação exclusiva.'
          : dividend
            ? 'Art. 6º-A da Lei 9.250. Acima de R$ 50 mil no mês, 10% sobre o total elegível. Exclua lucros abrangidos pelas condições transitórias do §3º. Não determina o imposto mínimo anual.'
            : simple
              ? 'Receita × (RBT12 × nominal − dedução) ÷ RBT12. Sem segregações, início de atividade, exportações, sublimites ou CPP externa. Não é o DAS.'
              : mei
                ? 'R$ 6.750 por mês, incluindo o mês de início. Use janeiro para empresa aberta em anos anteriores. Não cobre MEI caminhoneiro.'
                : 'Informe bases já ajustadas para o regime, sem usar faturamento bruto. IRPJ de 15% e adicional de 10% sobre o excedente de R$ 20 mil por mês do período. CSLL geral de 9%. Não cobre regimes especiais, compensações ou demais tributos.'}
      </p>
      <Tax148 key={mode} month={month} mode={mode} book={book} />
      {refs.map((n) => (
        <a
          className="block text-primary-400"
          key={n}
          target="_blank"
          rel="noreferrer"
          href={sources[n as keyof typeof sources]}
        >
          {n} ↗
        </a>
      ))}
    </section>
  );
}
