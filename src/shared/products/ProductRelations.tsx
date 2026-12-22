import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { db } from '@/lib/firebase';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import type { Offer } from '@/types';
import { productRelation, type RelationKind } from './productContextModel';

const names = {
  funnels: 'Funil', ideas: 'Ideia', hubads_creatives: 'Criativo', icps: 'Perfil de cliente',
  offer_blueprints: 'Oferta', operation_approvals: 'Aprovação', launch_plans: 'Lançamento',
};
export function ProductRelations({ offer, withStages }: { offer: Offer; withStages?: boolean }) {
  const { orgId, uid, can } = useOrgQueryScope();
  const kinds: RelationKind[] = ['funnels', 'ideas'];
  if (can('MANAGE_CLIENTS') || can('MANAGE_LEADS')) kinds.push('icps','hubads_creatives');
  if (can('MANAGE_CLIENTS')) kinds.push('offer_blueprints');
  if (can('MANAGE_SETTINGS')) kinds.push('operation_approvals','launch_plans');
  const relations = useQuery({
    queryKey: ['product-relations',orgId,uid,kinds,offer.id,offer.icpId,offer.productConfig?.linkedFunnelId],
    enabled: !!orgId && !!uid, staleTime: 120000,
    queryFn: async () => {
      const results = await Promise.allSettled(kinds.map(async kind => {
        const ref = collection(db,'organizations',orgId!,kind);
        const filters = ['icps','ideas','funnels'].includes(kind) ? [] : [where('productId','==',offer.id)];
        const snapshot = await getDocs(query(ref, ...filters, limit(61)));
        return { partial: snapshot.size > 60 || snapshot.metadata.fromCache,
          rows: snapshot.docs.slice(0,60).map(doc => productRelation(offer,kind,doc.id,doc.data())).filter(row => row !== null) };
      }));
      return { partial: results.some(r => r.status === 'rejected' || r.value.partial),
        rows: results.flatMap(r => r.status === 'fulfilled' ? r.value.rows : []).sort((a,b) => (b.at || 0)-(a.at || 0)) };
    },
  });
  return <section className="hub-panel p-5">
    <h3 className="font-semibold">Vínculos e atividade recente</h3>
    <p className="mt-1 text-xs text-text-muted">Registros relacionados por identificador, ordenados pela última data disponível.</p>
    {relations.isPending && <p role="status">Buscando vínculos…</p>}
    {(relations.data?.partial || relations.isError) && <p className="mt-2 text-sm text-amber-500" role="status">Consulta parcial. Uma fonte está indisponível, em cache ou excedeu o limite de 60 registros.</p>}
    {relations.data && !relations.data.rows.length && <p className="mt-3 text-sm text-text-muted">Nenhum vínculo encontrado nas fontes consultadas.</p>}
    <div className="mt-3 divide-y divide-current/10">{relations.data?.rows.map(row =>
      <Link key={row.kind+':'+row.id} to={row.href} target={row.kind === 'ideas' ? '_blank' : undefined}
        rel="noopener noreferrer" className="flex flex-wrap items-center gap-3 py-3 text-sm hover:text-primary-400">
        <span className="w-32 text-xs text-text-muted">{names[row.kind]}</span>
        <span className="min-w-32 flex-1 break-words">{row.name}{withStages && row.stages?.map((s,i)=><small key={i} className="block text-text-muted">{s}</small>)}</span>
        {row.at && <span className="text-xs text-text-muted">{new Date(row.at).toLocaleDateString('pt-BR')}</span>} →
      </Link>)}</div>
  </section>;
}
