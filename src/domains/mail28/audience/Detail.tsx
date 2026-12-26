import { useState } from 'react';
import { Membership } from './fields';
import { states, tagsOf } from './model';
import { normalize, valid } from './csv';
import type { Ctx, Item } from '../contract';
const time = (at: number) => new Date(at).toLocaleString('pt-BR');
export default function Detail({
  ctx,
  lists,
  c,
  close,
}: {
  ctx: Ctx;
  lists: Item[];
  c?: Item;
  close: () => void;
}) {
  const [busy, set] = useState(false);
  const [message, tell] = useState('');
  const stopped = c && ['blocked', 'revoked'].includes(c.status);
  const events: Array<{
    at: number;
    action: string;
    note?: string;
    purpose?: string;
    basis?: string;
    version?: string;
  }> = c?.history || [];
  return (
    <article className="hub-panel p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3>{c?.name || 'Novo contato'}</h3>
        <button onClick={close}>Fechar</button>
      </div>
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget),
            read = (k: string) => String(data.get(k) || '').trim();
          const email = c?.email || normalize(read('email'));
          if (!c && !valid(email)) return tell('Endereço inválido ou de domínio descartável.');
          if (
            !c &&
            ctx.items.some((i) => i.kind === 'contact' && i.email.toLowerCase() === email.toLowerCase())
          )
            return tell('Endereço já cadastrado nesta marca.');
          const submit = (e.nativeEvent as SubmitEvent).submitter;
          const change = submit?.getAttribute('value');
          const action =
            change === 'revoked'
              ? 'Descadastro'
              : change === 'blocked'
                ? 'Bloqueio'
                : c
                  ? 'Perfil atualizado'
                  : 'Cadastro manual';
          const status = change === 'revoked' || change === 'blocked' ? change : c?.status || 'pending';
          const event = {
            at: Date.now(),
            action,
            note: read('note'),
            purpose: read('purpose'),
            basis: read('basis'),
            version: read('version'),
          };
          set(true);
          try {
            await ctx.save({
              ...c,
              kind: 'contact',
              name: read('name') || email,
              email,
              status,
              source: read('source'),
              region: read('region'),
              tags: tagsOf(read('tags')),
              listIds: data.getAll('list'),
              history: [...events, event],
            });
            close();
          } catch {
            tell('Não foi possível salvar. Verifique a conexão e a versão do registro.');
          } finally {
            set(false);
          }
        }}
      >
        <p className="text-sm text-text-muted">
          E-mail · {ctx.brand.name} · {states[c?.status || 'pending']}
        </p>
        <label>
          Nome
          <input name="name" maxLength={120} defaultValue={c?.name} />
        </label>
        <label>
          E-mail
          <input name="email" type="email" required maxLength={254} readOnly={!!c} defaultValue={c?.email} />
        </label>
        <div className="grid sm:grid-cols-2 gap-3">
          <label>
            Origem
            <input name="source" maxLength={100} defaultValue={c?.source || 'Manual'} />
          </label>
          <label>
            Região · UF ou cidade/UF
            <input name="region" maxLength={80} defaultValue={c?.region} />
          </label>
        </div>
        <label>
          Tags separadas por vírgula
          <input name="tags" defaultValue={c?.tags?.join(', ')} />
        </label>
        <Membership lists={lists} selected={c?.listIds} />
        <details>
          <summary className="cursor-pointer">Preferências e evidência</summary>
          <div className="grid gap-2 mt-2">
            <label>
              Finalidade
              <input name="purpose" maxLength={160} />
            </label>
            <label>
              Base legal
              <input name="basis" maxLength={120} />
            </label>
            <label>
              Versão do aviso
              <input name="version" maxLength={50} />
            </label>
            <label>
              Registro ou referência da evidência
              <textarea name="note" maxLength={700} />
            </label>
            <small>Registrar uma evidência não confirma a inscrição.</small>
          </div>
        </details>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy}>Salvar contato</button>
          {c && !stopped && (
            <>
              <button disabled={busy} value="revoked">
                Descadastrar
              </button>
              <button disabled={busy} value="blocked">
                Bloquear
              </button>
            </>
          )}
        </div>
        {stopped && <small>Supressão ativa nesta marca. A edição não remove o bloqueio.</small>}
        {message && <span role="alert">{message}</span>}
      </form>
      {c && (
        <>
          <h4>Histórico da marca</h4>
          <ol className="border-l border-current/20 space-y-3 pl-3 text-sm">
            {[...events].reverse().map((event, i) => (
              <li key={i}>
                <strong>{event.action}</strong> · {time(event.at)}
                <p>{[event.purpose, event.basis, event.version, event.note].filter(Boolean).join(' · ')}</p>
              </li>
            ))}
            {c.capture && (
              <li>
                <strong>Solicitação de inscrição</strong> · {time(c.capture.at)}
                <p>{[c.capture.medium, c.capture.campaign].filter(Boolean).join(' · ')}</p>
                {c.capture.notice}
              </li>
            )}
            <li>Entrada na base · {time(c.createdAt || c.updatedAt)}</li>
          </ol>
        </>
      )}
    </article>
  );
}
