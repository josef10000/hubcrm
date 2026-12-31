import { metricMotion } from '@shared/motion/hubMotion';
import React, { memo } from 'react';
import { Users, BarChart3, DollarSign, Calendar, Activity } from 'lucide-react';
import { usePermissions } from '@auth';


interface MetricsGridProps {
  activeClients: number;
  mrr: number;
  overdueAmount: number;
  expectedThisMonth: number;
  averageHealthScore: number;
}

const MetricsGrid = memo(function MetricsGrid({ 
  activeClients, 
  mrr, 
  overdueAmount, 
  expectedThisMonth,
  averageHealthScore
}: MetricsGridProps) {
  const { hasPermission } = usePermissions();
  const isFinancialRestricted = !hasPermission('MANAGE_FINANCE');

  return (
    <div ref={metricMotion} className={`hub-metric-grid grid grid-cols-1 sm:grid-cols-2 ${isFinancialRestricted ? 'lg:grid-cols-2' : 'lg:grid-cols-5'} gap-4 mb-8`}>
      <div className="hub-metric-tile flex items-center">
        <div data-hub-metric-icon="true" className="mr-3 text-emerald-400">
          <Users size={24} />
        </div>
        <div>
          <p data-hub-metric-label="true">Clientes Ativos</p>
          <h3 data-hub-metric-value="true">{activeClients}</h3>
        </div>
      </div>

      <div className="hub-metric-tile flex items-center cursor-help group">
        <div data-hub-metric-icon="true" className="mr-3 text-primary-400 group-hover:scale-110 transition-transform">
          <Activity size={24} />
        </div>
        <div>
          <p data-hub-metric-label="true">Saúde da Base</p>
          <h3 data-hub-metric-value="true">{averageHealthScore}%</h3>
        </div>
      </div>

      
      {!isFinancialRestricted && (
        <>
          <div className="hub-metric-tile flex items-center">
            <div data-hub-metric-icon="true" className="mr-3 text-blue-400">
              <BarChart3 size={24} />
            </div>
            <div>
              <p data-hub-metric-label="true">MRR (Recorrente)</p>
              <h3 data-hub-metric-value="true">R$ {mrr.toFixed(2).replace('.', ',')}</h3>
            </div>
          </div>

          <div className="hub-metric-tile flex items-center">
            <div data-hub-metric-icon="true" className="mr-3 text-red-400">
              <DollarSign size={24} />
            </div>
            <div>
              <p data-hub-metric-label="true">Inadimplência</p>
              <h3 data-hub-metric-value="true">R$ {overdueAmount.toFixed(2).replace('.', ',')}</h3>
            </div>
          </div>

          <div className="hub-metric-tile flex items-center">
            <div data-hub-metric-icon="true" className="mr-3 text-primary-400">
              <Calendar size={24} />
            </div>
            <div>
              <p data-hub-metric-label="true">A Receber (Mês)</p>
              <h3 data-hub-metric-value="true">R$ {expectedThisMonth.toFixed(2).replace('.', ',')}</h3>
            </div>
          </div>
        </>
      )}
    </div>
  );
});

export default MetricsGrid;
