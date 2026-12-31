
import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import { usePermissions } from '@auth';
import { useUI } from '@/contexts/UIContext';
import { useOrgQueryScope } from "@/hooks/queries/useOrgQueryScope";
function EvolutionEntry(){
 const {isOwner,uid,orgId}=useOrgQueryScope();
 const allowed=!!(isOwner&&uid&&orgId);
 React.useEffect(()=>{if(allowed)window.location.replace("/evolution/index.html")},[allowed]);
 return allowed?<a href="/evolution/index.html">Abrir Symples Evolution</a>:<Navigate to="/" replace/>;
}

const SorteView = lazy(() => import('@/domains/sorte/SorteView'));
const MediaView = lazy(() => import('@/domains/media/MediaView'));
const RecoveryCenter = lazy(() => import('../RecoveryCenter'));
// Layouts & Shell
const AppLayout = lazy(() => import('../layouts/AppLayout').then(m => ({default:m.AppLayout})));
const WorkspaceShell = lazy(() => import('../shell/WorkspaceShell').then(m => ({default:m.WorkspaceShell})));
import { AuthGuard, AccountAccessGuard } from './RouteGuards';

const BusinessView = lazy(() => import('@/domains/command/BusinessView'));
const GrowthView = lazy(() => import('@/domains/command/growth/GrowthView'));
const HubCentralCommandView = lazy(() => import('@/domains/command/views/HubCentralCommandView'));
const OperationsCenterView = lazy(() => import('@/domains/operations/views/OperationsCenterView'));

// Lazy Loaded Core Views
const SupportView = lazy(() => import('@support/views/SupportView'));
const ChatView = lazy(() => import('@chat/views/ChatView'));
const NotificationsView = lazy(() => import('@core/notifications/views/NotificationsView'));
const WikiView = lazy(() => import('@wiki/views/WikiView'));
const SettingsView = lazy(() => import('@core/settings/views/SettingsView'));

// Shared / Infrastructure (Lazy Loaded)
const CalendarView = lazy(() => import('@shared/components/CalendarView'));
const ClientMapView = lazy(() => import('@crm/components/ClientMapView'));
const MonitoringView = lazy(() => import('@crm/components/MonitoringView'));

// Lazy Loaded Components (Heavier or specific views)
const AnalyticsView = lazy(() => import('@crm/views/AnalyticsView'));
const FinanceView = lazy(() => import('@finance/views/FinanceView'));
const PersonalFinanceView = lazy(() => import('@finance/personal/PersonalFinanceView'));
const BillingView = lazy(() => import('@finance/views/BillingView'));
const AdministrativeView = lazy(() => import('@core/admin/views/AdministrativeView'));
const MyWorkspaceView = lazy(() => import('@nexus/views/MyWorkspaceView'));
const AgentOfficeView = lazy(() => import('@nexus/views/AgentOfficeView'));
const OperationDeskView = lazy(() => import('@/domains/command/views/OperationDeskView'));
const ProjectsView = lazy(() => import('@crm/views/ProjectsView'));
const ProductsView = lazy(() => import('@crm/views/ProductsView'));
const EcommerceView = lazy(() => import('@/domains/ecommerce/EcommerceView'));
const OfferLabListView = lazy(() => import('@crm/views/OfferLabListView'));
const OfferLabEditorView = lazy(() => import('@crm/views/OfferLabEditorView'));
const FunnelArchitectListView = lazy(() => import('@crm/views/FunnelArchitectListView'));
const FunnelArchitectEditorView = lazy(() => import('@crm/views/FunnelArchitectEditorView'));
const VSLStudioEditorView = lazy(() => import('@crm/views/VSLStudioEditorView'));
const PageQuizEditorView = lazy(() => import('@crm/views/PageQuizEditorView'));
const CanvasListView = lazy(() => import('@chat/views/CanvasListView'));
const CanvasEditorView = lazy(() => import('@chat/views/CanvasEditorView'));

