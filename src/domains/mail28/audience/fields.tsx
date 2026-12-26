import { useMemo, useState } from 'react';
import Heatmap from './Heatmap';
import { statesBR } from './region';
import type { Item } from '../contract';
import { HubSelect } from '@/shared/components/HubSelect';
import { states } from './model';
export function Choice({
  label,
  value,
  choices,
  onChange,
  empty = 'Todos',
}: {
  label: string;
  value: string;
  choices: Record<string, string>;
  onChange: (v: string) => void;
  empty?: string;
}) {
  const [term, find] = useState('');
  const [page, move] = useState(0);
  const entries = useMemo(() => Object.entries(choices), [choices]);
  const many = entries.length > 100;
  const results = useMemo(
    () =>
      many && term ? entries.filter(([, v]) => v.toLowerCase().includes(term.trim().toLowerCase())) : entries,
    [entries, term, many],
  );
  const last = Math.max(0, Math.ceil(results.length / 100) - 1);
  const current = Math.min(page, last);
  const visible = results.slice(current * 100, current * 100 + 100);
  if (value && !visible.some(([k]) => k === value))
    visible.unshift([value, Object.hasOwn(choices, value) ? choices[value] : value]);
  return (
    <div>
      {many && (
        <input
          type="search"
          value={term}
          aria-label={'Filtrar opções de ' + label}
          placeholder={'Filtrar opções de ' + label}
          onChange={(e) => {
            find(e.target.value);
            move(0);
          }}
        />
      )}
      <label>
        {label}
        <HubSelect aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{empty}</option>
          {visible.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </HubSelect>
      </label>
      {many && (
        <div className="flex gap-1 items-center flex-wrap">
          <button
            type="button"
            aria-label={'Opções anteriores de ' + label}
            disabled={!current}
            onClick={() => move(current - 1)}
          >
            ←
          </button>
          <small>{results.length ? current + 1 + ' / ' + (last + 1) : 'Nenhum resultado'}</small>
          <button
            type="button"
            aria-label={'Próximas opções de ' + label}
            disabled={current >= last}
            onClick={() => move(current + 1)}
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
export function Membership({ lists, selected = [] }: { lists: Item[]; selected?: string[] }) {
  return (
    <fieldset className="flex gap-3 flex-wrap">
      <legend>Listas</legend>
      {lists.map((l) => (
        <label key={l.id}>
          <input
            className="!w-auto"
            type="checkbox"
            name="list"
            value={l.id}
            defaultChecked={selected.includes(l.id)}
          />{' '}
          {l.name}
        </label>
      ))}
      {!lists.length && <small>Crie uma lista para organizar contatos.</small>}
    </fieldset>
  );
}
export function Rules({
  contacts,
  lists,
  rule,
  set,
}: {
  contacts: Item[];
  lists: Item[];
  rule: Record<string, string>;
  set: (r: Record<string, string>) => void;
}) {
  const fields = useMemo<Record<string, [string, Record<string, string>]>>(
    () => ({
      uf: [
        'Estado',
        Object.fromEntries(
          statesBR.map(([code, name]) => [code, name]).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')),
        ),
      ],
      source: [
        'Origem',
        Object.fromEntries(contacts.filter((c) => c.source).map((c) => [c.source, c.source])),
      ],
      tag: ['Tag', Object.fromEntries(contacts.flatMap((c) => (c.tags || []).map((t: string) => [t, t])))],
      listId: ['Lista', Object.fromEntries(lists.map((l) => [l.id, l.name]))],
      status: ['Situação', states],
    }),
    [contacts, lists],
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {Object.entries(fields).map(([k, [label, choices]]) => (
        <Choice
          key={k}
          label={label}
          value={rule[k] || ''}
          choices={choices}
          onChange={(v) => set({ ...rule, [k]: v })}
        />
      ))}
    </div>
  );
}
export function group(rows: Item[], key: string) {
  const m = new Map<string, Item[]>();
  for (const c of rows) {
    const name = String(
      (key === 'utm_campaign' ? c.utm_campaign || c.capture?.campaign : c[key]) || 'Não informado',
    );
    if (!m.has(name)) m.set(name, []);
    m.get(name)!.push(c);
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
}
export function Insights({ contacts }: { contacts: Item[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Heatmap contacts={contacts} />
      {[
        ['source', 'Aquisição por origem'],
        ['utm_campaign', 'Campanhas de origem'],
        ['region', 'Distribuição regional'],
        ['status', 'Qualidade da base'],
      ].map(([key, label]) => (
        <section key={key} className="hub-panel p-4 space-y-3">
          <h3>{label}</h3>
          {!contacts.length && <p>Cadastre contatos para iniciar a análise.</p>}
          {group(contacts, key)
            .slice(0, 15)
            .map(([name, rows]) => (
              <div key={name}>
                <div className="flex flex-wrap justify-between gap-2">
                  <span>{key === 'status' ? states[name] || name : name}</span>
                  <span>
                    {rows.length} · {rows.filter((c) => c.status === 'confirmed').length} confirmados
                  </span>
                </div>
                <div className="h-1 rounded bg-current/10 mt-2">
                  <div
                    className="h-full rounded bg-primary-400"
                    style={{ width: (100 * rows.length) / contacts.length + '%' }}
                  />
                </div>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}
