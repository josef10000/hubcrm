import { lazy,Suspense,useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Vault, BookOpen, ListChecks, Target, Compass, Network, ChartColumn, HeartPulse, Activity, Bot, Cable, CircleDollarSign, Plus, RefreshCw, Rocket, Server, X } from 'lucide-react';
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

const Secrets=lazy(()=>import('../secrets18/Secrets'));
const Passkey=lazy(()=>import('../secrets18/Passkey'));
const Observer17=lazy(()=>import('../observer17/Observer'));
const Knowledge=lazy(()=>import('../review16/Knowledge'));
const Homologation=lazy(()=>import('../review16/Homologation'));
const Lab15=lazy(()=>import("../AgentLab15"));
const tabs=[
  {id:'overview',label:'Visão geral',icon:Activity}, {id:'health',label:'Saúde e custos',icon:HeartPulse}, {id:'connections',label:'Conexões',icon:Cable}, {id:'secrets',label:'Hub Secrets',icon:Vault},
  {id:'observer',label:'Oportunidades',icon:ChartColumn},{id:'council',label:'Conselho e metas',icon:Target},{id:'missions',label:'Missões',icon:Compass},{id:'team',label:'Equipe e habilidades',icon:Network},
  {id:'knowledge',label:'Conhecimento',icon:BookOpen},{id:'homologation',label:'Homologação',icon:ListChecks},
  {id:"lab",label:"Laboratório de agentes",icon:Bot},
  {id:'models',label:'Modelos e custos',icon:ChartColumn},
  {id:'agents',label:'Agentes',icon:Bot}, {id:'executions',label:'Execuções',icon:Server},
  {id:'policies',label:'Consumo e políticas',icon:CircleDollarSign}, {id:'installation',label:'Instalação',icon:Rocket},
] as const;
type Tab=typeof tabs[number]['id'];

