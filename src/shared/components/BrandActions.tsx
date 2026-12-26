import { useWrite38 } from '@/shared/offline38';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCRM } from '@crm';
import { authFetch } from '@/lib/authFetch';
import { useProductContext, type Brand30 } from '@/shared/context26';

function Portfolio({ brand }: { brand: Brand30 }) {
  const { offers = [] } = useCRM();
  const write = useWrite38();
  const { refreshBrands } = useProductContext();
  const [error, tell] = useState(''),
    [busy, wait] = useState(false);
  return (
    <details open className="hub-panel p-3">
      <summary className="cursor-pointer">
        {brand.niche} · {brand.productIds?.length || 0} produtos · Editar
      </summary>
      <form
        className="space-y-3 pt-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          wait(true);
          try {
            const response = await write({
              op: 'portfolio',
              brandId: brand.id,
              revision: brand.revision30 || 0,
              goal: Number(data.get('goal')),
              productIds: data.getAll('offers'),
            });
            if (response.queued) {
              tell('Vínculos e meta na fila local.');
              return;
            }
            await refreshBrands();
            window.dispatchEvent(new Event('brandsChanged'));
            tell('Vínculos e meta salvos.');
          } catch {
            tell('Não foi possível salvar. Reabra o painel para consultar a versão atual.');
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Meta mensal (R$)
          <input
            type="number"
            min="0"
            step="0.01"
            name="goal"
            defaultValue={brand.goal || 0}
            className="w-full rounded-lg border border-current/20 bg-transparent p-2"
          />
        </label>
        <div className="max-h-48 overflow-auto">
          {offers.map((o) => (
            <label key={o.id} className="flex gap-2 py-1">
              <input
                type="checkbox"
                name="offers"
                value={o.id}
                defaultChecked={brand.productIds?.includes(o.id)}
              />
              {o.name}
            </label>
          ))}
        </div>
        <p className="text-xs">
          O filtro considera produtos vinculados. Um produto em várias marcas pode aparecer em cada uma.
        </p>
        <button disabled={busy} className="hub-button">
          Salvar vínculos e meta
        </button>
        <p role="status">{error}</p>
      </form>
    </details>
  );
}
async function request(body: object) {
  const r = await authFetch('/api/system_handler?action=mail28', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!r.ok)
    throw Error(
      r.status === 409
        ? (await r.json()).error
        : 'Não foi possível concluir. Confira os dados e tente novamente.',
    );
  return r.json();
}
const field = 'w-full rounded-lg border border-current/20 bg-transparent p-2';
export default function BrandActions({ brand, close }: { brand?: Brand30; close?: () => void }) {
  const write = useWrite38();
  const { refreshBrands, brandId, selectBrand } = useProductContext();
  const [panel, show] = useState(''),
    [message, tell] = useState(''),
    [busy, wait] = useState(false);
  const [rows, list] = useState<Brand30[]>([]),
    [target, pick] = useState<Brand30>(),
    [stats, setStats] = useState<Record<string, number>>({});
  function toggle(name: string) {
    show(name);
    tell('');
    pick(undefined);
  }
  async function run(op: string, row?: Brand30, data: object = {}) {
    wait(true);
    tell('');
    try {
      const payload = { brandId: row?.id, version: row?.updatedAt, ...data };
      const result = op === 'dna31' ? await write({ op, ...payload }) : await request({ op, ...payload });
      if (result.queued) {
        tell('DNA salvo na fila local.');
        return;
      }
      if (op === 'archivedBrands') {
        list(result.items);
        show('Arquivadas');
        return;
      }
      if (op === 'summary') {
        setStats(result.summary);
        show('Desempenho');
        return;
      }
      if (op === 'archiveBrand' && brandId === row?.id) selectBrand('');
      await refreshBrands();
      window.dispatchEvent(new Event('brandsChanged'));
      toggle('');
      tell(
        op === 'deleteBrand'
          ? 'Marca excluída.'
          : op === 'restoreBrand'
            ? 'Marca restaurada.'
            : op === 'archiveBrand'
              ? 'Marca arquivada.'
              : 'Alterações salvas.',
      );
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Erro ao salvar.');
    } finally {
      wait(false);
    }
  }
  return (
    <section className="max-w-xl space-y-2 text-sm">
      <div className="flex flex-wrap gap-2">
        {brand && (
          <button
            type="button"
            aria-expanded={!!panel && panel !== 'Arquivadas'}
            onClick={() => toggle(panel && panel !== 'Arquivadas' ? '' : 'Opções')}
            className="rounded-lg px-3 py-2 hover:bg-white/10"
          >
            ••• Gerenciar marca
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          className="rounded-lg px-3 py-2 text-primary-400"
          onClick={() => (panel === 'Arquivadas' ? toggle('') : void run('archivedBrands'))}
        >
          Arquivadas
        </button>
      </div>
      {panel && (
        <fieldset disabled={busy} className="hub-panel min-w-0 space-y-3 p-3">
          <div className="flex justify-between gap-2">
            <strong className="break-all">{panel === 'Arquivadas' ? panel : brand?.name}</strong>
            <button type="button" onClick={() => toggle('')}>
              Fechar
            </button>
          </div>
          {panel === 'Arquivadas' ? (
            <>
              {!rows.length && <p>Nenhuma marca arquivada.</p>}
              {rows.map((r) => (
                <div key={r.id} className="space-y-2 border-t border-current/10 pt-2">
                  <strong className="break-all">{r.name}</strong>
                  <div className="flex flex-wrap gap-4">
                    <button onClick={() => run('restoreBrand', r)}>Restaurar</button>
                    <button
                      className="text-red-400"
                      onClick={() => {
                        pick(r);
                        tell('');
                      }}
                    >
                      Excluir…
                    </button>
                  </div>
                  {target?.id === r.id && (
                    <form
                      className="space-y-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void run('deleteBrand', r, { confirm: new FormData(e.currentTarget).get('confirm') });
                      }}
                    >
                      <label>
                        A exclusão é permanente. Digite o nome exato da marca.
                        <input autoComplete="off" name="confirm" required className={field} />
                      </label>
                      <p>O histórico de auditoria e dados locais do navegador serão mantidos.</p>
                      <button className="text-red-400">Excluir definitivamente</button>
                    </form>
                  )}
                </div>
              ))}
            </>
          ) : (
            brand && (
              <>
                <div className="flex flex-wrap gap-1">
                  {['Editar marca', 'DNA', 'Produtos e meta', 'Desempenho', 'Arquivar'].map((k) => (
                    <button
                      type="button"
                      key={k}
                      className="rounded-lg p-2 aria-pressed:bg-primary-500/15 hover:bg-white/10"
                      aria-pressed={panel === k}
                      onClick={() => (k === 'Desempenho' ? void run('summary', brand) : toggle(k))}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                {panel === 'DNA' && (
                  <form
                    key={brand.updatedAt}
                    className="grid gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run('dna31', brand, { dna: Object.fromEntries(new FormData(e.currentTarget)) });
                    }}
                  >
                    <p>
                      Diretrizes de {brand.name} · exclusivas do proprietário. Não inclua dados pessoais ou
                      segredos.
                    </p>
                    {Object.entries({
                      audience: 'Público e necessidades',
                      position: 'Posicionamento e diferencial',
                      voice: 'Tom de voz e exemplos',
                      visual: 'Identidade visual',
                      rivals: 'Concorrentes',
                      objectives: 'Objetivos e prazos',
                    }).map(([key, label]) => (
                      <label key={key}>
                        {label}
                        <textarea
                          className={field}
                          name={key}
                          defaultValue={brand.dna31?.[key]}
                          rows={2}
                          maxLength={700}
                        />
                      </label>
                    ))}
                    <button className="hub-button">Salvar DNA</button>
                  </form>
                )}
                {panel === 'Editar marca' && (
                  <form
                    className="grid gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run('editBrand', brand, Object.fromEntries(new FormData(e.currentTarget)));
                    }}
                  >
                    {(['name', 'domain', 'sender', 'niche', 'color'] as const).map((k, i) => (
                      <label key={k}>
                        {['Nome', 'Domínio', 'E-mail do remetente', 'Nicho', 'Cor'][i]}
                        <input
                          className={field}
                          required={k === 'name' || k === 'sender'}
                          type={k === 'sender' ? 'email' : k === 'color' ? 'color' : 'text'}
                          name={k}
                          defaultValue={brand[k]}
                        />
                      </label>
                    ))}
                    <button className="hub-button">Salvar alterações</button>
                  </form>
                )}
                {panel === 'Produtos e meta' && <Portfolio key={brand.revision30} brand={brand} />}
                {panel === 'Desempenho' && (
                  <>
                    <Balance33 id={brand.id} />
                    <dl className="grid grid-cols-2 gap-3">
                      {Object.entries(stats).map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd className="text-xl font-bold">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <Link
                      className="text-primary-400"
                      onClick={() => {
                        toggle('');
                        close?.();
                      }}
                      to={'/mail?brand=' + encodeURIComponent(brand.id) + '&tab=Receita'}
                    >
                      Ver receita por campanha →
                    </Link>
                  </>
                )}
                {panel === 'Arquivar' && (
                  <>
                    <p>
                      A marca sairá dos seletores e a captação será pausada até a restauração. Os vínculos
                      serão preservados.
                    </p>
                    <button className="hub-button" onClick={() => run('archiveBrand', brand)}>
                      Confirmar arquivamento
                    </button>
                  </>
                )}
              </>
            )
          )}
        </fieldset>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
function Balance33({ id }: { id: string }) {
  const { offers = [] } = useCRM();
  const [result, set] = useState<{
    partial: boolean;
    rows: { id: string; income: number; expense: number }[];
  }>();
  const [notice, tell] = useState('');
  const totals = result?.rows.reduce(
    (a, b) => ({ income: a.income + b.income, expense: a.expense + b.expense }),
    { income: 0, expense: 0 },
  );
  const money = (n: number) => (n / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="text-primary-400"
        disabled={notice === 'Consultando…'}
        onClick={async () => {
          tell('Consultando…');
          try {
            set(await request({ op: 'balance33', brandId: id }));
            tell('');
          } catch {
            tell('Saldo indisponível. Tente novamente.');
          }
        }}
      >
        Consultar financeiro · 30 dias
      </button>
      {notice && <p role="status">{notice}</p>}
      {result && totals && (
        <>
          {result.partial && <p className="text-amber-400">Amostra incompleta. Não use para fechamento.</p>}
          {result.rows.length ? (
            <>
              <strong>Saldo vinculado {money(totals.income - totals.expense)}</strong>
              <p>
                Entradas {money(totals.income)} · saídas {money(totals.expense)}
              </p>
              {result.rows.map((row) => (
                <p key={row.id}>
                  {offers.find((o) => o.id === row.id)?.name || row.id} · {money(row.income - row.expense)}
                </p>
              ))}
            </>
          ) : (
            <p>Sem lançamentos pagos vinculados no período.</p>
          )}
          <p className="text-xs">
            Somente lançamentos pagos ligados aos produtos. Despesas gerais ficam fora. Produtos
            compartilhados aparecem em cada marca.
          </p>
        </>
      )}
    </div>
  );
}
