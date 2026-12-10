import { useState, type Dispatch, type SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import type { FunnelDataSource, FunnelNode, FunnelProductCategory } from '@/types';
import type { FunnelDataRecord } from '../data/catalogTypes';
import { recordsForNode, sourcesForNode } from '../data/bindingOptions';
import { resolveFunnelNode } from '../data/resolveFunnelData';
import { safeProductUrl } from '@/shared/products/productConfiguration';
import { HubSelect } from '@/shared/components/HubSelect';

interface Props {
  node: FunnelNode;
  records: FunnelDataRecord[];
  loadedSources: ReadonlySet<FunnelDataSource>;
  errors: Partial<Record<FunnelDataSource, string>>;
  truncatedSources: FunnelDataSource[];
  onDraftChange: Dispatch<SetStateAction<FunnelNode | null>>;
  onInspectSubFunnel(id?: string): void;
}
const fieldClass = 'w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-teal-300/50';

function detach(node: FunnelNode): FunnelNode {
  const { dataBinding, offerId, creativeId, icpId, linkedFunnelId, linkedFunnelTitle, ...manual } = node;
  return manual;
}

export function FunnelDataBindingEditor({ node, records, loadedSources, errors, truncatedSources, onDraftChange, onInspectSubFunnel }: Props) {
  const [search, setSearch] = useState('');
  const projection = resolveFunnelNode(node, records, loadedSources);
  const options = recordsForNode(node, records);
  const visibleOptions = options.filter(record => (record.title + ' ' + (record.description || '')).toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')) || record.key === projection.record?.key);
  const sources = sourcesForNode(node);
  if (!sources.length) return null;
  const pending = sources.some(source => !loadedSources.has(source) && !errors[source]);
  const failed = sources.filter(source => errors[source]);
  const changeCategory = (category: FunnelProductCategory) => onDraftChange(previous => previous ? { ...detach(previous), productCategory: category } : null);
  function choose(key: string) {
    const record = records.find(item => item.key === key);
    onDraftChange(previous => {
      if (!previous) return null;
      const manual = detach(previous);
      if (!record) return manual;
      return {
        ...manual,
        dataBinding: { source: record.source, id: record.id, ...(record.variantId ? {variantId:record.variantId} : {}) },
        ...(record.category ? {productCategory:record.category} : {}),
        ...(record.source === 'offers' ? { offerId: record.id } : {}),
        ...(record.source === 'icps' ? { icpId: record.id } : {}),
        ...(record.source === 'creatives' ? { creativeId: record.id } : {}),
        ...(record.source === 'funnels' ? { linkedFunnelId: record.id } : {}),
      };
    });
  }
  return <section className="space-y-3 rounded-2xl border border-teal-300/15 bg-teal-300/[0.03] p-3" aria-label="Vínculo com dados reais">
    <h3 className="text-xs font-semibold text-teal-200">Dados do Hub Central</h3>
    {node.type === 'offer' && <label className="block space-y-1 text-xs text-slate-400">Categoria do produto<HubSelect className={fieldClass} value={node.productCategory || (node.subType.startsWith('affiliate_') ? 'affiliate' : 'digital')} onChange={event => changeCategory(event.target.value as FunnelProductCategory)}><option value="physical">Físico</option><option value="digital">Digital / software</option><option value="affiliate">Afiliado</option></HubSelect></label>}
    <label className="block space-y-1 text-xs text-slate-400">Buscar cadastro<input className={fieldClass} value={search} onChange={event => setSearch(event.target.value)} placeholder="Nome do produto, página ou cadastro…"/></label>
    <label className="block space-y-1 text-xs text-slate-400">{node.type === 'offer' ? 'Produto cadastrado' : 'Cadastro vinculado'}<HubSelect className={fieldClass} value={projection.record?.key || (projection.bindingState !== 'unbound' ? '__unavailable' : '')} onChange={event => choose(event.target.value)}>
      <option value="">Sem vínculo · preenchimento manual</option>
      {projection.bindingState !== 'unbound' && !projection.record && <option value="__unavailable" disabled>{projection.bindingState === 'loading' ? 'Aguardando cadastro vinculado…' : 'Cadastro indisponível · selecione outro'}</option>}
      {visibleOptions.map(record => <option key={record.key} value={record.key}>{record.title}</option>)}
    </HubSelect></label>
    {pending && <p role="status" className="text-xs text-slate-400">Carregando cadastros disponíveis…</p>}
    {!pending && !options.length && <p className="text-xs text-slate-400">Nenhum cadastro disponível para este bloco e categoria.</p>}
    {failed.map(source => <p key={source} role="alert" className="text-xs text-amber-200">{errors[source]}</p>)}
    {sources.some(source => truncatedSources.includes(source)) && <p className="text-xs text-amber-200">A lista mostra os registros mais recentes. Cadastros fora deste lote precisam ser carregados pelo vínculo existente.</p>}
    {projection.record && <div className="space-y-2 border-t border-white/10 pt-3">
      <p className="text-xs font-semibold text-white">{projection.record.title}</p>
      {projection.record.description && <p className="line-clamp-3 text-xs text-slate-400">{projection.record.description}</p>}
      {projection.record.price !== undefined && <p className="text-xs text-teal-200">{projection.record.price.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}{projection.record.planLabel ? ' · '+projection.record.planLabel : ''}</p>}
      <div className="flex flex-wrap gap-2">
        {projection.record.targetPath?.startsWith('/') && !projection.record.targetPath.startsWith('//') && <Link to={projection.record.targetPath} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-300">Abrir cadastro ↗</Link>}
        {(projection.record.links || []).filter(item => safeProductUrl(item.url)).map(item => <a key={item.label} href={safeProductUrl(item.url)} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-300">{item.label} ↗</a>)}
        {projection.record.source === 'funnels' && <button type="button" onClick={() => onInspectSubFunnel(projection.record?.id)} className="text-xs text-indigo-300">Visualizar subfunil</button>}
      </div>
      <p className="text-[10px] text-slate-500">Nome, preço e links acompanham o cadastro original. Edite suas informações pela opção Abrir cadastro.</p>
    </div>}
    {projection.bindingState !== 'unbound' && <button type="button" onClick={() => choose('')} className="text-xs text-slate-400 hover:text-white">Desvincular cadastro</button>}
  </section>;
}
