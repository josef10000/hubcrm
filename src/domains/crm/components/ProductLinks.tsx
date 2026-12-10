import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import type { Offer } from '@/types';
import { safeProductUrl } from '@/shared/products/productConfiguration';

export function ProductLinks({ offer }: { offer: Offer }) {
  const config = offer.productConfig;
  if (!config) return null;
  const links = [
    { label: config.kind === 'software' || config.kind === 'micro_saas' ? 'Abrir aplicativo' : 'Abrir produto', url: config.appUrl },
    { label: 'Página de vendas', url: config.salesPageUrl },
    { label: 'Checkout externo', url: config.externalCheckoutUrl },
    { label: 'Suporte', url: config.supportUrl },
  ].map(item => ({ ...item, url: safeProductUrl(item.url) })).filter(item => item.url);
  return <div className="mb-4 space-y-2">
    <div className="flex flex-wrap gap-2">{links.map(item => <a key={item.label} href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300/15 bg-teal-400/5 px-2.5 py-2 text-xs text-teal-600 hover:bg-teal-400/10 dark:text-teal-200"><ExternalLink size={12}/>{item.label}</a>)}</div>
    {config.linkedFunnelId && <Link to={'/funnels/'+encodeURIComponent(config.linkedFunnelId)} className="inline-block text-xs text-indigo-400">Abrir funil vinculado →</Link>}
    {(safeProductUrl(config.deliveryUrl) || safeProductUrl(config.thankYouUrl) || config.materials?.length > 0) && <details className="text-xs text-slate-400">
      <summary className="cursor-pointer py-1">Entrega e materiais internos</summary>
      <div className="mt-2 flex flex-col items-start gap-2">
        {safeProductUrl(config.deliveryUrl) && <a href={safeProductUrl(config.deliveryUrl)} target="_blank" rel="noopener noreferrer" className="text-teal-500">Conferir destino da entrega ↗</a>}
        {safeProductUrl(config.thankYouUrl) && <a href={safeProductUrl(config.thankYouUrl)} target="_blank" rel="noopener noreferrer" className="text-teal-500">Página de obrigado ↗</a>}
        {(config.materials || []).filter(item => safeProductUrl(item.url)).map(item => <a key={item.id} href={safeProductUrl(item.url)} target="_blank" rel="noopener noreferrer" className="text-teal-500">{item.title} ↗</a>)}
      </div>
    </details>}
    <p className="text-xs text-slate-500">{config.deliveryMethod === 'link' ? 'Entrega por link após pagamento' : config.deliveryMethod === 'manual' ? 'Liberação manual' : 'Ativação aguardando integração'}</p>
  </div>;
}
