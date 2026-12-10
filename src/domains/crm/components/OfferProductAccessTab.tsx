import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import type { Offer, FunnelBlueprint, ProductConfiguration } from '@/types';
import { defaultProductConfiguration } from '@/shared/products/productConfiguration';
import { useCRM } from '@crm';
import { funnelService } from '@/services/funnelService';
import { HubSelect } from '@/shared/components/HubSelect';

const fieldClass = 'w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/60';
type Props = { formData: Partial<Offer>; setFormData: Dispatch<SetStateAction<Partial<Offer>>> };

export function OfferProductAccessTab({ formData, setFormData }: Props) {
  const config = { ...defaultProductConfiguration(), ...formData.productConfig };
  const { effectiveOrgId } = useCRM();
  const [funnels, setFunnels] = useState<FunnelBlueprint[]>([]);
  const [funnelError, setFunnelError] = useState(false);
  useEffect(() => {
    if (!effectiveOrgId) return;
    let active = true;
    void funnelService.getFunnels(effectiveOrgId).then(items => { if (active) setFunnels(items); }).catch(() => { if (active) setFunnelError(true); });
    return () => { active = false; };
  }, [effectiveOrgId]);
  function update<Key extends keyof ProductConfiguration>(key: Key, value: ProductConfiguration[Key]) {
    setFormData(previous => ({ ...previous, productConfig: { ...defaultProductConfiguration(), ...previous.productConfig, [key]: value } }));
  }
  const urlInput = (key: 'salesPageUrl' | 'appUrl' | 'externalCheckoutUrl' | 'thankYouUrl' | 'supportUrl' | 'deliveryUrl', label: string) => <label className="block space-y-1.5 text-xs text-slate-300">{label}<input type="url" maxLength={2048} className={fieldClass} value={config[key]} onChange={event => update(key, event.target.value)} placeholder="https://"/></label>;
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1.5 text-xs text-slate-300">Formato do produto<HubSelect className={fieldClass} value={config.kind} onChange={event => update('kind', event.target.value as ProductConfiguration['kind'])}><option value="digital">Produto digital</option><option value="course">Curso</option><option value="software">Software</option><option value="micro_saas">Micro SaaS</option><option value="other">Outro produto</option></HubSelect></label>
      <label className="space-y-1.5 text-xs text-slate-300">Nicho<input className={fieldClass} maxLength={160} value={config.businessNiche} onChange={event => update('businessNiche', event.target.value)}/></label>
    </div>
    <section className="space-y-3 rounded-2xl border border-white/10 p-4"><h3 className="text-sm font-semibold">Páginas e acesso</h3>
      {urlInput('salesPageUrl', 'Página de vendas')}
      {urlInput('appUrl', 'Produto publicado / aplicativo')}
      {urlInput('externalCheckoutUrl', 'Checkout externo (opcional)')}
      {urlInput('thankYouUrl', 'Página de obrigado')}
      {urlInput('supportUrl', 'Suporte / documentação')}
      <p className="text-xs text-slate-400">O checkout externo tem seu próprio pagamento e confirmação. O link do checkout do Hub continua disponível na lista de produtos.</p>
    </section>
    <section className="space-y-3 rounded-2xl border border-white/10 p-4"><h3 className="text-sm font-semibold">Plano e entrega</h3>
      <label className="block space-y-1.5 text-xs text-slate-300">Nome do plano<input className={fieldClass} maxLength={160} value={config.planName} onChange={event => update('planName', event.target.value)}/></label>
      {formData.type === 'SUBSCRIPTION' && <label className="block space-y-1.5 text-xs text-slate-300">Periodicidade da assinatura<HubSelect className={fieldClass} value={config.billingInterval} onChange={event => update('billingInterval', event.target.value as ProductConfiguration['billingInterval'])}><option value="monthly">Mensal</option><option value="yearly">Anual</option></HubSelect><span className="block text-slate-400">O preço na aba Geral é o valor de cada período deste plano.</span></label>}
      <label className="block space-y-1.5 text-xs text-slate-300">Forma de entrega<HubSelect className={fieldClass} value={config.deliveryMethod} onChange={event => update('deliveryMethod', event.target.value as ProductConfiguration['deliveryMethod'])}><option value="manual">Liberação manual</option><option value="link">Link após pagamento aprovado</option><option value="invite">Convite para criar conta</option><option value="license">Licença de software</option><option value="api">Ativação pela API do software</option></HubSelect></label>
      {urlInput('deliveryUrl', 'Link de entrega ao comprador')}
      <label className="block space-y-1.5 text-xs text-slate-300">Instruções de primeiro acesso<textarea rows={4} maxLength={2000} className={fieldClass} value={config.instructions} onChange={event => update('instructions', event.target.value)}/></label>
      {['api','invite','license'].includes(config.deliveryMethod) && <><label className="block space-y-1.5 text-xs text-slate-300">Referência da integração<input className={fieldClass} maxLength={160} value={config.integrationKey} onChange={event => update('integrationKey', event.target.value)} placeholder="Ex.: meu-software-producao"/></label><p className="text-xs text-amber-200">Aguardando integração para provisionar contas, convites ou licenças. Use uma referência aqui e cadastre credenciais no servidor.</p></>}
    </section>
    <section className="space-y-3 rounded-2xl border border-white/10 p-4"><h3 className="text-sm font-semibold">Materiais de apoio internos</h3>
      {config.materials.map((material, index) => <div key={material.id} className="space-y-2 rounded-xl bg-white/5 p-3">
        <input aria-label={'Título do material '+(index+1)} maxLength={160} className={fieldClass} value={material.title} placeholder="Título" onChange={event => update('materials', config.materials.map(item => item.id === material.id ? {...item,title:event.target.value} : item))}/>
        <div className="flex gap-2"><input aria-label={'Link do material '+(index+1)} type="url" className={fieldClass} value={material.url} placeholder="https://" onChange={event => update('materials', config.materials.map(item => item.id === material.id ? {...item,url:event.target.value} : item))}/><button type="button" aria-label={'Remover material '+(index+1)} className="rounded-lg p-2 text-rose-300" onClick={() => update('materials', config.materials.filter(item => item.id !== material.id))}><Trash2 size={16}/></button></div>
      </div>)}
      <button type="button" disabled={config.materials.length >= 30} className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-xs" onClick={() => update('materials', [...config.materials,{id:crypto.randomUUID(),title:'',url:''}])}><Plus size={14}/>Adicionar material</button>
    </section>
    <label className="block space-y-1.5 text-xs text-slate-300">Funil operacional<HubSelect className={fieldClass} value={config.linkedFunnelId} onChange={event => update('linkedFunnelId', event.target.value)}><option value="">Sem funil vinculado</option>{config.linkedFunnelId && !funnels.some(item => item.id === config.linkedFunnelId) && <option value={config.linkedFunnelId}>Funil vinculado</option>}{funnels.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</HubSelect>{funnelError && <span className="text-amber-200">Não foi possível carregar os funis. O vínculo atual será preservado.</span>}</label>
    {formData.id && <Link to={'/operation-desk?product='+encodeURIComponent(formData.id)} className="inline-block text-xs text-teal-300">Abrir checklists de lançamento</Link>}
  </div>;
}
