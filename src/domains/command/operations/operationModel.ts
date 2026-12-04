export interface LaunchStep { id: string; title: string; done: boolean; path: string }
export interface LaunchPlan { id: string; title: string; productId: string; template: 'own' | 'affiliate'; steps: LaunchStep[]; createdAt: number; updatedAt: number }
export interface ApprovalRequest { chatId?: string; messageId?: string; productId?: string; id: string; title: string; detail: string; targetPath: string; agentId: string; status: 'pending' | 'approved' | 'rejected'; createdAt: number; decidedAt?: number; decidedBy?: string; decisionNote?: string }
export function launchSteps(template: 'own' | 'affiliate', productId: string): LaunchStep[] {
  return [
    ['product', template === 'own' ? 'Produto e entrega revisados' : 'Produto afiliado e link conferidos', `/products?offerId=${encodeURIComponent(productId)}`],
    ['icp', 'ICP e posicionamento definidos', '/icp'],
    ['offer', 'Oferta e promessa revisadas', '/offers'],
    ['page', 'Página e funil revisados no celular', '/funnels'],
    ['checkout', template === 'own' ? 'Checkout e entrega conferidos' : 'Destino e rastreamento da afiliação conferidos', '/products'],
    ['creative', 'Criativos e conteúdo preparados', '/hub-ads'],
    ['distribution', 'Canais e sequência de distribuição definidos', '/workspace'],
  ].map(([id, title, path]) => ({ id, title, path, done: false }));
}
export function decisionPatch(request: ApprovalRequest, status: 'approved' | 'rejected', uid: string, note: string, now: number) {
  if (request.status !== 'pending') throw new Error('Esta solicitação já foi decidida.');
  if (!uid) throw new Error('Sessão necessária.');
  return { status, decidedBy: uid, decidedAt: now, decisionNote: note.trim().slice(0, 2000) };
}
export function safeOperationPath(path: string) { return /^\/[a-zA-Z0-9]/.test(path) && !path.includes('\\') ? path : ''; }
