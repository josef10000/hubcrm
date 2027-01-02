import {FlowSync} from '../FlowSync';
import { Flow } from '../Flow';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Navigation182 } from './Navigation182';
import { lookup, type Tab } from './sections182';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import { Button } from '@shared/design-system';
import { useOperationsCenter } from '../useOperationsCenter';
import ConnectionsPanel from '../components/ConnectionsPanel';
import AgentsPanel from '../components/AgentsPanel';
import ExecutionsPanel from '../components/ExecutionsPanel';
import PolicyPanel from '../components/PolicyPanel';
import InstallationPanel from '../components/InstallationPanel';
import OverviewPanel from '../components/OverviewPanel';
import HealthPanel from '../components/HealthPanel';
import { TeamPanel } from '../TeamPanel';
import { MissionsPanel } from '../MissionsPanel';
import { CouncilPanel } from '../CouncilPanel';
import type { Mission } from '../missions/model';
import { ModelSpend } from '../ModelSpend';
import '../operations.css';

const Secrets = lazy(() => import('../secrets18/Secrets'));
const Passkey = lazy(() => import('../secrets18/Passkey'));
const Observer17 = lazy(() => import('../observer17/Observer'));
const Knowledge = lazy(() => import('../review16/Knowledge'));
const Homologation = lazy(() => import('../review16/Homologation'));
const Lab15 = lazy(() => import('../AgentLab15'));
export default function OperationsCenterView() {
  const { user, userProfile } = useAuth();
  const { effectiveOrgId } = useCRM();
  const orgId = effectiveOrgId || (userProfile?.orgId !== 'pending' ? userProfile?.orgId : '') || user?.uid;
  const [searchParams, setSearchParams] = useSearchParams();
  const executionId = searchParams.get('executionId') || undefined;
  const requestedTab = searchParams.get('tab');
  const tab: Tab = executionId ? 'executions' : lookup(requestedTab)?.id || 'overview';
  const [selection, open] = useState<{ tab: Tab; id: string }>();
  const openId = selection?.tab === tab ? selection.id : undefined;
  const scope = JSON.stringify(['ops182', orgId, user?.uid]);
  const [proposal, setProposal] = useState<{ key: string; mission: Mission } | null>(null);
  useEffect(() => {
    if (tab !== 'missions') setProposal(null);
  }, [tab]);
  function navigateTab(next: Tab, id?: string) {
    open(id ? { tab: next, id } : undefined);
    const updated = new URLSearchParams(searchParams);
    updated.set('tab', next);
    if (next !== 'missions') {
      updated.delete('missionTitle');
      updated.delete('stepId');
    }
    if (next !== 'team') updated.delete('agentId');
    if (next !== 'executions') updated.delete('executionId');
    setSearchParams(updated);
    if (next !== 'executions') setRequestSignal(0);
  }
  const controller = useOperationsCenter(orgId, tab !== 'agents');
  const { data, loading, error, notice, busy } = controller;
  const [requestSignal, setRequestSignal] = useState(0);
  return (
    <div className="ops-center">
      <Navigation182
        tab={tab}
        scope={scope}
        key={scope}
        controller={controller}
        go={navigateTab}
        newOrder={() => {
          navigateTab('executions');
          setRequestSignal((value) => value + 1);
        }}
      />
      {data?.policy.paused && (
        <p role="status" className="ops-callout">
          Agentes pausados. Novas chamadas estão bloqueadas. A VPS interrompe tarefas ativas na próxima
          verificação. Ações já concluídas permanecem registradas.
        </p>
      )}
      {error && (
        <div className="ops-feedback ops-feedback-error" role="alert">
          <span>{error}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loading || Boolean(busy)}
            onClick={() => void controller.refresh(true)}
          >
            Tentar novamente
          </Button>
        </div>
      )}
      {notice && (
        <div className="ops-feedback" role="status">
          <span>{notice}</span>
          <button type="button" aria-label="Dispensar confirmação" onClick={controller.clearNotice}>
            <X size={16} />
          </button>
        </div>
      )}
      <div className="ops-layout">
        <main key={tab} className="ops-content" aria-busy={loading}>
          {tab === 'homologation' ? (
            <Suspense fallback={<p>Carregando diagnóstico…</p>}>
              <Homologation orgId={orgId} data={data} stale={Boolean(error)} />
            </Suspense>
          ) : tab === 'knowledge' && orgId && user ? (
            <Suspense fallback={<p>Carregando biblioteca…</p>}>
              <Knowledge
                key={JSON.stringify([orgId, user.uid])}
                scope={{ orgId, userId: user.uid }}
                agents={data?.agents ?? []}
              />
            </Suspense>
          ) : loading && !data ? (
            <div className="ops-loading" role="status">
              <span />
              <span />
              <span />
              <p>Carregando configurações da operação…</p>
            </div>
          ) : !data ? (
            <div className="ops-empty">
              <h2>Não foi possível abrir a central</h2>
              <p>
                {error
                  ? 'Confira a mensagem acima e tente novamente.'
                  : 'Aguardando sua organização e as configurações do servidor.'}
              </p>
            </div>
          ) : (
            <>
              {tab === 'lab' && orgId && user && (
                <Suspense fallback={<p>Carregando laboratório…</p>}>
                  <Lab15 key={orgId + user.uid} data={data} controller={controller} stale={!!error} />
                </Suspense>
              )}
              {tab === 'health' && <HealthPanel key={scope} orgId={orgId} data={data} stale={Boolean(error)} />}
              {tab === 'overview' && (
                <OverviewPanel
                  data={data}
                  onTab={navigateTab}
                  orgId={orgId}
                  uid={user?.uid}
                  expiresSoon={data.server.expiresSoon}
                />
              )}
              {tab === 'council' && orgId && user && (
                <CouncilPanel
                  key={orgId + user.uid}
                  data={data}
                  orgId={orgId}
                  uid={user.uid}
                  onPlan={(mission) => {
                    setProposal({ key: JSON.stringify([orgId, user.uid]), mission });
                    navigateTab('missions');
                  }}
                />
              )}
              {tab === 'observer' && orgId && user && (
                <Suspense fallback={<p>Carregando oportunidades…</p>}>
                  <Observer17
                    key={JSON.stringify([orgId, user.uid])}
                    data={data}
                    stale={Boolean(error)}
                    scope={{ orgId, userId: user.uid }}
                    onPlan={(mission) => {
                      setProposal({ key: JSON.stringify([orgId, user.uid]), mission });
                      navigateTab('missions');
                    }}
                  />
                </Suspense>
              )}
              {tab === 'missions' && orgId && user && (
                <> <Flow key={"flow"+orgId+user.uid} orgId={orgId} uid={user.uid} data={data} /> <FlowSync key={JSON.stringify([orgId,user.uid,"missions"])} orgId={orgId} uid={user.uid} part="missions"><MissionsPanel
                  proposal={proposal?.key === JSON.stringify([orgId, user.uid]) ? proposal.mission : undefined}
                  key={orgId + user.uid}
                  data={data}
                  controller={controller}
                  orgId={orgId}
                /></FlowSync></>
              )}
              {tab === 'team' && orgId && user && (
                <FlowSync key={JSON.stringify([orgId,user.uid,"team"])} orgId={orgId} uid={user.uid} part="team"><TeamPanel
                  key={orgId + user.uid}
                  agents={data.agents}
                  controller={controller}
                  executions={data.executions}
                  orgId={orgId}
                /></FlowSync>
              )}
              {tab === 'models' && orgId && user && (
                <> <Flow key={"flow"+orgId+user.uid} orgId={orgId} uid={user.uid} data={data} models/> <FlowSync key={JSON.stringify([orgId,user.uid,"costs"])} orgId={orgId} uid={user.uid} part="costs"><ModelSpend
                  key={orgId + user.uid}
                  data={data}
                  storageKey={JSON.stringify(['hub.costs.v1', orgId, user.uid])}
                /></FlowSync></>
              )}
              {tab === 'secrets' && orgId && user && (
                <Suspense fallback={<p>Carregando cofre…</p>}>
                  <Secrets
                    key={orgId + user.uid}
                    orgId={orgId}
                    agents={data.agents.filter((a) => a.enabled)}
                    passkeys={<Passkey orgId={orgId} />}
                  />
                </Suspense>
              )}
              {tab === 'connections' && (
                <ConnectionsPanel
                  openId={openId}
                  onDismiss={() => open(undefined)}
                  data={data}
                  controller={controller}
                />
              )}
              {tab === 'agents' && orgId && user && (
                <AgentsPanel
                  key={JSON.stringify([scope, openId])}
                  initialId={openId}
                  data={data}
                  controller={controller}
                  orgId={orgId}
                  uid={user.uid}
                />
              )}
              {tab === 'executions' && (
                <ExecutionsPanel
                  data={data}
                  controller={controller}
                  requestSignal={requestSignal}
                  selectedExecutionId={executionId}
                />
              )}
              {tab === 'policies' && (
                <PolicyPanel key={String(data.policy.paused)} data={data} controller={controller} />
              )}
              {tab === 'installation' && (
                <InstallationPanel orgId={orgId} uid={user?.uid} data={data} controller={controller} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
