import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from './_utils/firebase.js';
import { asaasRequest } from './_utils/asaas.js';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { isOpenProposal, publicProposalId } from './_logic/proposals/publicAccess.js';

const approvalRequestSchema = z.object({
  proposalId: z.string().regex(publicProposalId),
  selectedItems: z.array(z.string().min(1).max(100)).max(100),
});

const proposalItemsSchema = z.array(z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1),
  description: z.string().optional(),
  price: z.number().nonnegative().max(100000000),
  quantity: z.number().int().positive().max(10000).default(1),
  isOptional: z.boolean().default(false),
})).min(1).max(100);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const input = approvalRequestSchema.safeParse(req.body);
    if (!input.success) return res.status(400).json({ error: 'Dados da proposta inválidos' });
    const { proposalId, selectedItems } = input.data;

    // 1. Fetch Proposal
    const proposalRef = db.collection('proposals').doc(proposalId);
    const proposalSnap = await proposalRef.get();

    if (!proposalSnap.exists) {
      return res.status(404).json({ error: 'Proposta não encontrada' });
    }

    const proposalData = proposalSnap.data();
    if (!proposalData) {
      return res.status(404).json({ error: 'Proposta não encontrada' });
    }
    if (proposalData.status === 'approved') {
      return res.status(200).json({ 
        success: true,
        message: 'Proposta já aprovada', 
        checkoutUrl: proposalData.checkoutUrl 
      });
    }

    if (!isOpenProposal(proposalData)) {
      return res.status(404).json({ error: 'Proposta indisponível' });
    }

    const orgId = proposalData.orgId;
    const leadId = proposalData.leadId;

    // 2. Fetch Lead
    const leadRef = db.collection('organizations').doc(orgId).collection('leads').doc(leadId);
    const leadSnap = await leadRef.get();
    
    if (!leadSnap.exists) {
      return res.status(404).json({ error: 'Lead não encontrado para conversão' });
    }
    const leadData = leadSnap.data();
    if (!leadData) {
      return res.status(404).json({ error: 'Lead não encontrado para conversão' });
    }

    const parsedItems = proposalItemsSchema.safeParse(proposalData.items);
    if (!parsedItems.success) return res.status(422).json({ error: 'Itens da proposta inválidos' });
    const selection = new Set(selectedItems);
    const updatedItems = parsedItems.data.map(item => ({
      ...item,
      isSelected: selection.has(item.id) || !item.isOptional,
    }));
    const cents = updatedItems.reduce((sum, item) =>
      sum + (item.isSelected ? Math.round(item.price * 100) * item.quantity : 0), 0);
    if (!Number.isSafeInteger(cents) || cents <= 0) {
      return res.status(422).json({ error: 'Valor da proposta inválido' });
    }
    const totalAmount = cents / 100;

    // Apenas a primeira requisição pode emitir a cobrança. Se houver uma falha
    // após o envio, consultas posteriores recuperam a mesma referência no Asaas.
    const approvalRef = db.collection('proposalApprovals').doc(proposalId);
    const selectionKey = JSON.stringify([...selection].sort());
    const reservation = await db.runTransaction(async transaction => {
      const current = (await transaction.get(proposalRef)).data();
      const previous = (await transaction.get(approvalRef)).data();
      if (current?.status === 'approved') return { outcome: 'approved', checkoutUrl: current.checkoutUrl } as const;
      if (!current || !isOpenProposal(current)) return { outcome: 'closed' } as const;
      if (previous?.selectionKey !== undefined && previous.selectionKey !== selectionKey) {
        return { outcome: 'changed' } as const;
      }
      if (JSON.stringify(current.items) !== JSON.stringify(proposalData.items)) return { outcome: 'changed' } as const;
      if (previous) return { outcome: 'recover' } as const;
      transaction.create(approvalRef, { selectionKey, totalAmount, createdAt: Timestamp.now() });
      return { outcome: 'create' } as const;
    });
    if (reservation.outcome === 'approved') {
      return res.status(200).json({ success: true, checkoutUrl: reservation.checkoutUrl });
    }
    if (reservation.outcome === 'closed') return res.status(404).json({ error: 'Proposta indisponível' });
    if (reservation.outcome === 'changed') return res.status(409).json({ error: 'Abra a proposta novamente com os itens da tentativa original.' });

    const externalReference = `hubproposal-${proposalId}`;
    let payment;
    if (reservation.outcome === 'recover') {
      const found = await asaasRequest(`/payments?externalReference=${externalReference}&limit=2`, 'GET');
      if (found.data?.length !== 1 || found.data[0].value !== totalAmount) {
        return res.status(503).json({ error: 'A cobrança está em confirmação. Tente novamente em instantes.' });
      }
      payment = found.data[0];
    } else {
      try {
        payment = await issueProposalPayment(leadData, proposalId, totalAmount, proposalData.title, externalReference);
      } catch (error) {
        console.error('[ProposalApprove] A cobrança ficou pendente de confirmação.');
        return res.status(503).json({ error: 'A cobrança está em confirmação. Tente novamente em instantes.' });
      }
    }

    const checkoutUrl = payment.invoiceUrl;
    if (typeof checkoutUrl !== 'string' || !checkoutUrl.startsWith('https://') || !payment.id || !payment.customer) {
      return res.status(503).json({ error: 'A cobrança está em confirmação. Tente novamente em instantes.' });
    }

    const clientRef = db.collection('organizations').doc(orgId).collection('clients').doc(leadId);
    await db.runTransaction(async transaction => {
      const current = (await transaction.get(proposalRef)).data();
      if (current?.status === 'approved') return;
      const now = Date.now();
      transaction.set(clientRef, {
        id: leadId,
        name: leadData.name || proposalData.leadName || 'Cliente',
        email: leadData.email || '',
        whatsapp: leadData.whatsapp || '',
        asaasCustomerId: payment.customer,
        currentPaymentId: payment.id,
        status: 'Ativo',
        paymentStatus: payment.status || 'PENDING',
        plan: proposalData.title || 'Proposta comercial',
        totalAmount,
        invoiceUrl: checkoutUrl,
        nextDueDate: payment.dueDate || '',
        createdAt: now,
        convertedVia: 'Web Proposal',
        proposalId,
      }, { merge: true });
      transaction.update(leadRef, { status: 'Convertido', convertedAt: now });
      transaction.update(proposalRef, {
        status: 'approved',
        approvedAt: Timestamp.now(),
        acceptanceMetadata: {
          userAgent: String(req.headers['user-agent'] || '').slice(0, 500),
        },
        items: updatedItems,
        totalAmount,
        checkoutUrl,
      });
      transaction.update(approvalRef, { paymentId: payment.id, completedAt: Timestamp.now() });
    });

    return res.status(200).json({ success: true, checkoutUrl, clientId: leadId });
  } catch (error) {
    console.error('[ProposalApprove] Falha ao registrar o aceite:', error);
    return res.status(500).json({ error: 'Não foi possível aprovar a proposta' });
  }
}

