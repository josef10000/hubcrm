import BrandPanel from './BrandPanel';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Package, Users, Images, Bot } from 'lucide-react';
import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useCRM } from '@crm';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { type Kind26, useProductContext } from '@/shared/context26';
import { HubSelect } from '@/shared/components/HubSelect';
type Row = { id: string; name: string; note: string; offer?: string };
const kinds = [
  ['product', 'Produtos', Package],
  ['client', 'Clientes', Users],
  ['campaign', 'Criativos', Images],
  ['agent', 'Agentes', Bot],
] as const;
export default function Drawer({ kind, id, close }: { kind: Kind26; id: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { clients, offers = [] } = useCRM();
  const { orgId, isOwner, can } = useOrgQueryScope();
  const { productId, setProductId } = useProductContext();
  const hidden = useHubPrivacy();
  const [tab, change] = useState(kind);
  const [current, pick] = useState(id);
  const [data, load] = useState<Row[]>([]);
  const [message, tell] = useState('');
  const canViewCreatives = can('MANAGE_CLIENTS') || can('MANAGE_LEADS');
  const enabled = tab === 'agent' ? isOwner : canViewCreatives;
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  useEffect(() => {
    let live = true;
    if (!orgId || hidden || !enabled || (tab !== 'agent' && tab !== 'campaign')) return;
    tell('Consultando…');
    async function read() {
      if (!orgId) return [];
      if (tab === 'agent') {
        const feed = await getDoc(doc(db, 'organizations', orgId, 'agent_office', 'runtime'));
        const agents = feed.data()?.agents;
        if (!Array.isArray(agents)) return [];
        return agents.map((a) => ({
          id: String(a.id),
          name: String(a.name),
          note: String(a.task || a.role || 'Sem tarefa registrada'),
        }));
      }
      const ref = collection(db, 'organizations', orgId, 'hubads_creatives');
      const group = await getDocs(query(ref, limit(100)));
      const docs = group.docs.slice();
      if (id && kind === 'campaign' && !id.includes('/') && !docs.some((d) => d.id === id)) {
        const item = await getDoc(doc(ref, id));
        if (item.exists()) docs.unshift(item);
      }
      return docs.map((d) => ({
        id: d.id,
        name: String(d.data().title || 'Peça'),
        note: String(d.data().status || 'Sem estado'),
        offer: d.data().productId,
      }));
    }
    read()
      .then((rows) => {
        if (live) {
          load(rows);
          tell('');
        }
      })
      .catch(() => {
        if (live) tell('Não foi possível carregar os registros.');
      });
    return () => {
      live = false;
    };
  }, [orgId, tab, hidden, enabled, kind, id]);
  const rows: Row[] =
    tab === 'product'
      ? offers.map((o) => ({
          id: o.id,
          name: o.name,
          note:
            (o.type === 'SINGLE' ? 'Pagamento único' : 'Assinatura') +
            (can('MANAGE_FINANCE')
              ? ' · ' + Number(o.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
              : ''),
        }))
      : tab === 'client'
        ? clients.map((c) => ({
            id: c.id,
            name: c.name,
            note: [c.status, c.plan, c.leadSource].filter(Boolean).join(' · '),
            offer: c.offerId,
          }))
        : data;
  const row = rows.find((r) => r.id === current);
  const offer = tab === 'product' ? row : offers.find((o) => o.id === row?.offer);
  const link =
    tab === 'product'
      ? '/products?context=' + encodeURIComponent(current)
      : tab === 'client'
        ? '/projects'
        : tab === 'agent'
          ? '/workspace/office'
          : '/hub-ads?creativeId=' + encodeURIComponent(current);
  return (
    <dialog
      ref={ref}
      className="detail26"
      aria-label="Contexto e detalhes"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="flex min-h-full flex-col gap-5 p-6">
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Contexto e detalhes</h2>
          <button type="button" aria-label="Fechar detalhes" onClick={close} className="p-2">
            <X size={19} />
          </button>
        </header>
        {hidden ? (
          <p>Informações ocultas pelo modo privacidade.</p>
        ) : (
          <>
            {isOwner&&<BrandPanel product={tab==='product'?current:''} close={close}/>}
            <nav className="grid grid-cols-2 gap-1">
              {kinds
                .filter(([k]) =>
                  k === 'agent' ? isOwner : k === 'campaign' ? canViewCreatives : true,
                )
                .map(([k, label, Icon]) => (
                  <button
                    key={k}
                    className="flex gap-2 items-center rounded-xl p-3 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
                    aria-pressed={tab === k}
                    onClick={() => {
                      change(k);
                      pick(k === 'product' ? productId : '');
                      load([]);
                      tell('');
                    }}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
            </nav>
            {message ? (
              <p role="status">{message}</p>
            ) : !!rows.length ? (
              <HubSelect
                aria-label="Escolher registro"
                className="w-full"
                value={row?.id || ''}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">Escolher registro</option>
                {rows.map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.name}
                  </option>
                ))}
              </HubSelect>
            ) : (
              <p>Nenhum registro disponível nesta conta.</p>
            )}
            {tab === 'campaign' && rows.length >= 100 && <small>Até 100 peças. Veja todas em Criativos.</small>}
            {row && (
              <section className="hub-panel space-y-3 break-words p-4">
                <h3 className="text-xl font-semibold">{row.name}</h3>
                <p className="text-text-muted">{row.note}</p>
                {offer && (
                  <>
                    <p>
                      {tab !== 'product' && offer.name + ' · '}
                      {clients.filter((c) => c.offerId === offer.id).length} clientes vinculados na sua base
                    </p>
                    <button
                      className="rounded-lg bg-primary-500 p-3 font-semibold text-black"
                      onClick={() => {
                        setProductId(offer.id);
                        close();
                      }}
                    >
                      Usar produto nas demais telas
                    </button>
                  </>
                )}
                <Link className="block text-primary-400" onClick={close} to={link}>
                  Abrir {tab === 'client' ? 'Projetos' : tab === 'agent' ? 'Escritório' : 'detalhes'} →
                </Link>
              </section>
            )}
            <p className="text-sm text-text-muted">
              O produto acompanha Resultados, Financeiro, Funis, Criativos e Projetos neste espaço. Os demais
              painéis mantêm seus próprios filtros.
            </p>
            {productId && (
              <button
                className="text-primary-400"
                onClick={() => {
                  setProductId('');
                  close();
                }}
              >
                Voltar à empresa inteira
              </button>
            )}
            {isOwner && (
              <Link
                onClick={close}
                className="mt-auto flex items-center gap-2 text-primary-400"
                to="/chat?assistant=davinci"
              >
                <Bot /> Conversar com DaVinci →
              </Link>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
