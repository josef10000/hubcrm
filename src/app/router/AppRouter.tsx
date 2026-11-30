
import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import { usePermissions } from '@auth';
import { useUI } from '@/contexts/UIContext';

// Layouts & Shell
import { AppLayout } from '../layouts/AppLayout';
import { WorkspaceShell } from '../shell/WorkspaceShell';
import { AuthGuard, PendingInviteGuard } from './RouteGuards';

const MorningFeedView = lazy(() => import('@crm/views/MorningFeedView'));
const HubCentralCommandView = lazy(() => import('@/domains/command/views/HubCentralCommandView'));

// Lazy Loaded Core Views
const SupportView = lazy(() => import('@support/views/SupportView'));
const ChatView = lazy(() => import('@chat/views/ChatView'));
const NotificationsView = lazy(() => import('@core/notifications/views/NotificationsView'));
const WikiView = lazy(() => import('@wiki/views/WikiView'));
const SettingsView = lazy(() => import('@core/settings/views/SettingsView'));
const ProfileView = lazy(() => import('@core/profile/views/ProfileView'));
const ComplianceOuvidoriaView = lazy(() => import('@/views/ComplianceOuvidoriaView'));
const ComplianceAdminView = lazy(() => import('@/views/ComplianceAdminView'));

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
const ContractsView = lazy(() => import('@crm/views/ContractsView'));
const ProductsView = lazy(() => import('@crm/views/ProductsView'));
const OfferLabListView = lazy(() => import('@crm/views/OfferLabListView'));
const OfferLabEditorView = lazy(() => import('@crm/views/OfferLabEditorView'));
const FunnelArchitectListView = lazy(() => import('@crm/views/FunnelArchitectListView'));
const FunnelArchitectEditorView = lazy(() => import('@crm/views/FunnelArchitectEditorView'));
const VSLStudioEditorView = lazy(() => import('@crm/views/VSLStudioEditorView'));
const PageQuizEditorView = lazy(() => import('@crm/views/PageQuizEditorView'));
const TeamManagementView = lazy(() => import('@people/views/TeamManagementView'));
const PeopleView = lazy(() => import('@people/views/PeopleView'));
const CanvasListView = lazy(() => import('@chat/views/CanvasListView'));
const CanvasEditorView = lazy(() => import('@chat/views/CanvasEditorView'));

// Multi-Screen / War Room Views
const FinancialScreenView = lazy(() => import('@/domains/screens/views/FinancialScreenView'));
const ClientsScreenView = lazy(() => import('@/domains/screens/views/ClientsScreenView'));
const StatusScreenView = lazy(() => import('@/domains/screens/views/StatusScreenView'));
const ScreenLauncherView = lazy(() => import('@/domains/screens/views/ScreenLauncherView'));
const ReferralsView = lazy(() => import('@crm/components/ReferralsView'));
const AuditDashboard = lazy(() => import('@domains/core/views/AuditDashboard'));
const HubAdsView = lazy(() => import('@/domains/hubads/views/HubAdsView'));
const ICPView = lazy(() => import('@/domains/crm/views/ICPView'));
const IdeaBankView = lazy(() => import('@/domains/ideas/views/IdeaBankView'));

// Public / External Views (Lazy Loaded)
const PublicCheckoutPage = lazy(() => import('@finance/views/PublicCheckoutPage'));
const CheckoutPayView = lazy(() => import('@finance/views/CheckoutPayView'));
const ProposalPublicView = lazy(() => import('@commercial/views/ProposalPublicView'));
const AcceptInviteView = lazy(() => import('@auth/views/AcceptInviteView'));
const AssetPublicView = lazy(() => import('@people/views/AssetPublicView'));
import { GlobalModals } from '../shell/GlobalModals';
import { useAppTitle } from './useAppTitle';
import { useOperatingMode } from '@/hooks/useOperatingMode';
import { IdeasStudioGate, IdeasStudioShell } from '@/domains/ideas/components/IdeasStudioShell';