// Multi-Screen / Sala de Comando Views
const FinancialScreenView = lazy(() => import('@/domains/screens/views/FinancialScreenView'));
const ClientsScreenView = lazy(() => import('@/domains/screens/views/ClientsScreenView'));
const StatusScreenView = lazy(() => import('@/domains/screens/views/StatusScreenView'));
const AuditDashboard = lazy(() => import('@domains/core/views/AuditDashboard'));
const HubAdsView = lazy(() => import('@/domains/hubads/views/HubAdsView'));
const Mail28=lazy(()=>import('@/domains/mail28'))
const Studio30=lazy(()=>import('@/domains/studio30'));
const ICPView = lazy(() => import('@/domains/crm/views/ICPView'));
const IdeaBankView = lazy(() => import('@/domains/ideas/views/IdeaBankView'));

// Public / External Views (Lazy Loaded)
const PublicCheckoutPage = lazy(() => import('@finance/views/PublicCheckoutPage'));
const CheckoutPayView = lazy(() => import('@finance/views/CheckoutPayView'));
const ProposalPublicView = lazy(() => import('@commercial/views/ProposalPublicView'));
const GlobalModals = lazy(() => import('../shell/GlobalModals').then(m => ({default:m.GlobalModals})));
import { useAppTitle } from './useAppTitle';
import { IdeasStudioGate, IdeasStudioShell } from '@/domains/ideas/components/IdeasStudioShell';

