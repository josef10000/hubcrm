import { useState } from 'react';
import { usePermissions } from '@auth';
import { useQuery } from '@tanstack/react-query';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { growthRequest } from '@/shared/growth/growthApi';
import { stageNames, type GrowthOverview, type JourneyEvent } from '@/shared/growth/contracts';
import { brDay } from '@/shared/intelligence';

export function FunnelVisitors({ productId }: { productId: string }) {
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const { hasPermission } = usePermissions();
  const masked = useHubPrivacy();
  if (!orgId || !uid || !isOwner || masked || !hasPermission('MANAGE_SETTINGS')) return null;
  return <Visitors key={[orgId, uid, productId].join('/')} orgId={orgId} uid={uid} productId={productId} />;
}
function Visitors({ orgId, uid, productId }: { orgId: string; uid: string; productId: string }) {
  const [open, setOpen] = useState(false);
  const [visitor, setVisitor] = useState('');
  const [step, setStep] = useState(0);
  const [period] = useState(() => ({ from: brDay(Date.now() - 29 * 86400000), to: brDay(Date.now()) }));
  const report = useQuery({
    queryKey: ['funnel-visitors', orgId, uid, period],
    queryFn: ({ signal }) => growthRequest<GrowthOverview>(orgId, 'overview', undefined, period, signal),
    enabled: open,
    retry: false,
    staleTime: 90000,
  });
  const visitors = [
    ...new Set(
      report.data?.sessions.filter((s) => s.productId === productId && s.visitorKey).map((s) => s.visitorKey),
    ),
  ];
  const journey = useQuery({
    queryKey: ['funnel-journey', orgId, uid, visitor],
    queryFn: ({ signal }) =>
      growthRequest<{ events: JourneyEvent[]; nextBefore: string | null }>(
        orgId,
        'journey',
        undefined,
        { visitorKey: visitor },
        signal,
      ),
    enabled: open && !!visitor,
    retry: false,
    staleTime: 90000,
  });
  const events = (journey.data?.events ?? [])
    .filter((e) => e.productId === productId)
    .sort((a, b) => a.occurredAt - b.occurredAt);
  const current = events[step];
  return (
    <details className="space-y-2 text-xs" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-primary-400">Jornadas do produto vinculado</summary>
      <p>Sessões dos últimos 30 dias. O vínculo com o produto não comprova passagem por este bloco.</p>
      {open &&
        (report.isError ? (
          <p>Falha ao consultar sessões.</p>
        ) : report.isPending ? (
          <p>Consultando…</p>
        ) : !visitor ? (
          <>
            <p>
              {visitors.length} visitantes {report.data.partial && '· dados parciais'}
            </p>
            <div className="grid max-h-40 gap-2 overflow-auto">
              {visitors.map((v, i) => (
                <button
                  type="button"
                  className="text-left hover:underline"
                  key={v}
                  onClick={() => {
                    setVisitor(v);
                    setStep(0);
                  }}
                >
                  Visitante {i + 1} →
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setVisitor('')}>
              ← Visitantes
            </button>
            {journey.isError ? (
              <p>Falha ao carregar a jornada.</p>
            ) : journey.isPending ? (
              <p>Consultando…</p>
            ) : !current ? (
              <p>Sem eventos recentes deste produto.</p>
            ) : (
              <>
                <p>
                  Histórico do produto {journey.data.nextBefore && '· parcial'} · {step + 1}/{events.length}
                </p>
                <strong>
                  {stageNames[current.kind]} · {new Date(current.occurredAt).toLocaleString('pt-BR')}
                </strong>
                <input
                  type="range"
                  aria-label="Rever etapas da jornada"
                  className="w-full"
                  min={0}
                  max={events.length - 1}
                  value={step}
                  onChange={(e) => setStep(Number(e.target.value))}
                />
              </>
            )}
          </>
        ))}
    </details>
  );
}
