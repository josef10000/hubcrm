import { useMemo, useState } from 'react';
import { useCRM } from '@crm';
import { HubSelect } from '@/shared/components/HubSelect';
import type { Ctx, Item } from '../contract';
import { match } from '../audience/model';
import { block, draft, checks, render, split, type Mail } from './model';
import Blocks from './Blocks';

const labels: Record<string, string> = {
  draft: 'Rascunho',
  review: 'Em revisão',
  approved: 'Aprovada',
  cancelled: 'Cancelada',
};
const starters = [
  [
    'Boas-vindas',
    'Bem-vindo à {{brand.name}}',
    'Obrigado pela inscrição! Conheça as novidades da nossa comunidade.',
  ],
  ['Oferta', 'Conheça {{product.name}}', 'Confira os detalhes da oferta.'],
  ['Newsletter', 'Destaques da semana', 'Olá, {{contact.first_name}}! Confira nossa seleção de artigos.'],
  ['Pós-venda', 'Obrigado pela compra', 'Se precisar de ajuda, responda a este e-mail.'],
];
function eligible(items: Item[], id: string) {
  if (!id) return [];
  const target = items.find((i) => i.id === id);
  return items.filter(
    (c) =>
      c.kind === 'contact' &&
      c.status === 'confirmed' &&
      (target?.kind === 'list'
        ? c.listIds?.includes(id)
        : target?.kind === 'segment' && target.rule && match(c, target.rule)),
  );
}
export default function Editor({ ctx, tab }: { ctx: Ctx; tab: string }) {
  return <Workspace key={ctx.brand.id + tab} ctx={ctx} tab={tab} />;
}
function Workspace({ ctx, tab }: { ctx: Ctx; tab: string }) {
  const { offers = [] } = useCRM();
  const template = tab === 'Modelos',
    news = tab === 'Newsletters';
  const kind = template ? 'template' : 'campaign';
  const { brand } = ctx;
  const items = useMemo(() => ctx.items.filter((i) => i.kind !== 'contact'), [ctx.items]);
  const campaigns = items.filter((i) => i.kind === 'campaign');
  const [editing, open] = useState(tab === 'Editor');
  const [busy, wait] = useState(false);
  const [error, tell] = useState('');
  const [current, select] = useState<Item>();
  const [month, changeMonth] = useState('');
  const initial = { ...draft(news), sender: brand.sender || '', color: brand.color || '#155e75' };
  const [m, edit] = useState<Mail>(initial);
  const set = (v: Partial<Mail>) => edit((prev) => ({ ...prev, ...v }));
  const p = offers.find((o) => o.id === m.productId && o.active);
  const flags = checks(m, p);
  const valid =
    flags.every(([ok]) => ok) &&
    items.some((i) => ['list', 'segment'].includes(i.kind) && i.id === m.audienceId);
  const recipients = useMemo(
    () => (ctx.role === 'editor' ? [] : eligible(ctx.items, m.audienceId)),
    [ctx.items, ctx.role, m.audienceId],
  );
  const html = render(m, brand.name, p);
  const planned = campaigns
    .filter((c) => c.scheduled && c.status !== 'cancelled')
    .sort((a, b) => a.scheduled.localeCompare(b.scheduled));
  function start(item?: Item, copy = false) {
    select(copy ? undefined : item);
    edit(
      item
        ? {
            ...initial,
            ...item.content,
            ...(copy
              ? { name: item.name + ' · cópia', scheduled: '', newsletter: news || !!item.newsletter }
              : {}),
          }
        : initial,
    );
    tell('');
    open(true);
  }
  async function persist(status: string, asTemplate = false) {
    if (busy || !m.name.trim()) return;
    tell('');
    wait(true);
    try {
      const original = asTemplate ? undefined : current;
      const history = original?.history || [];
      const record = {
        kind: asTemplate ? 'template' : kind,
        ...(original ? { id: original.id } : {}),
        name: m.name,
        subject: m.subject,
        scheduled: m.scheduled,
        newsletter: m.newsletter,
        productId: m.productId,
        audienceId: m.audienceId,
        content: m,
        status,
        html,
        version: (original?.version || 0) + 1,
        history: original
          ? [...history, { at: original.updatedAt, status: original.status, content: original.content }]
          : [],
        ...(status === 'approved' ? { approvedAt: Date.now(), confirmedAtReview: recipients.length } : {}),
      };
      if (JSON.stringify(record).length > 195000) {
        tell('Limite de tamanho atingido. Crie uma cópia ou reduza o conteúdo.');
        return;
      }
      const id = await ctx.save(record);
      if (!id) throw Error();
      if (!asTemplate) {
        select({ ...record, id, updatedAt: Date.now() });
        if (tab !== 'Editor') open(false);
      }
      tell(
        asTemplate
          ? 'Modelo criado.'
          : status === 'approved'
            ? 'Versão aprovada e preservada. Envio bloqueado.'
            : 'Alterações salvas.',
      );
    } catch {
      tell('Não foi possível salvar. Atualize e confira a versão.');
    } finally {
      wait(false);
    }
  }
  if (tab === 'Experimentos') return <Experiment ctx={ctx} campaigns={campaigns} />;
  if (tab === 'Calendário')
    return (
      <section className="hub-panel p-4 space-y-3">
        <h3 className="text-xl font-semibold">Agenda editorial</h3>
        <label>
          Mês <input type="month" value={month} onChange={(e) => changeMonth(e.target.value)} />
        </label>
        <p>Datas de planejamento no horário local. Nenhum disparo automático.</p>
        {planned
          .filter((c) => c.scheduled.startsWith(month))
          .map((c) => (
            <div key={c.id} className="border-t border-current/10 pt-3">
              <b>
                {new Date(c.scheduled).toLocaleString('pt-BR')} · {c.name}
              </b>
              <p>
                {labels[c.status]} · {c.newsletter ? 'Newsletter' : 'Campanha'}
              </p>
              {planned.some(
                (x) =>
                  x.id !== c.id &&
                  x.audienceId === c.audienceId &&
                  x.scheduled.slice(0, 10) === c.scheduled.slice(0, 10),
              ) && <small className="text-amber-500">Mesmo público em outra comunicação neste dia.</small>}
            </div>
          ))}
        {!planned.some((c) => c.scheduled.startsWith(month)) && (
          <p>Nenhuma edição planejada neste período.</p>
        )}
        <button onClick={() => ctx.go('Campanhas')}>Ver campanhas</button>
      </section>
    );
  const records = items.filter((i) => i.kind === kind && (template || !!i.newsletter === news));
  const locked = current?.status === 'approved' || current?.status === 'cancelled';
  const unchanged =
    current?.status === 'review' &&
    Object.keys(m).every((k) => JSON.stringify(current.content[k]) === JSON.stringify(m[k as keyof Mail])) &&
    html === current.html;
  function input(label: string, key: keyof Mail, type = 'text') {
    return (
      <label key={key}>
        {label}
        <input
          className="w-full"
          type={type}
          maxLength={400}
          value={String(m[key] || '')}
          onChange={(e) => set({ [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <section className="space-y-4 min-w-0">
      {error && <p role="status">{error}</p>}
      {!editing ? (
        <>
          <div className="flex justify-between items-center flex-wrap gap-3">
            <h3 className="text-lg font-semibold">
              {tab} · {records.length}
            </h3>
            <button onClick={() => start()}>
              + {template ? 'Novo modelo' : news ? 'Nova edição' : 'Nova campanha'}
            </button>
          </div>
          {!records.length && <p>Comece com um modelo ou crie uma mensagem do zero.</p>}
          {records.map((i) => (
            <div key={i.id} className="hub-panel flex flex-wrap items-center gap-3 p-4">
              <div className="mr-auto break-all">
                <b>{i.name}</b>
                <p>
                  {labels[i.status]} · v{i.version}{' '}
                  {i.scheduled && ' · ' + new Date(i.scheduled).toLocaleString('pt-BR')}
                </p>
              </div>
              <button onClick={() => start(i)}>Abrir</button>
              <button onClick={() => start(i, true)}>Duplicar</button>
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap items-center">
            <b className="mr-auto">
              {labels[current?.status || 'draft']} {current && '· v' + current.version}
            </b>
            <button
              disabled={busy}
              onClick={() => {
                if (tab === 'Editor') start();
                else open(false);
              }}
            >
              {tab === 'Editor' ? 'Novo rascunho' : 'Voltar à lista'}
            </button>
            {current && <button onClick={() => start({ ...current, content: m }, true)}>Criar cópia</button>}
          </div>
          {locked ? (
            <iframe
              className="h-[60vh] w-full"
              title="Versão preservada"
              sandbox=""
              srcDoc={
                '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">' +
                current.html
              }
            />
          ) : (
            <>
              <fieldset disabled={busy} className="space-y-4 min-w-0">
                <details className="hub-panel p-4">
                  <summary>Aplicar modelo ao conteúdo</summary>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {starters.map(([title, subject, text]) => (
                      <button
                        key={title}
                        onClick={() =>
                          set({
                            subject,
                            blocks: [
                              block('Título', subject),
                              block('Texto', text),
                              ...(title === 'Oferta' ? [block('Produto')] : []),
                            ],
                          })
                        }
                      >
                        {title}
                      </button>
                    ))}
                    {items
                      .filter((i) => i.kind === 'template')
                      .map((i) => (
                        <button
                          key={i.id}
                          onClick={() =>
                            set({ subject: i.subject, blocks: i.content.blocks, color: i.content.color })
                          }
                        >
                          {i.name}
                        </button>
                      ))}
                  </div>
                </details>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {input('Nome interno', 'name')}
                  {input('Assunto', 'subject')}
                  {input('Prévia curta', 'preheader')}
                  {input('Remetente', 'sender', 'email')}
                  {input('Responder para', 'reply', 'email')}
                  {input('Objetivo', 'objective')}
                  {!template && (
                    <>
                      <label>
                        Público
                        <HubSelect
                          className="w-full"
                          value={m.audienceId}
                          onChange={(e) => set({ audienceId: e.target.value })}
                        >
                          <option value="">Escolha lista ou segmento</option>
                          {items
                            .filter((i) => ['list', 'segment'].includes(i.kind))
                            .map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.name}
                              </option>
                            ))}
                        </HubSelect>
                      </label>
                      {input('Data planejada', 'scheduled', 'datetime-local')}
                      {input('UTM da campanha', 'utm')}
                    </>
                  )}
                  <label>
                    Produto
                    <HubSelect
                      className="w-full"
                      value={m.productId}
                      onChange={(e) => set({ productId: e.target.value })}
                    >
                      <option value="">Sem produto</option>
                      {offers
                        .filter((o) => o.active)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                    </HubSelect>
                  </label>
                  {m.newsletter && (
                    <>
                      {input('Edição', 'edition')}
                      {input('Autor', 'author')}
                      {input('Blog de origem', 'source')}
                      {input('Frequência editorial', 'frequency')}
                    </>
                  )}
                </div>
                <Blocks m={m} set={set} brand={brand.name} p={p} />
              </fieldset>
              {!template && (
                <details className="hub-panel p-4" open>
                  <summary>
                    Revisão editorial · {Math.round((flags.filter(([ok]) => ok).length / flags.length) * 100)}
                    /100
                  </summary>
                  {flags.map(([ok, label]) => (
                    <p key={label}>
                      {ok ? '✓' : '○'} {label}
                    </p>
                  ))}
                  <p>
                    {ctx.role !== 'editor' && recipients.length + ' confirmados na seleção carregada · '}{' '}
                    autenticação do domínio, limites e entrega pendentes.
                  </p>
                </details>
              )}
              <div className="flex flex-wrap gap-2">
                <button disabled={busy || !m.name.trim()} onClick={() => persist('draft')}>
                  {template ? 'Salvar modelo' : 'Salvar rascunho'}
                </button>
                {!template && (
                  <>
                    <button disabled={busy || !m.name.trim()} onClick={() => persist('draft', true)}>
                      Salvar como modelo
                    </button>
                    <button disabled={busy || !valid || unchanged} onClick={() => persist('review')}>
                      Enviar para revisão
                    </button>
                    <button
                      disabled={busy || ctx.role !== 'owner' || !valid || !unchanged}
                      onClick={() => persist('approved')}
                    >
                      Aprovar versão
                    </button>
                    {current && (
                      <button disabled={busy} onClick={() => persist('cancelled')}>
                        Cancelar campanha
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
          {current && current.history?.length > 0 && (
            <details>
              <summary>Histórico de versões</summary>
              {current.history.map((h: Item, i: number) => (
                <p key={i}>
                  v{i + 1} · {labels[h.status]} · {h.content.subject}{' '}
                  <button onClick={() => start({ ...current, content: h.content }, true)}>
                    Recuperar como cópia
                  </button>
                </p>
              ))}
            </details>
          )}
          <p className="text-sm text-text-muted">
            Salve antes de mudar de tela. Envio e IA aguardam conexão.
          </p>
        </>
      )}
    </section>
  );
}

function Experiment({ ctx, campaigns }: { ctx: Ctx; campaigns: Item[] }) {
  const [selected, choose] = useState('');
  const [message, tell] = useState('');
  const [busy, wait] = useState(false);
  const campaign = campaigns.find((c) => c.id === selected);
  const ids = useMemo(
    () => eligible(ctx.items, campaign?.audienceId).map((c) => c.id),
    [ctx.items, campaign?.audienceId],
  );
  return (
    <div className="space-y-4">
      <form
        className="hub-panel p-4 grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!campaign || busy) return;
          const fields = new FormData(e.currentTarget);
          const control = Number(fields.get('control'));
          const groups = split(ids, control);
          if (!groups.b.length) {
            tell('A seleção precisa de ao menos dois participantes fora do controle.');
            return;
          }
          wait(true);
          try {
            const id = await ctx.save({
              kind: 'experiment',
              name: String(fields.get('hypothesis')),
              campaignId: selected,
              version: campaign.version,
              metric: fields.get('metric'),
              a: campaign.subject,
              b: fields.get('b'),
              end: fields.get('end'),
              control,
              status: 'draft',
              groups: { a: groups.a.length, b: groups.b.length, control: groups.holdout.length },
            });
            if (!id) throw Error();
            tell('Plano salvo. A distribuição real exigirá nova verificação de permissões.');
          } catch {
            tell('Não foi possível salvar o plano.');
          } finally {
            wait(false);
          }
        }}
      >
        <h3 className="text-lg font-bold">Planejar teste de assunto</h3>
        <HubSelect aria-label="Campanha" value={selected} onChange={(e) => choose(e.target.value)}>
          <option value="">Escolha uma campanha</option>
          {campaigns
            .filter((c) => c.subject && c.status !== 'cancelled')
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </HubSelect>
        <label>
          Hipótese <input name="hypothesis" maxLength={300} required />
        </label>
        <p>A · {campaign?.subject || 'Escolha a campanha'}</p>
        <label>
          B · Novo assunto <input name="b" required maxLength={300} />
        </label>
        <label>
          Métrica principal
          <HubSelect name="metric">
            <option>Conversão</option>
            <option>Cliques</option>
            <option>Receita</option>
          </HubSelect>
        </label>
        <label>
          Controle sem envio (%){' '}
          <input name="control" type="number" min="0" max="50" required defaultValue="10" />
        </label>
        <label>
          Encerramento <input name="end" type="date" required />
        </label>
        <button disabled={busy || !campaign}>Simular grupos e salvar</button>
        <p role="status">{message}</p>
      </form>
      {ctx.items
        .filter((i) => i.kind === 'experiment')
        .map((i) => (
          <article className="hub-panel p-4" key={i.id}>
            <strong>{i.name}</strong>
            <p>
              {i.metric} · até {i.end}
            </p>
            <p>
              A · {i.a} ({i.groups.a})
            </p>
            <p>
              B · {i.b} ({i.groups.b})
            </p>
            <p>Controle · {i.groups.control} · Sem resultados de produção</p>
          </article>
        ))}
    </div>
  );
}
