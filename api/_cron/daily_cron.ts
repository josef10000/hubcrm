import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../_utils/firebase.js';
import { asaasRequest } from '../_utils/asaas.js';
import { reconcileCheckoutJourneys } from '../_growth/checkoutJourney.js';
import { pruneD1Journey } from '../_growth/d1Journey.js';

export async function runDailyCron(_req: VercelRequest, res: VercelResponse) {
  try {
    await pruneD1Journey();
  } catch {
    console.error('[Daily Cron] Falha na retenção do Hub Journey.');
  }
  try {
    const now = new Date();
    const brazilTime = new Date(now.toLocaleString("en-US", {timeZone: "America/Sao_Paulo"}));
    const currentDay = brazilTime.getDate();
    const currentMonth = brazilTime.getMonth() + 1;
    const currentYear = brazilTime.getFullYear();

    console.log(`[Daily Cron] Iniciando Auditoria do Sistema para ${currentDay}/${currentMonth}/${currentYear}`);

    const results: any = {
      financialAlerts: 0,
      supportAlerts: 0,
      archivesCompleted: 0,
      archivesFailed: 0,
      processedOrgs: 0
    };

    // 1. Buscar todas as organizações
    const orgsSnapshot = await db.collection('organizations').get();
    
    const orgPromises = orgsSnapshot.docs.map(async (orgDoc) => {
      const orgId = orgDoc.id;
      results.processedOrgs++;
      await Promise.all([
        import('../_growth/dayArchive.js').then(m => m.dailyArchive(orgId))
          .then(() => { results.archivesCompleted++; })
          .catch(() => { results.archivesFailed++; console.error('[Cron] Falha ao registrar a Máquina do Tempo'); }),
        import('../_growth/automation.js').then(m => m.runAutomations(orgId))
          .catch(() => console.error('[Cron] Falha nas automações')),
        import('../_growth/insights.js').then(m => m.schedulePulse(orgId))
          .catch(() => console.error('[Cron] Falha no Pulse')),
      ]);

      //--- MÓDULO B: AUDITORIA FINANCEIRA (ASZAS) ---
      // Pegar a chave do Asaas nas preferências da organização
      const prefsDoc = await db.collection('organizations').doc(orgId).collection('settings').doc('preferences').get();
      const asaasKey = prefsDoc.exists ? prefsDoc.data()?.asaas_api_key : null;

      if (asaasKey) {
        try {
          // Buscar faturas vencidas (OVERDUE)
          const overduePayments = await asaasRequest('/payments?status=OVERDUE&limit=10', 'GET', null, asaasKey);
          
          if (overduePayments.data && overduePayments.data.length > 0) {
            const totalOverdue = overduePayments.data.reduce((acc: number, p: any) => acc + p.value, 0);
            
            await db.collection('system_alerts').add({
              title: '💰 Alerta de Inadimplência',
              message: `Atenção: Existem ${overduePayments.data.length} faturas vencidas aguardando retorno. Total aproximado: R$ ${totalOverdue.toFixed(2)}.`,
              type: 'error',
              targetRoles: ['Administrador', 'Gerente', 'FinOps'],
              createdAt: Date.now(),
              link: '/finance',
              orgId: orgId
            });
            results.financialAlerts++;
          }
        } catch (err) {
          console.error(`[Cron] Erro na auditoria financeira da Org ${orgId}:`, err);
        }
      }

      //--- MÓDULO C: AUDITORIA DE SUPORTE (SLA) ---
      try {
        const ticketsSnapshot = await db.collection('organizations').doc(orgId).collection('supportRequests')
          .where('status', 'not-in', ['Finalizado', 'Cancelado'])
          .get();
        
        const overdueTickets = ticketsSnapshot.docs.filter(doc => {
          const t = doc.data();
          if (!t.slaLimit) return false;
          return new Date(t.slaLimit).getTime() < now.getTime();
        });

        if (overdueTickets.length > 0) {
          await db.collection('system_alerts').add({
            title: '🎧 SLA de Suporte Crítico',
            message: `Identificamos ${overdueTickets.length} chamado(s) com SLA vencido que precisam de atenção imediata.`,
            type: 'warning',
            targetRoles: ['Administrador', 'Gerente', 'Suporte Técnico'],
            createdAt: Date.now(),
            link: '/support',
            orgId: orgId
          });
          results.supportAlerts++;
        }
      } catch (err) {
        console.error(`[Cron] Erro na auditoria de suporte da Org ${orgId}:`, err);
      }
    });

    await Promise.allSettled(orgPromises);
    results.checkoutJourneys = await reconcileCheckoutJourneys().catch(() => {
      console.error('[Daily Cron] Falha na reconciliação de jornadas.');
      return { unavailable: true };
    });

    return res.status(200).json({ 
      success: true, 
      date: brazilTime.toISOString(),
      summary: results
    });

  } catch (error: any) {
    console.error(`[Daily Cron] Erro crítico:`, error);
    return res.status(500).json({ error: error.message });
  }
}
