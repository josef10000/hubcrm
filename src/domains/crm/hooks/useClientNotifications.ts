import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { authFetch } from '@/lib/authFetch';
import { db } from '@/lib/firebase';
import { asaasService } from '@/services/asaasService';
import type { Client, EmailHistoryEntry } from '@/types';

type ManualEmail = Exclude<EmailHistoryEntry['type'], 'RECEIPT'>;

export function useClientNotifications(orgId: string) {
  const [isEmailLoading, setIsEmailLoading] = useState<string | null>(null);
  const [isUpdatingNotifications, setIsUpdatingNotifications] = useState(false);

  async function triggerManualEmail(clientId: string, emailType: ManualEmail) {
    if (!orgId || isEmailLoading) return false;
    setIsEmailLoading(`${clientId}:${emailType}`);

    try {
      const response = await authFetch('/api/email/manual-trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: orgId, clientId, emailType }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        toast.error(result?.error || 'Não foi possível enviar o e-mail.');
        return false;
      }
      toast.success('E-mail enviado com sucesso.');
      return true;
    } catch (error) {
      console.error('Erro ao enviar e-mail manualmente:', error);
      toast.error('Erro ao conectar com o serviço de e-mail.');
      return false;
    } finally {
      setIsEmailLoading(null);
    }
  }

  async function toggleAsaasNotifications(client: Client, enabled: boolean) {
    if (!orgId || isUpdatingNotifications) return;
    setIsUpdatingNotifications(true);

    try {
      if (client.asaasCustomerId) {
        const updated = await asaasService.updateCustomerNotifications(client.asaasCustomerId, enabled);
        if (!updated) throw new Error('Asaas não confirmou a atualização.');
      }
      await updateDoc(doc(db, 'organizations', orgId, 'clients', client.id), {
        asaasNotificationsEnabled: enabled,
      });
      toast.success(enabled ? 'Notificações do Asaas ativadas.' : 'Notificações do Asaas desativadas.');
    } catch (error) {
      console.error('Erro ao atualizar notificações:', error);
      toast.error('Não foi possível atualizar as notificações.');
    } finally {
      setIsUpdatingNotifications(false);
    }
  }

  return { triggerManualEmail, isEmailLoading, toggleAsaasNotifications, isUpdatingNotifications };
}
