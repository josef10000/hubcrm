import {EventCheck} from './EventCheck';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Overview } from '@/shared/operations/contracts';
import { parseMediaIntent } from '@/shared/mediaIntent';
import { SessionHealth } from '../components/SessionHealth';
import { checks, compareCopies } from './diagnostics';
import { Preview } from './MediaProposal';

const link = 'text-sm text-primary-400 hover:underline disabled:opacity-40';
export default function Homologation(props: { orgId?:string;data?: Overview | null; stale: boolean }) {
  const privacy = useHubPrivacy();
  return privacy ? <p>Diagnóstico protegido · ****</p> : <Panel {...props} />;
}
function Panel({ data, stale,orgId }: { orgId?:string;data?: Overview | null; stale: boolean }) {
  const [now, setNow] = useState(Date.now);
  const [text, setText] = useState('');
  const intent = parseMediaIntent(text);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(id);
  }, []);
  const rows = checks(data, stale, now);
  function save() {
    const href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              version: 1,
              at: new Date().toISOString(),
              secureContext: window.isSecureContext,
              checks: checks(data, stale, Date.now()),
            },
            null,
            2,
          ),
        ],
        { type: 'application/json' },
      ),
    );
    const a = document.createElement('a');
    a.href = href;
    a.download = 'hub-homologacao.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  }
  return (
    <section className="space-y-6">
      <div className="ops-section-heading">
        <div>
          <h2>
            Homologação · {rows.filter((r) => r.state === 'Confirmado').length} de {rows.length} sinais
            confirmados
          </h2>
          <p className="ops-note">
            Última leitura da central. Sem sinal recente, serviços ficam pendentes. Este relatório não certifica
            uma implantação.
          </p>
        </div>
        <button className={link} onClick={save}>
          Baixar diagnóstico sem identificadores
        </button>
      </div>
      {orgId&&<EventCheck key={orgId} orgId={orgId}/>}
      <div className="grid gap-x-8 md:grid-cols-2">
        {rows.map(({ name, state }) => (
          <div className="flex justify-between gap-2 border-b border-current/10 py-3 text-sm" key={name}>
            {name}
            <span
              className={
                state === 'Confirmado'
                  ? 'text-emerald-400'
                  : state === 'Revisar'
                    ? 'text-amber-400'
                    : 'text-text-muted'
              }
            >
              {state}
            </span>
          </div>
        ))}
      </div>
      <p className="ops-note">
        {window.isSecureContext ? 'Contexto seguro neste navegador' : 'Conexão insegura'} · Confira a validade
        do certificado no servidor. {data && !stale && data.policy.paused ? 'Agentes pausados.' : ''}
      </p>
      <nav className="flex flex-wrap gap-4">
        <Link className={link} to="/operations?tab=installation">
          Instalação →
        </Link>
        <Link className={link} to="/operations?tab=connections">
          Testar conexões →
        </Link>
        <Link className={link} to="/operations?tab=knowledge">
          Revisar memória →
        </Link>
      </nav>
      <SessionHealth masked={false} />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="hub-panel space-y-3 p-4">
          <h3>DaVinci · ensaio do Hub Media</h3>
          <p className="ops-note">
            Interpretação local, sem IA. Experimente “DaVinci, baixe o filme Metrópolis e coloque no acervo”.
            Este ensaio não inicia transferências.
          </p>
          <label className="ops-field">
            Pedido de teste
            <input value={text} maxLength={180} onChange={(e) => setText(e.target.value)} />
          </label>
          {intent ? (
            <>
              <Preview intent={intent} />
              <details>
                <summary className="cursor-pointer text-sm">Contrato para o gateway</summary>
                <pre className="whitespace-pre-wrap break-all text-xs">{JSON.stringify(intent, null, 2)}</pre>
              </details>
            </>
          ) : (
            text && <p role="status">Pedido não reconhecido ou bloqueado.</p>
          )}
        </section>
        <Comparison />
      </div>
    </section>
  );
}
function Comparison() {
  const [files, set] = useState<(File | undefined)[]>([]);
  const [result, show] = useState('');
  const [busy, wait] = useState(false);
  async function run() {
    if (!files[0] || !files[1]) return;
    wait(true);
    try {
      show(
        (await compareCopies(files[0], files[1]))
          ? 'Arquivos idênticos byte a byte.'
          : 'Arquivos diferentes. Confira a ordem e os registros no servidor.',
      );
    } catch {
      show('Confira a leitura, o tamanho e o conteúdo dos dois arquivos.');
    } finally {
      wait(false);
    }
  }
  return (
    <section className="hub-panel space-y-3 p-4">
      <h3>Ensaio de restauração</h3>
      <p className="ops-note">
        Compare duas exportações locais de até 32 MiB cada, sem envio. A comparação não restaura o banco nem
        valida permissões.
      </p>
      {['Origem', 'Cópia restaurada'].map((name, i) => (
        <label key={name} className="ops-field">
          {name}
          <input
            type="file"
            disabled={busy}
            onChange={(e) => {
              const next = [...files];
              next[i] = e.target.files?.[0];
              set(next);
              show('');
            }}
          />
        </label>
      ))}
      <button className={link} disabled={busy || !files[0] || !files[1]} onClick={() => void run()}>
        {busy ? 'Comparando…' : 'Comparar arquivos'}
      </button>
      <p role="status" className="ops-note">
        {result}
      </p>
    </section>
  );
}
