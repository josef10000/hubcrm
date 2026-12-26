import { useState } from 'react';
import type { Ctx, Item } from './contract';
import { authFetch } from '@/lib/authFetch';
export default function Preferences({ ctx }: { ctx: Ctx }) {
  const [term, search] = useState(''),
    [selected, pick] = useState(''),
    [busy, wait] = useState(false);
  const [notice, tell] = useState(''),
    [url, show] = useState(''),
    [confirm, enter] = useState('');
  const contacts = ctx.items.filter((i) => i.kind === 'contact' && !i.redacted);
  const match = contacts.filter((c) =>
    (c.name + ' ' + c.email).toLowerCase().includes(term.trim().toLowerCase()),
  );
  const current = contacts.find((c) => c.id === selected);
  function clear() {
    tell('');
    show('');
    enter('');
  }
  async function run(c: Item, op: string) {
    wait(true);
    tell('');
    show('');
    try {
      const response = await authFetch('/api/system_handler?action=preferences28', {
        method: 'POST',
        body: JSON.stringify({ op, brandId: ctx.brand.id, contactId: c.id, updatedAt: c.updatedAt, confirm }),
      });
      if (!response.ok) throw Error();
      const r = await response.json();
      if (op === 'export') {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' }),
        );
        a.download = 'dados-do-contato.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        tell('Arquivo gerado. Entregue apenas ao titular verificado.');
      } else {
        if (r.token) show(location.origin + '/preferencias/index.html#' + r.token);
        else {
          pick('');
          enter('');
          tell('Dados removidos deste cadastro. Supressão mantida.');
        }
        await ctx.reload();
      }
    } catch {
      tell('Não foi possível concluir. Atualize os dados e confira a solicitação.');
    } finally {
      wait(false);
    }
  }
  return (
    <section className="hub-panel p-5 space-y-4">
      <h2>Solicitações de privacidade</h2>
      <p>
        Verifique a identidade do titular antes de compartilhar dados. As ações se aplicam apenas à audiência
        de {ctx.brand.name}.
      </p>
      <label className="block">
        Nome ou e-mail
        <input
          disabled={busy}
          value={term}
          onChange={(e) => {
            search(e.target.value);
            pick('');
            clear();
          }}
        />
      </label>
      {!current && (
        <div className="grid gap-2">
          {match.slice(0, 10).map((c) => (
            <button key={c.id} className="text-left" onClick={() => pick(c.id)}>
              {c.name} · {c.email}
            </button>
          ))}
          <small>
            {match.length > 10 ? 'Mostrando 10 resultados. Refine a busca.' : match.length + ' resultados'}
          </small>
        </div>
      )}
      {current && (
        <div className="space-y-3">
          <strong>{current.email}</strong>{' '}
          <button
            disabled={busy}
            onClick={() => {
              clear();
              pick('');
            }}
          >
            Trocar
          </button>
          <p>
            <button disabled={busy} onClick={() => run(current, 'export')}>
              Exportar cadastro e histórico
            </button>
          </p>
          {['revoked', 'blocked'].includes(current.status) ? (
            <details>
              <summary>Remover dados pessoais do cadastro</summary>
              <p>
                Esta ação é irreversível. Mantém o identificador pseudonimizado para impedir nova inscrição.
                Não altera compras, backups ou registros de outros módulos.
              </p>
              <label>
                Confirme digitando o e-mail
                <input value={confirm} onChange={(e) => enter(e.target.value)} />
              </label>
              <button disabled={busy || confirm !== current.email} onClick={() => run(current, 'redact')}>
                Remover dados e manter bloqueio
              </button>
            </details>
          ) : (
            <>
              <p>
                O link permite apenas o descadastro desta marca. Vale por 90 dias. Gerar outro invalida o
                anterior.
              </p>
              <button disabled={busy} onClick={() => run(current, 'link')}>
                Gerar link de descadastro
              </button>
              {url && (
                <label className="block">
                  Link privado · copie e entregue ao titular
                  <input readOnly value={url} onFocus={(e) => e.target.select()} />
                </label>
              )}
            </>
          )}
        </div>
      )}
      <p role="status">{busy ? 'Processando…' : notice}</p>
    </section>
  );
}
