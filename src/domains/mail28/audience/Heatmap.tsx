import { useMemo, useState } from 'react';
import { regionalStats, statesBR, opportunities } from './region';
import type { Item } from '../contract';

export default function Heatmap({ contacts }: { contacts: Item[] }) {
  const [selected, select] = useState('');
  const { groups, unknown } = useMemo(() => regionalStats(contacts), [contacts]);
  const peak = Math.max(1, ...statesBR.map(([code]) => groups.get(code)?.length || 0));
  const name = statesBR.find(([code]) => selected === code)?.[1];
  const rows = selected ? groups.get(selected) || [] : contacts;
  const stats = useMemo(() => opportunities(rows), [rows]);
  if (!contacts.length) return null;
  return (
    <section className="hub-panel p-4 md:p-6 lg:col-span-2 grid gap-6 md:grid-cols-2 items-center">
      <div className="space-y-3">
        <h3>Concentração por estado</h3>
        <p className="text-sm text-text-muted">
          Quanto mais intensa a cor, mais contatos. Selecione uma UF para explorar a região.
        </p>
        <div className="grid grid-cols-8 gap-1 max-w-[370px] mx-auto">
          {statesBR.map(([code, label, col, row]) => {
            const size = groups.get(code)?.length || 0;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={code === selected}
                aria-label={label + ' · ' + size + ' contatos'}
                title={label + ' · ' + size}
                disabled={!size}
                className="!p-0 !text-xs !font-semibold !rounded-lg aspect-square aria-pressed:ring-2 ring-current"
                style={{
                  gridColumn: col,
                  gridRow: row,
                  ...(size
                    ? {
                        backgroundColor:
                          'color-mix(in srgb, var(--color-primary-400,#45dfce) ' +
                          (10 + 42 * Math.sqrt(size / peak)) +
                          '%,transparent)',
                      }
                    : {}),
                }}
                onClick={() => select(selected === code ? '' : code)}
              >
                {code}
              </button>
            );
          })}
        </div>
        <small>
          {contacts.length - unknown} com UF identificada · {unknown} sem localização reconhecida
        </small>
      </div>
      <div className="space-y-4" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <h3>{name || 'Toda a marca'}</h3>
          {selected && <button onClick={() => select('')}>Todas as regiões</button>}
        </div>
        <strong className="text-3xl">{rows.length.toLocaleString('pt-BR')} contatos</strong>
        <p>
          {stats.confirmed} confirmados · {stats.pending} pendentes · {stats.blocked} suprimidos
        </p>
        <h3>Oportunidades de relacionamento</h3>
        {stats.leading && (
          <p>
            Explore a tag <strong>{stats.leading[0]}</strong> em Segmentos. Ela reúne {stats.leading[1]}{' '}
            contatos confirmados nesta seleção.
          </p>
        )}
        {!!stats.withoutList && (
          <p>
            Revise as preferências de {stats.withoutList} contatos confirmados sem lista antes de associá-los
            a uma campanha.
          </p>
        )}
        {!!stats.pending && (
          <p>
            {stats.pending} aguardam confirmação. Confira a origem desses cadastros e mantenha-os fora dos
            envios.
          </p>
        )}
        {!stats.pending && !stats.withoutList && !stats.leading && (
          <p>Sem ações sugeridas com os dados atuais.</p>
        )}
        <small>As regiões vêm do cadastro. A confirmação de endereço por si só não autoriza ofertas.</small>
      </div>
    </section>
  );
}
