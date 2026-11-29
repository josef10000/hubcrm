import type { VercelRequest, VercelResponse } from '@vercel/node';
import approveProposalHandler from './_handlers/approveProposal.js';
import publicProposalHandler from './_handlers/publicProposal.js';

function actionFrom(req: VercelRequest): string | undefined {
  const action = req.query.action;
  return Array.isArray(action) ? action[0] : action;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  switch (actionFrom(req)) {
    case 'approve':
      return approveProposalHandler(req, res);
    case 'public':
      return publicProposalHandler(req, res);
    case 'portal-gone':
      res.setHeader('Cache-Control', 'no-store');
      return res.status(410).json({ error: 'O portal de clientes foi desativado.' });
    default:
      return res.status(404).json({ error: 'Rota indisponível' });
  }
}
