import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  if (action === 'track') {
    const { publicJourneyHandler } = await import('./_handlers/growth.js');
    return publicJourneyHandler(req, res);
  }
  if (action === 'metadata') {
    const { default: publicMetadataHandler } = await import('./_handlers/publicCheckoutMetadata.js');
    return publicMetadataHandler(req, res);
  }
  const { default: createCheckoutHandler } = await import('./_handlers/publicCheckout.js');
  return createCheckoutHandler(req, res);
}
