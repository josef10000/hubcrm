import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  CirclePause,
  Copy,
  Download,
  History,
  KeyRound,
  LockKeyhole,
  Plus,
  RefreshCw,
  ShieldCheck,
  Vault,
} from 'lucide-react';
import { Button } from '@shared/design-system';
import {
  available18,
  caps18,
  providers18,
  type Command18,
  type Item18,
  type Vault18,
} from '@/shared/operations/secrets18';
import { Field, Modal, Empty } from '../components/OperationsElements';
import { Editor, Issue, SecretInput } from './Forms';
import { agentName, dateTime, money, status, type Agent } from './helpers';

type Props = {
  vault: Vault18;
  agents: Agent[];
  passkeys?: ReactNode;
  error: string;
  busy: boolean;
  seconds: number;
  close: () => void;
  clear: () => void;
  run: (cmd: Command18) => Promise<{ token?: string; backup?: string; meta: Vault18 } | undefined>;
};
const views = [
  ['Credenciais', Vault],
  ['Chaves virtuais', KeyRound],
  ['Atividade', History],
  ['Segurança', ShieldCheck],
] as const;
const actions: Record<string, string> = {
  ...caps18,
  create: 'Cadastro',
  update: 'Atualização',
  rotate: 'Troca de segredo',
  delete: 'Exclusão',
  enable: 'Ativação',
  disable: 'Pausa',
  test: 'Teste',
  backup: 'Backup',
  restore: 'Restauração',
  issue: 'Emissão',
  revoke: 'Revogação',
  lock: 'Bloqueio geral',
  unlock: 'Desbloqueio',
  list: 'Consulta',
};
const results: Record<string, string> = { reserved: 'Reserva temporária', ok: 'Concluído', error: 'Falha' };
const prompts = {
  delete: [
    'Excluir credencial',
    'O valor armazenado será apagado e as chaves virtuais perderão o acesso. Revogue também a chave original no provedor.',
  ],
  disable: ['Pausar credencial', 'Todas as chaves virtuais desta credencial serão revogadas.'],
  enable: ['Ativar credencial', 'Confira as permissões antes de emitir novas chaves.'],
  revoke: ['Revogar chave', 'O acesso desta chave será encerrado permanentemente.'],
  lock: [
    'Bloquear tudo',
    'Revoga todas as chaves virtuais e pausa as operações. Chamadas já enviadas podem terminar.',
  ],
  unlock: [
    'Desbloquear cofre',
    'As chaves continuarão revogadas. Retome as operações em Consumo e políticas quando estiver pronto.',
  ],
} as const;
const titles: Record<string, string> = {
  create: 'Nova credencial',
  detail: 'Detalhes da credencial',
  update: 'Editar credencial',
  issue: 'Nova chave virtual',
  rotate: 'Trocar valor secreto',
  restore: 'Restaurar credencial',
  token: 'Chave virtual emitida',
};
type Dialog = {
  type: keyof typeof prompts | 'create' | 'detail' | 'update' | 'issue' | 'rotate' | 'restore' | 'token';
  id?: string;
  token?: string;
};
const environment = (item: Item18) => (item.environment === 'test' ? 'Teste' : 'Produção');
function download(backup: string) {
  const url = URL.createObjectURL(new Blob([backup], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'hub-secrets-' + Date.now() + '.txt';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function Once({ token }: { token: string }) {
  const [note, setNote] = useState('');
  return (
    <div className="ops-form">
      <p>
        Esta é a única exibição. Guarde a chave no gerenciador de segredos do sistema autorizado. Ao perder o
        valor, revogue a chave e emita outra.
      </p>
      <Field label="Chave virtual">
        <textarea readOnly spellCheck={false} value={token} onFocus={(e) => e.currentTarget.select()} />
      </Field>
      <Button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(token);
            setNote('Chave copiada. Limpe a área de transferência após usar.');
          } catch {
            setNote('Selecione o conteúdo acima e copie manualmente.');
          }
        }}
      >
        <Copy size={16} /> Copiar chave
      </Button>
      <span role="status">{note}</span>
    </div>
  );
}
export function Dashboard({ vault, agents, passkeys, error, busy, seconds, close, clear, run }: Props) {
  const [view, setView] = useState(0);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialog>();
  const [notice, setNotice] = useState('');
  const now = Date.now();
  const { locked, items, keys, events } = vault;
  const find = (id?: string) => items.find((i) => i.id === id);
  const item = find(dialog?.id);
  const type = dialog?.type;
  const prompt = type && Object.hasOwn(prompts, type) ? prompts[type as keyof typeof prompts] : undefined;
  const filtered = items.filter((i) =>
    [i.name, i.project, providers18[i.provider], environment(i), status(i, now)]
      .join(' ')
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  const activeKeys = keys.filter((k) => !k.revoked && k.expiresAt > now);
  function show(next?: Dialog) {
    clear();
    setNotice('');
    setDialog(next);
  }
  async function send(cmd: Command18) {
    setNotice('');
    const result = await run(cmd);
    if (!result) return;
    if (result.token) {
      show({ type: 'token', token: result.token });
      return;
    }
    if (result.backup) {
      download(result.backup);
      setNotice('Download solicitado. Guarde o backup e a chave mestra em locais separados.');
      return;
    }
    if (cmd.action === 'test') return;
    setDialog(undefined);
    if (cmd.action === 'issue' || cmd.action === 'revoke') setView(1);
    if (cmd.action === 'create' || cmd.action === 'restore') {
      setView(0);
      setSearch('');
    }
    setNotice(
      cmd.action === 'restore'
        ? 'Restaurada em pausa e sem permissões.'
        : cmd.action === 'list'
          ? 'Cofre atualizado.'
          : 'Alterações salvas.',
    );
  }
  const feedback = error ? <p role="alert">{error}</p> : notice ? <p role="status">{notice}</p> : null;
  const form = { agents, busy, send };
  const ref = item ? { id: item.id, version: item.version } : undefined;
  const usable = item && item.enabled && (!item.expiresAt || item.expiresAt > now);
  const supported =
    item && ['API Key', 'Bearer', 'OAuth'].includes(item.kind) && available18(item.provider).length > 0;
  return (
    <section className="hs-panel">
      <div className="hs-row">
        <h2 className="hs-grow hs-row">
          <Vault />
          Hub Secrets
        </h2>
        <small aria-label="Tempo restante">
          {Math.floor(seconds / 60)}min {String(seconds % 60).padStart(2, '0')}s
        </small>
        <Button
          variant="ghost"
          aria-label="Atualizar cofre"
          disabled={busy}
          onClick={() => send({ action: 'list' })}
        >
          <RefreshCw size={16} />
        </Button>
        <Button variant="outline" onClick={close}>
          <LockKeyhole size={16} />
          Fechar cofre
        </Button>
      </div>
      <div className="hs-summary">
        <div>
          <small>Credenciais</small>
          <strong>{items.length}</strong>
        </div>
        <div>
          <small>Chaves ativas</small>
          <strong>{activeKeys.length}</strong>
        </div>
        <div>
          <small>Estimativa das credenciais atuais · {vault.month} UTC</small>
          <strong>{money(items.reduce((sum, i) => sum + i.usedMicros, 0))}</strong>
        </div>
      </div>
      <div className="hs-row hs-nav">
        {views.map(([label, Icon], i) => (
          <button
            key={label}
            aria-pressed={view === i}
            onClick={() => {
              setView(i);
              show();
            }}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      {locked && (
        <div className="hs-row" role="alert">
          <strong className="hs-grow">Acesso bloqueado e chaves revogadas</strong>
          <Button onClick={() => show({ type: 'unlock' })}>Desbloquear cofre</Button>
        </div>
      )}
      {!dialog && feedback}
      {view === 0 && (
        <>
          <div className="hs-row">
            <div className="hs-grow">
              <input
                type="search"
                aria-label="Buscar credenciais"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nome, projeto ou provedor"
              />
            </div>
            <Button disabled={locked || busy} onClick={() => show({ type: 'create' })}>
              <Plus size={16} />
              Nova credencial
            </Button>
          </div>
          {!filtered.length ? (
            <Empty title={items.length ? 'Nenhum resultado' : 'Comece com uma credencial'}>
              {items.length
                ? 'Experimente outro termo.'
                : 'Escolha um provedor, cole a chave e defina quem pode usá-la. O acesso começa fechado.'}
            </Empty>
          ) : (
            <div>
              {filtered.map((i) => (
                <button
                  className="hs-row hs-entry hs-line"
                  key={i.id}
                  onClick={() => show({ type: 'detail', id: i.id })}
                >
                  <span className="hs-badge">
                    <KeyRound size={18} />
                  </span>
                  <span className="hs-grow">
                    <strong>{i.name}</strong>
                    <small>
                      {[providers18[i.provider], i.project, environment(i)].filter(Boolean).join(' · ')}
                    </small>
                  </span>
                  <span>{i.grants.length === 1 ? '1 acesso' : i.grants.length + ' acessos'}</span>
                  <span className="hs-state" data-ok={status(i, now) === 'Ativa'}>
                    {status(i, now)}
                  </span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {view === 1 && (
        <div>
          {!keys.length ? (
            <Empty title="Nenhuma chave emitida">
              Abra uma credencial com permissões e escolha Emitir chave virtual.
            </Empty>
          ) : (
            keys.map((k) => (
              <div className="hs-row hs-line" key={k.id}>
                <div className="hs-grow">
                  <strong>
                    {k.name} · {agentName(k.agentId, agents)}
                  </strong>
                  <small>
                    {find(k.itemId)?.name || 'Credencial removida'} ·{' '}
                    {k.capabilities.map((c) => caps18[c]).join(', ')}
                  </small>
                  <small>
                    {k.calls} chamada(s) · {money(k.usedMicros)} · Último uso {dateTime(k.lastUsed)}
                  </small>
                </div>
                {k.revoked ? (
                  'Revogada'
                ) : k.expiresAt <= now ? (
                  'Expirada'
                ) : (
                  <>
                    <small>Vence em {dateTime(k.expiresAt)}</small>
                    <Button variant="ghost" disabled={busy} onClick={() => show({ type: 'revoke', id: k.id })}>
                      Revogar
                    </Button>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      )}
      {view === 2 && (
        <div>
          {!events.length ? (
            <Empty title="Sem eventos">As operações recentes aparecerão aqui.</Empty>
          ) : (
            <>
              <p>Reservas são provisórias. O registro final da chamada informa o custo considerado.</p>
              {events.map((e, i) => (
                <div key={i} className="hs-row hs-line">
                  <div className="hs-grow">
                    <strong>
                      {actions[e.action] || e.action} · {results[e.status] || e.status}
                    </strong>
                    <small>
                      {find(e.itemId)?.name || 'Hub Secrets'} ·{' '}
                      {Object.hasOwn(caps18, e.action) ? agentName(e.actor, agents) : 'Proprietário'}
                    </small>
                  </div>
                  <span>{money(e.costMicros)}</span>
                  <small>{dateTime(e.at)}</small>
                </div>
              ))}
            </>
          )}
        </div>
      )}
      {view === 3 && (
        <>
          {passkeys}
          <div className="hs-line">
            <h3>Recuperação</h3>
            <p>
              Baixe o backup cifrado pelos detalhes de cada credencial. A restauração exige a mesma organização
              e chave mestra.
            </p>
            <Button variant="outline" disabled={locked || busy} onClick={() => show({ type: 'restore' })}>
              Restaurar credencial
            </Button>
          </div>
        </>
      )}
      {!locked && (
        <div className="hs-row hs-line">
          <small className="hs-grow">
            Suspeita de uso indevido? Revogue todas as chaves virtuais e pause as operações.
          </small>
          <Button variant="ghost" className="hs-danger" disabled={busy} onClick={() => show({ type: 'lock' })}>
            <CirclePause size={16} />
            Bloquear tudo
          </Button>
        </div>
      )}
      {dialog && (
        <Modal
          key={dialog.type}
          title={titles[dialog.type] || prompt?.[0] || 'Cofre'}
          onClose={() => show()}
          busy={busy}
        >
          <div className="hs-modal">
            {feedback}
            {type === 'token' && dialog.token && <Once token={dialog.token} />}
            {type === 'create' && <Editor {...form} />}
            {type === 'update' && item && <Editor {...form} item={item} />}
            {type === 'issue' && item && <Issue {...form} item={item} />}
            {type === 'restore' && (
              <form
                className="ops-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const file = new FormData(e.currentTarget).get('backup');
                  if (file instanceof File && file.size <= 95000)
                    void send({ action: 'restore', backup: (await file.text()).trim() });
                  else setNotice('Escolha um backup de até 95 KB.');
                }}
              >
                <Field label="Backup cifrado">
                  <input type="file" accept=".txt" required name="backup" />
                </Field>
                <Button isLoading={busy}>Restaurar em pausa</Button>
              </form>
            )}
            {type === 'detail' && item && ref && (
              <>
                <div>
                  <h3>{item.name}</h3>
                  <p>
                    {[providers18[item.provider], item.kind, item.project, environment(item)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <small>
                    {status(item, now)} ·{' '}
                    {item.expiresAt ? 'Vence em ' + dateTime(item.expiresAt) : 'Sem vencimento'} · Último uso{' '}
                    {dateTime(item.lastUsed)}
                  </small>
                </div>
                <div className="hs-line">
                  <h3>Permissões</h3>
                  <p>
                    {money(item.usedMicros)} de {money(item.budgetMicros)} no mês
                  </p>
                  {!item.grants.length && (
                    <p>
                      {supported
                        ? 'Edite a credencial para autorizar um agente ou sistema externo.'
                        : 'Apenas armazenamento.'}
                    </p>
                  )}
                  {item.grants.map((g) => (
                    <div key={g.agentId}>
                      <strong>{agentName(g.agentId, agents)}</strong>
                      <small>
                        {g.capabilities.map((c) => caps18[c]).join(', ')} ·{' '}
                        {money(item.grantsUsage[g.agentId] || 0)} de {money(g.budgetMicros)}
                      </small>
                    </div>
                  ))}
                </div>
                {item.testedAt > 0 && (
                  <p role="status">
                    {item.valid ? 'Teste aprovado' : 'Teste falhou'} em {dateTime(item.testedAt)}
                  </p>
                )}
                {!locked && (
                  <>
                    <div className="hs-row">
                      {usable && supported && !!item.grants.length && (
                        <Button disabled={busy} onClick={() => show({ type: 'issue', id: item.id })}>
                          Emitir chave virtual
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => show({ type: 'update', id: item.id })}
                      >
                        Editar permissões e dados
                      </Button>
                      {usable && supported && (
                        <Button
                          variant="ghost"
                          isLoading={busy}
                          onClick={() => send({ action: 'test', ...ref })}
                        >
                          Testar
                        </Button>
                      )}
                    </div>
                    <div className="hs-row hs-line">
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => show({ type: 'rotate', id: item.id })}
                      >
                        Trocar segredo
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => send({ action: 'backup', ...ref })}
                      >
                        <Download size={16} />
                        Backup
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() => show({ type: item.enabled ? 'disable' : 'enable', id: item.id })}
                      >
                        {item.enabled ? 'Pausar' : 'Ativar'}
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        className="hs-danger"
                        onClick={() => show({ type: 'delete', id: item.id })}
                      >
                        Excluir
                      </Button>
                    </div>
                  </>
                )}
              </>
            )}
            {type === 'rotate' && item && ref && (
              <form
                className="ops-form"
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  send({
                    action: 'rotate',
                    ...ref,
                    secret: String(new FormData(e.currentTarget).get('secret')),
                  });
                }}
              >
                <p>
                  Crie um novo segredo no provedor para {item.name}. A troca revoga todas as chaves virtuais.
                  Depois, invalide o segredo antigo no provedor.
                </p>
                <SecretInput multi={!['API Key', 'Bearer', 'OAuth'].includes(item.kind)} />
                <Button isLoading={busy}>Substituir segredo</Button>
              </form>
            )}
            {prompt && (
              <>
                <strong>{item?.name || keys.find((k) => k.id === dialog.id)?.name}</strong>
                <p>{prompt[1]}</p>
                <div className="hs-row">
                  <Button variant="ghost" disabled={busy} onClick={() => show()}>
                    Cancelar
                  </Button>
                  <Button
                    variant={type === 'enable' || type === 'unlock' ? 'primary' : 'danger'}
                    isLoading={busy}
                    onClick={() => {
                      if (type === 'lock' || type === 'unlock') send({ action: type });
                      else if (type === 'revoke' && dialog.id) send({ action: 'revoke', id: dialog.id });
                      else if (ref && (type === 'delete' || type === 'enable' || type === 'disable'))
                        send({ action: type, ...ref });
                    }}
                  >
                    {prompt[0]}
                  </Button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
