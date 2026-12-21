import { useState } from 'react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { currency } from '@/shared/intelligence';
import { quadrant, forecast } from '../portfolio';
import type { IdeaRecord } from '../ideasService';
export function IdeaPortfolio({ ideas, select }: { ideas: IdeaRecord[]; select: (id: string) => void }) {
  const [values, setValues] = useState(['', '', '']);
  const [expanded, setExpanded] = useState(false);
  const masked = useHubPrivacy();
  if (masked) return null;
  const result = forecast(values);
  const active = expanded ? ideas.filter((i) => i.rating && i.status !== 'archived' && !i.trashedAt) : [];
  return (
    <details
      open={expanded}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
      className="my-3 space-y-3 text-xs"
    >
      <summary className="cursor-pointer font-semibold text-primary-400">
        Matriz de retorno e investimento
      </summary>
      {expanded && (
        <>
          <p>
            Retorno potencial alto com demanda e margem somando 8 ou mais. Esforço alto a partir de 4 em
            dificuldade. Apenas ideias avaliadas.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {['Alto · fácil', 'Alto · difícil', 'Menor · fácil', 'Menor · difícil'].map((name, k) => {
              const group = active.filter((i) => i.rating && quadrant(i.rating) === k);
              return (
                <section key={name} className="max-h-32 overflow-auto rounded-xl border border-current/10 p-2">
                  <b className={k === 0 ? 'text-emerald-300' : ''}>
                    {name} · {group.length}
                  </b>
                  {group.map((i) => (
                    <button
                      type="button"
                      key={i.id}
                      className="mt-2 block text-left break-words hover:underline"
                      onClick={() => select(i.id)}
                    >
                      {i.title}
                    </button>
                  ))}
                </section>
              );
            })}
          </div>
          <fieldset className="space-y-2">
            <legend className="font-bold">Simular investimento · valores constantes</legend>
            {['Investimento inicial (R$)', 'Ganho líquido por venda (R$)', 'Vendas por mês'].map((name, k) => (
              <label key={name} className="flex items-center justify-between gap-2">
                {name}
                <input
                  className="w-24 rounded-lg border border-current/15 bg-transparent p-2"
                  inputMode="decimal"
                  value={values[k]}
                  onChange={(e) => setValues(values.map((v, j) => (j === k ? e.target.value : v)))}
                />
              </label>
            ))}
          </fieldset>
          <output className="block text-teal-200">
            {result
              ? 'Retorno em ' +
                result.units +
                ' vendas · ' +
                result.months +
                ' mês(es). Saldo em um ano ' +
                currency(result.year)
              : 'Informe o aporte, o ganho positivo e vendas inteiras acima de zero.'}
          </output>
          <details>
            <summary className="cursor-pointer">Histórico de arquivamentos</summary>
            {ideas
              .filter((i) => !i.trashedAt)
              .map((i) => {
                const history = i.research?.filter(
                  (e) => e.source === 'Decisão' && e.note.startsWith('Arquivamento · '),
                );
                if (!history?.length && i.status !== 'archived') return null;
                return (
                  <article key={i.id} className="mt-2">
                    <button type="button" onClick={() => select(i.id)} className="font-bold">
                      {i.title}
                    </button>
                    {history?.length ? (
                      history.map((e) => (
                        <p key={e.at}>
                          {new Date(e.at).toLocaleDateString('pt-BR')} ·{' '}
                          {e.note.slice('Arquivamento · '.length)}
                        </p>
                      ))
                    ) : (
                      <p>Sem motivo registrado.</p>
                    )}
                  </article>
                );
              })}
          </details>
        </>
      )}
    </details>
  );
}
