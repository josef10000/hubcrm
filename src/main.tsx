import { startHealth } from './shared/sessionHealth';
import { StrictMode, lazy, Suspense, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './lib/authClient';
import Auth from './core/auth/components/Auth';
import ErrorBoundary from './shared/components/ErrorBoundary';
import { createRoot } from 'react-dom/client';

import './index.css';

import { Logger } from '@/lib/logger';

startHealth();
const App = lazy(() => import('./App'));
const pending = (
  <div role="status" className="grid min-h-screen place-items-center text-text-muted">
    Abrindo Hub Central…
  </div>
);
// Only gate the first protected visit. AppRouter keeps all authorization checks.
function Start() {
  const [state, setState] = useState<'waiting' | 'login' | 'app'>(() =>
    !isFirebaseConfigured ||
    /^\/(?:checkout|checkout-pay|contratar|p|ideas-studio|onboarding|portal)(?:\/|$)/.test(location.pathname)
      ? 'app'
      : 'waiting',
  );
  const loaded = state === 'app';
  useEffect(() => {
    if (loaded) return;
    return onAuthStateChanged(
      auth,
      (user) => setState(user ? 'app' : 'login'),
      () => setState('app'),
    );
  }, [loaded]);
  if (state === 'waiting') return pending;
  if (state === 'login') return <Auth />;
  return (
    <Suspense fallback={pending}>
      <App />
    </Suspense>
  );
}

// Habilita captura global de erros para o Axiom
Logger.hijackGlobalErrors();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Start />
    </ErrorBoundary>
  </StrictMode>,
);
