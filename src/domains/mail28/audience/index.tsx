import { useState, useMemo } from 'react';
import type { Ctx, Item } from '../contract';
import { Rules, Insights } from './fields';
import { states, match, download } from './model';
import { csv } from './csv';
import Capture from './Capture';
import Detail from './Detail';
import Import from './Import';

type Props = { ctx: Ctx; tab: string };
export default function Audience(p: Props) {
  return <Panel {...p} key={p.ctx.brand.id + '/' + p.tab} />;
}
function Panel({ ctx, tab }: Props) {
  const [rule, setRule] = useState<Record<string, string>>({});
  const [term, find] = useState('');
  const [limit, more] = useState(25);
  const [active, pick] = useState('');
  const [selected, select] = useState('');
  const [error, tell] = useState('');
  const [busy, setBusy] = useState(false);
  const { contacts, lists, segments } = useMemo(
    () => ({
      contacts: ctx.items.filter((i) => i.kind === 'contact'),
      lists: ctx.items.filter((i) => i.kind === 'list'),
      segments: ctx.items.filter((i) => i.kind === 'segment'),
    }),
    [ctx.items],
  );
  const segment = tab === 'Segmentos',
    groups = segment || tab === 'Listas',
    privacy = tab === 'Privacidade';
  const options = segment ? segments : lists;
  const current = options.find((i) => i.id === active);
  const detail = (selected && contacts.find((i) => i.id === selected)) || undefined;
  const query = term.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      contacts.filter(
        (c) =>
          match(c, rule) &&
          (!query || c.email.toLowerCase().includes(query) || c.name.toLowerCase().includes(query)),
      ),
    [query, contacts, rule],
  );
  const offset = Math.min(limit - 25, Math.max(0, Math.floor((filtered.length - 1) / 25) * 25));
  function filter(r: Record<string, string>) {
    setRule(r);
    more(25);
  }
  function load(item?: Item) {
    pick(item?.id || '');
    setRule(item ? (segment ? item.rule || {} : { listId: item.id }) : {});
    find('');
    more(25);
    select('');
  }
  if (tab === 'Captação') return <Capture ctx={ctx} lists={lists} />;
  if (tab === 'Inteligência') return <Insights contacts={contacts} />;
  if (selected) return <Detail ctx={ctx} c={detail} lists={lists} close={() => select('')} />;
  return (
    <div className="space-y-4 [overflow-wrap:anywhere]">
      {groups && (
        <section className="hub-panel p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <button aria-pressed={!active} onClick={() => load()}>
              {segment ? 'Novo segmento' : 'Nova lista'}
            </button>
            {options.map((i) => (
              <button key={i.id} aria-pressed={active === i.id} onClick={() => load(i)}>
                {i.name}
              </button>
            ))}
          </div>
          <form
            key={active}
            className="grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const name = String(new FormData(e.currentTarget).get('name') || '').trim();
              if (!name) return tell('Informe um nome.');
              if (options.some((i) => i.id !== active && i.name.toLowerCase() === name.toLowerCase()))
                return tell('Este nome já existe.');
              setBusy(true);
              tell('');
              try {
                const id = await ctx.save({
                  ...current,
                  kind: segment ? 'segment' : 'list',
                  name,
                  ...(segment ? { rule } : {}),
                });
                pick(id);
                if (!segment) setRule({ listId: id });
                find('');
              } catch {
                tell('Não foi possível salvar. Atualize os registros e tente novamente.');
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Nome {segment ? 'do segmento' : 'da lista'}
              <input name="name" defaultValue={current?.name} required maxLength={80} />
            </label>
            {segment ? (
              <>
                <Rules contacts={contacts} lists={lists} rule={rule} set={filter} />
                <small>
                  Todas as condições são aplicadas em conjunto. A seleção acompanha mudanças nos contatos.
                </small>
              </>
            ) : (
              <small>Associe contatos na ficha individual, na importação ou em um formulário.</small>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button disabled={busy}>Salvar {segment ? 'segmento' : 'lista'}</button>
              {error && <span role="alert">{error}</span>}
            </div>
          </form>
        </section>
      )}
      {privacy && (
        <div className="hub-panel p-4">
          <h3>Permissão por marca</h3>
          <p>
            Abra o contato para consultar evidências, registrar uma alteração ou revogar a inscrição. O
            histórico desta marca não autoriza comunicação em outra.
          </p>
        </div>
      )}
      {!groups && !privacy && <Import ctx={ctx} lists={lists} contacts={contacts} />}
      <section className="hub-panel p-4 space-y-4">
        <div className="flex gap-2 items-center justify-between flex-wrap">
          <div>
            <h3>{filtered.length} contatos na seleção</h3>
            <small>
              {filtered.filter((i) => i.status === 'confirmed').length} confirmados ·{' '}
              {filtered.filter((i) => ['revoked', 'blocked'].includes(i.status)).length} suprimidos
            </small>
          </div>
          {!privacy && <button onClick={() => select('new')}>Adicionar contato</button>}
        </div>
        {!groups && <Rules contacts={contacts} lists={lists} rule={rule} set={filter} />}
        <div className="flex items-center flex-wrap gap-2">
          <input
            className="flex-1 min-w-0"
            type="search"
            placeholder="Filtrar nome ou e-mail"
            aria-label="Filtrar nome ou e-mail"
            value={term}
            onChange={(e) => {
              find(e.target.value);
              more(25);
            }}
          />
          <button
            disabled={!filtered.length}
            onClick={() =>
              download(
                csv([
                  ['nome', 'email', 'origem', 'situação', 'tags'],
                  ...filtered.map((c) => [
                    c.name,
                    c.email,
                    c.source || '',
                    states[c.status] || '',
                    (c.tags || []).join(', '),
                  ]),
                ]),
                'contatos',
              )
            }
          >
            Exportar seleção
          </button>
        </div>
        {!filtered.length && <p className="text-text-muted">Nenhum contato nesta seleção.</p>}
        <div className="divide-y divide-current/10">
          {filtered.slice(offset, offset + 25).map((c) => (
            <button
              className="!flex w-full justify-between items-center !text-left gap-3 !py-3 flex-wrap"
              key={c.id}
              onClick={() => select(c.id)}
            >
              <span className="min-w-0">
                <strong>{c.name}</strong>
                <small className="block text-text-muted">
                  {c.email} · {c.source || 'Sem origem'}
                </small>
              </span>
              <span
                className={
                  c.status === 'confirmed'
                    ? 'text-emerald-400'
                    : c.status === 'pending'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }
              >
                {states[c.status]} →
              </span>
            </button>
          ))}
        </div>
        {filtered.length > 25 && (
          <nav aria-label="Páginas de contatos" className="flex flex-wrap gap-2 items-center">
            <button disabled={!offset} onClick={() => more(25)}>
              Início
            </button>
            <button disabled={!offset} onClick={() => more(offset)}>
              Anterior
            </button>
            <small>
              {offset + 1}–{Math.min(offset + 25, filtered.length)} de {filtered.length}
            </small>
            <button disabled={offset + 25 >= filtered.length} onClick={() => more(offset + 50)}>
              Próxima
            </button>
            <button
              disabled={offset + 25 >= filtered.length}
              onClick={() => more(Math.ceil(filtered.length / 25) * 25)}
            >
              Última
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
