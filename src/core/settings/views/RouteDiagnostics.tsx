import { useSyncExternalStore } from 'react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { observeMetrics, resetMetrics, routeStats } from '@/shared/routeMetrics30';

export default function RouteDiagnostics() {
  const { orgId, uid } = useOrgQueryScope();
  const scope = JSON.stringify([uid, orgId]);
  const rows = useSyncExternalStore(observeMetrics, () => routeStats(scope));
  const masked = useHubPrivacy();
  const support =
    typeof PerformanceObserver !== 'undefined' &&
    PerformanceObserver.supportedEntryTypes?.includes('longtask');
  return (
    <details className="hub-panel mb-5 p-4">
      <summary className="cursor-pointer font-semibold">Diagnóstico desta guia</summary>
      {masked ? (
        <p>Diagnóstico pausado pelo modo privacidade.</p>
      ) : (
        <div className="space-y-3 pt-4 text-sm">
          <p>
            Tempo médio entre a montagem da tela e o próximo quadro visível, nas últimas 30 amostras por tela.
            Downloads e carregamento de dados podem terminar depois.
          </p>
          <p className="text-text-muted">
            Falhas são erros de JavaScript e promessas rejeitadas sem tratamento enquanto a tela estava
            aberta.{' '}
            {support ? 'Bloqueios são tarefas de pelo menos 50 ms.' : 'Este navegador não informa bloqueios.'}
          </p>
          <div className="max-h-72 overflow-y-auto overscroll-contain">
            {rows.length === 0 && <p role="status">Sem amostras. Navegue por outras telas para iniciar.</p>}
            {rows.map((row) => (
              <div
                key={row.name}
                className="flex flex-wrap justify-between items-center gap-2 border-b border-current/10 py-3"
              >
                <div>
                  <strong>{row.name}</strong>
                  <p className="text-xs text-text-muted">{row.frames.length} amostras</p>
                </div>
                <div className="flex flex-wrap gap-3 tabular-nums">
                  <span>
                    {row.frames.length
                      ? Math.round(row.frames.reduce((a, b) => a + b, 0) / row.frames.length) + ' ms'
                      : 'Sem tempo'}
                  </span>
                  {support && <span>{row.stalls} bloqueios</span>}
                  <span className={row.errors + row.rejections ? 'text-amber-400' : ''}>
                    {row.errors + row.rejections} falhas
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-text-muted">
            Somente na memória desta guia. Recarregar ou ativar a privacidade apaga as amostras. Nenhuma
            mensagem de erro é armazenada.
          </p>
          <button
            type="button"
            className="rounded-lg p-2 text-primary-400 hover:bg-primary-500/10"
            disabled={!rows.length}
            onClick={() => resetMetrics(scope)}
          >
            Limpar diagnóstico
          </button>
        </div>
      )}
    </details>
  );
}
