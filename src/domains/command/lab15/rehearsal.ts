import type { sampleShop } from './model';

// Replay with copies of transient state only. Never call a checkout, queue or provider.
export function incidentTimeline(shop: Pick<typeof sampleShop, 'price' | 'inventory'>) {
  const paid = new Set<string>();
  const notified = new Set<string>();
  const pending = new Set<string>();
  let paused = false;
  let offline = false;
  let failures = 0;
  const snapshot = (action: string) => ({
    action,
    sales: paid.size,
    revenueCents: paid.size * Math.round(shop.price * 100),
    stock: shop.inventory - paid.size,
    pending: pending.size,
    delivered: notified.size,
    paused,
    offline,
    failures,
  });
  const timeline = [snapshot('Início do ensaio. A confirmação de cada venda agenda uma mensagem.')];
  function checkout(id: string) {
    if (paid.has(id))
      return snapshot('Pedido ' + id + ' repetido. Evento ignorado sem nova cobrança nem baixa.');
    if (shop.inventory <= paid.size) return snapshot('Pedido ' + id + ' recusado por falta de estoque.');
    paid.add(id);
    pending.add(id);
    return snapshot('Pedido ' + id + ' aprovado. Uma unidade reservada e aviso na fila.');
  }
  function send() {
    if (paused || !pending.size) return;
    if (offline) {
      failures++;
      if (failures >= 3) paused = true;
      return;
    }
    for (const id of pending) notified.add(id);
    pending.clear();
  }
  timeline.push(checkout('A'), checkout('A'));
  offline = true;
  for (let i = 0; i < 3; i++) send();
  timeline.push(
    snapshot(
      paused
        ? 'Após três falhas, os avisos foram suspensos. O checkout segue disponível.'
        : 'Canal indisponível, sem avisos a enviar.',
    ),
  );
  timeline.push(checkout('B'));
  offline = false;
  send();
  timeline.push(
    snapshot(paused ? 'Canal recuperado. A fila aguarda autorização de reenvio.' : 'Canal recuperado.'),
  );
  paused = false;
  send();
  timeline.push(snapshot('Reenvio autorizado. Fila vazia, sem mensagens duplicadas.'));
  return timeline;
}
