import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import * as Sentry from "@sentry/react";
import App from './App.tsx';
import './index.css';
import { initGlobalEventHandlers } from '@core/events/handlers';
import { Logger } from '@/lib/logger';

// Inicializa o barramento de eventos de negócio
initGlobalEventHandlers();

// Habilita captura global de erros para o Axiom
Logger.hijackGlobalErrors();

// Inicialização da Sentinela de Erros (v3.7.0)
Sentry.init({
  dsn: "https://d80f2728be8ab2a3f779a3e53c14ae0e@o4511235661299712.ingest.de.sentry.io/4511235682140240",
  integrations: [
    Sentry.browserTracingIntegration(),
  ],
  // Telemetria de Performance
  tracesSampleRate: 1.0,
  // Replays de Sessão para depuração visual
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  // Coleta de dados de diagnóstico (IP, etc)
  sendDefaultPii: true,
  environment: import.meta.env.MODE,
});

function loadSessionReplay() {
  const start = () => {
    void Sentry.lazyLoadIntegration('replayIntegration')
      .then(createReplay => Sentry.addIntegration(createReplay()))
      .catch(error => Logger.debug('Sentry Session Replay indisponível', { error }));
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(start, { timeout: 3000 });
  } else {
    setTimeout(start, 0);
  }
}

if (document.readyState === 'complete') {
  loadSessionReplay();
} else {
  window.addEventListener('load', loadSessionReplay, { once: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
