import { useMemo, useState, type ReactNode } from 'react';
import { Grid2x2, List, Table2, Star, History, BookmarkPlus, X } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { brl, marginPercent, type CommerceProduct as Product, type InventoryItem } from './contracts';
import { available } from './catalog19';
import './catalog19.css';

const layouts = [
  ['Galeria', Grid2x2],
  ['Lista', List],
  ['Tabela', Table2],
] as const;
type Filter = { search: string; status: string; category: string };
const empty: Filter = { search: '', status: '', category: '' };
type Prefs = { layout: string; stars: string[]; recent: string[]; filters: Filter[] };
const defaults: Prefs = { layout: 'Galeria', stars: [], recent: [], filters: [] };
function load(key: string): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(key) || 'null');
    if (
      Array.isArray(p?.stars) &&
      Array.isArray(p.recent) &&
      Array.isArray(p.filters) &&
      layouts.some(([label]) => label === p.layout)
    )
      return p;
  } catch {
    /* Session only */
  }
  return defaults;
}
function price(p: Product) {
  return p.variants.length ? Math.min(...p.variants.map((v) => v.priceCents)) : 0;
}
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
export function Catalog19({
  products,
  scope,
  balances,
  render,
  preview,
  edit,
}: {
  products: Product[];
  scope: string;
  balances: Map<string, InventoryItem>;
  render: (p: Product, preview: () => void, edit: () => void) => ReactNode;
  preview: (p: Product) => void;
  edit: (p: Product) => void;
}) {
  const key = 'commerce19:' + scope;
  const [prefs, set] = useState(() => load(key));
  const [filter, apply] = useState(empty);
  const [subset, select] = useState('');
  const [compare, choose] = useState<string[]>([]);
  const [sort, order] = useState('default');
  function update(change: Partial<Prefs>) {
    const next = { ...prefs, ...change };
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Session only */
    }
  }
  function visit(p: Product, action: (p: Product) => void) {
    update({ recent: [p.id, ...prefs.recent.filter((id) => id !== p.id)].slice(0, 12) });
    action(p);
  }
  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(),
    [products],
  );
  const rows = useMemo(() => {
    const q = normalize(filter.search);
    const filtered = products.filter(
      (p) =>
        (!subset || (subset === 'stars' ? prefs.stars : prefs.recent).includes(p.id)) &&
        (!filter.status || p.status === filter.status) &&
        (!filter.category || p.category === filter.category) &&
        (!q ||
          normalize(
            [
              p.name,
              p.category,
              p.brand,
              p.productType,
              ...p.variants.flatMap((v) => [v.sku, v.barcode, v.color, v.size]),
            ].join(' '),
          ).includes(q)),
    );
    if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    else if (sort === 'price') filtered.sort((a, b) => price(a) - price(b));
    else if (subset === 'recent')
      filtered.sort((a, b) => prefs.recent.indexOf(a.id) - prefs.recent.indexOf(b.id));
    return filtered;
  }, [products, filter, subset, prefs, sort]);
  const chosen = products.filter((p) => compare.includes(p.id));
  const description = (f: Filter) =>
    [
      f.search,
      f.category,
      ({ active: 'Ativos', archived: 'Arquivados', draft: 'Rascunhos' } as Record<string, string>)[f.status],
    ]
      .filter(Boolean)
      .join(' · ');
  function stock(p: Product) {
    const n = available(p, balances);
    return n === null
      ? p.productType === 'bundle'
        ? 'Kit'
        : p.salesModel === 'affiliate'
          ? 'Parceiro'
          : 'Saldo indisponível'
      : n + ' disponíveis';
  }
  return (
    <div className="catalog19">
      <div className="c19-tools">
        <div className="ecom-search">
          <input
            aria-label="Buscar produto, categoria ou SKU"
            placeholder="Produto, categoria ou SKU"
            value={filter.search}
            onChange={(e) => apply({ ...filter, search: e.target.value })}
          />
        </div>
        <HubSelect
          aria-label="Situação do produto"
          value={filter.status}
          onChange={(e) => apply({ ...filter, status: e.target.value })}
        >
          <option value="">Todas as situações</option>
          <option value="active">Ativos</option>
          <option value="draft">Rascunhos</option>
          <option value="archived">Arquivados</option>
        </HubSelect>
        <HubSelect
          aria-label="Categoria do produto"
          value={filter.category}
          onChange={(e) => apply({ ...filter, category: e.target.value })}
        >
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </HubSelect>
        <HubSelect aria-label="Ordenar catálogo" value={sort} onChange={(e) => order(e.target.value)}>
          <option value="default">Ordem padrão</option>
          <option value="name">Nome A–Z</option>
          <option value="price">Menor preço</option>
        </HubSelect>
        {description(filter) && (
          <button
            className="c19-btn"
            disabled={prefs.filters.some((f) => description(f) === description(filter))}
            onClick={() => update({ filters: [filter, ...prefs.filters].slice(0, 8) })}
          >
            <BookmarkPlus size={15} />
            Salvar filtro
          </button>
        )}
      </div>
      {!!prefs.filters.length && (
        <div className="c19-tools">
          {prefs.filters.map((f, i) => (
            <span key={i}>
              <button
                className="c19-btn"
                onClick={() => {
                  apply(f);
                  select('');
                }}
              >
                {description(f)}
              </button>
              <button
                className="c19-btn"
                aria-label={'Excluir filtro ' + description(f)}
                onClick={() => update({ filters: prefs.filters.filter((x) => x !== f) })}
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="c19-tools">
        <button
          className="c19-btn"
          aria-pressed={subset === 'stars'}
          onClick={() => select(subset === 'stars' ? '' : 'stars')}
        >
          <Star size={15} />
          Favoritos
        </button>
        <button
          className="c19-btn"
          aria-pressed={subset === 'recent'}
          onClick={() => select(subset === 'recent' ? '' : 'recent')}
        >
          <History size={15} />
          Recentes
        </button>
        {(subset || description(filter)) && (
          <button
            className="c19-btn"
            onClick={() => {
              apply(empty);
              select('');
            }}
          >
            Limpar filtros
          </button>
        )}
        <span role="status" className="mr-auto">
          {rows.length} de {products.length}
        </span>
        {layouts.map(([label, Icon]) => (
          <button
            key={label}
            className="c19-btn"
            aria-pressed={prefs.layout === label}
            onClick={() => update({ layout: label })}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>
      {chosen.length > 0 && (
        <section className="hub-panel p-4 mb-4">
          <div className="c19-tools">
            <strong className="mr-auto">Comparação · {chosen.length} de 3</strong>
            <button className="c19-btn" onClick={() => choose([])}>
              Limpar comparação
            </button>
          </div>
          <div className="c19-compare">
            {chosen.map((p) => (
              <div key={p.id}>
                <button className="c19-btn" onClick={() => visit(p, preview)}>
                  {p.name}
                </button>
                <p>{stock(p)}</p>
                {p.variants.map((v) => (
                  <p key={v.id}>
                    {v.sku} · {brl(v.priceCents)} ·{' '}
                    {p.salesModel === 'affiliate'
                      ? (p.affiliateCommissionPercent ?? 0) + '% comissão'
                      : v.priceCents
                        ? marginPercent(v.costCents, v.priceCents).toFixed(1) + '% margem bruta'
                        : 'Sem preço'}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}
      {!rows.length && <p>Nenhum produto encontrado com estes filtros.</p>}
      <div className="c19-rows" data-layout={prefs.layout}>
        {rows.map((p) => {
          const favorite = prefs.stars.includes(p.id);
          const comparing = compare.includes(p.id);
          const show = () => visit(p, preview);
          const manage = () => visit(p, edit);
          return (
            <div key={p.id} className="c19-entry">
              {prefs.layout === 'Tabela' ? (
                <>
                  <button className="c19-btn" onClick={show}>
                    {p.name}
                  </button>
                  <span>{p.category}</span>
                  <span>{stock(p)}</span>
                  <span>A partir de {brl(price(p))}</span>
                  <button className="c19-btn" onClick={manage}>
                    Editar
                  </button>
                </>
              ) : (
                render(p, show, manage)
              )}
              <div className="c19-tools">
                <button
                  className="c19-btn"
                  aria-label={'Favorito ' + p.name}
                  aria-pressed={favorite}
                  onClick={() =>
                    update({
                      stars: favorite ? prefs.stars.filter((id) => id !== p.id) : [p.id, ...prefs.stars],
                    })
                  }
                >
                  <Star size={16} fill={favorite ? 'currentColor' : 'none'} />
                </button>
                <button
                  className="c19-btn"
                  disabled={!comparing && chosen.length >= 3}
                  aria-pressed={comparing}
                  onClick={() => choose(comparing ? compare.filter((id) => id !== p.id) : [...compare, p.id])}
                >
                  Comparar
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function PriceTimeline({ product }: { product: Product }) {
  const log = product.priceHistory ?? [];
  if (!log.length) return null;
  const max = Math.max(1, ...log.map((l) => l.to));
  return (
    <details className="c19-price">
      <summary>Histórico de preços · {log.length} registros recentes</summary>
      {log.map((l, i) => (
        <div key={i}>
          <small>
            {new Date(l.at).toLocaleString('pt-BR')} · {l.sku}
          </small>
          <p>
            {l.from === null ? 'Inicial' : brl(l.from)} → {brl(l.to)}
          </p>
          <span style={{ width: (l.to / max) * 100 + '%' }} />
        </div>
      ))}
    </details>
  );
}
