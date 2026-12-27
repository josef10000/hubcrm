import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/authFetch';
import { HubSelect } from '@/shared/components/HubSelect';
import { regimes, cnpjValid } from '@/shared/books58';
import { sections, type Field78 } from '@/shared/fiscal78';
import { policy148, type Company148 as Configuration } from '@/shared/company148';
const style = 'w-full block mt-1 rounded-xl p-3 border border-current/20 bg-transparent';
const button = 'px-4 py-2 rounded-xl bg-primary-500/15 text-primary-400 disabled:opacity-50';
const now = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
async function request(op: string, body: object = {}) {
  const res = await authFetch('/api/system_handler?action=books58', {
    method: 'POST',
    body: JSON.stringify({ op, month: now(), ...body }),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || 'Não foi possível consultar a empresa.');
  return data;
}
export default function Company148({ open }: { open: () => void }) {
  const [company, load] = useState<Configuration>(),
    [cnpj, identify] = useState(''),
    [values, change] = useState(['Hub Central', 'SP', '', '', '', '', '', 'A revisar']),
    [regime, select] = useState('MEI'),
    [from, date] = useState(now()),
    [msg, tell] = useState(''),
    [busy, wait] = useState(false),
    [confirmed, confirm] = useState(false);
  const [history, list] = useState<{ from: string; at: number; regime: string; values: string[] }[]>();
  useEffect(() => {
    let active = true;
    request('company148')
      .then((data) => {
        if (!active) return;
        load(data);
        identify(data.cnpj || '');
        const current = policy148(data, now()) || data.timeline.at(-1);
        if (current) {
          change(current.profile.values);
          select(current.regime);
          date(current.from);
        } else if (data.prior) {
          change(data.prior.values);
          select(data.prior.regime);
          date(data.prior.from);
          tell(
            'Dados sugeridos pelo último livro da empresa. Confira o titular e a primeira competência de vigência antes de confirmar.',
          );
        } else if (data.suggestion)
          tell(
            'Preferência anterior do simulador · ' + data.suggestion + '. Confirme o regime efetivo abaixo.',
          );
      })
      .catch(() => {
        if (active) tell('Não foi possível carregar o cadastro. Reabra a tela.');
      });
    return () => {
      active = false;
    };
  }, []);
  async function run(fn: () => Promise<void>) {
    wait(true);
    tell('');
    try {
      await fn();
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Confira o cadastro.');
    } finally {
      wait(false);
    }
  }
  return (
    <section className="space-y-4 max-w-4xl">
      <h2 className="text-xl font-bold">Empresa e tributação</h2>
      <p>
        Hub Central · o Fiscal usa estes dados em todas as competências abertas a partir da vigência.
        Fechamentos anteriores mantêm o histórico.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!confirmed || !company) return;
          void run(async () => {
            const data = await request('configure148', {
              cnpj,
              values,
              regime,
              from,
              revision: company.revision,
            });
            load(data);
            confirm(false);
            list(undefined);
            tell('Cadastro salvo no Financeiro. Confira a vigência antes de abrir o Fiscal.');
          });
        }}
      >
        <fieldset
          className="space-y-4"
          disabled={busy || !company}
          onChange={(e) => {
            if (!(e.target instanceof HTMLInputElement && e.target.type === 'checkbox')) confirm(false);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Regime tributário
              <HubSelect
                aria-label="Regime tributário"
                className={style}
                value={regime}
                onChange={(e) => {
                  select(e.target.value);
                  confirm(false);
                }}
              >
                {regimes.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </HubSelect>
            </label>
            <label>
              Vigente desde
              <input
                required
                type="month"
                value={from}
                className={style}
                onChange={(e) => date(e.target.value)}
              />
            </label>
          </div>
          <details open={!!company && !company.revision} className="space-y-3">
            <summary>Identificação da empresa</summary>
            <label>
              CNPJ da Hub Central · opcional para uso interno
              <input
                className={style}
                value={cnpj}
                readOnly={!!company?.cnpj && !!company.revision}
                onChange={(e) =>
                  identify(
                    e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 14),
                  )
                }
              />
            </label>
            <p>
              Confirme o titular antes de vincular. Se já existirem livros fiscais, use o número original uma
              única vez. A consulta envia o número à BrasilAPI.
            </p>
            <button
              type="button"
              className={button}
              disabled={!cnpjValid(cnpj)}
              onClick={() =>
                run(async () => {
                  const v = await request('lookup108', { company: cnpj });
                  for (const k of [4, 5, 7]) if (values[k]) v[k] = values[k];
                  change(v);
                  confirm(false);
                  tell('Confira a prévia e as inscrições antes de salvar.');
                })
              }
            >
              Preencher pela BrasilAPI
            </button>
          </details>
          <div className="grid gap-3 sm:grid-cols-2">
            {(sections.profile.fields as Field78[]).map((f, i) => {
              const update = (v: string) => {
                change(values.map((x, k) => (i === k ? v : x)));
                confirm(false);
              };
              return (
                <label key={f.label}>
                  {f.label}
                  {f.options ? (
                    <HubSelect
                      aria-label={f.label}
                      className={style}
                      value={values[i]}
                      onChange={(e) => update(e.target.value)}
                    >
                      {f.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </HubSelect>
                  ) : (
                    <input
                      className={style}
                      type={f.kind === 'date' ? 'date' : 'text'}
                      maxLength={180}
                      required
                      pattern={f.pattern}
                      value={values[i]}
                      onChange={(e) => update(e.target.value)}
                    />
                  )}
                </label>
              );
            })}
          </div>
          <label className="block">
            <input type="checkbox" checked={confirmed} onChange={(e) => confirm(e.target.checked)} /> Conferi
            a empresa e o regime {regime} desde {from}. Alterar a mesma vigência substitui a configuração
            ativa e mantém a revisão anterior no histórico.
          </label>
          <button disabled={!confirmed || (!!cnpj && !cnpjValid(cnpj))} className={button}>
            Salvar configuração
          </button>
        </fieldset>
      </form>
      <p role="status">{busy ? 'Processando…' : msg}</p>
      {company && company.revision > 0 && (
        <>
          <button className={button} onClick={open}>
            Abrir Hub Fiscal
          </button>
          <h3>Vigências cadastradas</h3>
          {company.timeline.map((p) => (
            <button
              className="block text-primary-400"
              key={p.from}
              onClick={() => {
                date(p.from);
                select(p.regime);
                change(p.profile.values);
                confirm(false);
              }}
            >
              {p.from} · {p.regime} · {p.profile.values[0]}
            </button>
          ))}
          <button className={button} onClick={() => run(async () => list(await request('history148')))}>
            Consultar últimas 50 revisões
          </button>
          {history?.map((h) => (
            <p key={h.at}>
              {new Date(h.at).toLocaleString('pt-BR')} · desde {h.from} · {h.regime} · {h.values[0]} ·{' '}
              {h.values[3]}
            </p>
          ))}
        </>
      )}
    </section>
  );
}
