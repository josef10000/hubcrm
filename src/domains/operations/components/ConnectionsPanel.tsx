import { ConnectionGallery, ConnectionDrawer, ConnectionHistory } from './ConnectionGallery';
import { ServiceMap } from './ServiceMap';
import { useEffect, useState, type FormEvent } from 'react';
import { Check, KeyRound, Link2, QrCode, Save, ShieldCheck } from 'lucide-react';
import { Button } from '@shared/design-system';
import { connectionInputSchema, type Connection, type ConnectionInput, type Overview, type ProviderId } from '@/shared/operations/contracts';
import { providerMeta, formatDate } from '../operationsMeta';
import type { OperationsController } from '../useOperationsCenter';
import { Field, Modal } from './OperationsElements';
import { HubSelect } from '@/shared/components/HubSelect';

function publicFields(connection: Connection): ConnectionInput {
  return {id:connection.id,label:connection.label,url:connection.url,enabled:connection.enabled,model:connection.model,
    instance:connection.instance,...(connection.id==='telegram'?{telegramUsers:connection.telegramUsers??[]}:{}),allowedNumbers:connection.allowedNumbers,agentId:connection.agentId || '',autoReply:connection.autoReply};
}

export default function ConnectionsPanel({data,controller,openId,onDismiss}: {data:Overview;controller:OperationsController;openId?:string;onDismiss?:()=>void}) {
  const [selected,setSelected] = useState<ProviderId>()
  const requested=data.connections.find(c=>c.id===openId)?.id;
  useEffect(()=>{
    if(requested)setSelected(requested)
  },[requested])
  const connection = data.connections.find(item => item.id === selected)
  return <>
    <ConnectionGallery items={data.connections} select={setSelected}/>
    {connection && <ConnectionDrawer key={connection.id} item={connection} busy={Boolean(controller.busy)} onClose={()=>{setSelected(undefined);onDismiss?.()}}>
      <ConnectionEditor configure={setSelected} connection={connection} data={data} controller={controller}/>
    </ConnectionDrawer>}
  </>;
}

