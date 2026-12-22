import {challengeFor,finishChallenge,TotpInput,type Challenge} from '@/shared/components/TotpChallenge';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { EyeOff, KeyRound, ShieldCheck, UnlockKeyhole, X } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuth } from '@auth';

const eventName = 'hub:privacy-mode:request-toggle';
const storageKey = (uid: string) => `hubcrm-privacy-mode:${uid}`;

function readPrivacyMode(uid?: string) {
  if (!uid) return false;
  try {
    return localStorage.getItem(storageKey(uid)) === 'enabled';
  } catch {
    return false;
  }
}

function providerLabel(providerId: string) {
  if (providerId === 'google.com') return 'Google';
  if (providerId === 'facebook.com') return 'Facebook';
  if (providerId === 'apple.com') return 'Apple';
  if (providerId === 'microsoft.com') return 'Microsoft';
  if (providerId === 'github.com') return 'GitHub';
  return 'provedor da conta';
}

export function PrivacyModeController() {
  const { user } = useAuth();
  const [savedState, setSavedState] = useState(() => ({ uid: auth.currentUser?.uid || '', active: readPrivacyMode(auth.currentUser?.uid) }));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [challenge,setChallenge]=useState<Challenge|null>(null);
  const [busy, setBusy] = useState(false);
  const [maskRects, setMaskRects] = useState<Array<{ left: number; top: number; width: number; height: number }>>([]);
  const active = user ? (savedState.uid === user.uid ? savedState.active : readPrivacyMode(user.uid)) : false;
  const hasPasswordProvider = Boolean(user?.providerData.some(provider => provider.providerId === 'password'));
  const alternateProvider = useMemo(
    () => user?.providerData.find(provider => provider.providerId !== 'password' && provider.providerId !== 'firebase')?.providerId || '',
    [user]
  );

  useEffect(() => {
    setSavedState({ uid: user?.uid || '', active: readPrivacyMode(user?.uid) });
    setDialogOpen(false);
    setPassword('');
    setError('');
  }, [user?.uid]);

  useEffect(() => {
    // Lock all open monitors. Unlock still requires reauthentication in this tab.
    if(!user)return;
    const lock=(e:StorageEvent)=>{
      if(e.key===storageKey(user.uid)&&e.newValue==='enabled')setSavedState({uid:user.uid,active:true});
    };
    window.addEventListener('storage',lock);
    return ()=>window.removeEventListener('storage',lock);
  },[user]);

  useEffect(() => {
    const openDialog = () => {
      if (!user) return;
      setPassword('');
      setError('');
      setDialogOpen(true);
    };
    window.addEventListener(eventName, openDialog);
    return () => window.removeEventListener(eventName, openDialog);
  }, [user]);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    const wasInert = root.inert;
    root.inert = dialogOpen;
    return () => { root.inert = wasInert; };
  }, [active, dialogOpen]);

  useEffect(() => {
    const root = document.documentElement;
    if (!active) {
      delete root.dataset.hubPrivacy;
      setMaskRects([]);
      return;
    }
    root.dataset.hubPrivacy = 'active';
    let frame = 0;
    let previousKey = '';
    const scan = () => {
      frame = 0;
      const rects: Array<{ left: number; top: number; width: number; height: number }> = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let current: Node | null;
      while ((current = walker.nextNode())) {
        const textNode = current as Text;
        const parent = textNode.parentElement;
        if (!parent || parent.closest('[data-privacy-ui="true"],script,style,noscript,template,[hidden],[aria-hidden="true"]')) continue;
        const text = textNode.textContent || '';
        const matches = text.matchAll(/[+\-−]?\d+(?:[.,:/-]\d+)*(?:%|[kKmM])?/g);
        for (const match of matches) {
          if (!match[0]) continue;
          const range = document.createRange();
          range.setStart(textNode, match.index || 0);
          range.setEnd(textNode, (match.index || 0) + match[0].length);
          for (const rect of Array.from(range.getClientRects())) {
            if (rect.width < 0.5 || rect.height < 1) continue;
            rects.push({ left: rect.left - 1.5, top: rect.top - 1, width: rect.width + 3, height: rect.height + 2 });
          }
        }
      }
      const key = rects.map(rect => `${Math.round(rect.left)}:${Math.round(rect.top)}:${Math.round(rect.width)}:${Math.round(rect.height)}`).join('|');
      if (key !== previousKey) {
        previousKey = key;
        setMaskRects(rects);
      }
    };
    const scheduleScan = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    };
    const observer = new MutationObserver(scheduleScan);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] });
    window.addEventListener('scroll', scheduleScan, true);
    window.addEventListener('resize', scheduleScan);
    scheduleScan();
    return () => {
      delete root.dataset.hubPrivacy;
      observer.disconnect();
      window.removeEventListener('scroll', scheduleScan, true);
      window.removeEventListener('resize', scheduleScan);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [active]);

  useEffect(() => {
    if (!dialogOpen){setChallenge(null);setPassword('');return;}
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) setDialogOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogOpen, busy]);

  function closeDialog() {
    if (busy) return;
    setDialogOpen(false);
    setPassword('');
    setError('');
  }

  async function verifyAndToggle(event: React.FormEvent) {
    event.preventDefault();
    const currentUser = auth.currentUser;
    if (!user || !currentUser || currentUser.uid !== user.uid) {
      setError('Sua sessão não está disponível. Entre novamente no Hub e tente outra vez.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      if(challenge){
        const result=await finishChallenge(challenge,event.currentTarget as HTMLFormElement);
        if(result.user.uid!==user.uid)throw new Error();
      }else if (hasPasswordProvider) {
        if (!currentUser.email || !password) {
          setError('Digite a senha da sua conta para continuar.');
          return;
        }
        const credential = EmailAuthProvider.credential(currentUser.email, password);
        await reauthenticateWithCredential(currentUser, credential);
      } else if (alternateProvider) {
        const provider = alternateProvider === 'google.com'
          ? new GoogleAuthProvider()
          : new OAuthProvider(alternateProvider);
        await reauthenticateWithPopup(currentUser, provider);
      } else {
        setError('Esta conta não tem senha ou provedor compatível para confirmar a identidade.');
        return;
      }

      if(auth.currentUser?.uid!==user.uid)throw new Error();
      setChallenge(null);
      const next = !active;
      try {
        localStorage.setItem(storageKey(user.uid), next ? 'enabled' : 'disabled');
      } catch {
        setError('Não foi possível salvar o modo neste navegador. Verifique as permissões de armazenamento.');
        return;
      }
      setSavedState({ uid: user.uid, active: next });
      setDialogOpen(false);
      setPassword('');
    } catch (cause) {
      const pending=challengeFor(cause);
      if(pending){setChallenge(pending);setPassword('');return;}
      const code = typeof cause === 'object' && cause && 'code' in cause ? String(cause.code) : '';
      setError(code === 'auth/wrong-password' || code === 'auth/invalid-credential'
        ? 'A senha não confere. Tente novamente.'
        : code === 'auth/popup-closed-by-user'
          ? 'A confirmação foi cancelada.'
          : 'Não foi possível confirmar sua identidade. Confira os dados e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  if (!user || (!active && !dialogOpen)) return null;

  return createPortal(
    <>
      {active && (
        <>
          <div className="fixed inset-0 z-[1000001] pointer-events-none" aria-hidden="true" data-privacy-ui="true">
            {maskRects.map((rect, index) => <span key={`${index}-${rect.left}-${rect.top}`} className="fixed flex items-center justify-center overflow-hidden rounded-[3px] bg-[#050812] font-mono font-bold leading-none tracking-[1px] text-white" style={{ left: rect.left, top: rect.top, width: Math.max(rect.width, 25), height: Math.max(rect.height, 11), fontSize: Math.min(11, Math.max(7, rect.height * 0.62)) }}>****</span>)}
          </div>
          <div className="fixed right-3 top-3 z-[1000002] flex items-center gap-2 rounded-xl border border-teal-200/20 bg-[#07120f]/95 px-3 py-2 text-xs text-teal-100 shadow-xl backdrop-blur-xl" data-privacy-ui="true">
            <EyeOff size={14}/><span>Privacidade ativa</span>
            <button type="button" onClick={() => { setError(''); setDialogOpen(true); }} className="ml-1 inline-flex items-center gap-1 rounded-lg bg-teal-300/15 px-2 py-1.5 font-semibold text-teal-100 hover:bg-teal-300/25"><UnlockKeyhole size={13}/> Desbloquear</button>
          </div>
        </>
      )}

      {dialogOpen && (
        <div className="fixed inset-0 z-[1000003] grid place-items-center bg-[#02040a]/95 px-4 py-6 text-white backdrop-blur-2xl" role="presentation" data-dock-suppress="true" data-privacy-ui="true" onMouseDown={event => { if (event.target === event.currentTarget) closeDialog(); }}>
          <form onSubmit={verifyAndToggle} className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d1421] p-6 shadow-[0_28px_100px_rgba(0,0,0,.7)]" role="dialog" aria-modal="true" aria-labelledby="privacy-confirm-title">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-300/10 text-teal-200"><ShieldCheck size={21}/></div>
                <div><h2 id="privacy-confirm-title" className="text-lg font-semibold">{active ? 'Desativar privacidade' : 'Ativar privacidade'}</h2><p className="mt-1 text-xs text-slate-400">Confirme que é você para continuar.</p></div>
              </div>
              <button type="button" onClick={closeDialog} disabled={busy} aria-label="Fechar" className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-40"><X size={17}/></button>
            </div>
            {challenge?<TotpInput/>:hasPasswordProvider ? <>
              <label htmlFor="privacy-confirm-password" className="mb-2 block text-xs font-medium text-slate-300">Senha da sua conta</label>
              <div className="relative">
                <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true"/>
                <input id="privacy-confirm-password" name="current-password" type="password" autoComplete="current-password" autoFocus required value={password} onChange={event => setPassword(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070b12] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-teal-300/50" placeholder="Digite sua senha" />
              </div>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">A senha é validada pelo Firebase e não é armazenada pelo Hub.</p>
            </> : <p className="rounded-xl border border-white/8 bg-white/[.03] p-3 text-sm leading-6 text-slate-300">Sua conta usa {providerLabel(alternateProvider)}. Confirme com o mesmo provedor para continuar.</p>}
            {error && <p role="alert" className="mt-3 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={closeDialog} disabled={busy} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5 disabled:opacity-40">Cancelar</button>
              <button type="submit" disabled={busy || (!hasPasswordProvider && !alternateProvider)} className="inline-flex min-w-36 items-center justify-center gap-2 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-200 disabled:opacity-50">
                {busy ? 'Verificando…' : hasPasswordProvider ? 'Confirmar' : `Confirmar com ${providerLabel(alternateProvider)}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </>,
    document.body
  );
}