function OperatingModeLoading() {
  return <div className="flex-1 min-h-40 flex items-center justify-center text-xs text-gray-500">Carregando configuração da organização…</div>;
}

export function AppRouter() {
  const { user, userProfile, isBirthday } = useAuth();
  const { clients, setEditingClient } = useCRM();
  const { isModalOpen, setIsModalOpen, setFocusMode } = useUI();
  const { hasPermission } = usePermissions();
  const { isSolo, ready: operatingModeReady } = useOperatingMode();
  const location = useLocation();

  // Gerencia o título dinâmico da aba (notificações)
  useAppTitle();

  // Em modo standalone (nova aba do chat), forçar foco permanente
  useEffect(() => {
    const isStandaloneChat = new URLSearchParams(location.search).get('standalone') === 'true' && location.pathname === '/chat';
    if (isStandaloneChat) {
      setFocusMode(true);
    }
  }, [location.pathname, location.search, setFocusMode]);

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#030712] flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin"></div>
          <p className="text-gray-500 text-xs font-medium uppercase tracking-widest">Sincronizando Hub...</p>
        </div>
      </div>
    }>
      <Routes>
        {/* Public & External Routes */}
        {/* Ideas Studio: separate browser app shell, same Hub providers/session/data */}
        <Route path="/ideas-studio" element={<IdeasStudioGate><IdeasStudioShell><IdeaBankView standalone /></IdeasStudioShell></IdeasStudioGate>} />
        <Route path="/ideas-studio/canvas" element={<IdeasStudioGate><IdeasStudioShell><CanvasListView standalone /></IdeasStudioShell></IdeasStudioGate>} />
        <Route path="/ideas-studio/canvas/:id" element={<IdeasStudioGate><IdeasStudioShell><CanvasEditorView standalone /></IdeasStudioShell></IdeasStudioGate>} />
        <Route path="/portal/*" element={<Navigate to="/" replace />} />
        <Route path="/onboarding/*" element={<Navigate to="/" replace />} />
        <Route path="/p/:proposalId" element={<ProposalPublicView />} />
        <Route path="/contratar/:orgId" element={<PublicCheckoutPage />} />
        <Route path="/checkout/:orgId" element={<PublicCheckoutPage />} />
        <Route path="/checkout-pay/:orgId/:clientId/:paymentId" element={<CheckoutPayView />} />
        <Route path="/invite/:id" element={<AcceptInviteView />} />
        <Route path="/p/asset/:orgId/:assetId" element={<AuthGuard><AssetPublicView /></AuthGuard>} />

        {/* Dedicated Standalone Multi-Screen / War Room Routes */}
        <Route path="/screen/financial" element={<AuthGuard><FinancialScreenView /></AuthGuard>} />
        <Route path="/screen/clients" element={<AuthGuard><ClientsScreenView /></AuthGuard>} />
        <Route path="/screen/status" element={<AuthGuard><StatusScreenView /></AuthGuard>} />

        {/* Private Workspace Routes */}
        <Route path="/*" element={
          <AuthGuard>
            <PendingInviteGuard>
                <WorkspaceShell isBirthday={isBirthday}>
                  <AppLayout>
                    <Routes>
                      <Route path="/" element={<HubCentralCommandView />} />
                      <Route path="/morning" element={<MorningFeedView />} />
                      <Route path="/support" element={<SupportView />} />
                      <Route path="/chat" element={<ChatView />} />
                      <Route path="/notifications" element={<NotificationsView />} />
                      <Route path="/calendar" element={
                          <CalendarView 
                              role={typeof userProfile?.role === 'string' ? userProfile.role : userProfile?.role?.id} 
                              clients={clients} 
                              onClientClick={(client) => { setEditingClient(client); setIsModalOpen(true); }} 
                          />
                      } />
                      <Route path="/referrals" element={<ReferralsView clients={clients} user={user!} />} />
                      <Route path="/operation-desk" element={<OperationDeskView />} />
                      <Route path="/products" element={<ProductsView />} />
                      <Route path="/icp" element={<ICPView />} />
                      <Route path="/offers" element={<OfferLabListView />} />
                      <Route path="/offers/:id" element={<OfferLabEditorView />} />
                      <Route path="/funnels" element={<FunnelArchitectListView />} />
                      <Route path="/funnels/vsl/:id" element={<VSLStudioEditorView />} />
                      <Route path="/funnels/page-quiz/:id" element={<PageQuizEditorView />} />
                      <Route path="/funnels/:id" element={<FunnelArchitectEditorView />} />
                      <Route path="/screens" element={<ScreenLauncherView />} />
                      <Route path="/monitoring" element={<MonitoringView clients={clients} />} />
                      <Route path="/map" element={
                          <ClientMapView 
                              clients={clients} 
                              onClientClick={(client) => { setEditingClient(client); setIsModalOpen(true); }} 
                          />
                      } />
                      <Route path="/billing" element={<BillingView />} />
                      <Route path="/contracts" element={!operatingModeReady ? <OperatingModeLoading /> : !isSolo ? <ContractsView /> : <Navigate to="/" />} />
                      <Route path="/projects" element={<ProjectsView />} />

                      {/* Permission Based Routes */}
                      <Route path="/analytics" element={hasPermission('VIEW_REPORTS') ? <AnalyticsView /> : <Navigate to="/" />} />
                      <Route path="/finance" element={hasPermission('MANAGE_FINANCE') ? <FinanceView /> : <Navigate to="/" />} />
                      <Route path="/team" element={!operatingModeReady ? <OperatingModeLoading /> : !isSolo && hasPermission('MANAGE_TEAM') ? <TeamManagementView /> : <Navigate to="/" />} />
                      <Route path="/people" element={!operatingModeReady ? <OperatingModeLoading /> : !isSolo && hasPermission('MANAGE_TEAM') ? <PeopleView /> : <Navigate to="/" />} />
                      <Route path="/admin" element={hasPermission('MANAGE_SETTINGS') ? <AdministrativeView /> : <Navigate to="/" />} />
                      <Route path="/canvas" element={hasPermission('MANAGE_TEAM') || hasPermission('MANAGE_SETTINGS') ? <CanvasListView /> : <Navigate to="/" />} />
                      <Route path="/canvas/:id" element={hasPermission('MANAGE_TEAM') || hasPermission('MANAGE_SETTINGS') ? <CanvasEditorView /> : <Navigate to="/" />} />
                      
                      {/* General Workspace Routes */}
                      <Route path="/wiki" element={<WikiView />} />
                      <Route path="/settings" element={<SettingsView />} />
                      <Route path="/profile/:uid" element={!operatingModeReady ? <OperatingModeLoading /> : !isSolo ? <ProfileView /> : <Navigate to="/settings" />} />
                      <Route path="/personal-finance" element={<PersonalFinanceView />} />
                      <Route path="/workspace" element={<MyWorkspaceView />} />
                      <Route path="/workspace/office" element={<AgentOfficeView />} />
                      <Route path="/ideas" element={<Navigate to="/ideas-studio" replace />} />
                      <Route path="/arena" element={<Navigate to="/" replace />} />
                      <Route path="/shop" element={<Navigate to="/" replace />} />
                      <Route path="/hub-ads" element={<HubAdsView />} />
                      <Route path="/ouvidoria" element={<ComplianceOuvidoriaView />} />
                      <Route path="/compliance-admin" element={<ComplianceAdminView />} />
                      
                      {/* Security Based Route */}
                      <Route path="/compliance" element={hasPermission('MANAGE_SETTINGS') ? <AuditDashboard /> : <Navigate to="/" />} />
                      
                      <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                  </AppLayout>
                  <GlobalModals />
                </WorkspaceShell>
            </PendingInviteGuard>
          </AuthGuard>
        } />
      </Routes>
    </Suspense>
  );
}
