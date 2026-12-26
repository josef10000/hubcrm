import { describe, expect, it } from 'vitest';
import { agentMessageRequest } from './agentDispatch';

describe('direct agent dispatch', () => {
  const context = {agentId:'davinci',chatId:'direct',messageId:'saved-message'};
  it('reuses the saved message identity when retrying and keeps the direct recipient', () => {
    const first = agentMessageRequest({...context,text:'/codigo Crie a página'});
    expect(first).toMatchObject({agentId:'davinci',kind:'coding',instructions:'Crie a página',requestKey:'chat:saved-message',source:'chat'});
    expect(agentMessageRequest({...context,text:'/codigo Crie a página'})).toEqual(first);
  });
  it('uses a real transcript or requests transcription rather than executing the audio placeholder', () => {
    const source = {...context,text:'Enviou uma mensagem de voz 🎙️',attachments:['https://media.example/audio.webm']};
    expect(agentMessageRequest(source).instructions).toMatch(/^Transcreva/);
    expect(agentMessageRequest({...source,transcription:'/código Faça o site'})).toMatchObject({kind:'coding',instructions:'Faça o site'});
  });
  it('keeps business and content requests separate from coding-plan traffic', () => {
    expect(agentMessageRequest({...context,text:'Planeje o nicho'}).kind).toBe('general');
    expect(agentMessageRequest({...context,text:'Escreva o artigo',kind:'content'}).kind).toBe('content');
    expect(() => agentMessageRequest({...context,text:'x'.repeat(20_001)})).toThrow();
  });
});
it('keeps product access opt-in and restricted to plain text',()=>{
 const input={agentId:'davinci',chatId:'direct',messageId:'saved',text:'Compare as semanas'};
 expect(agentMessageRequest(input)).not.toHaveProperty('contextProductId');
 const request={...input,contextProductId:'offer'};
 expect(agentMessageRequest(request).contextProductId).toBe('offer');
 expect(()=>agentMessageRequest({...request,text:'/code tarefa'})).toThrow();
 expect(()=>agentMessageRequest({...request,attachments:['image.png']})).toThrow();
});
