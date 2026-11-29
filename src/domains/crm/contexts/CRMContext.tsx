import React, { createContext, useContext, useEffect, useState } from 'react';
import { useCRMStore } from '@store/useCRMStore';
import { useAuth } from '@auth/contexts/AuthContext';
import { usePermissions } from '@auth/hooks/usePermissions';
import type { Client, Lead, Offer } from '@/types';
import { ClientMapper } from '../entities/client.entity';
import { LeadMapper } from '../entities/lead.entity';
import { useClients, useLeads } from '@/hooks/queries/useClients';
import { useTags, useTeamProfiles, useOrgRoles, useOffers } from '@/hooks/queries/useCRMQueries';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';

const EMPTY_CLIENTS: Client[] = [];
const EMPTY_LEADS: Lead[] = [];
const CRMContext = createContext<ReturnType<typeof useCRMProviderValue> | null>(null);

function useCRMProviderValue() {
  const { user, userProfile } = useAuth();
  const { hasPermission, hasAnyPermission } = usePermissions();
  const { orgId } = useOrgQueryScope();
  
  const store = useCRMStore();
  const permissions = userProfile?.permissions || [];

  // Estados de UI que o CRMContext carregava (Bridge)
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isDeleteOfferConfirmOpen, setIsDeleteOfferConfirmOpen] = useState(false);
  const [offerToDelete, setOfferToDelete] = useState<string | null>(null);

  const permissionsKey = JSON.stringify(permissions);
  
  // Sincroniza a Store com o Firestore (Apenas preferências e dados leves da Store)
  useEffect(() => {
    if (orgId && user?.uid) {
      const unsubscribe = store.init(user.uid, orgId, permissions, userProfile ?? undefined);
      return () => unsubscribe();
    }
  }, [orgId, user?.uid, permissionsKey]);

  useEffect(() => {
    setEditingClient(null);
    setEditingOffer(null);
    setOfferToDelete(null);
    setIsOfferModalOpen(false);
    setIsDeleteOfferConfirmOpen(false);
  }, [orgId, user?.uid]);

  const { data: clientsData = EMPTY_CLIENTS } = useClients();
  const { data: leadsData = EMPTY_LEADS } = useLeads();
  const { data: offers } = useOffers();
  const { data: tags = [] } = useTags();
  const { data: teamProfiles = [] } = useTeamProfiles();
  const { data: orgRoles = [] } = useOrgRoles();

  const clients = React.useMemo<Client[]>(() => clientsData.map(client => {
    const normalized = ClientMapper.toEntity(client);
    return { ...client, ...normalized, whatsapp: normalized.whatsapp ?? '' };
  }), [clientsData]);

  const leads = React.useMemo<Lead[]>(() => leadsData.map(lead => ({
    ...lead,
    ...LeadMapper.toEntity(lead),
  })), [leadsData]);

  // Adaptador para manter compatibilidade com o código legado que usa useCRM()
  return {
    ...store,
    effectiveOrgId: orgId ?? '',
    userProfile,
    clients,
    leads,
    offers,
    tags,
    teamProfiles,
    orgRoles,
    
    // UI States (Bridge)
    isOfferModalOpen, setIsOfferModalOpen,
    editingOffer, setEditingOffer,
    editingClient, setEditingClient,
    isDeleteOfferConfirmOpen, setIsDeleteOfferConfirmOpen,
    offerToDelete, setOfferToDelete,
    
    // Permissions Bridge
    hasPermission,
    hasAnyPermission,
  };
}

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const value = useCRMProviderValue();
  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
}

export function useCRM() {
  const context = useContext(CRMContext);
  if (!context) {
    throw new Error('useCRM deve ser usado dentro de um CRMProvider');
  }

  return context;
}

