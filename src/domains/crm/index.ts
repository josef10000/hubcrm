/** Public CRM integration points. Keep implementation details inside this domain. */
export { CRMProvider, useCRM, useMappedLeads } from './contexts/CRMContext';
export { default as ClientNotificationCard } from './components/notifications/ClientNotificationCard';
export { clientService } from './services/clientService';

import { lazy } from 'react';
export const PromptLibrary = lazy(() => import('./views/ProductionTemplatesView'));
