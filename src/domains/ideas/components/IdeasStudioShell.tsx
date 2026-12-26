import { useEffect } from 'react';
import { useAuth, usePermissions } from '@auth';
import { AlertTriangle, ArrowUpRight, Lightbulb, LoaderCircle, PanelsTopLeft } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { auth } from '@/lib/firebase';
import { IdeasStudioLogo } from '@shared/components/IdeasStudioLogo';
import Auth from '@auth/components/Auth';
import AccountAccessView from '@auth/views/AccountAccessView';
import { isLegacyClientProfile } from '../../../../shared/access';
import '../ideas-studio.css';

export function IdeasStudioGate({ children }: { children: React.ReactNode }) {
  const { user, userProfile, loading, errorMsg } = useAuth();
  const { hasPermission } = usePermissions();

  if (loading) return <div className="ideas-studio-auth"><div role="status" className="ideas-studio-loader"><LoaderCircle className="animate-spin" size={28}/><span>Abrindo seu espaço de ideias…</span></div></div>;
  if (errorMsg) return <div className="ideas-studio-auth"><div className="ideas-studio-message"><AlertTriangle size={26}/><h1>Não foi possível validar sua sessão</h1><p>{errorMsg}</p><button onClick={() => window.location.reload()}>Tentar novamente</button></div></div>;
  if (!user) return <Auth brand="Estúdio de Ideias" />;
  if (isLegacyClientProfile(userProfile)) return <div className="ideas-studio-auth"><div className="ideas-studio-message"><AlertTriangle size={26}/><h1>Esta conta não tem acesso</h1><p>Entre com sua conta do Hub Central para abrir o Estúdio de Ideias.</p><button onClick={() => void signOut(auth)}>Sair da conta</button></div></div>;
  if (userProfile?.orgId === 'pending') return <AccountAccessView />;
  if (!hasPermission('MANAGE_TEAM') && !hasPermission('MANAGE_SETTINGS')) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function IdeasStudioShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { userProfile } = useAuth();
  const activeIdeas = location.pathname === '/ideas-studio';
  useEffect(() => {
    const existingIcon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    const oldHref = existingIcon?.href;
    const icon = existingIcon ?? document.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/svg+xml';
    icon.href = '/ideas-studio.svg';
    if (!existingIcon) document.head.appendChild(icon);
    return () => {
      if (existingIcon && oldHref) existingIcon.href = oldHref;
      else icon.remove();
    };
  }, []);
  return <div className="ideas-studio-shell">
    <header className="ideas-studio-topbar">
      <Link to="/ideas-studio" className="ideas-studio-brand" aria-label="Estúdio de Ideias, início">
        <IdeasStudioLogo className="ideas-studio-mark" />
        <span><strong>Estúdio de Ideias</strong><small>seu espaço de pensamento</small></span>
      </Link>
      <nav className="ideas-studio-nav" aria-label="Navegação do Estúdio de Ideias">
        <Link aria-current={activeIdeas ? 'page' : undefined} className={activeIdeas ? 'active' : ''} to="/ideas-studio"><Lightbulb size={16}/> Ideias</Link>
        <Link aria-current={location.pathname.startsWith('/ideas-studio/canvas') ? 'page' : undefined} className={location.pathname.startsWith('/ideas-studio/canvas') ? 'active' : ''} to="/ideas-studio/canvas"><PanelsTopLeft size={16}/> Pranchetas</Link>
      </nav>
      <div className="ideas-studio-account"><span title={userProfile?.displayName || userProfile?.email || 'Conta conectada'}>{userProfile?.displayName || userProfile?.email || 'Conta Hub'}</span><Link to="/" title="Voltar ao Hub Central"><ArrowUpRight size={16}/><span>Hub Central</span></Link></div>
    </header>
    <div className="ideas-studio-content">{children}</div>
  </div>;
}
