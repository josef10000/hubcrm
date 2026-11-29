export const publicProposalId = /^[A-Za-z0-9_-]{1,128}$/;

export function isOpenProposal(proposal: FirebaseFirestore.DocumentData, now = Date.now()): boolean {
  if (proposal.status !== 'sent' && proposal.status !== 'viewed') return false;
  const expires = proposal.expiresAt;
  if (expires == null) return true;
  const milliseconds = typeof expires.toMillis === 'function'
    ? expires.toMillis()
    : typeof expires === 'number' ? expires : Date.parse(String(expires));
  return Number.isFinite(milliseconds) && milliseconds > now;
}
