import { useAuth, usePermissions } from '@auth';
import { AlertTriangle, ArrowUpRight, GitBranch, Lightbulb, LoaderCircle, PanelsTopLeft } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { auth } from '@/lib/firebase';
import Auth from '@auth/components/Auth';
import WaitingInviteView from '@auth/views/WaitingInviteView';
import { isLegacyClientProfile } from '../../../../shared/access';
import '../ideas-studio.css';

export function IdeasStudioGate({ children }: { children: React.ReactNode }) {
  const { user, userProfile, loading, errorMsg } = useAuth();
  const { hasPermission } = usePermissions();

  if (loading) return <div className="ideas-studio-auth"><div className="ideas-studio-loader"><LoaderCircle className="animate-spin" size={28}/><span>Abrindo seu espaço de ideias…</span></div></div>;
  if (errorMsg) return <div className="ideas-studio-auth"><div className="ideas-studio-message"><AlertTriangle size={26}/><h1>Não foi possível validar sua sessão</h1><p>{errorMsg}</p><button onClick={() => window.location.reload()}>Tentar novamente</button></div></div>;
  if (!user) return <Auth brand="Ideas Studio" />;
  if (isLegacyClientProfile(userProfile)) return <div className="ideas-studio-auth"><div className="ideas-studio-message"><AlertTriangle size={26}/><h1>Esta conta não tem acesso</h1><p>Entre com sua conta do Hub Central para abrir o Ideas Studio.</p><button onClick={() => void signOut(auth)}>Sair da conta</button></div></div>;
  if (userProfile?.orgId === 'pending') return <WaitingInviteView />;
  if (!hasPermission('MANAGE_TEAM') && !hasPermission('MANAGE_SETTINGS')) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function IdeasStudioShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { userProfile } = useAuth();
  const activeIdeas = location.pathname === '/ideas-studio';
  return <div className="ideas-studio-shell">
    <header className="ideas-studio-topbar">
      <Link to="/ideas-studio" className="ideas-studio-brand" aria-label="Ideas Studio, início">
        <span className="ideas-studio-mark"><GitBranch size={19}/></span>
        <span><strong>Ideas Studio</strong><small>seu espaço de pensamento</small></span>
      </Link>
      <nav className="ideas-studio-nav" aria-label="Navegação do Ideas Studio">
        <Link className={activeIdeas ? 'active' : ''} to="/ideas-studio"><Lightbulb size={16}/> Ideias</Link>
        <Link className={location.pathname.startsWith('/ideas-studio/canvas') ? 'active' : ''} to="/ideas-studio/canvas"><PanelsTopLeft size={16}/> Pranchetas</Link>
      </nav>
      <div className="ideas-studio-account"><span title={userProfile?.displayName || userProfile?.email || 'Conta conectada'}>{userProfile?.displayName || userProfile?.email || 'Conta Hub'}</span><Link to="/" title="Voltar ao Hub Central"><ArrowUpRight size={16}/><span>Hub Central</span></Link></div>
    </header>
    <div className="ideas-studio-content">{children}</div>
  </div>;
}