async function issueProposalPayment(
  lead: FirebaseFirestore.DocumentData,
  proposalId: string,
  total: number,
  title: string,
  externalReference: string,
) {
  const cleanCpfCnpj = typeof lead.cpfCnpj === 'string' ? lead.cpfCnpj.replace(/\D/g, '') : '';
  let customerId: string | undefined;
  if (cleanCpfCnpj.length === 11 || cleanCpfCnpj.length === 14) {
    const existing = await asaasRequest(`/customers?cpfCnpj=${cleanCpfCnpj}`, 'GET');
    customerId = existing.data?.[0]?.id;
  }
  if (!customerId) {
    const customer = await asaasRequest('/customers', 'POST', {
      name: lead.name,
      email: lead.email,
      mobilePhone: typeof lead.whatsapp === 'string' ? lead.whatsapp.replace(/\D/g, '') : undefined,
      cpfCnpj: cleanCpfCnpj || undefined,
      observations: `Convertido via Proposta Web: ${proposalId}`,
    });
    customerId = customer.id;
  }
  if (!customerId) throw new Error('O Asaas não retornou um cliente.');
  return asaasRequest('/payments', 'POST', {
    customer: customerId,
    billingType: 'UNDEFINED',
    value: total,
    dueDate: new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10),
    description: `Proposta aprovada: ${title || 'Proposta comercial'}`,
    externalReference,
  });
}
