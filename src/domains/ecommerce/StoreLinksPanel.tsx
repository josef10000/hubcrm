import { useState, type FormEvent } from 'react';
import { Check, ExternalLink, Globe2, Pencil, Plus, Store, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import type { CommerceStoreLink } from './contracts';
import { deleteStoreLink, saveStoreLink } from './commerceRepository';
import { HubSelect } from '@/shared/components/HubSelect';

type StoreDraft = Omit<CommerceStoreLink, 'id' | 'createdAt' | 'updatedAt'>;
const blankDraft = (): StoreDraft => ({ name: '', platform: 'own_store', storefrontUrl: '', adminUrl: '', notes: '', integrationStatus: 'not_connected' });
const platformLabels: Record<CommerceStoreLink['platform'], string> = { own_store: 'Loja própria', marketplace: 'Marketplace', mercado_livre: 'Mercado Livre', amazon: 'Amazon', shopee: 'Shopee', tiktok_shop: 'TikTok Shop', magalu: 'Magalu', shopify: 'Shopify', nuvemshop: 'Nuvemshop', woocommerce: 'WooCommerce', other: 'Outro' };
const statusLabels: Record<CommerceStoreLink['integrationStatus'], string> = { not_connected: 'Apenas links salvos', connected: 'Integração conectada', attention: 'Atenção necessária' };

export function StoreLinksPanel({ orgId, stores, onChanged }: { orgId: string; stores: CommerceStoreLink[]; onChanged(): void }) {
  const [draft, setDraft] = useState<StoreDraft | null>(null);
  const [editingId, setEditingId] = useState<string>();
  const [deleting, setDeleting] = useState<CommerceStoreLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const startCreate = () => { setEditingId(undefined); setError(''); setDraft(blankDraft()); };
  const startEdit = (store: CommerceStoreLink) => {
    setEditingId(store.id); setError('');
    setDraft({ name: store.name, platform: store.platform, storefrontUrl: store.storefrontUrl || '', adminUrl: store.adminUrl || '', notes: store.notes || '', integrationStatus: store.integrationStatus || 'not_connected' });
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    setBusy(true); setError('');
    try {
      await saveStoreLink(orgId, draft, editingId);
      setDraft(null); onChanged(); toast.success(editingId ? 'Links da loja atualizados.' : 'Loja adicionada ao Hub Commerce.');
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Não foi possível salvar a loja.'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try { await deleteStoreLink(orgId, deleting.id); setDeleting(null); onChanged(); toast.success('Loja removida.'); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Não foi possível remover a loja.'); }
    finally { setBusy(false); }
  };

  return <section className="ecom-section">
    <div className="ecom-section-heading"><div><span className="ecom-eyebrow">ACESSO CENTRALIZADO</span><h2>Lojas e painéis</h2><p>Guarde os endereços públicos das lojas e os links dos painéis de gestão. Os links abrem em uma nova aba, no site oficial.</p></div><button type="button" className="ecom-button" onClick={startCreate}><Plus size={17}/> Adicionar loja</button></div>
    <div className="ecom-inline-note"><Globe2 size={15}/> O Hub guarda apenas os endereços. Senhas e sessões permanecem nos respectivos serviços. Um atalho salvo não significa que a loja esteja sincronizada com o Hub.</div>
    {stores.length ? <div className="ecom-store-link-grid">{stores.map(store => <article className="ecom-store-link-card" key={store.id}>
      <div className="ecom-store-link-top"><span className="ecom-store-link-icon"><Store size={19}/></span><span className={`ecom-store-link-status ${store.integrationStatus || 'not_connected'}`}>{statusLabels[store.integrationStatus] || statusLabels.not_connected}</span><button type="button" aria-label={`Editar ${store.name}`} title="Editar links" onClick={() => startEdit(store)}><Pencil size={15}/></button><button type="button" aria-label={`Remover ${store.name}`} title="Remover loja" onClick={() => { setError(''); setDeleting(store); }}><Trash2 size={15}/></button></div>
      <span className="ecom-store-link-platform">{platformLabels[store.platform]}</span><h3>{store.name}</h3>{store.notes && <p>{store.notes}</p>}
      <div className="ecom-store-link-actions">{store.storefrontUrl ? <a href={store.storefrontUrl} target="_blank" rel="noopener noreferrer"><Globe2 size={15}/>Visitar loja<ExternalLink size={13}/></a> : <span className="ecom-store-link-empty">Link público não cadastrado</span>}{store.adminUrl ? <a href={store.adminUrl} target="_blank" rel="noopener noreferrer"><Store size={15}/>Abrir painel<ExternalLink size={13}/></a> : <span className="ecom-store-link-empty">Painel não cadastrado</span>}</div>
    </article>)}</div> : <div className="ecom-panel ecom-store-link-empty-state"><span><Store size={24}/></span><h3>Nenhuma loja cadastrada</h3><p>Adicione uma loja própria ou um marketplace para reunir os links da vitrine e do painel do vendedor.</p><button type="button" className="ecom-button ecom-button-secondary" onClick={startCreate}><Plus size={16}/> Cadastrar primeira loja</button></div>}

    {draft && <div className="ecom-overlay" data-dock-suppress="true" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setDraft(null); }}><section className="ecom-dialog" role="dialog" aria-modal="true" aria-labelledby="store-link-dialog-title"><header><div><span className="ecom-eyebrow">HUB COMMERCE</span><h2 id="store-link-dialog-title">{editingId ? 'Editar loja' : 'Adicionar loja'}</h2></div><button type="button" aria-label="Fechar" onClick={() => setDraft(null)}><X size={18}/></button></header><form className="ecom-form" onSubmit={event => void save(event)}>
      <label className="ecom-field"><span>Nome de identificação *</span><input autoFocus required maxLength={80} value={draft.name} onChange={event => setDraft(row => row && ({ ...row, name: event.target.value }))} placeholder="Ex.: Minha loja de decoração"/></label>
      <label className="ecom-field"><span>Plataforma</span><HubSelect value={draft.platform} onChange={event => setDraft(row => row && ({ ...row, platform: event.target.value as CommerceStoreLink['platform'] }))}><option value="own_store">Loja própria</option><option value="shopify">Shopify</option><option value="nuvemshop">Nuvemshop</option><option value="woocommerce">WooCommerce</option><option value="mercado_livre">Mercado Livre</option><option value="amazon">Amazon</option><option value="shopee">Shopee</option><option value="tiktok_shop">TikTok Shop</option><option value="magalu">Magalu</option><option value="marketplace">Outro marketplace</option><option value="other">Outra plataforma</option></HubSelect></label>
      <label className="ecom-field"><span>Link público da loja</span><input type="url" inputMode="url" value={draft.storefrontUrl} onChange={event => setDraft(row => row && ({ ...row, storefrontUrl: event.target.value }))} placeholder="https://www.sualoja.com.br"/></label>
      <label className="ecom-field"><span>Link do painel de gestão</span><input type="url" inputMode="url" value={draft.adminUrl} onChange={event => setDraft(row => row && ({ ...row, adminUrl: event.target.value }))} placeholder="https://painel.plataforma.com.br"/></label>
      <label className="ecom-field"><span>Observações</span><textarea rows={2} maxLength={500} value={draft.notes} onChange={event => setDraft(row => row && ({ ...row, notes: event.target.value }))} placeholder="Conta, região ou informação útil para identificar o acesso"/></label>
      {error && <p className="ecom-form-error" role="alert">{error}</p>}<p className="ecom-form-hint">Informe ao menos um dos dois links. Use o endereço oficial; não coloque senhas ou tokens neste cadastro.</p>
      <footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={() => setDraft(null)} disabled={busy}>Cancelar</button><button className="ecom-button" disabled={busy}><Check size={15}/>{busy ? 'Salvando…' : 'Salvar links'}</button></footer>
    </form></section></div>}

    {deleting && <div className="ecom-overlay" data-dock-suppress="true" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setDeleting(null); }}><section className="ecom-dialog" role="alertdialog" aria-modal="true" aria-labelledby="store-link-delete-title"><header><div><span className="ecom-eyebrow">CONFIRMAR REMOÇÃO</span><h2 id="store-link-delete-title">Remover {deleting.name}?</h2></div><button type="button" aria-label="Fechar" onClick={() => setDeleting(null)}><X size={18}/></button></header><p className="ecom-form-hint">Isso remove os atalhos salvos do Hub. A loja e os dados na plataforma externa não serão alterados.</p>{error && <p className="ecom-form-error">{error}</p>}<footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={() => setDeleting(null)} disabled={busy}>Cancelar</button><button type="button" className="ecom-button ecom-button-danger" onClick={() => void remove()} disabled={busy}><Trash2 size={15}/>{busy ? 'Removendo…' : 'Remover atalho'}</button></footer></section></div>}
  </section>;
}