function ConnectionEditor({connection,data,controller,configure}: {configure:(id:ProviderId)=>void;connection:Connection;data:Overview;controller:OperationsController}) {
  const [draft,setDraft] = useState(() => publicFields(connection));
  const [validation,setValidation] = useState('');
  const [secretOpen,setSecretOpen] = useState(false);
  const [secret,setSecret] = useState('');
  const [pairing,setPairing] = useState<{base64?:string;pairingCode?:string} | null>(null);
  const meta = providerMeta[connection.id];
  const busy = Boolean(controller.busy);
  function change<K extends keyof ConnectionInput>(key:K,value:ConnectionInput[K]) {setDraft(current => ({...current,[key]:value}));}
  async function save(event:FormEvent) {
    event.preventDefault(); setValidation('');
    const parsed = connectionInputSchema.safeParse({...draft,...(draft.telegramUsers ? {telegramUsers:draft.telegramUsers.map(v=>v.trim()).filter(Boolean)} : {}),allowedNumbers:draft.allowedNumbers.map(value=>value.trim()).filter(Boolean)});
    if (!parsed.success) {setValidation(parsed.error.issues[0]?.message || 'Confira os campos da conexão.');return;}
    if (await controller.mutate('save-connection',{connection:parsed.data})) setDraft(parsed.data);
  }
  const canConnectEvolution = connection.id === 'evolution' && connection.enabled && connection.credentialConfigured && data.server.allowedHostsConfigured;
  return <div className="ops-detail" tabIndex={0} aria-label="Detalhes da conexão" role="region">
    <div className="ops-section-heading"><div><p>{meta.description}</p><ServiceMap active={connection.id} data={data} configure={configure}/></div></div>
    {controller.error&&<p role="alert" className="ops-error">{controller.error}</p>}
    {controller.notice&&<p role="status" className="ops-note">{controller.notice}</p>}
    {connection.note && <p className="ops-callout">{connection.note}</p>}
    {meta.preparationOnly && <p className="ops-note">Configuração reservada. O adaptador desta integração será ativado em uma etapa posterior.</p>}
    <form onSubmit={save} className="ops-form">
      <Field label="Nome da conexão"><input aria-label="Nome da conexão" required maxLength={80} value={draft.label} onChange={event => change('label',event.target.value)}/></Field>
      {connection.id==='auxiliary' && <Field label="Preencher endereço" hint="Escolha um serviço compatível com OpenAI. Para trocar de endereço, remova a credencial anterior e autorize o domínio no servidor.">
        <HubSelect aria-label="Preencher endereço" disabled={connection.credentialConfigured} value="" onChange={event=>{if(event.target.value) change('url',event.target.value);}}>
          <option value="">Escolher provedor ou digitar abaixo</option>
          <option value="https://openrouter.ai/api/v1">OpenRouter</option>
          <option value="https://api.openai.com/v1">OpenAI</option>
          <option value="https://api.groq.com/openai/v1">Groq</option>
          <option value="https://generativelanguage.googleapis.com/v1beta/openai/">Google Gemini</option>
          <option value="https://api.deepseek.com/v1">DeepSeek</option>
        </HubSelect>
      </Field>}
      {connection.id==='telegram' ? <>
        <Field label="Agente responsável"><HubSelect aria-label="Agente do Telegram" value={draft.agentId || ''} onChange={event => change('agentId',event.target.value)}>
          <option value="">Escolha um agente</option>{data.agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
        </HubSelect></Field>
        <Field label="IDs autorizados do Telegram" hint="Apenas chats privados. Informe o ID numérico de cada pessoa, um por linha.">
          <textarea aria-label="IDs autorizados do Telegram" rows={3} value={(draft.telegramUsers??[]).join('\n')} onChange={event=>change('telegramUsers',event.target.value.split('\n'))}/>
        </Field>
        <label className="ops-check"><input type="checkbox" checked={draft.autoReply} onChange={event=>change('autoReply',event.target.checked)}/><span>Enviar recibos e permitir consultar resultados aprovados por /resultado</span></label>
        <small>Cadastre o token do BotFather como credencial. Após salvar e testar o bot, ative o receptor na VPS. Use /davinci seguido do pedido.</small>
      </> : <Field label="Endereço do serviço"  hint={connection.id === 'opencode-go' ? 'Deixe em branco para usar o endpoint oficial do provedor.' : 'Informe a URL HTTPS do serviço. O servidor valida o destino antes de testar.'}>
        <input aria-label="Endereço do serviço" type="url" maxLength={500} placeholder="https://servico.seudominio.com" value={draft.url} onChange={event => change('url',event.target.value)}/>
      </Field>}
      {['opencode-go','auxiliary','hermes'].includes(connection.id) && <Field label="Modelo padrão" hint="Use o identificador disponibilizado pelo seu provedor. A disponibilidade será conferida na conexão real.">
        <input aria-label="Modelo padrão" value={draft.model} onChange={event => change('model',event.target.value)} maxLength={120} placeholder="Identificador do modelo"/>
      </Field>}
      {connection.id === 'evolution' && <>
        <Field label="Instância do WhatsApp"><input aria-label="Instância do WhatsApp" maxLength={80} pattern="[a-zA-Z0-9_-]*" value={draft.instance} onChange={event => change('instance',event.target.value)} placeholder="hub-central"/></Field>
        <Field label="Agente responsável"><HubSelect aria-label="Agente responsável" value={draft.agentId || ''} onChange={event => change('agentId',event.target.value)}>
          <option value="">Escolha um agente</option>{data.agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name} · {agent.role}</option>)}
        </HubSelect></Field>
        <Field label="Números autorizados" hint="Um número por linha, com código do país. Ex.: +5511999999999.">
          <textarea aria-label="Números autorizados" rows={3} value={draft.allowedNumbers.join('\n')} onChange={event => change('allowedNumbers',event.target.value.split('\n'))}/>
        </Field>
        <label className="ops-check"><input type="checkbox" checked={draft.autoReply} onChange={event => change('autoReply',event.target.checked)}/><span>Permitir respostas automáticas aos números autorizados</span></label>
      </>}
      <label className="ops-check"><input type="checkbox" checked={draft.enabled} onChange={event => change('enabled',event.target.checked)}/><span>Habilitar esta conexão após a configuração</span></label>
      {validation && <p role="alert" className="ops-error">{validation}</p>}
      <div className="ops-actions"><Button type="submit" className="gap-2" disabled={busy}><Save size={16}/> Salvar conexão</Button>
        <Button type="button" variant="secondary" className="gap-2" disabled={busy || Boolean(meta.preparationOnly)} onClick={() => void controller.mutate('test-connection',{connectionId:connection.id})}><Link2 size={16}/> Testar conexão</Button>
      </div>
    </form>
    <section className="ops-credentials" aria-label="Credencial da conexão">
      <div><h3><ShieldCheck size={17} aria-hidden="true"/> Credencial</h3><p>{connection.credentialConfigured ? 'Existe uma credencial protegida no servidor.' : 'Nenhuma credencial cadastrada.'}</p></div>
      <Button type="button" variant="secondary" size="sm" className="gap-2" onClick={() => setSecretOpen(true)} disabled={busy || !data.server.encryptionReady}><KeyRound size={15}/>{connection.credentialConfigured ? 'Substituir chave' : 'Cadastrar chave'}</Button>
      {!data.server.encryptionReady && <p className="ops-note">A proteção de credenciais precisa ser configurada no servidor antes de cadastrar chaves.</p>}
    </section>
    {connection.id === 'evolution' && <div className="ops-actions ops-divider">
      <Button type="button" variant="secondary" disabled={busy || !canConnectEvolution} className="gap-2" onClick={async () => {
        const result = await controller.mutate<{qrcode?:{base64?:string;pairingCode?:string}}>('evolution-connect',{connectionId:'evolution'});
        if (result?.qrcode) setPairing(result.qrcode);
      }}><QrCode size={16}/> Parear WhatsApp</Button>
      <Button type="button" variant="ghost" disabled={busy || !canConnectEvolution} onClick={() => void controller.mutate('evolution-webhook')}>Configurar webhook</Button>
    </div>}
    <p className="ops-note ops-divider">Último teste: {formatDate(connection.lastCheckedAtMs)}{connection.version ? ` · Versão ${connection.version}` : ''}</p>
    <ConnectionHistory id={connection.id} data={data}/>
    {secretOpen && <Modal title={`Credencial · ${meta.name}`} busy={busy} onClose={() => {setSecretOpen(false);setSecret('');}}>
      <form className="ops-form" onSubmit={async event => {event.preventDefault();const result=await controller.mutate('store-secret',{connectionId:connection.id,secret});if(result){setSecret('');setSecretOpen(false);}}}>
        {controller.error&&<p className="ops-error" role="alert">{controller.error}</p>}
        <p className="ops-note">A chave será enviada ao servidor por conexão autenticada e não será exibida novamente nesta tela.</p>
        <Field label="Chave da conexão"><input aria-label="Chave da conexão" type="password" autoComplete="new-password" required maxLength={8000} value={secret} onChange={event => setSecret(event.target.value)}/></Field>
        <Button type="submit" disabled={busy || !secret.trim()} className="gap-2"><Check size={16}/> Proteger credencial</Button>
      </form>
    </Modal>}
    {pairing && <Modal title="Parear WhatsApp" onClose={() => setPairing(null)}>
      <PairingCode value={pairing}/>
    </Modal>}
  </div>;
}

function PairingCode({value}: {value:{base64?:string;pairingCode?:string}}) {
  const raw = value.base64 || '';
  const image = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(raw) ? raw : /^[A-Za-z0-9+/=\r\n]+$/.test(raw) && raw ? `data:image/png;base64,${raw}` : '';
  return <div className="ops-pairing">{image && <img src={image} alt="QR Code para parear a instância do WhatsApp"/>}{value.pairingCode && <code>{value.pairingCode}</code>}
    <p>Use o WhatsApp para vincular o aparelho. Solicite um novo pareamento se o código expirar.</p>
    {!image && !value.pairingCode && <p role="status">A instância ainda não retornou um código de pareamento.</p>}
  </div>;
}
