import { startHealth } from './shared/sessionHealth';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initGlobalEventHandlers } from '@core/events/handlers';
import { Logger } from '@/lib/logger';

// Inicializa o barramento de eventos de negócio
startHealth();
initGlobalEventHandlers();

// Habilita captura global de erros para o Axiom
Logger.hijackGlobalErrors();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
