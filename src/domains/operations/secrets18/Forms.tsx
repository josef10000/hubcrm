import { useState } from 'react';
import { Plus, ShieldCheck, X } from 'lucide-react';
import { Button } from '@shared/design-system';
import { HubSelect } from '@/shared/components/HubSelect';
import {
  available18,
  caps18,
  providers18,
  types18,
  type Cap18,
  type Config18,
  type Item18,
  type Command18,
  type Provider18,
} from '@/shared/operations/secrets18';
import { Field } from '../components/OperationsElements';
import { agentName, localTime, micros, toggle, type Agent } from './helpers';

export type Send = (cmd: Command18) => void;
type Props = { agents: Agent[]; send: Send; busy: boolean };
function Scope({
  list,
  selected,
  onChange,
}: {
  list: Cap18[];
  selected: Cap18[];
  onChange: (caps: Cap18[]) => void;
}) {
  return (
    <div className="hs-row">
      {list.map((c) => (
        <label className="ops-check" key={c}>
          <input
            type="checkbox"
            checked={selected.includes(c)}
            onChange={() => onChange(toggle(selected, c))}
          />
          {caps18[c]}
        </label>
      ))}
    </div>
  );
}
function Budget({ value = 0, change }: { value?: number; change?: (v: number) => void }) {
  return (
    <Field label="Limite mensal (US$)">
      <input
        name={change ? undefined : 'budget'}
        defaultValue={value / 1e6}
        required
        inputMode="decimal"
        pattern="[0-9]{1,6}([.,][0-9]{1,6})?"
        title="Até 6 casas decimais"
        onChange={(e) => change?.(micros(e.target.value))}
      />
    </Field>
  );
}
export function SecretInput({ multi = false }: { multi?: boolean }) {
  const attrs = {
    name: 'secret',
    required: true,
    autoComplete: 'new-password',
    minLength: 8,
    maxLength: 16000,
    spellCheck: false,
    autoCapitalize: 'none',
  };
  return (
    <Field
      label="Valor secreto"
      hint="De 8 a 16.000 caracteres, até 30 KB. Após salvar, só é possível substituir."
    >
      {multi ? <textarea {...attrs} className="hs-mask" /> : <input {...attrs} type="password" />}
    </Field>
  );
}
export function Editor({ agents, item, send, busy }: Props & { item?: Item18 }) {
  const [provider, setProvider] = useState<Provider18>(item?.provider || 'openrouter');
  const [kind, setKind] = useState<Config18['kind']>(item?.kind || types18[0]);
  const [grants, setGrants] = useState(item?.grants || []);
  const caps = ['API Key', 'Bearer', 'OAuth'].includes(kind) ? available18(provider) : [];
  const choices = [...agents, { id: 'external', name: 'Sistema externo' }].filter(
    (a) => !grants.some((g) => g.agentId === a.id),
  );
  const [error, setError] = useState('');
  return (
    <form
      className="ops-form"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const get = (k: string) => String(form.get(k) || '');
        const config: Config18 = {
          name: get('name').trim(),
          provider,
          kind,
          project: get('project').trim(),
          environment: item?.environment ?? (get('environment') === 'production' ? 'production' : 'test'),
          expiresAt:
            get('expires') === localTime(item?.expiresAt || 0)
              ? item?.expiresAt || 0
              : get('expires')
                ? Date.parse(get('expires'))
                : 0,
          budgetMicros: micros(get('budget')),
          grants,
        };
        if (grants.some((g) => g.agentId !== 'external' && !agents.some((a) => a.id === g.agentId)))
          return setError('Remova acessos de agentes inativos antes de salvar.');
        if (grants.some((g) => !g.capabilities.length))
          return setError('Escolha pelo menos uma permissão por acesso ou remova o acesso vazio.');
        if ([config, ...grants].some((g) => !Number.isFinite(g.budgetMicros) || g.budgetMicros > 1e11))
          return setError('Defina limites de até US$ 100.000.');
        setError('');
        if (item) send({ action: 'update', config, id: item.id, version: item.version });
        else send({ action: 'create', config, secret: get('secret') });
      }}
    >
      <p>Use apelidos no nome e no projeto. Cole dados sensíveis somente em Valor secreto.</p>
      <div className="ops-form-columns">
        <Field label="Nome">
          <input
            required
            name="name"
            minLength={2}
            maxLength={72}
            defaultValue={item?.name}
            placeholder="Ex. Redação do blog"
          />
        </Field>
        <Field label="Provedor">
          <HubSelect
            value={provider}
            disabled={!!item}
            onChange={(e) => {
              setProvider(e.target.value as Provider18);
              setGrants([]);
            }}
          >
            {Object.entries(providers18).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </HubSelect>
        </Field>
        <Field label="Projeto">
          <input name="project" maxLength={72} defaultValue={item?.project} placeholder="Opcional" />
        </Field>
        <Field label="Ambiente">
          <HubSelect disabled={!!item} name="environment" defaultValue={item?.environment || 'test'}>
            <option value="test">Teste</option>
            <option value="production">Produção</option>
          </HubSelect>
        </Field>
        <Field label="Tipo">
          <HubSelect
            disabled={!!item}
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as Config18['kind']);
              setGrants([]);
            }}
          >
            {types18.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </HubSelect>
        </Field>
        <Field label="Expiração local (opcional)">
          <input type="datetime-local" name="expires" defaultValue={localTime(item?.expiresAt || 0)} />
        </Field>
      </div>
      {!item && <SecretInput multi={!['API Key', 'Bearer', 'OAuth'].includes(kind)} />}
      <div className="hs-line">
        <h3 className="hs-row">
          <ShieldCheck size={18} /> Permissões
        </h3>
        {!caps.length ? (
          <p>Somente armazenamento. Esta combinação de provedor e tipo ainda não tem operações integradas.</p>
        ) : (
          <>
            <p>
              Autorize agentes ativos ou um sistema externo. Para usar a permissão, emita uma chave virtual após
              salvar.
            </p>
            <p>
              Sem acesso por padrão. O limite geral e o individual se aplicam juntos. Zero bloqueia uso pago.
            </p>
            <Budget value={item?.budgetMicros} />
            {grants.map((g) => {
              const patch = (part: Partial<typeof g>) =>
                setGrants(grants.map((v) => (v === g ? { ...v, ...part } : v)));
              return (
                <div className="hs-line" key={g.agentId}>
                  <div className="hs-row">
                    <strong className="hs-grow">{agentName(g.agentId, agents)}</strong>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setGrants(grants.filter((v) => v !== g))}
                    >
                      <X size={16} /> Remover acesso
                    </Button>
                  </div>
                  <Scope
                    list={caps}
                    selected={g.capabilities}
                    onChange={(capabilities) => patch({ capabilities })}
                  />
                  <Budget value={g.budgetMicros} change={(budgetMicros) => patch({ budgetMicros })} />
                </div>
              );
            })}
            {choices.length > 0 && grants.length < 20 && (
              <Field label="Adicionar acesso">
                <HubSelect
                  value=""
                  onChange={(e) => {
                    if (e.target.value)
                      setGrants([...grants, { agentId: e.target.value, capabilities: [], budgetMicros: 0 }]);
                  }}
                >
                  <option value="">Escolher agente ou sistema</option>
                  {choices.map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.name}
                    </option>
                  ))}
                </HubSelect>
              </Field>
            )}
          </>
        )}
      </div>
      {item && <p>Salvar alterações revoga todas as chaves virtuais desta credencial.</p>}
      {error && <p role="alert">{error}</p>}
      <Button isLoading={busy}>{item ? 'Salvar alterações' : 'Guardar no cofre'}</Button>
    </form>
  );
}
export function Issue({ item, agents, busy, send }: Props & { item: Item18 }) {
  const [agentId, setAgent] = useState(item.grants[0].agentId);
  const [caps, setCaps] = useState<Cap18[]>([]);
  const now = Date.now();
  return (
    <form
      className="ops-form"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        send({
          action: 'issue',
          id: item.id,
          version: item.version,
          name: String(data.get('name')).trim(),
          agentId,
          capabilities: caps,
          expiresAt: Date.parse(String(data.get('expires'))),
        });
      }}
    >
      <p>
        Esta chave usa apenas as operações autorizadas de {item.name} no gateway do Hub. Não a envie diretamente
        ao provedor.
      </p>
      <Field label="Nome da chave">
        <input name="name" required minLength={2} maxLength={72} placeholder="Ex. OpenCode do notebook" />
      </Field>
      <Field label="Usar permissões de">
        <HubSelect
          value={agentId}
          onChange={(e) => {
            setAgent(e.target.value);
            setCaps([]);
          }}
        >
          {item.grants.map((g) => (
            <option key={g.agentId} value={g.agentId}>
              {agentName(g.agentId, agents)}
            </option>
          ))}
        </HubSelect>
      </Field>
      <Scope
        list={item.grants.find((g) => g.agentId === agentId)!.capabilities}
        selected={caps}
        onChange={setCaps}
      />
      <Field label="Válida até (hora local)">
        <input
          type="datetime-local"
          name="expires"
          min={localTime(now + 120000)}
          max={localTime(Math.min(item.expiresAt || Infinity, now + 365 * 86400000))}
          defaultValue={localTime(Math.min(item.expiresAt || Infinity, now + 7 * 86400000))}
          required
        />
      </Field>
      <Button disabled={!caps.length} isLoading={busy}>
        <Plus size={16} /> Emitir chave
      </Button>
    </form>
  );
}
