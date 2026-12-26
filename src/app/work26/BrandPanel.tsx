import { useEffect, useState } from 'react';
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
      <BrandActions key={brand?.id} brand={brand} close={close}/>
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
