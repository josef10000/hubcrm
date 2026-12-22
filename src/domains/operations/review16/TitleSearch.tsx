import { useRef, useState, useEffect } from 'react';
import { authFetch } from '@/lib/authFetch';
import { Button } from '@shared/design-system';
const labels = { idea: 'Ideia', project: 'Projeto', product: 'Produto' };
type Hit = { title: string; id: string; kind: keyof typeof labels };
export function TitleSearch({ orgId }: { orgId: string }) {
  const [q, type] = useState(''),
    [ok, review] = useState(false),
    [busy, wait] = useState(false),
    [notice, tell] = useState(''),
    [rows, show] = useState<Hit[]>([]);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function query() {
    if (busy || !ok || q.trim().length < 2 || document.documentElement.dataset.hubPrivacy === 'active') return;
    wait(true);
    tell('');
    show([]);
    review(false);
    controller.current = new AbortController();
    try {
      const res = await authFetch('/api/system_handler?action=operations&op=search-titles', {
        method: 'POST',
        signal: controller.current.signal,
        body: JSON.stringify({ orgId, query: q.trim(), reviewed: true }),
      });
      if (!res.ok) {
        tell(
          res.status === 503
            ? 'Ative a pesquisa de títulos para esta organização na VPS e na Vercel.'
            : res.status === 400
              ? 'Confira o termo. Não informe segredos, contatos ou endereços externos.'
              : 'Não foi possível consultar o índice privado.',
        );
        return;
      }
      const result = await res.json();
      show(result.hits);
      if (!result.hits.length) tell('Nenhum título encontrado.');
    } catch {
      tell('Sem conexão com o serviço.');
    } finally {
      wait(false);
    }
  }
  return (
    <details className="ops-divider">
      <summary className="cursor-pointer">Pesquisa de títulos na VPS · Meilisearch</summary>
      <form
        className="ops-form"
        onSubmit={(e) => {
          e.preventDefault();
          void query();
        }}
      >
        <p className="ops-note">
          Pesquisa apenas títulos revisados de ideias, produtos e projetos da organização. Requer ativação no
          servidor. Não inclua dados pessoais ou credenciais.
        </p>
        <label className="ops-field">
          Termo da consulta
          <input
            type="search"
            required
            minLength={2}
            maxLength={180}
            value={q}
            disabled={busy}
            onChange={(e) => {
              type(e.target.value);
              review(false);
              tell('');
              show([]);
            }}
          />
        </label>
        <label className="ops-check">
          <input
            type="checkbox"
            checked={ok}
            disabled={busy || q.trim().length < 2}
            onChange={(e) => review(e.target.checked)}
          />
          Revisei o termo e autorizo esta consulta remota.
        </label>
        <Button size="sm" type="submit" disabled={!ok || busy}>
          {busy ? 'Pesquisando…' : 'Consultar títulos'}
        </Button>
        <p role="status">{notice}</p>
        <ul className="ops-recent-list">
          {rows.map((item) => (
            <li key={item.id}>
              <strong>{item.title}</strong>
              <small>
                {labels[item.kind]} · {item.id}
              </small>
            </li>
          ))}
        </ul>
      </form>
    </details>
  );
}
