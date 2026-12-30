import {challengeFor,finishChallenge,TotpInput,type Challenge} from '@/shared/components/TotpChallenge';
import './Auth.css';
import React, { useState } from 'react';
import { auth, googleProvider } from '@/lib/authClient';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { IdeasStudioLogo } from '@shared/components/IdeasStudioLogo';
import HubCentralLogo from '@shared/components/HubCentralLogo';

export default function Auth({ brand = 'Hub Central' }: { brand?: string }) {
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [challenge,setChallenge]=useState<Challenge|null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [visible,setVisible] = useState(false);
  const [password, setPassword] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      const next=challengeFor(err);
      if(next){setChallenge(next);setLoading(false);return;}
      if (err.code === 'auth/unauthorized-domain') {
        setError('Domínio não autorizado. Adicione a URL atual nos "Domínios Autorizados" do Firebase.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Login com Google não está ativado no Firebase Console.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('O pop-up de login foi fechado antes de concluir.');
      } else if (err.code === 'auth/popup-blocked') {
        setError('O pop-up foi bloqueado pelo navegador. Permita pop-ups para este site.');
      } else {
        setError('Não foi possível entrar. Verifique a conta e a conexão.');
      }
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if(challenge){
        await finishChallenge(challenge,e.currentTarget);
        return;
      }
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else if (mode === 'register') {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setPassword('');
      const next=challengeFor(err);
      if(next){setChallenge(next);return;}
      if(challenge)setError('Código inválido ou expirado. Tente novamente ou volte ao login.');
      else if (err.code === 'auth/email-already-in-use') setError('Este e-mail já está em uso.');
      else if (err.code === 'auth/invalid-email') setError('E-mail inválido.');
      else if (err.code === 'auth/weak-password') setError('A senha deve ter pelo menos 6 caracteres.');
      else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') setError('E-mail ou senha incorretos.');
      else setError('Não foi possível concluir. Verifique os dados e a conexão.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Por favor, insira seu e-mail para redefinir a senha.');
      return;
    }
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setMessage('Se houver uma conta compatível, você receberá as instruções por e-mail.');
      setMode('login');
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {setMessage('Se houver uma conta compatível, você receberá as instruções por e-mail.');setMode('login');}
      else setError('Não foi possível concluir. Verifique os dados e a conexão.');
    } finally {
      setLoading(false);
    }
  };

  function switchMode(next: typeof mode) {
    setMode(next);
    setChallenge(null);
    setError('');
    setMessage('');
    setVisible(false);
    setPassword('');
  }

  const login = mode === 'login';
  const forgot = mode === 'forgot';
  return (
    <main id="hub-access">
      <section aria-labelledby="access-title">
        <header>
          {brand === 'Hub Central' ? <HubCentralLogo size={40} /> :
            <><IdeasStudioLogo className="h-10 w-10" />{brand}</>}
        </header>
        <h1 id="access-title">{challenge ? 'Verificação em duas etapas' : forgot ? 'Recuperar senha' : login ? 'Entrar na sua conta' : 'Criar conta'}</h1>
        {forgot && !challenge && <p>Informe seu e-mail para receber o link de recuperação.</p>}
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <form onSubmit={forgot && !challenge ? handleResetPassword : handleEmailAuth}>
          {challenge ? <TotpInput /> : <>
            <div>
              <label htmlFor="access-email">E-mail</label>
              <div className="access-field">
                <Mail size={18} aria-hidden="true" />
                <input id="access-email" type="email" autoComplete="username" required value={email}
                  onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" />
              </div>
            </div>
            {!forgot && <div>
              <div className="access-row">
                <label htmlFor="access-pass">Senha</label>
                {login && <button type="button" disabled={loading} onClick={()=>switchMode('forgot')}>Esqueci a senha</button>}
              </div>
              <div className="access-field">
                <Lock size={18} aria-hidden="true" />
                <input id="access-pass" type={visible?'text':'password'} required value={password}
                  autoComplete={login?'current-password':'new-password'} onChange={e=>setPassword(e.target.value)}
                  placeholder={login?'Digite sua senha':'Mínimo de 6 caracteres'} />
                <button type="button" aria-label={visible?'Ocultar senha':'Mostrar senha'} onClick={()=>setVisible(!visible)}>
                  {visible?<EyeOff size={18}/>:<Eye size={18}/>}
                </button>
              </div>
            </div>}
          </>}
          <button type="submit" disabled={loading}>
            {loading?'Aguarde…':challenge?'Confirmar acesso':forgot?'Enviar link':login?'Entrar':'Criar conta'}
            {!loading && <ArrowRight size={18} aria-hidden="true"/>}
          </button>
        </form>
        {!challenge && !forgot && <>
          <div className="access-divider">ou</div>
          <button className="access-google" type="button" onClick={handleGoogleSignIn} disabled={loading}>
            <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
            Continuar com Google
          </button>
        </>}
        <div className="access-bottom">
          {login && !challenge && 'Ainda não tem conta? '}
          <button type="button" disabled={loading} onClick={()=>switchMode(login && !challenge?'register':'login')}>
            {login && !challenge?'Criar conta':'Voltar ao login'}
          </button>
        </div>
      </section>
    </main>
  );
}
