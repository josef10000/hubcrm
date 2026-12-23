import { Infrastructure } from './Infrastructure';
import { useEffect, useState, useRef, type ReactNode, type FormEvent } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { LockKeyhole, Vault, ShieldCheck } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { vaultRequest, confirmationMessage } from './vaultRequest';
import { useAuth } from '@auth';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { challengeFor, finishChallenge, TotpInput, type Challenge } from '@/shared/components/TotpChallenge';
import { Button } from '@shared/design-system';
import type { Vault18, Command18 } from '@/shared/operations/secrets18';
import { Field } from '../components/OperationsElements';
import { confirmPasskey } from './Passkey';
import { Dashboard } from './Dashboard';
import type { Agent } from './helpers';
import './secrets.css';
type Props = { orgId: string; agents: Agent[]; passkeys?: ReactNode };
export default function Secrets(props: Props) {
  const { user } = useAuth();
  const privacy = useHubPrivacy();
  return !user || privacy ? (
    <section className="hs-gate">
      <LockKeyhole />
      <h2>Hub Secrets protegido</h2>
      <p>
        {privacy ? 'Desative a privacidade para confirmar sua identidade.' : 'Entre novamente para acessar.'}
      </p>
    </section>
  ) : (
    <Session {...props} uid={user.uid} key={JSON.stringify([user.uid, props.orgId])} />
  );
}
function Session({ uid, orgId, agents, passkeys }: Props & { uid: string }) {
  const [vault, setVault] = useState<Vault18>();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const proof = useRef('');
  const request = useRef<AbortController | null>(null);
  const user = auth.currentUser;
  const password = user?.providerData.some((p: { providerId: string }) => p.providerId === 'password');
  const google = user?.providerData.some((p: { providerId: string }) => p.providerId === 'google.com');
  function close(reason = '') {
    request.current?.abort();
    request.current = null;
    proof.current = '';
    setVault(undefined);
    setDeadline(0);
    setBusy(false);
    setChallenge(null);
    setError(reason);
  }
  useEffect(
    () => () => {
      request.current?.abort();
      proof.current = '';
    },
    [],
  );
  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const left = Math.ceil((deadline - Date.now()) / 1000);
      if (left <= 0 || auth.currentUser?.uid !== uid)
        close('A sessão do cofre expirou. Confirme novamente sua identidade.');
      else setSeconds(left);
    };
    const hide = () => {
      if (document.hidden) close();
    };
    tick();
    const id = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', hide);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', hide);
    };
  }, [deadline, uid]);
  async function run(command: Command18, form?: HTMLFormElement, viaGoogle = false) {
    if (request.current || !user || user.uid !== uid) return;
    if (!form && (!deadline || deadline <= Date.now())) {
      close();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setBusy(true);
    setError('');
    let stage: 'login' | 'server' | 'device' = form ? 'login' : 'server';
    try {
      if (form) {
        if (challenge) await finishChallenge(challenge, form);
        else if (password && user.email && !viaGoogle) {
          const credential = EmailAuthProvider.credential(
            user.email,
            String(new FormData(form).get('password') ?? ''),
          );
          form.reset();
          await reauthenticateWithCredential(user, credential);
        } else if (google) {
          form.reset();
          const provider = new GoogleAuthProvider();
          provider.setCustomParameters({ login_hint: user.email || '' });
          await reauthenticateWithPopup(user, provider);
        } else throw new Error();
        if (signal.aborted || auth.currentUser?.uid !== uid) return;
        setChallenge(null);
        proof.current = '';
      }
      stage = 'server';
      const until = Date.now() + 285000;
      const send = () => vaultRequest('secrets', { orgId, ...command }, proof.current, signal);
      let response = await send();
      if (signal.aborted || auth.currentUser?.uid !== uid) return;
      if (form && response.status === 428 && (await response.json()).code === 'passkey_required') {
        stage = 'device';
        const result = await confirmPasskey(orgId);
        if (signal.aborted || auth.currentUser?.uid !== uid) return;
        proof.current = result;
        stage = 'server';
        response = await send();
      }
      if (signal.aborted || auth.currentUser?.uid !== uid) return;
      if ([401, 403, 428].includes(response.status)) {
        const code = (await response.json().catch(() => ({}))).code;
        close(
          code === 'organization_forbidden'
            ? 'O cofre está vinculado à organização principal da conta. Reabra o Hub nessa organização.'
            : code === 'reauth_required' || response.status === 428
              ? 'A confirmação do cofre expirou. Abra o cofre novamente.'
              : response.status === 401
                ? 'A sessão do Hub expirou. Entre novamente no Hub.'
                : 'O cofre exige a conta verificada do proprietário e autorização para esta operação.',
        );
        return;
      }
      if (!response.ok) {
        setError(
          response.status === 409
            ? 'Houve um conflito. Feche a janela e atualize o cofre antes de tentar novamente.'
            : response.status === 429
              ? 'Limite atingido. Aguarde antes de tentar novamente.'
              : response.status === 400
                ? command.action === 'portable-restore'
                  ? 'Confira o arquivo e a senha do backup portátil.'
                  : 'Confira os campos, permissões e limites da operação.'
                : 'Serviço do cofre indisponível. Verifique a configuração do servidor.',
        );
        return;
      }
      const data: Vault18 = await response.json();
      if (signal.aborted || auth.currentUser?.uid !== uid) return;
      if (!data.ready) {
        close(
          'Configure HUB_OPERATIONS_ENCRYPTION_KEY nas variáveis de produção da Vercel e faça um novo deploy. Preserve a chave existente se já houver credenciais.',
        );
        return;
      }
      if (!Array.isArray(data.items)) throw new Error();
      const { token, backup, ...meta } = data;
      if (form) {
        if (document.hidden || Date.now() >= until) {
          close('A confirmação foi interrompida. Mantenha esta aba aberta e tente novamente.');
          return;
        }
        setDeadline(until);
      }
      setVault(meta);
      return { token, backup, meta };
    } catch (cause) {
      if (signal.aborted) return;
      if (stage === 'login') {
        const pending = challengeFor(cause);
        if (pending) setChallenge(pending);
        else setError(confirmationMessage(cause, !!challenge));
      } else if (stage === 'device')
        close(
          'A conta foi confirmada. Não foi possível validar a chave de acesso do dispositivo. Tente novamente com a chave cadastrada.',
        );
      else if (form)
        close(
          'A conta foi confirmada, mas não foi possível acessar o servidor do cofre. Confira a conexão e tente novamente.',
        );
      else setError('Não foi possível confirmar a operação. Atualize o cofre antes de tentar novamente.');
    } finally {
      if (!signal.aborted) {
        setBusy(false);
        request.current = null;
      }
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void run({ action: 'list' }, e.currentTarget);
  }
  if (!vault)
    return (
      <section className="hs-gate">
        <span className="hs-vault">
          <Vault size={42} strokeWidth={1.45} />
        </span>
        <h2>Hub Secrets</h2>
        <p>Guarde credenciais e controle o que cada agente pode fazer sem expor suas chaves originais.</p>
        <form className="ops-form" onSubmit={submit}>
          {challenge ? (
            <TotpInput />
          ) : password ? (
            <Field label="Senha da sua conta Hub">
              <input name="password" type="password" autoComplete="current-password" required />
            </Field>
          ) : null}
          {error && <p role="alert">{error}</p>}
          {password || google || challenge ? (
            <Button type="submit" isLoading={busy}>
              <LockKeyhole size={16} />{' '}
              {challenge ? 'Confirmar código' : password ? 'Abrir cofre' : 'Confirmar com Google'}
            </Button>
          ) : (
            <p>Use uma conta com senha ou Google.</p>
          )}
          {password && google && !challenge && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={(e) => {
                if (e.currentTarget.form) void run({ action: 'list' }, e.currentTarget.form, true);
              }}
            >
              Confirmar com Google
            </Button>
          )}
          {challenge && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => close()}>
              Recomeçar
            </Button>
          )}
        </form>
        <small className="hs-row">
          <ShieldCheck size={15} /> A sessão dura até 5 minutos e encerra ao ocultar esta guia.
        </small>
      </section>
    );
  return (
    <Dashboard
      infrastructure={<Infrastructure orgId={orgId} proof={proof.current} locked={vault.locked} />}
      {...{ vault, agents, passkeys, error, busy, seconds }}
      close={() => close()}
      clear={() => setError('')}
      run={run}
    />
  );
}
