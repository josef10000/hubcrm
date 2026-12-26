import { safe } from './editor/model';
import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';

type Row = {
  id: string;
  name: string;
  reason: string;
  gross: number;
  refunds: number;
  paid: number;
  pending: number;
  pendingCents: number;
  utm: string;
  undatedNet: number;
  undated: number;
};
type Result = { now: number; rows: Row[]; partial: boolean };
const money = (n: number) => (n / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function Revenue({ brandId }: { brandId: string }) {
  const masked = useHubPrivacy();
  if (masked) return <p>Dados protegidos pelo modo privacidade.</p>;
  return <Panel key={brandId} brandId={brandId} />;
}

function Panel({ brandId }: { brandId: string }) {
  const [data, set] = useState<Result>();
  const [error, failed] = useState(false);
  const [retry, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    authFetch('/api/system_handler?action=mail28', {
      method: 'POST',
      body: JSON.stringify({ op: 'revenue', brandId }),
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const r = await response.json();
        if (!Array.isArray(r.rows)) throw Error();
        if (active) set(r);
      })
      .catch(() => {
        if (active) failed(true);
      });
    return () => {
      active = false;
    };
  }, [brandId, retry]);
  if (error)
    return (
      <p role="alert">
        Não foi possível consultar o checkout.{' '}
        <button
          onClick={() => {
            failed(false);
            refresh(retry + 1);
          }}
        >
          Tentar novamente
        </button>
      </p>
    );
  if (!data) return <p role="status">Consultando vendas…</p>;
  const rows = data.rows.filter((r) => !r.reason);
  const sum = (field: 'gross' | 'refunds' | 'paid' | 'pendingCents' | 'pending' | 'undated') =>
    rows.reduce((s, r) => s + r[field], 0);
  const alertRows = data.rows.filter((r) => r.reason || r.refunds || r.pending || r.undated);
  return (
    <section className="space-y-4">
      <header>
        <h2>Receita por e-mail</h2>
        <p className="text-sm text-text-muted">
          Checkout próprio · últimos 30 dias · consulta em {new Date(data.now).toLocaleString('pt-BR')}
        </p>
      </header>
      {data.partial && (
        <p role="status">
          Amostra parcial. Até 1.500 pedidos recentes por data de pagamento e 1.500 por criação, incluindo
          outros canais.
        </p>
      )}
      {!rows.length ? (
        <p>
          Para identificar pedidos, aprove campanhas com uma UTM exclusiva para cada edição em todas as
          marcas.
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries({
              'Pedidos pagos': sum('paid'),
              'Receita bruta': money(sum('gross')),
              Reembolsos: money(sum('refunds')),
              'Após reembolsos': money(sum('gross') - sum('refunds')),
            }).map(([label, n]) => (
              <div className="hub-panel p-4" key={label}>
                {label}
                <strong className="block text-xl">{n}</strong>
              </div>
            ))}
          </div>
          <h3>Desempenho por campanha</h3>
          {rows.map((r) => (
            <div className="flex flex-wrap gap-3 justify-between" key={r.id}>
              <LinkBuilder row={r} />
              <span>
                {r.paid} pedidos · {money(r.gross - r.refunds)} após reembolsos
              </span>
            </div>
          ))}
        </>
      )}
      <article className="hub-panel p-4 space-y-3">
        <h3>Radar de oportunidades</h3>
        {!!rows.length && (
          <p>
            {sum('pending')} pedidos aguardando pagamento · {money(sum('pendingCents'))} fora da receita
          </p>
        )}
        {alertRows.map((r) => (
          <div key={r.id}>
            <strong>{r.name}</strong>
            {r.reason && <p>{r.reason}. Crie uma cópia com UTM exclusiva para as próximas vendas.</p>}
            {!!r.pending && <p>Confira {r.pending} pagamentos pendentes antes de contatar compradores.</p>}
            {!!r.refunds && <p>Revise as devoluções de {money(r.refunds)}.</p>}
            {!!r.undated && (
              <p>
                {r.undated} pedidos com UTM sem toque elegível. Valor pago após reembolsos de{' '}
                {money(r.undatedNet)}, excluído da receita atribuída. Confira o rastreamento da página.
              </p>
            )}
          </div>
        ))}
        {!alertRows.length && <p>Nenhum sinal disponível para revisão.</p>}
      </article>
      <details>
        <summary>Como a receita é atribuída</summary>
        <p className="mt-3">
          Preencha “UTM da campanha” no editor antes da aprovação. O HTML exportado inclui as UTMs nos botões
          e produtos. Na página de destino com rastreamento autorizado, preserve a identificação da jornada
          até o checkout. Links diretos ao checkout podem registrar só a UTM e aparecem separadamente.
        </p>
        <p className="mt-3">
          Usamos o toque elegível mais recente entre o primeiro e o último registrados na jornada, até sete
          dias antes do pagamento ou da criação de um pedido pendente. A origem deve ser newsletter, o meio
          email e a UTM deve corresponder a uma campanha aprovada. Se houver produto vinculado, ele precisa
          coincidir com o pedido. Pedidos sem data do toque ou com identificação conflitante ficam fora da
          receita.
        </p>
        <p>
          Essa associação não comprova cliques do provedor nem vendas adicionais. Os pedidos pagos incluem
          devoluções, descontadas no valor final. Taxas, impostos e demais custos não estão incluídos.
        </p>
      </details>
    </section>
  );
}

function LinkBuilder({ row }: { row: Row }) {
  const [target, setTarget] = useState('');
  const [copied, setCopied] = useState('');
  const url = safe(target) ? new URL(target) : null;
  if (url) {
    url.searchParams.set('utm_source', 'newsletter');
    url.searchParams.set('utm_medium', 'email');
    url.searchParams.set('utm_campaign', row.utm);
  }
  const valid = url && !['hc_vid', 'hc_sid', 'hc_site', 'hc_consent'].some((k) => url.searchParams.has(k));
  return (
    <details className="flex-1 min-w-0">
      <summary className="cursor-pointer">{row.name} · Gerar link</summary>
      <label className="block mt-3">
        Página pública de destino
        <input
          type="url"
          value={target}
          placeholder="https://..."
          onChange={(e) => {
            setTarget(e.target.value);
            setCopied('');
          }}
        />
      </label>
      {valid && url ? (
        <>
          <p className="break-all text-sm my-2">{url.href}</p>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url.href);
                setCopied('Copiado');
              } catch {
                setCopied('Selecione o link e copie manualmente.');
              }
            }}
          >
            Copiar link
          </button>{' '}
          <span role="status">{copied}</span>
        </>
      ) : (
        target && <p>Use uma URL HTTPS sem credenciais ou identificadores de visitantes.</p>
      )}
    </details>
  );
}
