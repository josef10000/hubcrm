import React, { lazy, Suspense } from 'react';
import { useAuth } from '@auth/contexts/AuthContext';
import { useCRM } from '@crm/contexts/CRMContext';
import { useUI } from '@/contexts/UIContext';
import ConfirmationModal from '@shared/components/ConfirmationModal';
import { ScreenRecorderWidget } from './ScreenRecorderWidget';
import { useOperatingMode } from '@/hooks/useOperatingMode';

const ClientModal = lazy(() => import('@crm/components/ClientModal'));
const OfferModal = lazy(() => import('@crm/components/OfferModal'));
const EmployeeSurveyModal = lazy(() => import('@shared/components/EmployeeSurveyModal'));

export function GlobalModals() {
  const { user } = useAuth();
  const { isSolo } = useOperatingMode();
  const { isModalOpen, setIsModalOpen } = useUI();
  const { 
    isOfferModalOpen, setIsOfferModalOpen,
    isDeleteOfferConfirmOpen, setIsDeleteOfferConfirmOpen,
    editingClient, handleSaveClient, handleDeleteClient,
    editingOffer, setEditingOffer, handleSaveOffer, handleDeleteOffer,
    offerToDelete, setOfferToDelete,
    onboardingQuestions, offers,
    teamProfiles, orgRoles
  } = useCRM();

  if (!user) return null;

  return (
    <>
      {isModalOpen && (
        <Suspense fallback={null}>
          <ClientModal
            isOpen
            onClose={() => setIsModalOpen(false)}
            onSave={handleSaveClient}
            onDelete={handleDeleteClient}
            initialData={editingClient}
            onboardingQuestions={onboardingQuestions}
            user={user}
            offers={offers}
            teamProfiles={teamProfiles}
            orgRoles={orgRoles}
          />
        </Suspense>
      )}
      {isOfferModalOpen && (
        <Suspense fallback={null}>
          <OfferModal
            isOpen
            onClose={() => { setIsOfferModalOpen(false); setEditingOffer(null); }}
            onSave={async (data) => {
              await handleSaveOffer(data);
              setIsOfferModalOpen(false);
              setEditingOffer(null);
            }}
            onDelete={async (id) => {
              await handleDeleteOffer(id);
              setIsOfferModalOpen(false);
              setEditingOffer(null);
            }}
            initialData={editingOffer}
          />
        </Suspense>
      )}
      <ConfirmationModal
        isOpen={isDeleteOfferConfirmOpen}
        onClose={() => { setIsDeleteOfferConfirmOpen(false); setOfferToDelete(null); }}
        onConfirm={() => offerToDelete && handleDeleteOffer(offerToDelete)}
        title="Excluir Oferta"
        message="Tem certeza que deseja excluir esta oferta?"
        confirmText="Excluir"
        cancelText="Cancelar"
      />
      {!isSolo && (
        <Suspense fallback={null}>
          <EmployeeSurveyModal />
        </Suspense>
      )}
      <ScreenRecorderWidget />
    </>
  );
}
