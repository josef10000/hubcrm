import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirebaseAdmin, db } from '../_utils/firebase.js';
import { probePublicSite } from '../_utils/linkPreview.js';

export async function runProcessScheduler(_req: VercelRequest, res: VercelResponse) {
  const admin = getFirebaseAdmin();

  try {
    const now = admin.firestore.Timestamp.now();
    const results = {
      messagesSent: 0,
      remindersTriggered: 0,
      errors: [] as string[],
    };

    console.log(`[Cron] Iniciando processamento em ${new Date().toISOString()}`);

    if (_req.query.scope !== 'sites') {
      // --- PARTE A: MENSAGENS AGENDADAS ---
      // Usamos collectionGroup para buscar em todos os chats de todas as organizações simultaneamente
      const scheduledMessages = await db
        .collectionGroup('messages')
        .where('status', '==', 'scheduled')
        .where('scheduledAt', '<=', now)
        .get();

      for (const msgDoc of scheduledMessages.docs) {
        try {
          const messageData = msgDoc.data();
          const messageRef = msgDoc.ref;

          // O path é: organizations/{orgId}/chats/{chatId}/messages/{msgId}
          const chatRef = messageRef.parent.parent;
          if (!chatRef) continue;

          // Atualizar a mensagem para 'sent'
          await messageRef.update({
            status: 'sent',
            createdAt: now, // Opcional: ajustar para o momento real do envio
          });

          // Atualizar o preview do chat
          await chatRef.update({
            lastMessage: {
              text: messageData.text,
              senderName: messageData.senderName,
              createdAt: now,
              type: messageData.type || 'text',
            },
            updatedAt: now,
          });

          results.messagesSent++;
        } catch (err: any) {
          results.errors.push(`Erro na mensagem ${msgDoc.id}: ${err.message}`);
        }
      }

      // --- PARTE B: LEMBRETES ---
      // organizations/{orgId}/users/{userId}/reminders
      const pendingReminders = await db
        .collectionGroup('reminders')
        .where('status', '==', 'pending')
        .where('remindAt', '<=', now)
        .get();

      for (const reminderDoc of pendingReminders.docs) {
        try {
          // Por enquanto apenas marcamos como 'triggered'
          // Futuramente aqui pode disparar um Push Notification ou E-mail
          await reminderDoc.ref.update({
            status: 'triggered',
            triggeredAt: now,
          });

          // Adicionamos um alerta de sistema para o usuário
          // O path é: organizations/{orgId}/users/{userId}/reminders/{id}
          const userRef = reminderDoc.ref.parent.parent;
          const orgRef = userRef?.parent.parent;

          if (orgRef && userRef) {
            await db.collection('system_alerts').add({
              title: '🔔 Lembrete de Mensagem',
              message: `Você pediu para ser lembrado: "${reminderDoc.data().textPreview}"`,
              type: 'info',
              targetRoles: ['*'], // Ou filtrar pelo UID do usuário se houver suporte
              targetUid: userRef.id,
              createdAt: Date.now(),
              link: `/chat/${reminderDoc.data().chatId}`,
              orgId: orgRef.id,
            });
          }

          results.remindersTriggered++;
        } catch (err: any) {
          results.errors.push(`Erro no lembrete ${reminderDoc.id}: ${err.message}`);
        }
      }
    }

    // --- PARTE C: MONITORAMENTO DE UPTIME NATIVO (HUB UPTIME ENGINE) ---
    const monitoredClients = await db.collectionGroup('clients').where('isMonitored', '==', true).get();
    const monitoredClientsDocs = monitoredClients.docs.filter(
      (doc) => /^organizations\/[^/]+\/clients\/[^/]+$/.test(doc.ref.path) && doc.data().status !== 'Cancelado',
    );

    console.log(`[Cron] Checando uptime para ${monitoredClientsDocs.length} sites de clientes...`);

    const uptimeChecks = monitoredClientsDocs.map(async (doc) => {
      const clientData = doc.data();
      const url = clientData.siteLink || '';
      if (!url) return;

      const start = Date.now();
      const transition = (status: string) =>
        clientData.monitoring?.status === status
          ? {}
          : {
              'monitoring.history': [
                ...(Array.isArray(clientData.monitoring?.history) ? clientData.monitoring.history : []),
                { status, at: start },
              ].slice(-20),
            };
      try {
        const response = await probePublicSite(url).catch(() => ({ status: null, sslExpiresAt: null }));
        const latency = Date.now() - start;
        const status = response.status && response.status >= 200 && response.status < 400 ? 'up' : 'down';

        const lastStatus = clientData.monitoring?.status;
        const lastChecked = clientData.monitoring?.lastChecked || 0;
        const timeSinceLastCheck = Date.now() - lastChecked;
        const MIN_CHECK_INTERVAL = 15 * 60 * 1000; // 15 minutos em ms

        const shouldUpdateDb = status !== lastStatus || timeSinceLastCheck >= MIN_CHECK_INTERVAL;

        if (shouldUpdateDb) {
          await doc.ref.update({
            ...transition(status),
            'monitoring.sslExpiresAt': response.sslExpiresAt,
            'monitoring.status': status,
            'monitoring.lastChecked': Date.now(),
            'monitoring.latency': latency,
            'monitoring.statusCode': response.status,
            'monitoring.error': response.status ? null : 'Sem resposta',
          });
        }

        // Alerta crítico se cair
        if (status === 'down' && clientData.monitoring?.status !== 'down') {
          const orgRef = doc.ref.parent.parent;
          if (orgRef) {
            await db.collection('system_alerts').add({
              title: `🚨 Site Fora do Ar: ${clientData.name}`,
              message: `O site do cliente ${clientData.name} está fora do ar ou retornou erro ${response.status ? '(HTTP ' + response.status + ')' : '(sem resposta)'}.`,
              type: 'error',
              targetRoles: ['*'],
              createdAt: Date.now(),
              orgId: orgRef.id,
            });
          }
        }
      } catch {
        results.errors.push('Falha ao registrar disponibilidade');
        console.error('Não foi possível registrar o resultado da verificação.');
      }
    });

    await Promise.all(uptimeChecks);

    return res.status(200).json({
      success: true,
      ...results,
    });
  } catch (error: any) {
    console.error('[Cron] Erro crítico:', error);
    return res.status(500).json({ error: 'Falha no agendador.' });
  }
}
