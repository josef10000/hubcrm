import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, GitBranch, Package } from 'lucide-react';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { growthRequest } from '@/shared/growth/growthApi';
import { HubSelect } from '@/shared/components/HubSelect';
import { dependenciesFor, type DependencyAsset, type DependencySite } from './dependencyModel';

type AssetsList = { assets: DependencyAsset[]; partial: boolean };
type DistributionList = { sites: DependencySite[]; partial: boolean };
export default function DependencyMap({ orgId }: { orgId: string }) {
  const { data: offers, isPending: offersPending } = useOffers();
  const [productId, setProductId] = useState('');
  const assets = useQuery({ queryKey: ['dependency-assets', orgId], queryFn: ({signal}) => growthRequest<AssetsList>(orgId, 'assets-list', undefined, {}, signal), staleTime: 60000 });
  const distribution = useQuery({ queryKey: ['dependency-sites', orgId], queryFn: ({signal}) => growthRequest<DistributionList>(orgId, 'distribution-list', undefined, {}, signal), staleTime: 60000 });
  const selected = offers.find(offer => offer.id === productId) || offers[0];
  const links = useMemo(() => selected ? dependenciesFor(selected, distribution.data?.sites || [], assets.data?.assets || []) : [], [selected, distribution.data, assets.data]);
  const impact=useMemo(()=>{
    const byKey=new Map<string,Set<string>>()
    const keyOf=(link:typeof links[number])=>{
      if(link.href&&/^https?:/i.test(link.href)){try{return 'host:'+new URL(link.href).hostname}catch{return link.id}}
      return link.id
    }
    for(const offer of offers)for(const edge of dependenciesFor(offer,distribution.data?.sites||[],assets.data?.assets||[])){
      const key=keyOf(edge)
      if(!byKey.has(key))byKey.set(key,new Set())
      byKey.get(key)!.add(offer.id)
    }
    return new Map(links.map(link=>[link.id,offers.filter(o=>o.id!==selected?.id&&byKey.get(keyOf(link))?.has(o.id))]))
  },[links,offers,selected,distribution.data,assets.data])
  const attention = links.filter(link => link.attention);
  return <section className="space-y-5" aria-label="Mapa de dependências">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-primary-400">Estrutura da operação</p><h2 className="mt-1 text-xl font-semibold">Mapa de dependências</h2><p className="text-sm text-text-muted">Veja o que está ligado a cada produto e onde uma interrupção pode afetá-lo.</p></div><Link className="text-sm text-primary-400" to="/business?tab=ativos">Gerenciar ativos →</Link></header>
    <div className="flex flex-wrap items-end gap-4"><label className="block min-w-[16rem] flex-1 text-sm">Produto<HubSelect value={selected?.id || ''} onChange={event => setProductId(event.target.value)} className="mt-2 w-full"><option value="">Escolha um produto</option>{offers.map(offer => <option value={offer.id} key={offer.id}>{offer.name}</option>)}</HubSelect></label><span className="text-xs text-text-muted">{links.length} relações encontradas</span></div>
    {(offersPending || assets.isPending || distribution.isPending) && <p role="status" className="text-sm text-text-muted">Carregando relações cadastradas…</p>}
    {(assets.isError || distribution.isError) && <p role="alert" className="text-sm text-amber-400">Algumas fontes não puderam ser lidas. O mapa pode estar incompleto.</p>}
    {(assets.data?.partial || distribution.data?.partial) && <p role="status" className="text-sm text-amber-400">Lista parcial de ativos ou sites. Algumas relações podem não aparecer.</p>}
    {!selected && !offersPending ? <div className="hub-panel p-6 text-sm">Cadastre um produto para ver suas páginas, funis, sites e ativos relacionados. <Link className="text-primary-400" to="/products">Abrir produtos →</Link></div> : selected && <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="hub-panel flex flex-col items-start gap-3 p-5"><span className="rounded-xl bg-primary-500/15 p-3 text-primary-400"><Package size={23}/></span><p className="text-xs text-text-muted">Produto central</p><h3 className="text-lg font-semibold">{selected.name}</h3><Link to={'/products?offerId=' + encodeURIComponent(selected.id)} className="text-sm text-primary-400">Abrir cadastro →</Link></div>
      <div className="space-y-2">{links.map(link => <div key={link.id} className="hub-panel flex flex-wrap items-center gap-3 p-4"><GitBranch size={17} className="shrink-0 text-primary-400"/><div className="min-w-0 flex-1"><p className="break-words font-medium">{link.label}</p><p className="text-xs text-text-muted">{link.kind} · {link.relationship}</p> {!!impact.get(link.id)?.length&&<details><summary className="text-sm text-amber-400">Impacto possível em mais {impact.get(link.id)?.length} produto(s)</summary><p className="text-xs">Mesmo domínio ou vínculo cadastrado</p>{impact.get(link.id)?.map(o=><button type="button" className="block py-1 text-primary-400" key={o.id} onClick={()=>setProductId(o.id)}>{o.name}</button>)}</details>}{link.attention && <p className="mt-1 flex items-center gap-1 text-xs text-amber-400"><AlertTriangle size={13}/>{link.attention}</p>}</div>{link.href && (link.href.startsWith('/') ? <Link className="text-primary-400" aria-label={'Abrir ' + link.label} to={link.href}><ArrowUpRight size={17}/></Link> : <a className="text-primary-400" aria-label={'Abrir ' + link.label} href={link.href} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={17}/></a>)}</div>)}{!links.length && !assets.isPending && !distribution.isPending && <div className="hub-panel p-5 text-sm text-text-muted">Ainda não há vínculos cadastrados para este produto. Vincule um funil ou página no produto e associe sites e ativos a ele.</div>}</div>
    </div>}
    {!!attention.length && <p className="text-xs text-amber-400">{attention.length} vínculo(s) requerem atenção. A indicação usa apenas estados cadastrados e não verifica disponibilidade ao vivo.</p>}
    <p className="text-xs text-text-muted">“Vínculo cadastrado” vem dos dados do produto, site ou ativo. “Domínio correspondente” compara o endereço do ativo com os links do produto e pode exigir confirmação.</p>
  </section>;
}