export default function OperationsCenterView() {
  const {user,userProfile}=useAuth();
  const {effectiveOrgId}=useCRM();
  const orgId=effectiveOrgId || (userProfile?.orgId!=='pending'?userProfile?.orgId:'') || user?.uid;
  const [searchParams,setSearchParams]=useSearchParams();
  const executionId=searchParams.get('executionId') || undefined;
  const requestedTab=searchParams.get('tab');
  const [tab,setTab]=useState<Tab>(executionId?'executions':tabs.find(item=>item.id===requestedTab)?.id || 'overview');
  const [proposal,setProposal]=useState<{key:string;mission:Mission}|null>(null);
  useEffect(()=>{if(tab!=='missions')setProposal(null);},[tab]);
  useEffect(()=>{if(!executionId&&tabs.some(item=>item.id===requestedTab))setTab(requestedTab as Tab);},[requestedTab,executionId]);
  useEffect(()=>{if(executionId)setTab('executions');},[executionId]);
  function navigateTab(next: Tab) {
    const updated = new URLSearchParams(searchParams);
    updated.set('tab',next);
    if(next!=='missions'){updated.delete('missionTitle');updated.delete('stepId');}
    if(next!=='team')updated.delete('agentId');
    if(next!=='executions')updated.delete('executionId');
    setSearchParams(updated,{replace:true});
    setTab(next);
    setRequestSignal(0);
  }
  const controller=useOperationsCenter(orgId,tab!=='agents');
  const {data,loading,error,notice,busy}=controller;
  const [requestSignal,setRequestSignal]=useState(0);
  return <div className="ops-center">
    <header className="ops-header"><div><h1>Integrações e agentes</h1><p>Configure suas conexões, acompanhe as tarefas e prepare a operação real.</p></div>
      <div className="ops-actions">
        {data && <Button type="button" variant="secondary" size="sm" disabled={Boolean(busy)}
          onClick={()=>void controller.mutate(data.policy.paused?'resume-operations':'pause-operations')}>
          {data.policy.paused?'Retomar agentes':'Pausar todos os agentes'}
        </Button>}
        <Button type="button" variant="secondary" size="sm" className="gap-2" disabled={loading || Boolean(busy)} onClick={()=>void controller.refresh(true)} aria-label="Atualizar central"><RefreshCw size={16}/><span>Atualizar</span></Button>
        <Button type="button" size="sm" className="gap-2" disabled={!data} onClick={()=>{navigateTab('executions');setRequestSignal(value=>value+1);}}><Plus size={16}/> Novo pedido</Button></div>
    </header>
    {data?.policy.paused&&<p role="status" className="ops-callout">Agentes pausados. Novas chamadas estão bloqueadas. A VPS interrompe tarefas ativas na próxima verificação. Ações já concluídas permanecem registradas.</p>}
    {error&&<div className="ops-feedback ops-feedback-error" role="alert"><span>{error}</span><Button type="button" variant="ghost" size="sm" disabled={loading || Boolean(busy)} onClick={()=>void controller.refresh(true)}>Tentar novamente</Button></div>}
    {notice&&<div className="ops-feedback" role="status"><span>{notice}</span><button type="button" aria-label="Dispensar confirmação" onClick={controller.clearNotice}><X size={16}/></button></div>}
    <div className="ops-layout">
      <nav className="ops-nav" aria-label="Central de integrações">{tabs.map(({id,label,icon:Icon})=><button type="button" key={id} aria-current={tab===id?'page':undefined} onClick={()=>navigateTab(id)}><Icon size={18} aria-hidden="true"/><span>{label}</span>{id==='executions'&&Boolean(data?.executions.filter(item=>item.status==='awaiting_review').length)&&<small>{data?.executions.filter(item=>item.status==='awaiting_review').length}</small>}</button>)}<p>Hermes · OpenCode Go<br/>Evolution · VPS</p></nav>
      <main key={tab} className="ops-content" aria-busy={loading}>
         {tab==='homologation'?<Suspense fallback={<p>Carregando diagnóstico…</p>}><Homologation data={data} stale={Boolean(error)}/></Suspense>:
        tab==='knowledge'&&orgId&&user?<Suspense fallback={<p>Carregando biblioteca…</p>}><Knowledge key={JSON.stringify([orgId,user.uid])} scope={{orgId,userId:user.uid}} agents={data?.agents??[]}/></Suspense>:
        loading&&!data?<div className="ops-loading" role="status"><span/><span/><span/><p>Carregando configurações da operação…</p></div>:!data?<div className="ops-empty"><h2>Não foi possível abrir a central</h2><p>{error?'Confira a mensagem acima e tente novamente.':'Aguardando sua organização e as configurações do servidor.'}</p></div>:<>
          {tab==="lab"&&orgId&&user&&<Suspense fallback={<p>Carregando laboratório…</p>}><Lab15 key={orgId+user.uid} data={data} controller={controller} stale={!!error}/></Suspense>}
          {tab==='health'&&<HealthPanel data={data} stale={Boolean(error)}/>}
          {tab==='overview'&&<OverviewPanel data={data} onTab={navigateTab}/>}
          {tab==='council'&&orgId&&user&&<CouncilPanel key={orgId+user.uid} data={data} orgId={orgId} uid={user.uid} onPlan={mission=>{setProposal({key:JSON.stringify([orgId,user.uid]),mission});navigateTab('missions');}}/>}
          {tab==='observer'&&orgId&&user&&<Suspense fallback={<p>Carregando oportunidades…</p>}><Observer17 key={JSON.stringify([orgId,user.uid])} data={data} stale={Boolean(error)} scope={{orgId,userId:user.uid}} onPlan={mission=>{setProposal({key:JSON.stringify([orgId,user.uid]),mission});navigateTab('missions');}}/></Suspense>}
          {tab==='missions'&&orgId&&user&&<MissionsPanel proposal={proposal?.key===JSON.stringify([orgId,user.uid])?proposal.mission:undefined} key={orgId+user.uid} data={data} controller={controller} orgId={orgId}/>}
          {tab==='team'&&orgId&&user&&<TeamPanel key={orgId+user.uid} agents={data.agents} controller={controller} executions={data.executions} orgId={orgId}/>}
          {tab==='models'&&orgId&&user&&<ModelSpend key={orgId+user.uid} data={data} storageKey={JSON.stringify(['hub.costs.v1',orgId,user.uid])}/>}
          {tab==='secrets'&&orgId&&user&&<Suspense fallback={<p>Carregando cofre…</p>}><Secrets key={orgId+user.uid} orgId={orgId} agents={data.agents.filter(a=>a.enabled)} passkeys={<Passkey orgId={orgId}/>}/></Suspense>}
          {tab==='connections'&&<ConnectionsPanel data={data} controller={controller}/>}
          {tab==='agents'&&orgId&&user&&<AgentsPanel data={data} controller={controller} orgId={orgId} uid={user.uid}/>}
          {tab==='executions'&&<ExecutionsPanel data={data} controller={controller} requestSignal={requestSignal} selectedExecutionId={executionId}/>}
          {tab==='policies'&&<PolicyPanel key={String(data.policy.paused)} data={data} controller={controller}/>}
          {tab==='installation'&&<InstallationPanel orgId={orgId} uid={user?.uid} data={data} controller={controller}/>}
        </>}
      </main>
    </div>
  </div>;
}
