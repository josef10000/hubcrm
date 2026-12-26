import { PrivateMoney, PrivateNumber } from '@/shared/components/PrivateValues';
import type { CreativeEntity } from '../entities/creative.entity';
import type { attributedLeads } from '../attribution';
export function HubAdsStats({
  creatives,
  stats,
}: {
  creatives: CreativeEntity[];
  stats: ReturnType<typeof attributedLeads>;
}) {
  const cost = creatives.reduce((sum, c) => sum + c.investment, 0);
  const revenue = creatives.reduce((sum, c) => sum + c.revenue, 0);
  const { total, winner } = stats;
  return (
    <section className="hub-metric-grid grid-cols-2 md:grid-cols-4">
      <div className="hub-metric-tile">
        <p data-hub-metric-label>Investimento informado</p>
        <strong data-hub-metric-value>
          <PrivateMoney value={cost} />
        </strong>
      </div>
      <div className="hub-metric-tile">
        <p data-hub-metric-label>Leads rastreados</p>
        <strong data-hub-metric-value>
          <PrivateNumber value={total} />
        </strong>
      </div>
      <div className="hub-metric-tile">
        <p data-hub-metric-label>ROAS informado</p>
        <strong data-hub-metric-value>
          {cost > 0 ? (
            <>
              <PrivateNumber value={Number((revenue / cost).toFixed(2))} />×
            </>
          ) : (
            '—'
          )}
        </strong>
      </div>
      <div className="hub-metric-tile">
        <p data-hub-metric-label>Mais leads rastreados</p>
        <strong className="block break-words">
          {winner ? creatives.find((c) => c.id === winner)?.title : stats.tie ? 'Empate' : 'Sem atribuição'}
        </strong>
      </div>
    </section>
  );
}
