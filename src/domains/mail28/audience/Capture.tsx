import type { Ctx, Item } from '../contract';
import { useMemo, useState } from 'react';
import { Membership } from './fields';
import { tagsOf } from './model';
const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export function snippet(f: Item, origin: string) {
  return `<form method="post" action="${esc(origin)}/api/system_handler?action=subscribe28">
<h3>${esc(f.name)}</h3>
<input type="hidden" name="formId" value="${esc(f.id)}">
<input type="hidden" name="source" value="${esc(f.source || 'Blog')}">
<label>Nome <input name="name" autocomplete="name" maxlength="100" required></label>
<label>E-mail <input name="email" type="email" autocomplete="email" required></label>
<label><input type="checkbox" name="consent" value="true" required> ${esc(f.notice)}</label>
<button type="submit">Quero me inscrever</button>
</form>
<script>
(function(form){
 const params=new URLSearchParams(location.search);
 for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']){
  if(!params.has(key)) continue;
  const input=document.createElement('input');
  input.type='hidden';input.name=key;input.value=params.get(key).slice(0,100);form.appendChild(input)
 }
})(document.currentScript.previousElementSibling);
</script>`;
}
export default function Capture({ ctx, lists }: { ctx: Ctx; lists: Item[] }) {
  const [busy, setBusy] = useState(false);
  const [message, tell] = useState('');
  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const c of ctx.items)
      if (c.kind === 'contact' && c.capture?.formId)
        result.set(c.capture.formId, (result.get(c.capture.formId) || 0) + 1);
    return result;
  }, [ctx.items]);
  const forms = ctx.items.filter((i) => i.kind === 'form');
  const [id, edit] = useState('');
  const f = forms.find((i) => i.id === id);
  return (
    <div className="grid gap-4 lg:grid-cols-2 items-start">
      <form
        className="hub-panel p-4 grid gap-3"
        key={f?.id || 'new'}
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const read = (k: string) => String(data.get(k) || '').trim();
          if (!read('name') || !read('source') || !read('notice'))
            return tell('Informe título, origem e aviso.');
          setBusy(true);
          try {
            const saved = await ctx.save({
              kind: 'form',
              ...(f ? { id: f.id, updatedAt: f.updatedAt } : {}),
              name: read('name'),
              source: read('source'),
              notice: read('notice'),
              tags: tagsOf(read('tags')),
              listIds: data.getAll('list'),
              active: data.has('active'),
            });
            edit(saved);
            tell('Formulário salvo.');
          } catch {
            tell('Não foi possível salvar o formulário.');
          } finally {
            setBusy(false);
          }
        }}
      >
        <h3>{f ? 'Editar formulário' : 'Criar formulário'}</h3>
        <label>
          Título
          <input required maxLength={100} name="name" defaultValue={f?.name} />
        </label>
        <label>
          Origem
          <input name="source" required maxLength={80} defaultValue={f?.source || 'Blog'} />
        </label>
        <label>
          Aviso de privacidade e autorização
          <textarea
            name="notice"
            required
            maxLength={1000}
            defaultValue={f?.notice || ''}
            placeholder={'Indique a finalidade, a marca ' + ctx.brand.name + ' e como revogar a inscrição.'}
          />
        </label>
        <label>
          Tags separadas por vírgula
          <input name="tags" defaultValue={f?.tags?.join(', ')} />
        </label>
        <Membership lists={lists} selected={f?.listIds} />
        <label>
          <input className="!w-auto" type="checkbox" name="active" defaultChecked={!!f?.active} /> Aceitar
          inscrições públicas
        </label>
        <small>
          A captação pública requer limite de acesso configurado. A confirmação de inscrição aguarda o
          provedor. Após editar, substitua o código no site.
        </small>
        <button disabled={busy}>Salvar formulário</button>
        {message && <small role="status">{message}</small>}
        {f && (
          <button type="button" onClick={() => edit('')}>
            Novo formulário
          </button>
        )}
      </form>
      <section className="hub-panel p-4 space-y-3">
        <h3>Formulários de {ctx.brand.name}</h3>
        {!forms.length && <p>Após salvar, copie o código para seu blog ou site.</p>}
        {forms.map((item) => (
          <div key={item.id} className="flex justify-between gap-3 flex-wrap items-center">
            <button onClick={() => edit(item.id)}>{item.name}</button>
            <small>
              {item.active ? 'Ativo' : 'Inativo'} · {counts.get(item.id) || 0} contatos
            </small>
          </div>
        ))}
        {f && (
          <label>
            Código de incorporação
            <textarea
              readOnly
              rows={11}
              onFocus={(e) => e.target.select()}
              className="font-mono text-xs"
              value={snippet(f, location.origin)}
            />
          </label>
        )}
      </section>
    </div>
  );
}
