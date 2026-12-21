import type { ArchiveResponse } from '@/shared/dayArchive';
import { currency } from '@/shared/intelligence';

function BarPair({
  label,
  before,
  after,
  money = false,
}: {
  label: string;
  before: number;
  after: number;
  money?: boolean;
}) {
  const peak = Math.max(Math.abs(before), Math.abs(after), 1);
  const format = (n: number) => (money ? currency(n) : n.toLocaleString('pt-BR'));
  return (
    <div className="min-w-0 space-y-1">
      <p className="flex flex-wrap justify-between gap-1">
        <strong>{label}</strong>
        <span>
          {after > before ? '+' : ''}
          {format(after - before)}
        </span>
      </p>
      <p className="text-xs text-text-muted">
        {format(before)} → {format(after)}
      </p>
      {[before, after].map((n, i) => (
        <div key={i} className="h-1 rounded bg-current/5">
          <div
            className={
              'h-full rounded ' + (n < 0 ? 'bg-rose-400' : 'bg-primary-400') + (i ? '' : ' opacity-40')
            }
            style={{ width: (Math.abs(n) * 100) / peak + '%' }}
          />
        </div>
      ))}
    </div>
  );
}

export function ArchiveComparison({ prior, current }: { prior: ArchiveResponse; current: ArchiveResponse }) {
  const a = prior.closing,
    b = current.closing;
  const comparable = a && b && !a.partial.length && !b.partial.length;
  const groups =
    current.snapshot?.groups.flatMap((group) => {
      const before = prior.snapshot?.groups.find((g) => g.label === group.label);
      if (!before || before.partial || before.unavailable || group.partial || group.unavailable) return [];
      return [{ label: group.label, before: before.rows.length, after: group.rows.length }];
    }) ?? [];
  return (
    <section className="space-y-3" aria-label="Variação entre datas">
      <p className="text-text-muted">
        Base → dia selecionado · Cada par usa sua própria escala. Áreas incompletas ficam fora dos totais.
      </p>
      {!comparable && <p>Sem dois fechamentos completos para comparar as vendas.</p>}
      {!groups.length && <p>Sem duas capturas com áreas completas em comum.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {comparable && (
          <>
            <BarPair label="Receita" before={a.metrics.cents} after={b.metrics.cents} money />
            <BarPair label="Vendas" before={a.metrics.orders} after={b.metrics.orders} />
            <BarPair label="Estornos e devoluções" before={a.metrics.refunds} after={b.metrics.refunds} />
            {a.traffic && b.traffic && (
              <>
                <BarPair label="Sessões" before={a.metrics.sessions} after={b.metrics.sessions} />
                <BarPair label="Checkouts" before={a.metrics.checkouts} after={b.metrics.checkouts} />
              </>
            )}
          </>
        )}
        {groups.map((group) => (
          <BarPair key={group.label} {...group} />
        ))}
      </div>
    </section>
  );
}
