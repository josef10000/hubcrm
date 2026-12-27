import FiscalBridge188 from '@/shared/components/FiscalBridge188';
import { useState, useEffect } from 'react';
import { AlertTriangle, Check, CircleDollarSign } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { brl, cents, type CommerceChannelSettings, type CommerceProduct, type CommerceOrder, type CommerceData, type VariantStock } from './contracts';
import { isSettled, netOrderRevenue, orderContribution, productTotals } from './orderEconomics';

export const channelOptions = [
  { id: 'loja-propria', name: 'Loja própria' }, { id: 'instagram', name: 'Instagram' }, { id: 'facebook', name: 'Facebook' },
  { id: 'tiktok', name: 'TikTok' }, { id: 'kwai', name: 'Kwai' }, { id: 'pinterest', name: 'Pinterest' },
  { id: 'youtube', name: 'YouTube' }, { id: 'blog', name: 'Blog' }, { id: 'whatsapp', name: 'WhatsApp' },
  { id: 'afiliado', name: 'Afiliado' }, { id: 'marketplace', name: 'Marketplace' }, { id: 'venda-direta', name: 'Venda direta' },
  { id: 'outro', name: 'Outro' },
];
const emptyChannel = (id: string, name: string): CommerceChannelSettings => ({ id, name, marketplacePercent: 0, paymentPercent: 0, taxPercent: 0, packingCents: 0, shippingSubsidyCents: 0, returnRatePercent: 0, updatedAt: Date.now() });
function channelFor(order: CommerceOrder, settings: CommerceChannelSettings[]) {
  const id = normalizeChannelId(order.channel);
  return settings.find(item => item.id === id) || emptyChannel(id || 'outro', order.channel || 'Outro');
}
function normalizeChannelId(name: string) { return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 80); }
export function priceForChannel(variant: VariantStock, channelName: string) { return variant.channelPrices?.[normalizeChannelId(channelName)] ?? variant.priceCents; }
export function PricingPanel({ data, onSaveChannel, onSaveVariant }: { data: CommerceData; onSaveChannel: (settings: CommerceChannelSettings) => void; onSaveVariant: (product: CommerceProduct, variant: VariantStock, channelId: string, priceCents: number) => void }) {
  const [channelId, setChannelId] = useState(channelOptions[0].id);
  const currentOption = channelOptions.find(item => item.id === channelId) || channelOptions[0];
  const stored = data.channelSettings.find(item => item.id === channelId);
  const [config, setConfig] = useState<CommerceChannelSettings>(emptyChannel(channelId, currentOption.name));
  const [targetMargin, setTargetMargin] = useState('30');
  const variants = data.products.filter(product => product.status === 'active').flatMap(product => product.variants.map(variant => ({ product, variant })));
  const [variantKey, setVariantKey] = useState('');
  const [channelPriceInput, setChannelPriceInput] = useState('');
  useEffect(() => { setConfig(stored || emptyChannel(channelId, currentOption.name)); }, [channelId, currentOption.name, stored]);
  useEffect(() => { if (!variants.some(item => item.product.id + ':' + item.variant.id === variantKey)) setVariantKey(variants[0] ? variants[0].product.id + ':' + variants[0].variant.id : ''); }, [variants, variantKey]);
  useEffect(() => { const item = variants.find(row => row.product.id + ':' + row.variant.id === variantKey); setChannelPriceInput(item ? (priceForChannel(item.variant, currentOption.name) / 100).toFixed(2).replace('.', ',') : ''); }, [variantKey, channelId, data.products]);
  const selected = variants.find(item => item.product.id + ':' + item.variant.id === variantKey);
  const affiliate = selected?.product.salesModel === 'affiliate';
  const costCents = affiliate ? 0 : selected?.variant.costCents || 0;
  const priceCents = cents(channelPriceInput || 0);
  const recognizedItemRevenue = affiliate ? Math.round(priceCents * (selected?.product.affiliateCommissionPercent || 0) / 100) : priceCents;
  const targetRate = Math.min(90, Math.max(0, Number(targetMargin) || 0)) / 100;
  const variableRate = (config.marketplacePercent + config.paymentPercent + config.taxPercent + config.returnRatePercent) / 100;
  const denominator = 1 - targetRate - variableRate;
  const suggestedCents = denominator > 0 && !affiliate ? Math.ceil((costCents + config.packingCents + config.shippingSubsidyCents) / denominator) : 0;
  const currentContribution = recognizedItemRevenue - costCents - Math.round(recognizedItemRevenue * (config.marketplacePercent + config.paymentPercent + config.taxPercent) / 100) - config.packingCents - config.shippingSubsidyCents - Math.round(recognizedItemRevenue * config.returnRatePercent / 100);
  const setPercent = (key: 'marketplacePercent' | 'paymentPercent' | 'taxPercent' | 'returnRatePercent', value: string) => setConfig(row => ({ ...row, [key]: Math.min(100, Math.max(0, Number(value) || 0)) }));
  const channelOrders = data.orders.filter(order => normalizeChannelId(order.channel) === channelId && isSettled(order));
  const channelProfit = channelOrders.reduce((sum, order) => sum + orderContribution(order, config), 0);
  const channelRevenue = channelOrders.reduce((sum, order) => sum + netOrderRevenue(order), 0);
  const byProduct = productTotals(data.orders);
  const knownOrders = data.orders.filter(order => isSettled(order));
  const channels = [...new Set([...channelOptions.map(item => item.name), ...data.orders.map(order => order.channel)])];
  return <section className="ecom-section">
    <div className="ecom-section-heading"><div><span className="ecom-eyebrow">MARGEM E RESULTADO</span><h2>Preço real por canal</h2><p>Configure taxas por canal e estime a contribuição depois de custo, impostos, embalagem, frete subsidiado e devoluções.</p></div></div>
    <div className="ecom-pricing-grid">
      <div className="ecom-panel ecom-price-calculator">
        <div className="ecom-panel-heading"><div><h3>Simulador por canal</h3><p>As configurações ficam salvas neste espaço de trabalho.</p></div><CircleDollarSign size={19}/></div>
        <label className="ecom-field"><span>Canal</span><HubSelect value={channelId} onChange={event => setChannelId(event.target.value)}>{channelOptions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</HubSelect></label>
        <div className="ecom-form-grid">
          <label className="ecom-field"><span>Comissão marketplace (%)</span><input type="number" min="0" max="100" step="0.1" value={config.marketplacePercent} onChange={event => setPercent('marketplacePercent', event.target.value)}/></label>
          <label className="ecom-field"><span>Pagamento / checkout (%)</span><input type="number" min="0" max="100" step="0.1" value={config.paymentPercent} onChange={event => setPercent('paymentPercent', event.target.value)}/></label>
          <label className="ecom-field"><span>Impostos (%)</span><input type="number" min="0" max="100" step="0.1" value={config.taxPercent} onChange={event => setPercent('taxPercent', event.target.value)}/></label>
          <label className="ecom-field"><span>Reserva esperada para devoluções (%)</span><input type="number" min="0" max="100" step="0.1" value={config.returnRatePercent} onChange={event => setPercent('returnRatePercent', event.target.value)}/></label>
          <label className="ecom-field"><span>Embalagem por pedido (R$)</span><input inputMode="decimal" value={(config.packingCents / 100).toFixed(2).replace('.', ',')} onChange={event => setConfig(row => ({ ...row, packingCents: Math.max(0, cents(event.target.value)) }))}/></label>
          <label className="ecom-field"><span>Frete subsidiado (R$)</span><input inputMode="decimal" value={(config.shippingSubsidyCents / 100).toFixed(2).replace('.', ',')} onChange={event => setConfig(row => ({ ...row, shippingSubsidyCents: Math.max(0, cents(event.target.value)) }))}/></label>
          <label className="ecom-field ecom-field-span"><span>Produto / opção para simular</span><HubSelect value={variantKey} onChange={event => setVariantKey(event.target.value)}><option value="">Selecione um produto ativo</option>{variants.map(item => <option key={item.product.id + item.variant.id} value={item.product.id + ':' + item.variant.id}>{item.product.name} · {item.variant.sku || 'Padrão'}</option>)}</HubSelect></label>
          <label className="ecom-field"><span>{affiliate ? 'Preço do parceiro (R$)' : 'Preço atual neste canal (R$)'}</span><input inputMode="decimal" value={channelPriceInput} onChange={event => setChannelPriceInput(event.target.value)}/></label>
          <label className="ecom-field"><span>Margem desejada (%)</span><input type="number" min="0" max="90" value={targetMargin} onChange={event => setTargetMargin(event.target.value)}/></label>
        </div>
        <div className="ecom-price-result"><span>{affiliate ? 'Comissão estimada no preço do parceiro' : 'Preço sugerido neste canal'}</span><strong>{affiliate ? brl(recognizedItemRevenue) : denominator > 0 ? brl(suggestedCents) : 'Taxas e margem acima de 100%'}</strong><small>{selected ? 'Preço de referência: ' + brl(priceCents) + ' · contribuição estimada: ' + brl(currentContribution) : 'Selecione um produto ativo para simular.'}</small></div>
        {selected && !affiliate && <div className="ecom-row-actions"><button type="button" className="ecom-button ecom-button-small ecom-button-secondary" disabled={denominator <= 0} onClick={() => setChannelPriceInput((suggestedCents / 100).toFixed(2).replace('.', ','))}>Usar preço sugerido</button><button type="button" className="ecom-button ecom-button-small" onClick={() => onSaveVariant(selected.product, selected.variant, channelId, Math.max(0, cents(channelPriceInput)))}>Salvar preço deste SKU no canal</button></div>}
        {selected && <FiscalBridge188 ids={[selected.variant.sku || selected.product.id]} />}
        <div className="ecom-inline-note"><AlertTriangle size={15}/> Valores de taxas e impostos são informados por você e servem como estimativa de gestão; confira as regras reais do canal e do seu regime fiscal.</div>
        <button type="button" className="ecom-button" onClick={() => onSaveChannel({ ...config, id: channelId, name: currentOption.name })}>Salvar custos deste canal</button>
      </div>
      <div className="ecom-panel ecom-pricing-guide"><h3>Resultado registrado</h3><p>Pedidos manuais já guardam canal e custos por item. O resultado abaixo estima a contribuição com as taxas configuradas acima.</p><div className="ecom-channel-result-metrics hub-metric-grid"><div className="hub-metric-tile"><small data-hub-metric-label="true">Pedidos válidos</small><b data-hub-metric-value="true">{channelOrders.length}</b></div><div className="hub-metric-tile"><small data-hub-metric-label="true">Receita após reembolso</small><b data-hub-metric-value="true">{brl(channelRevenue)}</b></div><div className="hub-metric-tile"><small data-hub-metric-label="true">Contribuição estimada</small><b data-hub-metric-value="true">{brl(channelProfit)}</b></div></div><p>Margem de contribuição <strong>{channelRevenue ? (100 * channelProfit / channelRevenue).toLocaleString("pt-BR", {maximumFractionDigits: 2}) + "%" : "—"}</strong></p><div className="ecom-check-list"><div><Check size={15}/> Descontos e reembolsos são rateados entre os itens</div><div><Check size={15}/> Somente a comissão é reconhecida nos itens afiliados</div><div><Check size={15}/> Custos unitários vêm do produto no momento da venda</div><div><Check size={15}/> Taxas estimadas sobre receita após estornos, com custos fixos preservados</div></div></div>
    </div>
    <div className="ecom-price-sku-section"><h3>Desempenho por origem</h3>{channels.length ? <div className="ecom-table-wrap"><table className="ecom-table"><thead><tr><th>Canal</th><th>Pedidos</th><th>Receita líquida registrada</th><th>Contribuição estimada</th></tr></thead><tbody>{channels.map(name => { const orders = knownOrders.filter(order => order.channel === name); const channelConfig = channelFor({ ...emptyOrderForChannel(name), channel: name } as CommerceOrder, data.channelSettings); return <tr key={name}><td data-label="Canal"><b>{name}</b></td><td data-label="Pedidos">{orders.length}</td><td data-label="Receita líquida registrada">{brl(orders.reduce((sum, order) => sum + netOrderRevenue(order), 0))}</td><td data-label="Contribuição estimada">{brl(orders.reduce((sum, order) => sum + orderContribution(order, channelConfig), 0))}</td></tr>; })}</tbody></table></div> : <p className="ecom-soft">As origens aparecem quando houver pedidos registrados.</p>}</div>
    <div className="ecom-price-sku-section"><h3>Vendas por produto</h3>{byProduct.size ? <div className="ecom-table-wrap"><table className="ecom-table"><thead><tr><th>Produto</th><th>Unidades pedidas</th><th>Receita atribuída</th><th>Custo registrado</th><th>Resultado antes das taxas</th></tr></thead><tbody>{[...byProduct.entries()].map(([id, row]) => <tr key={id}><td data-label="Produto"><b>{row.name}</b></td><td data-label="Unidades pedidas">{row.units}</td><td data-label="Receita atribuída">{brl(row.revenue)}</td><td data-label="Custo registrado">{brl(row.cost)}</td><td data-label="Resultado antes das taxas">{brl(row.revenue - row.cost)}</td></tr>)}</tbody></table></div> : <p className="ecom-soft">Nenhuma venda confirmada no período.</p>}</div>
  </section>;
}
function emptyOrderForChannel(channel: string): CommerceOrder { return { id: '', code: '', channel, customerName: '', status: 'cancelled', lines: [], subtotalCents: 0, discountCents: 0, shippingCents: 0, totalCents: 0, notes: '', trackingCode: '', createdAt: 0, updatedAt: 0 }; }
