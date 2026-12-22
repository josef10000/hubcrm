import {useHubPrivacy} from '@/shared/hooks/useHubPrivacy';
import AccessControls from './AccessControls';
import {challengeFor,finishChallenge,TotpInput,type Challenge} from '@/shared/components/TotpChallenge';
import { useState, type FormEvent } from 'react';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@auth';
import { auth } from '@/lib/firebase';

export function SessionSettings() {
  const { user } = useAuth();
  const masked=useHubPrivacy();
  const [open, setOpen] = useState(false);
  const [challenge,setChallenge]=useState<Challenge|null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  if (!user) return null;
  const passwordLogin = user.providerData.some(p => p.providerId === 'password');
  const lastLogin = user.metadata.lastSignInTime;
  const uid = user.uid;

  async function revoke(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = auth.currentUser;
    if (!current?.email || current.uid !== uid || busy) return;
    const form = event.currentTarget;
    const password = String(new FormData(form).get('password') || '');
    if(!challenge)form.reset();
    if (!password&&!challenge) return;
    setBusy(true);
    setNotice('Confirmando sua identidade…');
    let revoked = false;
    let requested = false;
    try {
      const credential = EmailAuthProvider.credential(current.email, password);
      const verified = challenge?await finishChallenge(challenge,form):await reauthenticateWithCredential(current, credential);
      if(verified.user.uid!==uid)return;
      setChallenge(null);
      const token = await verified.user.getIdToken();
      if (auth.currentUser?.uid !== uid) return;
      requested = true;
      const response = await fetch('/api/system_handler?action=revoke-my-sessions', {
        method: 'POST', headers: {Authorization: 'Bearer '+token}, signal: AbortSignal.timeout(20000),
      });
      if (!response.ok || (await response.json()).revoked !== true) throw new Error();
      revoked = true;
      if(challenge){await auth.signOut();return;}
      setNotice('Sessões revogadas. Renovando este acesso…');
      // Firebase revokes all refresh tokens. Reauthenticate beyond its second-resolution cutoff.
      await new Promise(resolve => window.setTimeout(resolve, 1200));
      if (auth.currentUser?.uid !== uid) return;
      await reauthenticateWithCredential(current, credential);
      setNotice('Este acesso foi renovado. Outros dispositivos podem levar até uma hora para solicitar novo login.');
      setOpen(false);
    } catch (error) {
      const pending=challengeFor(error);
      if(!requested&&pending){setChallenge(pending);setNotice('Confirme o segundo fator. Será necessário entrar novamente em todos os dispositivos.');return;}
      setNotice(revoked ? 'Sessões revogadas. Entre novamente neste dispositivo.' :
        requested ? 'Não foi possível confirmar a revogação. Verifique a conexão e tente novamente.' :
          'Não foi possível validar sua senha. Confira as credenciais e a conexão.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="hub-panel mb-8 p-6 space-y-4 text-text-main">
    <h3 className="font-semibold text-lg flex gap-2 items-center"><ShieldCheck size={20} className="text-primary-400"/>Segurança da conta</h3>
    <p className="text-sm break-all">{masked?'****':user.email}</p>
    <p className="text-sm text-text-muted">Último login registrado nesta conta · {masked?'****':lastLogin ? new Date(lastLogin).toLocaleString('pt-BR') : 'Indisponível'}</p>
    <AccessControls user={user} key={user.uid}/>
    {!passwordLogin ? <p className="text-sm text-text-muted">A revogação de outras sessões exige uma conta com senha.</p> :
      !open ? <button className="rounded-xl px-4 py-2 bg-primary-500/15" onClick={()=>{setOpen(true);setNotice('');}}>Encerrar outras sessões</button> :
      <form onSubmit={revoke} className="space-y-3">
        <p className="text-sm text-text-muted">A ação revoga todos os acessos e tenta renovar este navegador com sua senha. Se a renovação falhar, entre novamente. Outros dispositivos podem continuar conectados por até uma hora.</p>
        {challenge?<TotpInput/>:<label className="block text-sm">Senha atual
          <input className="mt-1 block w-full max-w-sm px-3 rounded-xl" name="password" autoComplete="current-password" type="password" required disabled={busy}/>
        </label>}
        <div className="flex gap-3 flex-wrap">
          <button type="submit" className="rounded-xl px-4 py-2 bg-red-500/15 disabled:opacity-50" disabled={busy}>Confirmar encerramento</button>
          <button type="button" disabled={busy} onClick={()=>{setOpen(false);setNotice('');setChallenge(null);}}>Cancelar</button>
        </div>
      </form>}
    <p role="status" className="text-sm text-text-muted">{notice}</p>
  </section>;
}