export function AppRouter() {
  const { user, userProfile, isBirthday } = useAuth();
  const { clients, setEditingClient } = useCRM();
  const { isModalOpen, setIsModalOpen } = useUI();
  const { hasPermission } = usePermissions();


  // Gerencia o título dinâmico da aba (notificações)
  useAppTitle();

  return (
    <Suspense fallback={
      <div data-opening="" role="status" aria-label="Carregando tela" className="flex min-h-[60dvh] w-full items-center justify-center p-6 text-text-muted">
        <div className="w-full max-w-3xl space-y-5 motion-safe:animate-pulse" aria-hidden="true">
          <div className="h-6 w-44 rounded-lg bg-current/10" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="hub-panel h-28" />)}
          </div>
          <div className="hub-panel h-48" />
        </div>
      </div>
    }>
      <Routes>
        {/* Public & External Routes */}
        {/* Estúdio de Ideias: separate browser app shell, same Hub providers/session/data */}
        <Route path="/ideas-studio" element={<IdeasStudioGate><IdeasStudioShell><IdeaBankView standalone /></IdeasStudioShell></IdeasStudioGate>} />
        <Route path="/ideas-studio/canvas" element={<IdeasStudioGate><IdeasStudioShell><CanvasListView standalone /></IdeasStudioShell></IdeasStudioGate>} />
        <Route path="/ideas-studio/canvas/:id" element={<IdeasStudioGate><IdeasStudioShell><CanvasEditorView standalone /></IdeasStudioShell></IdeasStudioGate>} />
        <Route path="/portal/*" element={<Navigate to="/" replace />} />
        <Route path="/onboarding/*" element={<Navigate to="/" replace />} />
        <Route path="/p/:proposalId" element={<ProposalPublicView />} />
        <Route path="/contratar/:orgId" element={<PublicCheckoutPage />} />
        <Route path="/checkout/:orgId" element={<PublicCheckoutPage />} />
        <Route path="/checkout-pay/:orgId/:clientId/:paymentId" element={<CheckoutPayView />} />

        <Route path="/music" element={<Navigate to="/media" replace/>}/>
        <Route path="/cinema" element={<Navigate to="/media" replace/>}/>
        {/* Dedicated Standalone Multi-Screen / Sala de Comando Routes */}
        <Route path="/screen/financial" element={<AuthGuard><FinancialScreenView /></AuthGuard>} />
        <Route path="/screen/clients" element={<AuthGuard><ClientsScreenView /></AuthGuard>} />
        <Route path="/screen/status" element={<AuthGuard><StatusScreenView /></AuthGuard>} />

        {/* Private Workspace Routes */}
        <Route path="/*" element={
          <AuthGuard>
            <AccountAccessGuard>
                <WorkspaceShell isBirthday={isBirthday}>
                  <AppLayout>
                    <Routes>
                      <Route path="/" element={<HubCentralCommandView />} />
                      <Route path="/evolucao" element={<EvolutionEntry/>}/>
                      <Route path="/sorte" element={<SorteView/>}/>
                      <Route path="/media/*" element={<MediaView/>}/>
                      <Route path="/support"  element={<SupportView />} />
                      <Route path="/chat" element={<ChatView />} />
                      <Route path="/notifications" element={<NotificationsView />} />
                      <Route path="/calendar" element={
                          <CalendarView 
                              role={typeof userProfile?.role === 'string' ? userProfile.role : userProfile?.role?.id} 
                              clients={clients} 
                              onClientClick={(client) => { setEditingClient(client); setIsModalOpen(true); }} 
                          />
                      } />
                      <Route path="/business" element={<BusinessView />} />
                      <Route path="/growth" element={<GrowthView />} />
                      <Route path="/operation-desk" element={<OperationDeskView />} />
                      <Route path="/operations" element={<OperationsCenterView />} />
                      <Route path="/products" element={<ProductsView />} />
                      <Route path="/ecommerce" element={<EcommerceView />} />
                      <Route path="/audience" element={<Mail28 />} />
                      <Route path="/mail" element={<Mail28 />} />
                      <Route path="/studio30" element={<Studio30 />} />
                      <Route path="/icp" element={<ICPView />} />
                      <Route path="/offers" element={<OfferLabListView />} />
                      <Route path="/offers/:id" element={<OfferLabEditorView />} />
                      <Route path="/funnels" element={<FunnelArchitectListView />} />
                      <Route path="/funnels/vsl/:id" element={<VSLStudioEditorView />} />
                      <Route path="/funnels/page-quiz/:id" element={<PageQuizEditorView />} />
                      <Route path="/funnels/:id" element={<FunnelArchitectEditorView />} />
                      <Route path="/screens" element={<CommandRoom />} />
                      <Route path="/monitoring" element={<MonitoringView clients={clients} />} />
                      <Route path="/map" element={
                          <ClientMapView 
                              clients={clients} 
                              onClientClick={(client) => { setEditingClient(client); setIsModalOpen(true); }} 
                          />
                      } />
                      <Route path="/billing" element={<BillingView />} />
                      <Route path="/projects" element={<ProjectsView />} />

                      {/* Permission Based Routes */}
                      <Route path="/analytics" element={hasPermission('VIEW_REPORTS') ? <AnalyticsView /> : <Navigate to="/" />} />
                      <Route path="/finance" element={hasPermission('MANAGE_FINANCE') ? <FinanceView /> : <Navigate to="/" />} />
                      <Route path="/admin" element={hasPermission('MANAGE_SETTINGS') ? <AdministrativeView /> : <Navigate to="/" />} />
                      <Route path="/canvas" element={hasPermission('MANAGE_TEAM') || hasPermission('MANAGE_SETTINGS') ? <CanvasListView /> : <Navigate to="/" />} />
                      <Route path="/canvas/:id" element={hasPermission('MANAGE_TEAM') || hasPermission('MANAGE_SETTINGS') ? <CanvasEditorView /> : <Navigate to="/" />} />
                      
                      {/* General Workspace Routes */}
                      <Route path="/recovery" element={<RecoveryCenter />} />
                      <Route path="/wiki" element={<WikiView />} />
                      <Route path="/settings" element={<SettingsView />} />
                      <Route path="/profile/:uid" element={<Navigate to="/settings" replace />} />
                      <Route path="/personal-finance" element={<PersonalFinanceView />} />
                      <Route path="/workspace" element={<MyWorkspaceView />} />
                      <Route path="/workspace/office" element={<AgentOfficeView />} />
                      <Route path="/ideas" element={<Navigate to="/ideas-studio" replace />} />
                      <Route path="/arena" element={<Navigate to="/" replace />} />
                      <Route path="/shop" element={<Navigate to="/" replace />} />
                      <Route path="/hub-ads" element={<HubAdsView />} />
                      
                      {/* Security Based Route */}
                      <Route path="/compliance" element={hasPermission('MANAGE_SETTINGS') ? <AuditDashboard /> : <Navigate to="/" />} />
                      
                      <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                  </AppLayout>
                  <GlobalModals />
                </WorkspaceShell>
            </AccountAccessGuard>
          </AuthGuard>
        } />
      </Routes>
    </Suspense>
  );
}

const ScreenLauncher = lazy(() => import('@/domains/screens/components/MultiScreenLauncherModal'));
function CommandRoom() {
  const navigate = useNavigate();
  return <ScreenLauncher isOpen onClose={() => navigate('/', {replace: true})} />;
}
