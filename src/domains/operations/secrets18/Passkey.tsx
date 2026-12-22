import { useEffect, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { authFetch } from '@/lib/authFetch';
async function request(orgId: string, action: string, response?: unknown, proof = '') {
  const r = await authFetch('/api/system_handler?action=operations&op=secret-auth', {
    method: 'POST',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'X-Hub-Proof': proof },
    body: JSON.stringify({ orgId, action, response }),
  });
  if (!r.ok) throw new Error('Não foi possível confirmar a chave de acesso.');
  return r.json();
}
export async function confirmPasskey(orgId: string): Promise<string> {
  if (!(await request(orgId, 'status')).active) return '';
  const web = await import('@simplewebauthn/browser');
  const { options } = await request(orgId, 'begin-auth');
  const response = await web.startAuthentication({ optionsJSON: options });
  return (await request(orgId, 'finish-auth', response)).proof;
}
export default function Passkey({ orgId }: { orgId: string }) {
  const [active, set] = useState<boolean>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  useEffect(() => {
    void request(orgId, 'status')
      .then((d) => set(d.active))
      .catch(() => fail(true));
  }, [orgId]);
  async function change() {
    wait(true);
    fail(false);
    try {
      if (active) await request(orgId, 'remove', undefined, await confirmPasskey(orgId));
      else {
        const web = await import('@simplewebauthn/browser');
        const { options } = await request(orgId, 'begin-register');
        await request(orgId, 'finish-register', await web.startRegistration({ optionsJSON: options }));
      }
      window.location.reload();
    } catch {
      fail(true);
      wait(false);
    }
  }
  return (
    <>
      <section className="hs-line">
        <h3>Conectar outro sistema</h3>
        <p>
          Use estes dados no servidor de destino com uma chave virtual exclusiva. Guarde a chave no gerenciador
          de segredos do destino.
        </p>
        <label>
          Organização · HUB_ORG_ID
          <input readOnly value={orgId} onFocus={(e) => e.currentTarget.select()} />
        </label>
        <label>
          Endereço do Hub · HUB_URL
          <input readOnly value={window.location.origin} onFocus={(e) => e.currentTarget.select()} />
        </label>
        <details>
          <summary>Contrato HTTPS</summary>
          <p>
            Envie POST para <code>/api/system_handler?action=operations&amp;op=secret-use</code> com
            Authorization Bearer e a chave virtual. Para listar modelos, envie o JSON abaixo com a permissão
            correspondente.
          </p>
          <code>{JSON.stringify({ orgId, capability: 'models', input: {} })}</code>
        </details>
      </section>
      <section className="hs-line">
        <h3>
          <Fingerprint size={18} /> Chave de acesso
        </h3>
        <p>
          {active
            ? 'A abertura também exige sua chave de acesso.'
            : 'Use uma chave sincronizada ou com recuperação. Se perdê-la, o cofre ficará bloqueado.'}{' '}
          A página será recarregada após a alteração.
        </p>
        <button type="button" disabled={busy || active === undefined} onClick={change}>
          {active ? 'Remover com confirmação' : 'Cadastrar chave de acesso'}
        </button>
        {error && <p role="alert">Confira o domínio, o dispositivo e sua sessão.</p>}
      </section>
    </>
  );
}
