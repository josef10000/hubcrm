import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Radar, CalendarRange, Network, ArrowUpRight } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useProductContext } from '@/shared/context26';
import { useMemoryLibrary } from '@/shared/memory/useMemoryLibrary';
import { expired, kinds } from '@/shared/memory/library';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import {
  addPosts,
  channels,
  change,
  desk,
  draftMemory,
  keyOf,
  post,
  signal,
  type Desk,
  type Signal,
  type Post,
} from './model';
import './style.css';
const sections = ['Observatório', 'Calendário editorial', 'Memória empresarial'];
const fmt = (d: string) => d.split('-').reverse().join('/');
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function read(key: string) {
  try {
    return desk.parse(JSON.parse(localStorage.getItem(key) || '{"posts":[],"signals":[]}'));
  } catch {
    return null;
  }
}
export default function Studio30() {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const hidden = useHubPrivacy();
  const { brandId, productId } = useProductContext();
  if (!orgId || !uid || !isOwner || hidden)
    return <p className="p-6">Painel protegido · acesso do proprietário com privacidade desligada.</p>;
  const storage = keyOf(orgId, uid, brandId, productId);
  return <Studio key={storage} {...{ storage, orgId, userId: uid, brandId, productId }} />;
}
function Studio({
  storage,
  orgId,
  userId,
  brandId,
  productId,
}: {
  storage: string;
  orgId: string;
  userId: string;
  brandId: string;
  productId: string;
}) {
  const [current, set] = useState(() => read(storage));
  const [previous, remember] = useState<Desk>();
  const formRef = useRef<HTMLFormElement>(null);
  const [tab, select] = useState(0);
  const [note, tell] = useState('');
  const [seed, choose] = useState<Signal>();
  const [editing, edit] = useState<Post>();
  const [month, filter] = useState('');
  const [topic, pick] = useState('Busca');
  const [limit, more] = useState(20);
  const { records, write, privacy } = useMemoryLibrary({ orgId, userId });
  if (privacy) return <p>Conteúdo protegido.</p>;
  if (!current) return <p className="p-6">Armazenamento local indisponível. Nenhum dado foi substituído.</p>;
  const draftKey = storage + ':draft:' + tab + ':' + (editing?.id || seed?.id || '');
  function rememberDraft() {
    if (tab === 2 || !formRef.current) return;
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify(Array.from(new FormData(formRef.current).entries()).slice(0, 30)),
      );
    } catch {
      tell('Rascunho temporário indisponível.');
    }
  }
  function restore() {
    try {
      const pairs = JSON.parse(sessionStorage.getItem(draftKey) || '[]') as [string, string][];
      if (!pairs.length) return tell('Nenhum rascunho nesta guia.');
      formRef.current
        ?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]),textarea')
        .forEach((el) => {
          const values = pairs.filter(([k]) => k === el.name).map(([, v]) => v);
          if (el instanceof HTMLInputElement && el.type === 'checkbox')
            el.checked = values.includes(el.value);
          else if (values.length) el.value = values[0];
        });
      tell('Texto recuperado. Confira as opções e os canais antes de salvar.');
    } catch {
      tell('Não foi possível recuperar o texto.');
    }
  }
  const { signals, posts } = current;
  const tags = [brandId && 'brand:' + brandId, productId && 'product:' + productId].filter(Boolean);
  const memories = records?.filter(
    (m) => m.category !== 'Pessoal' && m.state !== 'Lixeira' && tags.every((t) => m.links.includes(t)),
  );
  const visible = posts.filter((p) => p.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date));
  function switchTo(t: number, s?: Signal, p?: Post) {
    select(t);
    choose(s);
    edit(p);
    tell('');
    more(20);
    filter('');
  }
  function save(next: Desk) {
    if (!current) throw Error("Não foi possível carregar os dados. Recarregue antes de salvar.");
    if (JSON.stringify(read(storage)) !== JSON.stringify(current))
      throw Error('A base mudou em outra guia. Recarregue antes de continuar.');
    const v = desk.parse(next);
    localStorage.setItem(storage, JSON.stringify(v));
    remember(current);
    set(v);
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form);
    const f = Object.fromEntries(data) as Record<string, string>;
    try {
      let message = 'Salvo neste navegador.';
      if (tab === 0) {
        const s = signal.parse({
          ...f,
          topic,
          id: crypto.randomUUID(),
          value: topic === 'Preço' ? Number(f.value) : null,
        });
        save({ posts, signals: [s, ...signals] });
      } else if (tab === 1) {
        const additions = data.getAll('channel').map((channel) =>
          post.parse({
            ...f,
            channel,
            source: editing?.source || seed?.id,
            id: editing?.id || crypto.randomUUID(),
            status: editing ? f.status : 'Planejado',
            url: f.url || '',
          }),
        );
        if (!additions.length) return tell('Escolha pelo menos um canal.');
        const base = posts.filter((p) => p.id !== editing?.id);
        const next = addPosts(base, additions);
        if (next.length !== base.length + additions.length)
          return tell('Título já previsto no mesmo canal e dia. Ajuste a seleção.');
        save({ signals, posts: next });
        filter(f.date.slice(0, 7));
        message = editing
          ? 'Item atualizado.'
          : additions.length + ' itens planejados. Nenhuma publicação enviada.';
      } else {
        if (!records) return;
        const m = draftMemory(f, records, tags);
        write([m, ...records]);
        message = 'Aprendizado salvo para revisão. Nenhum agente recebeu acesso.';
      }
      try {
        sessionStorage.removeItem(draftKey);
      } catch {
        /* optional */
      }
      form.reset();
      choose(undefined);
      edit(undefined);
      tell(message);
    } catch (error) {
      tell(
        error instanceof Error && error.name === 'Error'
          ? error.message
          : 'Confira os campos, a data e o espaço local. Use links HTTPS sem parâmetros.',
      );
    }
  }
  return (
    <main className="studio30 mx-auto max-w-6xl space-y-5 p-4 md:p-8">
      <header className="space-y-2">
        <span className="text-xs uppercase tracking-widest text-primary-400">
          Estratégia · {brandId ? 'Marca selecionada' : 'Organização'}
          {productId ? ' · Produto selecionado' : ''}
        </span>
        <h1 className="text-2xl font-bold">Mercado e conteúdo</h1>
        <p>Registros locais deste navegador no contexto selecionado. Evite dados pessoais ou credenciais.</p>
      </header>
      <nav className="flex flex-wrap gap-2">
        {[Radar, CalendarRange, Network].map((Icon, i) => (
          <button type="button" aria-pressed={tab === i} key={i} onClick={() => switchTo(i)}>
            <Icon size={16} />
            {sections[i]}
          </button>
        ))}
      </nav>
      {tab !== 2 && (
        <div className="flex flex-wrap gap-2">
          <button onClick={restore}>Recuperar texto desta guia</button>
          {previous && (
            <button
              onClick={() => {
                try {
                  save(previous);
                  remember(undefined);
                  tell('Última mudança local desfeita.');
                } catch {
                  tell('A base mudou. Recarregue antes de continuar.');
                }
              }}
            >
              Desfazer alteração local
            </button>
          )}
        </div>
      )}
      {note && (
        <div role="status" className="p-3 text-primary-400">
          {note}
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <form
          key={tab + (editing?.id || seed?.id || '')}
          ref={formRef}
          onInput={rememberDraft}
          onSubmit={submit}
          className="hub-panel space-y-4 p-5 self-start"
        >
          {tab === 0 ? (
            <>
              <h2>Registrar sinal de mercado</h2>
              <p>Use uma fonte pública autorizada. A coleta é manual.</p>
              <label>
                Tema ou concorrente
                <input required name="name" maxLength={120} />
              </label>
              <label>
                Indicador
                <HubSelect value={topic} onChange={(e) => pick(e.target.value)}>
                  {['Preço', 'Busca', 'Concorrência', 'Sazonalidade', 'Lacuna de conteúdo'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </HubSelect>
              </label>
              {topic === 'Preço' && (
                <label>
                  Preço observado (R$)
                  <input min="0" max="1000000000" step=".01" type="number" required name="value" />
                </label>
              )}
              <label>
                Fonte HTTPS sem parâmetros
                <input required name="link" type="url" maxLength={180} />
              </label>
              <label>
                Data da observação
                <input required type="date" name="date" max={today()} defaultValue={today()} />
              </label>
              <label>
                Observação
                <textarea required name="note" maxLength={700} />
              </label>
            </>
          ) : tab === 1 ? (
            <>
              <h2>{editing ? 'Editar peça' : 'Distribuir uma pauta'}</h2>
              <label>
                Título
                <input required name="title" defaultValue={editing?.title || seed?.name} maxLength={140} />
              </label>
              <label>
                Data prevista
                <input type="date" required name="date" defaultValue={editing?.date || today()} />
              </label>
              <label>
                Rascunho
                <textarea
                  rows={5}
                  name="content"
                  maxLength={2500}
                  defaultValue={editing?.content || seed?.note}
                />
              </label>
              {editing ? (
                <>
                  <input type="hidden" name="channel" value={editing.channel} />
                  <label>
                    {editing.channel}
                    <HubSelect name="status" defaultValue={editing.status}>
                      {['Planejado', 'Em produção', 'Pronto', 'Publicado'].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </HubSelect>
                  </label>
                  <label>
                    URL pública sem parâmetros (obrigatória para publicado)
                    <input type="url" name="url" maxLength={180} defaultValue={editing.url} />
                  </label>
                </>
              ) : (
                <fieldset className="flex flex-wrap gap-3">
                  <legend>Canais</legend>
                  {channels.map((c) => (
                    <label key={c}>
                      <input type="checkbox" name="channel" value={c} /> {c}
                    </label>
                  ))}
                </fieldset>
              )}
              <p>Cada canal recebe uma cópia editável. Publicação externa manual.</p>
            </>
          ) : (
            <>
              <h2>Propor aprendizado</h2>
              <label>
                Título
                <input name="title" required maxLength={180} defaultValue={seed?.name} />
              </label>
              <label>
                Assunto
                <input name="subject" required maxLength={180} defaultValue={seed?.topic} />
              </label>
              <label>
                Tipo
                <HubSelect name="type">
                  {kinds.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </HubSelect>
              </label>
              <label>
                Conhecimento
                <textarea required name="body" maxLength={2500} defaultValue={seed?.note} />
              </label>
              <label>
                Fonte
                <input name="source" required maxLength={180} defaultValue={seed?.link} />
              </label>
              <label>
                Evidências
                <textarea name="evidence" maxLength={2500} required />
              </label>
              <label>
                Confiança
                <HubSelect name="confidence" defaultValue="Média">
                  {['Baixa', 'Média', 'Alta'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </HubSelect>
              </label>
              <label>
                Revisar até
                <input type="date" name="expires" min={today()} />
              </label>
            </>
          )}
          <button className="hub-button" disabled={tab === 2 && !records}>
            {
              [
                'Salvar observação',
                editing ? 'Salvar alterações' : 'Planejar conteúdos',
                'Salvar para revisão',
              ][tab]
            }
          </button>
          {(seed || editing) && (
            <button type="button" onClick={() => switchTo(tab)}>
              Cancelar
            </button>
          )}
        </form>
        <section className="space-y-3">
          {tab === 0 ? (
            <>
              <h2>Histórico de mercado · {signals.length}</h2>
              <p>Para acompanhar variações, registre preços em datas diferentes com a mesma URL.</p>
              {[...signals]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, limit)
                .map((s) => {
                  const pct = change(s, signals);
                  return (
                    <article className="hub-panel p-4 space-y-2" key={s.id}>
                      <small>
                        {fmt(s.date)} · {s.topic}
                      </small>
                      <h3>{s.name}</h3>
                      {s.value !== null && (
                        <strong>
                          {s.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}{' '}
                          {pct !== undefined && ' · ' + pct.toFixed(1) + '%'}
                        </strong>
                      )}
                      <p>{s.note}</p>
                      <a href={s.link} target="_blank" rel="noopener noreferrer">
                        Fonte <ArrowUpRight className="inline" size={15} />
                      </a>
                      <div>
                        <button onClick={() => switchTo(1, s)}>Criar pauta</button>{' '}
                        <button onClick={() => switchTo(2, s)}>Registrar aprendizado</button>
                      </div>
                    </article>
                  );
                })}
            </>
          ) : tab === 1 ? (
            <>
              <h2>Pauta por data · {visible.length}</h2>
              <label>
                Filtrar mês
                <input type="month" value={month} onChange={(e) => filter(e.target.value)} />
              </label>
              {visible.slice(0, limit).map((p) => (
                <article className="hub-panel p-4 space-y-2" key={p.id}>
                  <small>
                    {fmt(p.date)} · {p.channel} · {p.status}
                  </small>
                  <h3>{p.title}</h3>
                  <p className="whitespace-pre-line">{p.content}</p>
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      Ver publicação ↗
                    </a>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => {
                        switchTo(1, undefined, p);
                        document.querySelector('.studio30 form')?.scrollIntoView({ block: 'nearest' });
                      }}
                    >
                      Editar
                    </button>
                    {p.channel === 'Newsletter' ? (
                      <Link to={'/mail?' + new URLSearchParams({ tab: 'Newsletters', brand: brandId })}>
                        Newsletters ↗
                      </Link>
                    ) : (
                      <Link
                        to={
                          '/operation-desk?' +
                          new URLSearchParams({
                            view: 'distribution',
                            creative: 'plan-' + p.id,
                            title: p.title,
                            product: productId,
                          })
                        }
                      >
                        Registrar resultados ↗
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </>
          ) : (
            <>
              <h2>Memórias · {memories?.length || 0}</h2>
              <p>
                Revise conflitos, autorize agentes e exporte somente as memórias aprovadas para AI Memory do
                Akita na biblioteca existente. Sincronização automática pendente.
              </p>
              <Link to="/operations?tab=knowledge">Abrir revisão e exportação ↗</Link>
              {!records && <p>Biblioteca indisponível.</p>}
              {memories?.slice(0, limit).map((m) => (
                <article className="hub-panel p-4 space-y-2" key={m.id}>
                  <small>
                    {m.state} · {m.confidence} confiança {expired(m) && '· Vencida'}
                  </small>
                  <h3>{m.title}</h3>
                  <p>{m.body}</p>
                  <details>
                    <summary>Fonte e evidência</summary>
                    {m.source} · {m.evidence}
                  </details>
                </article>
              ))}
            </>
          )}
          {[signals.length, visible.length, memories?.length || 0][tab] > limit && (
            <button onClick={() => more(limit + 20)}>Ver mais</button>
          )}
        </section>
      </div>
    </main>
  );
}
