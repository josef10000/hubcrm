import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BrandActions from '@/shared/components/BrandActions';
import { authFetch } from '@/lib/authFetch';
import { useProductContext } from '@/shared/context26';
import { HubSelect } from '@/shared/components/HubSelect';

export default function BrandPanel({ product, close }: { product: string; close: () => void }) {
  const { brands, brandId, selectBrand, refreshBrands, brandError } = useProductContext();
  useEffect(() => {
    void refreshBrands();
  }, [refreshBrands]);
  const brand = brands.find((b) => b.id === brandId);
  return (
    <section className="space-y-3">
      <HubSelect
        aria-label="Marca de trabalho"
        className="w-full"
        value={brandId}
        onChange={(e) => selectBrand(e.target.value)}
      >
        <option value="">Empresa inteira</option>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </HubSelect>
      {brandError && (
        <button onClick={refreshBrands}>Não foi possível atualizar as marcas. Tentar de novo</button>
      )}
      <BrandActions key={brand?.id} brand={brand} close={close} />
      {!brand && (
        <Link onClick={close} to="/audience">
          Gerenciar marcas →
        </Link>
      )}
      {product && <Passport key={product} id={product} close={close} />}
    </section>
  );
}
function Passport({ id, close }: { id: string; close: () => void }) {
  const { brands, setProductId } = useProductContext();
  const [data, set] = useState<{
    launch?: { version: number; checks: string[] };
    channels?: [string, number][];
    steps?: Record<string, boolean>;
    totals?: number[];
    paid: number;
    gross: number;
    partial: boolean;
    events: { at: number; label: string }[];
    creativeCount: number;
    campaignCount: number;
  }>();
  const [busy, wait] = useState(false),
    [error, tell] = useState('');
  const launchForm = useRef<HTMLFormElement>(null);
  const [queued, queue] = useState(false);
  const [saved, confirmSave] = useState(false);
  useEffect(() => {
    if (!queued) return;
    const retry = () => {
      queue(false);
      launchForm.current?.requestSubmit();
    };
    if (navigator.onLine) retry();
    else window.addEventListener('online', retry, { once: true });
    return () => window.removeEventListener('online', retry);
  }, [queued]);
  async function fetchData() {
    wait(true);
    tell('');
    try {
      const r = await authFetch('/api/system_handler?action=mail28', {
        method: 'POST',
        body: JSON.stringify({ op: 'passport', productId: id }),
      });
      if (!r.ok) throw Error();
      set(await r.json());
    } catch {
      tell('Resumo indisponível. Tente novamente.');
    } finally {
      wait(false);
    }
  }
  return (
    <details
      className="hub-panel p-3"
      onToggle={(e) => {
        if (e.currentTarget.open && !data && !busy) void fetchData();
      }}
    >
      <summary className="cursor-pointer">Passaporte do produto</summary>
      <p className="my-3">
        {brands
          .filter((b) => b.productIds?.includes(id))
          .map((b) => b.name)
          .join(', ') || 'Sem marca vinculada'}
      </p>
      {busy && <p>Consultando registros…</p>}
      {error && <button onClick={fetchData}>{error}</button>}
      {data && (
        <div className="space-y-2">
          {data.partial && <p>Amostra parcial · até 200 registros por fonte.</p>}
          <strong>
            {data.gross.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} · {data.paid} pedidos
            pagos
          </strong>
          <p>
            {data.creativeCount} criativos · {data.campaignCount} campanhas
          </p>
          {data.steps && (
            <details open>
              <summary className="cursor-pointer font-semibold">
                Lançamento ·{' '}
                {Math.round(
                  (100 * Object.values(data.steps).filter(Boolean).length) / Object.keys(data.steps).length,
                )}
                % com evidência
              </summary>
              <p className="text-xs">
                Indicadores de cadastro. Teste os links, a compra e a automação antes de publicar.
              </p>
              {Object.entries(data.steps)
                .sort((a, b) => Number(a[1]) - Number(b[1]))
                .map(([label, ok]) => (
                  <p key={label} className={ok ? 'text-emerald-400' : 'text-amber-400'}>
                    {ok ? '✓' : 'Revisar ·'} {label}
                  </p>
                ))}
            </details>
          )}
          {data.totals && !data.partial && (
            <p>
              Pagamentos datados · 7 dias R$ {data.totals[0].toFixed(2)} · anteriores R${' '}
              {data.totals[1].toFixed(2)}
              {data.totals[1] > 0 && data.totals[0] < data.totals[1] * 0.8 && (
                <strong className="block text-amber-400">
                  Queda superior a 20% · confira tráfego e checkout.
                </strong>
              )}
            </p>
          )}
          {data.launch && (
            <form
              ref={launchForm}
              key={data.launch.version}
              onChange={() => confirmSave(false)}
              className="space-y-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!navigator.onLine) {
                  queue(true);
                  return;
                }
                confirmSave(false);
                const checks = new FormData(e.currentTarget).getAll('check');
                wait(true);
                tell('');
                try {
                  const r = await authFetch('/api/system_handler?action=mail28', {
                    method: 'POST',
                    body: JSON.stringify({
                      op: 'launch32',
                      productId: id,
                      version: data.launch?.version,
                      checks,
                    }),
                  });
                  if (!r.ok) throw Error();
                  set({ ...data, launch: await r.json() });
                  confirmSave(true);
                } catch {
                  tell('Não foi possível salvar. Reabra o produto para conferir a versão atual.');
                } finally {
                  wait(false);
                }
              }}
            >
              {queued && (
                <p role="status">
                  Sem rede. Mantenha o painel aberto para enviar as opções ao reconectar.{' '}
                  <button type="button" onClick={() => queue(false)}>
                    Cancelar envio
                  </button>
                </p>
              )}
              {saved && <p role="status">Validação salva.</p>}
              <strong>Validação manual · {data.launch.checks.length}/4</strong>
              {Object.entries({
                research: 'Pesquisa de mercado revisada',
                test: 'Compra e entrega testadas',
                automation: 'Automação de e-mail testada',
                metrics: 'Métricas conferidas',
              }).map(([k, v]) => (
                <label key={k} className="flex gap-2">
                  <input
                    type="checkbox"
                    name="check"
                    value={k}
                    defaultChecked={data.launch?.checks.includes(k)}
                  />
                  {v}
                </label>
              ))}
              <button className="hub-button" disabled={busy}>
                Salvar validação
              </button>
            </form>
          )}
          {!!data.channels?.length && (
            <details>
              <summary>Receita bruta por origem UTM</summary>
              {data.channels.map(([source, n]) => (
                <p key={source} className="break-all">
                  {source} · {(n / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
              ))}
            </details>
          )}
          {data.events.map((e, i) => (
            <p key={i} className="text-xs">
              {new Date(e.at).toLocaleDateString('pt-BR')} · {e.label}
            </p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-3 pt-3 text-primary-400">
        {Object.entries({
          Cadastro: '/products?offerId=' + encodeURIComponent(id),
          'E-mail': '/mail',
          Funis: '/funnels',
          Criativos: '/hub-ads',
          Estratégia: '/studio30',
          Resultados: '/analytics',
        }).map(([label, path]) => (
          <Link
            key={path}
            onClick={() => {
              setProductId(id);
              close();
            }}
            to={path}
          >
            {label} ↗
          </Link>
        ))}
      </div>
    </details>
  );
}
