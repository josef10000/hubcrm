import { useState, useMemo } from 'react';
import { Pencil, Trash2, ChevronDown } from 'lucide-react';
import type { Lead } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';
import './leadDirectory19.css';

const fields = { name: 'Nome', estimatedValue: 'Valor', leadSource: 'Origem', status: 'Etapa' };
type Field = keyof typeof fields;
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
function compare(a: Lead, b: Lead, field: Field) {
  return field === 'estimatedValue'
    ? Number(a.estimatedValue ?? 0) - Number(b.estimatedValue ?? 0)
    : collator.compare(a[field] ?? '', b[field] ?? '');
}
type Props = {
  leads: Lead[];
  onEdit: (lead: Lead) => void;
  onDelete: (id: string) => void;
  owner: (lead: Lead) => string;
  color: (lead: Lead) => string | undefined;
  masked: boolean;
};
export function LeadDirectory19({ leads, onEdit, onDelete, owner, color, masked }: Props) {
  const [selection, setSelection] = useState(new Set<string>());
  const [order, setOrder] = useState<Field>('name');
  const [reverse, setReverse] = useState(false);
  const [expanded, setExpanded] = useState(new Set<string>());
  const [selectedOnly, setSelectedOnly] = useState(false);
  const ordered = useMemo(
    () => [...leads].sort((a, b) => (reverse ? -1 : 1) * compare(a, b, order) || compare(a, b, 'name')),
    [leads, order, reverse],
  );
  const selected = ordered.filter((l) => selection.has(l.id));
  const rows = selectedOnly && selected.length ? selected : ordered;
  const summary = selected.reduce((total, l) => total + Number(l.estimatedValue ?? 0), 0);
  const toggle = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (set.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };
  function clear() {
    setSelection(new Set());
    setSelectedOnly(false);
  }
  return (
    <div className="ld19">
      <div className="ld19-tools">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={selected.length === ordered.length && !!selected.length}
            onChange={(e) => (e.target.checked ? setSelection(new Set(ordered.map((l) => l.id))) : clear())}
          />
          Selecionar {ordered.length}
        </label>
        <HubSelect aria-label="Ordenar leads" value={order} onChange={(e) => setOrder(e.target.value as Field)}>
          {(Object.keys(fields) as Field[]).map((k) => (
            <option key={k} value={k}>
              {fields[k]}
            </option>
          ))}
        </HubSelect>
        <button onClick={() => setReverse(!reverse)}>{reverse ? 'Decrescente ↓' : 'Crescente ↑'}</button>
        <button onClick={() => setExpanded(expanded.size ? new Set() : new Set(rows.map((l) => l.id)))}>
          {expanded.size ? 'Recolher' : 'Ver detalhes'}
        </button>
      </div>
      {!!selected.length && (
        <div className="ld19-tools" role="group" aria-label="Resumo da seleção">
          <strong>
            {selected.length} na seleção · {masked ? '••••' : currency.format(summary)}
          </strong>
          <button aria-pressed={selectedOnly} onClick={() => setSelectedOnly(!selectedOnly)}>
            {selectedOnly ? 'Ver todos' : 'Isolar seleção'}
          </button>
          <button onClick={clear}>Limpar seleção</button>
        </div>
      )}
      <ul aria-label="Lista de leads">
        {rows.map((l, i) => (
          <li key={l.id}>
            <div className="ld19-row">
              <input
                type="checkbox"
                aria-label={masked ? `Selecionar lead ${i + 1}` : `Selecionar ${l.name}`}
                checked={selection.has(l.id)}
                onChange={() => {
                  const next = toggle(selection, l.id);
                  setSelection(next);
                  if (!next.size) setSelectedOnly(false);
                }}
              />
              <button
                aria-expanded={expanded.has(l.id)}
                onClick={() => setExpanded(toggle(expanded, l.id))}
                className="text-left"
              >
                <strong>{masked ? 'Lead ' + (i + 1) : l.name}</strong>{' '}
                <ChevronDown size={15} className="inline" />
                <small>{masked ? '••••' : l.whatsapp || l.email || 'Sem contato'}</small>
              </button>
              <div className={color(l)}>
                {l.status || 'Novo'}
                <small>{l.leadSource || 'Origem pendente'}</small>
              </div>
              <div>
                {masked ? '••••' : currency.format(Number(l.estimatedValue ?? 0))}
                <small>{masked ? '••••' : owner(l)}</small>
              </div>
              {!masked && (
                <div className="flex">
                  <button title="Editar lead" aria-label={'Editar ' + l.name} onClick={() => onEdit(l)}>
                    <Pencil size={15} />
                  </button>
                  <button title="Excluir lead" aria-label={'Excluir ' + l.name} onClick={() => onDelete(l.id)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </div>
            {expanded.has(l.id) && (
              <div className="ld19-detail">
                {masked ? (
                  'Privacidade ativada'
                ) : (
                  <>
                    <p>
                      {[l.email, l.niche, l.plan].filter(Boolean).join(' · ') || 'Sem informações adicionais'}
                    </p>
                    {l.nextFollowUp && (
                      <p>
                        Próximo contato ·{' '}
                        {new Date(l.nextFollowUp).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                      </p>
                    )}
                    {l.notes && <p className="whitespace-pre-line">{l.notes}</p>}
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
