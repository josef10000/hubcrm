import type { VercelRequest, VercelResponse } from '@vercel/node';

/** Tombstone for links to the retired customer portal API. Public product checkout has its own handler. */
export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(410).json({ error: 'O portal de clientes foi desativado.' });
}
