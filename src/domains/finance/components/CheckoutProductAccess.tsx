import { useEffect, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';

interface CheckoutLookup {
  orgId: string;
  clientId: string;
  paymentId: string;
  token: string;
}
interface ProductAccess {
  status: 'ready' | 'manual';
  method?: string;
  url?: string;
  appUrl?: string;
  thankYouUrl?: string;
  supportUrl?: string;
  instructions?: string;
}

export function CheckoutProductAccess({ lookup }: { lookup: CheckoutLookup | null }) {
  const [access, setAccess] = useState<ProductAccess | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!lookup) return;
    const controller = new AbortController();
    setError('');
    setAccess(null);
    fetch('/api/checkout_handler?action=product_access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lookup),
      signal: controller.signal,
    }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Não foi possível consultar a entrega.');
      if (!controller.signal.aborted) setAccess(result);
    }).catch(cause => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Não foi possível consultar a entrega.');
    });
    return () => controller.abort();
  }, [lookup, attempt]);

  if (!lookup) return <p className="text-sm text-slate-300">O vendedor orientará você sobre o acesso ao produto.</p>;
  if (error) return <div role="alert" className="space-y-3 text-sm text-amber-200"><p>{error}</p><button type="button" onClick={() => setAttempt(value => value + 1)} className="rounded-lg border border-white/15 px-3 py-2 text-white">Consultar acesso novamente</button></div>;
  if (!access) return <p role="status" className="flex items-center justify-center gap-2 text-sm text-slate-300"><Loader2 className="animate-spin" size={16}/>Consultando acesso ao produto…</p>;
  return (
    <section aria-label="Acesso ao produto" className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-left">
      <h3 className="font-semibold text-white">{access.status === 'ready' ? 'Seu produto está disponível' : 'Próximos passos para seu acesso'}</h3>
      {access.instructions && <p className="whitespace-pre-wrap text-sm text-slate-300">{access.instructions}</p>}
      {access.status === 'manual' && <p className="text-sm text-slate-400">O vendedor fará a liberação do acesso e orientará você sobre convite, licença ou ativação.</p>}
      <div className="flex flex-wrap gap-2">
        {[
          ['Acessar produto', access.url],
          ['Abrir aplicativo', access.appUrl],
          ['Instruções de pós-compra', access.thankYouUrl],
          ['Falar com suporte', access.supportUrl],
        ].map(([label, url]) => url && <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-sm font-medium text-emerald-200">{label}<ExternalLink size={14}/></a>)}
      </div>
    </section>
  );
}
