import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../_utils/firebase.js';
import { isOpenProposal, publicProposalId } from '../_logic/proposals/publicAccess.js';

function asText(value: unknown, limit: number): string {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

function asHttpsUrl(value: unknown): string | null {
  const candidate = asText(value, 2048);
  return /^https:\/\//i.test(candidate) ? candidate : null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });

  const proposalId = typeof req.query.id === 'string' ? req.query.id : '';
  if (!publicProposalId.test(proposalId)) {
    return res.status(400).json({ error: 'ID da proposta inválido' });
  }

  try {
    const proposalSnapshot = await db.collection('proposals').doc(proposalId).get();
    if (!proposalSnapshot.exists) return res.status(404).json({ error: 'Proposta não encontrada' });

    const proposal = proposalSnapshot.data() || {};
    if (proposal.status !== 'approved' && !isOpenProposal(proposal)) {
      return res.status(404).json({ error: 'Proposta não encontrada' });
    }

    const items = Array.isArray(proposal.items)
      ? proposal.items.slice(0, 100).flatMap((item: unknown) => {
        if (!item || typeof item !== 'object') return [];
        const entry = item as Record<string, unknown>;
        const id = asText(entry.id, 100);
        const name = asText(entry.name, 160);
        const price = entry.price;
        if (!id || !name || typeof price !== 'number' || !Number.isFinite(price) || price < 0) return [];
        const quantity = typeof entry.quantity === 'number' && Number.isInteger(entry.quantity)
          ? Math.min(Math.max(entry.quantity, 1), 10000)
          : 1;
        return [{
          id,
          name,
          description: asText(entry.description, 1000),
          price,
          quantity,
          isOptional: entry.isOptional === true,
          isSelected: entry.isSelected !== false,
        }];
      })
      : [];

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      proposal: {
        id: proposalSnapshot.id,
        title: asText(proposal.title, 200),
        leadName: asText(proposal.leadName, 160),
        description: asText(proposal.description, 4000),
        status: proposal.status,
        items,
        checkoutUrl: proposal.status === 'approved' ? asHttpsUrl(proposal.checkoutUrl) : null,
      },
    });
  } catch (error) {
    console.error('[PublicProposal] Erro ao carregar proposta:', error);
    return res.status(500).json({ error: 'Não foi possível carregar a proposta' });
  }
}
