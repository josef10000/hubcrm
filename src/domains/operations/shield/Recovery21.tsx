import { Continuity26 } from './Continuity26';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { authFetch } from '@/lib/authFetch';
import { growthRequest } from '@/shared/growth/growthApi';
import { useOffers } from '@/hooks/queries/useCRMQueries';
import { dependenciesFor, type DependencySite } from '@/domains/command';
import type { DigitalAsset } from '@/shared/digitalAssets';
import type { Overview } from '@/shared/operations/contracts';
import { held, type AccountSafety } from '@/shared/operations/shield';
import { workspaceManifest, workspaceStatus } from '@/shared/operations/workspace21';

type RecoveryProps = { orgId: string; runtime: Overview['runtime']; expires?: number };
type ImpactProps = { orgId: string; account: AccountSafety };
type Jobs = { jobs: { productId?: string; status: string; shieldEpoch?: number }[]; partial: boolean };

function Fold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="text-sm" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-primary-400">{title}</summary>
      {open && <div className="space-y-3 py-3 break-words">{children}</div>}
    </details>
  );
}
function useAssets(orgId: string) {
  return useQuery({
    queryKey: ['digital-assets', orgId],
    queryFn: ({ signal }) =>
      growthRequest<{ assets: DigitalAsset[]; partial: boolean }>(orgId, 'assets-list', undefined, {}, signal),
    staleTime: 60000,
  });
}

export function Recovery21(props: RecoveryProps) {
  return (
    <Fold title="Continuidade da empresa · recuperação e isolamento por marca">
      <Checklist {...props} />
    </Fold>
  );
}

