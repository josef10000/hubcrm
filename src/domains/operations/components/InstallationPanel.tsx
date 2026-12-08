import { useState } from 'react';
import { Check, Circle, Copy, ExternalLink, KeyRound, RefreshCw } from 'lucide-react';
import { Button } from '@shared/design-system';
import type { Overview } from '@/shared/operations/contracts';
import { formatDate } from '../operationsMeta';
import { gatewayIsFresh } from '../operationsSync';
import type { OperationsController } from '../useOperationsCenter';
import { Modal } from './OperationsElements';

export default function InstallationPanel({data,controller}: {data:Overview;controller:OperationsController}) {
  const [token,setToken] = useState<{token:string;expiresAtMs?:number}|null>(null);
  const [copied,setCopied] = useState('');
  const runtimeFresh=gatewayIsFresh(data.runtime);
  const checks=[
    {title:'Proteger credenciais no servidor',detail:'Configure a chave de criptografia antes de cadastrar credenciais.',done:data.server.encryptionReady},
    {title:'Autorizar os endereços dos serviços',detail:'Cadastre os hosts permitidos para os testes e conexões externas.',done:data.server.allowedHostsConfigured},
    {title:'Configurar VPS, Hermes e OpenCode Go',detail:'Salve as conexões, escolha os modelos e habilite os agentes.',done:['vps','hermes','opencode-go'].every(id=>data.connections.some(item=>item.id===id&&item.enabled))},
    {title:'Vincular e iniciar o gateway',detail:'Instale o serviço na VPS com uma credencial de pareamento e confirme o primeiro sinal.',done:runtimeFresh},
  ];
  return <>
    <div className="ops-section-heading"><div><h2>Instalação e ativação</h2><p>Prepare as conexões agora e conclua a ativação quando a VPS estiver disponível.</p></div><span className="ops-note">Contrato {data.server.contractVersion}</span></div>
    <ol className="ops-checklist">{checks.map(check=><li key={check.title} data-ready={check.done}>{check.done?<Check size={20} aria-hidden="true"/>:<Circle size={20} aria-hidden="true"/>}<div><h3>{check.title}</h3><p>{check.detail}</p><small>{check.done?'Etapa conferida':'Pendente'}</small></div></li>)}</ol>
    <section className="ops-divider"><div className="ops-section-heading"><div><h3>Credencial do gateway</h3><p>Autoriza a VPS a se comunicar com esta organização.</p></div>
      <Button type="button" variant="secondary" className="gap-2" disabled={Boolean(controller.busy)} onClick={async()=>{setCopied('');const result=await controller.mutate<{token:string;expiresAtMs?:number}>('pairing-token');if(result?.token)setToken(result);}}><KeyRound size={16}/> Gerar credencial</Button></div>
      <p className="ops-note">Ao gerar uma nova credencial, a anterior deixa de autorizar o gateway. O valor aparece uma única vez para você configurar na VPS.</p>
    </section>
    <section className="ops-divider"><h3>Sinal do runtime</h3><dl className="ops-facts"><div><dt>Último sinal</dt><dd>{formatDate(data.runtime?.lastSeenAtMs)}</dd></div><div><dt>Gateway</dt><dd>{data.runtime?.workerId || 'Aguardando servidor'}</dd></div><div><dt>Versão do gateway</dt><dd>{data.runtime?.version || 'Não informada'}</dd></div><div><dt>Versão do Hermes</dt><dd>{data.runtime?.hermesVersion || 'Não informada'}</dd></div></dl>
      {data.runtime&&!runtimeFresh&&<p className="ops-note">O último sinal não é recente. Os serviços aguardam nova confirmação.</p>}
      {runtimeFresh&&data.runtime?.services&&<ul className="ops-service-health">{Object.entries(data.runtime.services).map(([name,service])=><li key={name}><strong>{name}</strong><span>{service.status==='ready'?'Disponível':service.status==='error'?'Erro':service.status==='unavailable'?'Indisponível':'Não conferido'}{service.version?` · ${service.version}`:''}</span>{service.note&&<small>{service.note}</small>}</li>)}</ul>}
      <Button type="button" size="sm" variant="ghost" className="gap-2" disabled={Boolean(controller.busy)} onClick={()=>void controller.refresh()}><RefreshCw size={14}/> Conferir sinal</Button>
    </section>
    <section className="ops-divider"><h3>Documentação de referência</h3><div className="ops-doc-links"><a href="https://opencode.ai/docs/console/harnesses/hermes/" target="_blank" rel="noopener noreferrer">Hermes com OpenCode Go <ExternalLink size={14}/></a><a href="https://hermes-agent.nousresearch.com/docs/getting-started/quickstart" target="_blank" rel="noopener noreferrer">Instalação do Hermes <ExternalLink size={14}/></a><a href="https://github.com/evolution-foundation/evolution-api" target="_blank" rel="noopener noreferrer">Evolution API <ExternalLink size={14}/></a></div></section>
    {token&&<Modal title="Credencial do gateway" onClose={()=>{setToken(null);setCopied('');}}>
      <p className="ops-note">Guarde o valor na configuração protegida da VPS. Depois de fechar esta janela, ele não será exibido novamente.</p>
      <label className="ops-field"><span>Token de pareamento</span><textarea aria-label="Token de pareamento" className="ops-token" rows={4} readOnly value={token.token}/></label>
      {token.expiresAtMs&&<p className="ops-note">Validade: {formatDate(token.expiresAtMs)}</p>}
      <Button type="button" className="gap-2" onClick={async()=>{try{await navigator.clipboard.writeText(token.token);setCopied('Credencial copiada.');}catch{setCopied('Selecione o valor acima para copiar manualmente.');}}}><Copy size={16}/> Copiar credencial</Button>
      {copied&&<p className="ops-note" role="status">{copied}</p>}
    </Modal>}
  </>;
}
