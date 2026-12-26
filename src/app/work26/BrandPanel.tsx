import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCRM } from '@crm';
import { authFetch } from '@/lib/authFetch';
import { useProductContext, type Brand30 } from '@/shared/context26';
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
      {brand ? (
        <Portfolio key={brand.id + ':' + brand.revision30} brand={brand} />
      ) : (
        <Link onClick={close} to="/audience">
          Gerenciar marcas →
        </Link>
      )}
      {product && <Passport key={product} id={product} close={close} />}
    </section>
  );
}
function Portfolio({ brand }: { brand: Brand30 }) {
  const { offers = [] } = useCRM();
  const { refreshBrands } = useProductContext();
  const [error, tell] = useState(''),
    [busy, wait] = useState(false);
  return (
    <details className="hub-panel p-3">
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
            const response = await authFetch('/api/system_handler?action=mail28', {
              method: 'POST',
              body: JSON.stringify({
                op: 'portfolio',
                brandId: brand.id,
                revision: brand.revision30 || 0,
                goal: Number(data.get('goal')),
                productIds: data.getAll('offers'),
              }),
            });
            if (!response.ok) throw Error();
            await refreshBrands();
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
        <button disabled={busy || !offers.length} className="hub-button">
          Salvar vínculos e meta
        </button>
        <p role="status">{error}</p>
      </form>
    </details>
  );
}
function Passport({ id, close }: { id: string; close: () => void }) {
  const { brands, setProductId } = useProductContext();
  const [data, set] = useState<{
    paid: number;
    gross: number;
    partial: boolean;
    events: { at: number; label: string }[];
    creativeCount: number;
    campaignCount: number;
  }>();
  const [busy, wait] = useState(false),
    [error, tell] = useState('');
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
          {data.events.map((e, i) => (
            <p key={i} className="text-xs">
              {new Date(e.at).toLocaleDateString('pt-BR')} · {e.label}
            </p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-3 pt-3 text-primary-400">
        {Object.entries({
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