function Checklist({ orgId, runtime, expires }: RecoveryProps) {
  const assets = useAssets(orgId);
  const brands = assets.data?.assets.filter((a) => a.kind === 'brand' && !a.archived && a.active) ?? [];
  const backup = runtime?.services?.backup ?? runtime?.services?.backups;
  const restore = runtime?.services?.restore;
  return (
    <>
      {assets.data && <Continuity26 orgId={orgId} assets={assets.data.assets} />}
      <h4 className="font-semibold">Plano de recuperação</h4>
      <ol className="list-decimal space-y-1 pl-5">
        <li>
          {runtime
            ? 'Gateway conectado. Confira o escopo do incidente.'
            : 'Sem sinal recente. Confirme o acesso à VPS.'}
        </li>
        <li>
          {backup?.status === 'ready'
            ? 'Monitor de backup disponível. Confira a última cópia íntegra.'
            : backup?.status === 'error'
              ? 'Falha no backup. Verifique a cópia anterior.'
              : 'Verifique a cópia de segurança. Sem confirmação do monitor.'}
        </li>
        <li>
          {restore?.status === 'ready'
            ? 'Teste de restauração confirmado pela VPS.'
            : restore?.status === 'error'
              ? 'Falha na restauração. Mantenha a conta suspensa.'
              : 'Teste a restauração em ambiente isolado. Sem confirmação da VPS.'}
        </li>
        <li>
          {expires === undefined
            ? 'Confira os vencimentos no cofre.'
            : expires
              ? expires + ' credencial(is) vencendo em 30 dias. Revise o cofre.'
              : 'Nenhum vencimento sinalizado em 30 dias.'}{' '}
          Revogue acessos comprometidos.
        </li>
        <li>
          Verifique a conexão novamente antes de liberar. Reenvie apenas publicações pendentes que ainda façam
          sentido.
        </li>
      </ol>
      <h4 className="font-semibold">Ambientes privados</h4>
      <p className="ops-note">
        Configure o perfil e o responsável em Ativos digitais → Marca. O plano define limites e testes para a
        VPS. Exportá-lo não cria um ambiente.
      </p>
      {assets.isError ? (
        <p role="alert">Não foi possível consultar o inventário.</p>
      ) : assets.isPending ? (
        <p role="status">Consultando ativos…</p>
      ) : (
        !brands.length && <p>Nenhuma marca ativa na lista.</p>
      )}
      {assets.data?.partial && <p className="text-amber-400">Amostra dos 200 ativos mais recentes.</p>}
      {brands.map((brand) => {
        const plan = workspaceManifest(orgId, brand);
        return (
          <div key={brand.id} className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>{brand.name}</strong>
              <p className="ops-note">
                {plan &&
                  [plan.limits.isolation, plan.limits.cpu + ' vCPU', plan.limits.memoryMB + ' MB', ''].join(
                    ' · ',
                  )}
                {workspaceStatus(plan, runtime)}
              </p>
            </div>
            {plan && (
              <a
                aria-label={'Exportar plano de ' + brand.name}
                className="text-primary-400"
                download={'workspace-' + brand.id + '.json'}
                href={
                  'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(plan, null, 2))
                }
              >
                Exportar plano ↓
              </a>
            )}
          </div>
        );
      })}
    </>
  );
}
export function Impact21(props: ImpactProps) {
  return (
    <Fold title="Mapa de impacto">
      <Impact {...props} />
    </Fold>
  );
}
function Impact({ orgId, account }: ImpactProps) {
  const assets = useAssets(orgId);
  const sites = useQuery({
    queryKey: ['dependency-sites', orgId],
    queryFn: ({ signal }) =>
      growthRequest<{ sites: DependencySite[]; partial: boolean }>(
        orgId,
        'distribution-list',
        undefined,
        {},
        signal,
      ),
    staleTime: 60000,
  });
  const offers = useOffers();
  const queue = useQuery({
    queryKey: ['shield-impact', orgId, account.id, account.guard.revision],
    queryFn: async ({ signal }): Promise<Jobs> => {
      const res = await authFetch('/api/system_handler?action=operations&op=shield', {
        signal,
        method: 'POST',
        body: JSON.stringify({ orgId, impactId: account.id }),
      });
      if (!res.ok) throw Error('Falha na consulta');
      return res.json();
    },
  });
  if (queue.isError)
    return (
      <p role="alert">
        Não foi possível consultar publicações.{' '}
        <button type="button" className="underline" onClick={() => void queue.refetch()}>
          Tentar novamente
        </button>
      </p>
    );
  if (queue.isPending || offers.isLoading || sites.isPending || assets.isPending)
    return <p role="status">Consultando vínculos…</p>;
  const jobs = queue.data.jobs;
  const pending = jobs.filter((j) => j.status === 'queued');
  const invalid = pending.filter((j) => held(account.guard) || (j.shieldEpoch ?? 0) !== account.guard.epoch);
  const ids = new Set(jobs.map((j) => j.productId));
  return (
    <>
      <p className="ops-note">
        Somente as publicações desta conta são suspensas. Os vínculos indicam dependências possíveis.
      </p>
      {(assets.isError ||
        offers.isError ||
        sites.isError ||
        queue.data.partial ||
        assets.data?.partial ||
        sites.data?.partial) && (
        <p className="text-amber-400">
          Mapa parcial. Até 100 publicações por conta e apenas os cadastros disponíveis.
        </p>
      )}
      <p>
        {pending.length - invalid.length} na fila · {invalid.length} bloqueadas ·{' '}
        {jobs.filter((j) => j.status === 'running').length} em execução · {jobs.length} no total
      </p>
      {!jobs.length && <p>Não há publicações registradas nesta conta.</p>}
      {[...ids].map((id) => {
        const product = offers.data.find((o) => o.id === id);
        const deps = product
          ? dependenciesFor(product, sites.data?.sites ?? [], assets.data?.assets ?? [])
          : [];
        const count = jobs.filter((j) => j.productId === id).length;
        return (
          <div key={id || 'missing'}>
            <strong>
              {product?.name || (id ? 'Produto indisponível' : 'Sem produto vinculado')} · {count}
            </strong>
            <ul className="ops-note">
              {deps.map((d) => (
                <li key={d.id}>
                  ↳ {d.label} · {d.relationship}
                  {d.attention && ' · ' + d.attention}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <Link className="text-primary-400" to="/business?tab=dependencias">
        Ver dependências →
      </Link>
    </>
  );
}
