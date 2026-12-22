import { useState, useEffect, type FormEvent } from 'react';
import {
  multiFactor,
  TotpMultiFactorGenerator,
  type User,
  type TotpSecret,
  sendEmailVerification,
  signOut,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { HubSelect } from '@/shared/components/HubSelect';
import { TotpInput } from '@/shared/components/TotpChallenge';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { idleMinutes, idleKey, readInterval, idleEvent, type LoginEntry } from '../../auth/security15';

export default function AccessControls({ user }: { user: User }) {
  const uid = user.uid;
  const masked = useHubPrivacy();
  const [duration, change] = useState(() => readInterval(uid));
  const [entries, show] = useState<LoginEntry[]>([]);
  const [status, message] = useState('');
  const [secret, assign] = useState<TotpSecret>();
  const [busy, setBusy] = useState(false);
  const [notice, tell] = useState('');
  const [active, enrolled] = useState(() =>
    multiFactor(user).enrolledFactors.some((f) => f.factorId === TotpMultiFactorGenerator.FACTOR_ID),
  );
  const google = user.providerData.some((p) => p.providerId === 'google.com');
  useEffect(() => {
    if (!secret) return;
    if (masked) {
      assign(undefined);
      return;
    }
    const handler = window.setTimeout(
      () => {
        assign(undefined);
        tell('Configuração expirada. Gere uma nova chave.');
      },
      Math.max(0, Date.parse(secret.enrollmentCompletionDeadline) - Date.now()),
    );
    return () => window.clearTimeout(handler);
  }, [secret, masked]);

  async function loadAccess() {
    message('Consultando…');
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/system_handler?action=my-access', {
        headers: { Authorization: 'Bearer ' + token },
        signal: AbortSignal.timeout(12000),
        cache: 'no-store',
      });
      if (!res.ok) throw new Error();
      const result = await res.json();
      if (!Array.isArray(result.entries) || auth.currentUser?.uid !== uid) throw new Error();
      show(result.entries);
      message(result.entries.length ? '' : 'Nenhum acesso registrado ainda.');
    } catch {
      message('Não foi possível consultar os acessos. Tente novamente.');
    }
  }
  function configure(value: string) {
    try {
      localStorage.setItem('hub.security.activity:'+uid,String(Date.now()));
      localStorage.setItem(idleKey(uid), value);
      change(readInterval(uid));
      window.dispatchEvent(new Event(idleEvent));
      tell('Preferência salva neste navegador.');
    } catch {
      tell('O navegador bloqueou o armazenamento da preferência.');
    }
  }
  async function enroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || masked || auth.currentUser?.uid !== uid) return;
    const form = event.currentTarget;
    setBusy(true);
    tell('');
    try {
      if (!user.emailVerified) {
        await sendEmailVerification(user);
        tell('Verifique seu e-mail e entre novamente antes de continuar.');
      } else if (!secret) {
        const session = await multiFactor(user).getSession();
        assign(await TotpMultiFactorGenerator.generateSecret(session));
      } else {
        const code = String(new FormData(form).get('totp') || '');
        form.reset();
        await multiFactor(user).enroll(
          TotpMultiFactorGenerator.assertionForEnrollment(secret, code),
          'Hub Central',
        );
        enrolled(true);
        assign(undefined);
        tell('Segundo fator ativado. O próximo login exigirá o código.');
      }
    } catch {
      tell(
        secret
          ? 'Não foi possível ativar. Confira o código e o relógio do dispositivo.'
          : 'Entre novamente e verifique se o Firebase Identity Platform permite o segundo fator.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Encerrar por inatividade
          <HubSelect
            className="mt-2 block"
            value={String(duration)}
            onChange={(e) => configure(e.target.value)}
          >
            {idleMinutes.map((n) => (
              <option key={n} value={String(n)}>
                {n ? n + ' minutos' : 'Desativado'}
              </option>
            ))}
          </HubSelect>
        </label>
        <button type="button" className="rounded-xl bg-primary-500/15 p-3" onClick={() => void signOut(auth)}>
          Sair agora
        </button>
      </div>
      <p className="text-text-muted">
        Válido para as guias autenticadas neste navegador. Salve seu trabalho antes de se afastar.
      </p>
      {!masked && (
        <details
          onToggle={(e) => {
            if (!e.currentTarget.open) show([]);
          }}
        >
          <summary className="cursor-pointer">Acessos recentes</summary>
          <p className="mt-2 text-text-muted">
            Até 12 autenticações observadas no Hub. Navegador e sistema são estimados. Um acesso anterior pode
            já ter terminado.
          </p>
          <button type="button" className="my-2 text-primary-400" onClick={() => void loadAccess()}>
            Consultar acessos
          </button>
          <p role="status">{status}</p>
          <ul className="divide-y divide-current/10">
            {entries.map((e) => (
              <li className="flex flex-wrap justify-between gap-2 py-2" key={e.at + e.provider}>
                <span>
                  {e.browser} · {e.platform} · {e.provider}
                </span>
                <time>{new Date(e.at).toLocaleString('pt-BR')}</time>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="space-y-2">
        <h4 className="font-medium">Verificação em duas etapas</h4>
        {active ? (
          <p className="text-primary-400">Aplicativo autenticador ativo</p>
        ) : import.meta.env.VITE_HUB_TOTP !== 'true' ? (
          <p className="text-text-muted">Cadastro de autenticador pendente de ativação no provedor.</p>
        ) : masked ? (
          <p>Desative o modo privacidade para configurar.</p>
        ) : (
          <form className="space-y-3" onSubmit={enroll}>
            {!secret ? (
              <p>
                Use um aplicativo autenticador com cópia de segurança. Guarde o acesso ao aplicativo para evitar
                perder a conta.
              </p>
            ) : (
              <>
                <p>
                  No autenticador, escolha inserir chave manualmente e use o tipo baseado em tempo. Não
                  compartilhe a chave.
                </p>
                <code className="block select-all break-all">{secret.secretKey}</code>
                <TotpInput />
                <button type="button" className="mr-3" onClick={() => assign(undefined)} disabled={busy}>
                  Cancelar
                </button>
              </>
            )}
            <button className="rounded-xl bg-primary-500/15 p-3" disabled={busy} type="submit">
              {secret
                ? 'Confirmar código'
                : user.emailVerified
                  ? 'Configurar autenticador'
                  : 'Verificar e-mail'}
            </button>
          </form>
        )}
        {google && (
          <a
            rel="noopener noreferrer"
            target="_blank"
            className="block text-primary-400"
            href="https://myaccount.google.com/signinoptions/passkeys"
          >
            Gerenciar chaves de acesso na conta Google ↗
          </a>
        )}
        <p role="status">{notice}</p>
      </div>
    </div>
  );
}
